import type { SaveGameV1 } from '../../types/save';
import type { FarmPlotState, MutationInstance, SeedStack } from '../../types/farm';
import { CROP_REGISTRY } from '../../data/seeds';
import { SEED_MUTATION_REGISTRY, NATURAL_MUTATION_REGISTRY } from '../../data/mutations';
import { UNSTABLE_DESTROY_CHANCE, UNSTABLE_ENHANCE_STEP_MULTIPLIER } from '../../data/balance';
import { computeStickyClusterSize } from './seedMutation';
import { rollNaturalMutation } from './naturalMutation';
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

function computeSeedMultiplier(mutation: MutationInstance | undefined, allPlots: FarmPlotState[], plotId: string, rng: RNG): number {
  if (!mutation?.seedMutationId) return 1;
  const def = SEED_MUTATION_REGISTRY[mutation.seedMutationId];
  if (!def) return 1;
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
  return 1;
}

export interface HarvestResult {
  cropDefId: string;
  count: number;
  mutation?: MutationInstance;
  valueMultiplier: number;
  naturalMutationId?: string;
}

export function harvestPlot(save: SaveGameV1, plotId: string, nowMs: number, rng: RNG): HarvestResult | null {
  const plot = save.farm.plots.find((p) => p.id === plotId);
  if (!plot || !isPlotReady(plot, nowMs) || !plot.cropDefId) return null;

  const seedMult = computeSeedMultiplier(plot.seedMutation, save.farm.plots, plotId, rng);
  const naturalId = rollNaturalMutation(rng);
  const naturalMult = naturalId ? NATURAL_MUTATION_REGISTRY[naturalId].multiplier : 1;
  const valueMultiplier = seedMult * naturalMult;

  const mutation: MutationInstance | undefined = plot.seedMutation
    ? { ...plot.seedMutation, naturalMutationId: naturalId }
    : naturalId
      ? { naturalMutationId: naturalId }
      : undefined;

  const cropDefId = plot.cropDefId;
  save.farm.cropInventory.push({
    id: nextId('crop'),
    cropDefId,
    count: 1,
    mutation,
    valueMultiplier,
  });

  plot.cropDefId = undefined;
  plot.plantedAt = undefined;
  plot.seedMutation = undefined;

  return { cropDefId, count: 1, mutation, valueMultiplier, naturalMutationId: naturalId };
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
  const naturalId = stack.mutation!.naturalMutationId;
  const naturalMult = naturalId ? NATURAL_MUTATION_REGISTRY[naturalId].multiplier : 1;
  stack.valueMultiplier = stack.mutation!.unstableMultiplier * naturalMult;
  return 'success';
}
