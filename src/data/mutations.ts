import type { SeedMutationDef, NaturalMutationDef, WeatherDef } from '../types/farm';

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

/** Design doc 5-2-1-2: 5% chance a seed acquires any mutation at all. Unstable is excluded from
 * this table entirely — it's only obtainable via fertilizer (5-3), never rolled naturally. */
export const SEED_MUTATION_BASE_CHANCE = 0.05;
export const SEED_MUTATION_WEIGHTS: Record<string, number> = {
  wet: 30,
  sweet: 22,
  aurora: 15,
  cursed: 12,
  sticky: 6,
  frozen: 8,
  cooked: 5,
  charged: 1.5,
  random: 0.5,
};

/** Design doc 5-2-1: rolled independently at every harvest, regardless of seed mutation. */
export const NATURAL_MUTATION_BASE_CHANCE = 0.006;
export const NATURAL_MUTATION_WEIGHTS: Record<string, number> = {
  golden: 5, // 0.6% * 5/6 = 0.5%
  diamond: 1, // 0.6% * 1/6 = 0.1%
};

/** Design doc 5-7-2: weather cycles every 20min, each (except 맑음) links to one seed-mutation
 * type that can additionally bless a harvest (5-7-3), independent of the seed/natural rolls. */
export const WEATHER_DEFS: WeatherDef[] = [
  { id: 'clear', name: '맑음', icon: '☀️', weight: 47 },
  { id: 'rain', name: '비', icon: '🌧️', weight: 12, linkedMutationId: 'wet' },
  { id: 'heatwave', name: '폭염', icon: '🔥', weight: 10, linkedMutationId: 'cooked' },
  { id: 'coldSnap', name: '한파', icon: '❄️', weight: 10, linkedMutationId: 'frozen' },
  { id: 'thunderstorm', name: '뇌우', icon: '⛈️', weight: 8, linkedMutationId: 'charged' },
  { id: 'fog', name: '안개', icon: '🌫️', weight: 8, linkedMutationId: 'random' },
  { id: 'fullMoon', name: '보름달', icon: '🌕', weight: 3, linkedMutationId: 'cursed' },
  { id: 'rainbow', name: '무지개', icon: '🌈', weight: 1.5, linkedMutationId: 'sweet' },
  { id: 'aurora', name: '오로라', icon: '🌌', weight: 0.5, linkedMutationId: 'aurora', doublesNaturalOdds: true },
];

export const WEATHER_REGISTRY: Record<string, WeatherDef> = Object.fromEntries(WEATHER_DEFS.map((w) => [w.id, w]));

export const WEATHER_CYCLE_MS = 20 * 60 * 1000;

/** Design doc 5-7-3's only concrete number ("비 날씨일 때 10% 확률로 젖은이 붙는다") — applied
 * uniformly to every non-clear weather's linked-mutation roll. */
export const WEATHER_MUTATION_APPLY_CHANCE = 0.1;
