import type { SaveGameV1 } from '../../types/save';
import { FERTILIZER_REGISTRY } from '../../data/fertilizers';
import { forceSeedMutation } from '../farm/seedMutation';
import type { RNG } from '../../utils/rng';
import { chance } from '../../utils/rng';
import { nextId } from '../../utils/id';

export function craftFertilizer(save: SaveGameV1, fertilizerDefId: string): boolean {
  const def = FERTILIZER_REGISTRY[fertilizerDefId];
  if (!def) return false;
  if (save.currencies.feathers < def.craftFeatherCost) return false;
  if ((save.materials[def.craftMaterialId] ?? 0) < def.craftMaterialAmount) return false;
  save.currencies.feathers -= def.craftFeatherCost;
  save.materials[def.craftMaterialId] -= def.craftMaterialAmount;
  const existing = save.farm.fertilizerInventory.find((f) => f.fertilizerDefId === fertilizerDefId);
  if (existing) existing.count += 1;
  else save.farm.fertilizerInventory.push({ id: nextId('fert'), fertilizerDefId, count: 1 });
  return true;
}

export type ApplyFertilizerResult = 'success' | 'failed' | 'invalid';

export function applyFertilizerToSeedStack(
  save: SaveGameV1,
  fertilizerStackId: string,
  seedStackId: string,
  rng: RNG
): ApplyFertilizerResult {
  const fertStack = save.farm.fertilizerInventory.find((f) => f.id === fertilizerStackId);
  const seedStack = save.farm.seedInventory.find((s) => s.id === seedStackId);
  if (!fertStack || fertStack.count <= 0 || !seedStack) return 'invalid';
  const def = FERTILIZER_REGISTRY[fertStack.fertilizerDefId];
  if (!def) return 'invalid';

  fertStack.count -= 1;
  if (fertStack.count <= 0) save.farm.fertilizerInventory = save.farm.fertilizerInventory.filter((f) => f.id !== fertStack.id);

  if (chance(rng, def.successChance)) {
    seedStack.seedMutation = forceSeedMutation(def.targetMutationId);
    return 'success';
  }
  return 'failed';
}

export function applyFertilizerToPlot(save: SaveGameV1, fertilizerStackId: string, plotId: string, rng: RNG): ApplyFertilizerResult {
  const fertStack = save.farm.fertilizerInventory.find((f) => f.id === fertilizerStackId);
  const plot = save.farm.plots.find((p) => p.id === plotId);
  if (!fertStack || fertStack.count <= 0 || !plot || !plot.cropDefId) return 'invalid';
  const def = FERTILIZER_REGISTRY[fertStack.fertilizerDefId];
  if (!def) return 'invalid';

  fertStack.count -= 1;
  if (fertStack.count <= 0) save.farm.fertilizerInventory = save.farm.fertilizerInventory.filter((f) => f.id !== fertStack.id);

  if (chance(rng, def.successChance)) {
    plot.seedMutation = forceSeedMutation(def.targetMutationId);
    return 'success';
  }
  return 'failed';
}
