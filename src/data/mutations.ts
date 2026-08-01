import type { SeedMutationDef, NaturalMutationDef } from '../types/farm';

export const SEED_MUTATIONS: SeedMutationDef[] = [
  { id: 'wet', name: '젖은', color: '#4fb0ff', multiplier: 2 },
  { id: 'cursed', name: '저주받은', color: '#8b4fff', multiplier: 5 },
  { id: 'aurora', name: '오로라', color: '#4fffd8', multiplier: 4 },
  { id: 'charged', name: '충전된', color: '#f4e94f', multiplier: 40 },
  { id: 'sweet', name: '달콤한', color: '#ff8fc9', multiplier: 3 },
  { id: 'cooked', name: '요리된', color: '#ff8f4f', multiplier: 15 },
  { id: 'frozen', name: '얼어붙은', color: '#a6e8ff', multiplier: 10 },
  { id: 'random', name: '랜덤', color: '#c9c9c9', special: 'random' },
  { id: 'sticky', name: '끈적한', color: '#c9a24f', special: 'sticky' },
  { id: 'unstable', name: '불안정한', color: '#ff5f6d', special: 'unstable' },
];

export const SEED_MUTATION_REGISTRY: Record<string, SeedMutationDef> = Object.fromEntries(
  SEED_MUTATIONS.map((m) => [m.id, m])
);

export const NATURAL_MUTATIONS: NaturalMutationDef[] = [
  { id: 'golden', name: '황금', color: '#f4c94f', multiplier: 30 },
  { id: 'diamond', name: '다이아몬드', color: '#8fe8ff', multiplier: 50 },
];

export const NATURAL_MUTATION_REGISTRY: Record<string, NaturalMutationDef> = Object.fromEntries(
  NATURAL_MUTATIONS.map((m) => [m.id, m])
);

/** Chance any given seed acquisition rolls a seed mutation at all, and if so which one (weighted, rarer = lower weight). */
export const SEED_MUTATION_BASE_CHANCE = 0.12;
export const SEED_MUTATION_WEIGHTS: Record<string, number> = {
  wet: 20,
  sweet: 16,
  aurora: 10,
  frozen: 8,
  cursed: 6,
  cooked: 4,
  charged: 1,
  random: 8,
  sticky: 10,
  unstable: 6,
};

/** Chance a harvest rolls a natural mutation, independent of seed mutation. */
export const NATURAL_MUTATION_BASE_CHANCE = 0.05;
export const NATURAL_MUTATION_WEIGHTS: Record<string, number> = {
  golden: 4,
  diamond: 1,
};
