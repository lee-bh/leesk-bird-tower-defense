import type { SaveGameV1 } from '../../types/save';
import type { FarmPlotState, MutationInstance, SeedStack } from '../../types/farm';
import { CROP_REGISTRY } from '../../data/seeds';
import { SEED_MUTATION_REGISTRY, NATURAL_MUTATION_REGISTRY } from '../../data/mutations';
import { UNSTABLE_DESTROY_CHANCE, UNSTABLE_ENHANCE_STEP_MULTIPLIER } from '../../data/balance';
import { computeStickyClusterSize } from './seedMutation';
import { rollNaturalMutation } from './naturalMutation';
import { ensureWeatherFreshNow, rollWeatherMutation } from './weather';
import type { RNG } from '../../utils/rng';
import { randRange, chance } from '../../utils/rng';
import { nextId } from '../../utils/id';

export function isPlotReady(plot: FarmPlotState, nowMs: number): boolean {
  if (!plot.cropDefId || !plot.plantedAt) return false;
  const def = CROP_REGISTRY[plot.cropDefId];
  if (!def) return false;
  return nowMs - plot.plantedAt >= def.growthDurationSec * 1000;
}

export function plotGrowthProgress(plot: FarmPlotState, nowMs: number): number {
  if (!plot.cropDefId || !plot.plantedAt) return 0;
  const def = CROP_REGISTRY[plot.cropDefId];
  if (!def) return 0;
  return Math.min(1, (nowMs - plot.plantedAt) / (def.growthDurationSec * 1000));
}

export function plantSeed(save: SaveGameV1, plotId: string, seedStackId: string, nowMs: number): boolean {
  const plot = save.farm.plots.find((p) => p.id === plotId);
  if (!plot || plot.cropDefId) return false;
  const stack = save.farm.seedInventory.find((s) => s.id === seedStackId);
  if (!stack || stack.count <= 0) return false;
  plot.cropDefId = stack.cropDefId;
  plot.plantedAt = nowMs;
  plot.seedMutation = stack.seedMutation ? { ...stack.seedMutation } : undefined;
  stack.count -= 1;
  if (stack.count <= 0) save.farm.seedInventory = save.farm.seedInventory.filter((s) => s.id !== stack.id);
  return true;
}

/** Returns undefined when no seed mutation is present at all (matters for the additive-sum rule in ③). */
function computeSeedMultiplier(
  mutation: MutationInstance | undefined,
  allPlots: FarmPlotState[],
  plotId: string,
  rng: RNG
): number | undefined {
  if (!mutation?.seedMutationId) return undefined;
  const def = SEED_MUTATION_REGISTRY[mutation.seedMutationId];
  if (!def) return undefined;
  if (def.multiplier !== undefined) return def.multiplier;
  if (def.special === 'random') {
    mutation.randomRolledMultiplier = randRange(rng, 1, 99);
    return mutation.randomRolledMultiplier;
  }
  if (def.special === 'sticky') {
    const cluster = computeStickyClusterSize(allPlots, plotId);
    mutation.stickyClusterSize = cluster;
    return 1 + cluster * 0.1;
  }
  if (def.special === 'unstable') {
    return mutation.unstableMultiplier ?? 1;
  }
  return undefined;
}

function weatherMultiplier(mutationId: MutationInstance['weatherMutationId'], randomRolled: number | undefined): number | undefined {
  if (!mutationId) return undefined;
  const def = SEED_MUTATION_REGISTRY[mutationId];
  if (!def) return undefined;
  if (def.multiplier !== undefined) return def.multiplier;
  if (def.special === 'random') return randomRolled;
  return undefined;
}

export interface HarvestResult {
  cropDefId: string;
  count: number;
  mutation?: MutationInstance;
  valueMultiplier: number;
  baseSellValue: number;
  naturalMutationId?: string;
}

/**
 * Design doc 5-2 ③: seed mutation and weather mutation add together (합연산); natural mutation
 * multiplies that sum (곱연산). If neither seed nor weather mutation is present, the additive
 * base defaults to x1 so natural-only harvests still work.
 */
