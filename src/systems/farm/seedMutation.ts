import type { MutationInstance, SeedMutationId, FarmPlotState } from '../../types/farm';
import type { RNG } from '../../utils/rng';
import { chance, rollWeighted } from '../../utils/rng';
import { SEED_MUTATION_BASE_CHANCE, SEED_MUTATION_WEIGHTS, SEED_MUTATION_REGISTRY } from '../../data/mutations';
import { UNSTABLE_DESTROY_CHANCE, UNSTABLE_ENHANCE_STEP_MULTIPLIER } from '../../data/balance';

/** Rolled once when a seed is acquired (purchase / box open / fertilizer). Locked for the seed's lifetime. */
export function rollSeedMutationOnAcquire(rng: RNG): MutationInstance | undefined {
  if (!chance(rng, SEED_MUTATION_BASE_CHANCE)) return undefined;
  const entries = Object.entries(SEED_MUTATION_WEIGHTS).map(([id, weight]) => ({ weight, value: id as SeedMutationId }));
  const id = rollWeighted(rng, entries);
  const instance: MutationInstance = { seedMutationId: id };
  if (id === 'unstable') instance.unstableMultiplier = 1;
  return instance;
}

/** Forces a specific mutation (from fertilizer application) rather than rolling the weighted table. */
export function forceSeedMutation(targetId: SeedMutationId): MutationInstance {
  const instance: MutationInstance = { seedMutationId: targetId };
  if (targetId === 'unstable') instance.unstableMultiplier = 1;
  return instance;
}

export type EnhanceResult = 'success' | 'destroyed';

/** Push-your-luck mini-game for Unstable mutations: +5x per attempt, 3% chance to destroy the crop entirely. */
export function attemptUnstableEnhance(mutation: MutationInstance, rng: RNG): EnhanceResult {
  if (chance(rng, UNSTABLE_DESTROY_CHANCE)) return 'destroyed';
  mutation.unstableMultiplier = (mutation.unstableMultiplier ?? 1) + UNSTABLE_ENHANCE_STEP_MULTIPLIER;
  return 'success';
}

const GRID_COLS = 3;

function neighborsOf(plotId: string, allPlots: FarmPlotState[]): string[] {
  const index = allPlots.findIndex((p) => p.id === plotId);
  if (index < 0) return [];
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  const result: string[] = [];
  const deltas = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];
  for (const [dr, dc] of deltas) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || c < 0 || c >= GRID_COLS) continue;
    const idx = r * GRID_COLS + c;
    if (idx >= 0 && idx < allPlots.length) result.push(allPlots[idx].id);
  }
  return result;
}

/** Flood-fill cluster size of adjacent Sticky-mutation plots (including the plot itself). */
export function computeStickyClusterSize(allPlots: FarmPlotState[], plotId: string): number {
  const plotById = new Map(allPlots.map((p) => [p.id, p]));
  const visited = new Set<string>();
  const stack = [plotId];
  while (stack.length) {
    const id = stack.pop()!;
    if (visited.has(id)) continue;
    const plot = plotById.get(id);
    if (!plot || plot.seedMutation?.seedMutationId !== 'sticky') continue;
    visited.add(id);
    for (const n of neighborsOf(id, allPlots)) stack.push(n);
  }
  return visited.size;
}

export function isSpecialMutation(id: SeedMutationId | undefined): id is 'random' | 'sticky' | 'unstable' {
  return id === 'random' || id === 'sticky' || id === 'unstable';
}

export function seedMutationLabel(id: SeedMutationId): string {
  return SEED_MUTATION_REGISTRY[id]?.name ?? id;
}