export function harvestPlot(save: SaveGameV1, plotId: string, nowMs: number, rng: RNG): HarvestResult | null {
  const plot = save.farm.plots.find((p) => p.id === plotId);
  if (!plot || !isPlotReady(plot, nowMs) || !plot.cropDefId) return null;
  const cropDef = CROP_REGISTRY[plot.cropDefId];
  if (!cropDef) return null;

  ensureWeatherFreshNow(save, nowMs, rng);
  const weatherRoll = rollWeatherMutation(save.farm.weather.current, rng);

  const seedMult = computeSeedMultiplier(plot.seedMutation, save.farm.plots, plotId, rng);
  const weatherMult = weatherMultiplier(weatherRoll.mutationId, weatherRoll.randomRolledMultiplier);
  const additiveParts = [seedMult, weatherMult].filter((v): v is number => v !== undefined);
  const additiveBase = additiveParts.length > 0 ? additiveParts.reduce((a, b) => a + b, 0) : 1;

  const naturalId = rollNaturalMutation(rng, weatherRoll.auroraBoost);
  const naturalMult = naturalId ? NATURAL_MUTATION_REGISTRY[naturalId].multiplier : 1;
  const valueMultiplier = additiveBase * naturalMult;

  const baseSellValue = Math.round(randRange(rng, cropDef.minSellPrice, cropDef.maxSellPrice));

  const hasAnyMutation = !!plot.seedMutation?.seedMutationId || !!weatherRoll.mutationId || !!naturalId;
  const mutation: MutationInstance | undefined = hasAnyMutation
    ? {
        ...plot.seedMutation,
        weatherMutationId: weatherRoll.mutationId,
        weatherRandomRolledMultiplier: weatherRoll.randomRolledMultiplier,
        naturalMutationId: naturalId,
      }
    : undefined;

  const cropDefId = plot.cropDefId;
  save.farm.cropInventory.push({
    id: nextId('crop'),
    cropDefId,
    count: 1,
    mutation,
    valueMultiplier,
    baseSellValue,
  });

  if (cropDef.harvestType === 'single') {
    plot.cropDefId = undefined;
    plot.plantedAt = undefined;
    plot.seedMutation = undefined;
  } else {
    // Repeatable crop: same seed keeps growing in place, seed mutation carries over unchanged.
    plot.plantedAt = nowMs;
  }

  return { cropDefId, count: 1, mutation, valueMultiplier, baseSellValue, naturalMutationId: naturalId };
}

export function addSeedToInventory(save: SaveGameV1, cropDefId: string, mutation: MutationInstance | undefined) {
  const stack: SeedStack = { id: nextId('seed'), cropDefId, count: 1, seedMutation: mutation };
  save.farm.seedInventory.push(stack);
}

export type EnhanceCropResult = 'success' | 'destroyed' | 'invalid';

/** Push-your-luck enhancement for an already-harvested Unstable-mutation crop stack (design doc 5-2-1). */
export function enhanceUnstableCropStack(save: SaveGameV1, cropStackId: string, rng: RNG): EnhanceCropResult {
  const stack = save.farm.cropInventory.find((c) => c.id === cropStackId);
  if (!stack || stack.mutation?.seedMutationId !== 'unstable') return 'invalid';

  if (chance(rng, UNSTABLE_DESTROY_CHANCE)) {
    save.farm.cropInventory = save.farm.cropInventory.filter((c) => c.id !== cropStackId);
    return 'destroyed';
  }

  stack.mutation!.unstableMultiplier = (stack.mutation!.unstableMultiplier ?? 1) + UNSTABLE_ENHANCE_STEP_MULTIPLIER;
  const weatherMult = weatherMultiplier(stack.mutation!.weatherMutationId, stack.mutation!.weatherRandomRolledMultiplier) ?? 0;
  const naturalId = stack.mutation!.naturalMutationId;
  const naturalMult = naturalId ? NATURAL_MUTATION_REGISTRY[naturalId].multiplier : 1;
  stack.valueMultiplier = (stack.mutation!.unstableMultiplier + weatherMult) * naturalMult;
  return 'success';
}

/** Sell a harvested crop stack for feathers (design doc 5-1-2 price tables). */
export function sellCropStack(save: SaveGameV1, cropStackId: string, amount = 1): number {
  const stack = save.farm.cropInventory.find((c) => c.id === cropStackId);
  if (!stack || stack.count < amount) return 0;
  const total = Math.round(stack.baseSellValue * stack.valueMultiplier) * amount;
  stack.count -= amount;
  if (stack.count <= 0) save.farm.cropInventory = save.farm.cropInventory.filter((c) => c.id !== stack.id);
  save.currencies.feathers += total;
  return total;
}
