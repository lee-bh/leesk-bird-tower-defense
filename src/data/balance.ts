import type { Grade, GradeProbabilityTable } from '../types/common';

/** Design doc 10-1-2: flat deploy cost by grade — same cost regardless of which bird of that grade. */
export const GRADE_DEPLOY_COST_COINS: Record<Grade, number> = {
  common: 15,
  uncommon: 30,
  rare: 60,
  epic: 120,
  legendary: 250,
  mythic: 500,
};

/** Design doc 10-1: max in-run level by grade. */
export const MAX_LEVEL_BY_GRADE: Record<Grade, number> = {
  common: 3,
  uncommon: 3,
  rare: 4,
  epic: 4,
  legendary: 5,
  mythic: 5,
};

/** Egg-tier -> resulting bird-grade probability table (design doc section 8). */
export const EGG_PROBABILITY_TABLE: GradeProbabilityTable = {
  common: { common: 0.70, uncommon: 0.25, rare: 0.045, epic: 0.005 },
  uncommon: { common: 0.30, uncommon: 0.45, rare: 0.20, epic: 0.045, legendary: 0.005 },
  rare: { common: 0.05, uncommon: 0.30, rare: 0.40, epic: 0.20, legendary: 0.045, mythic: 0.005 },
  epic: { uncommon: 0.10, rare: 0.30, epic: 0.40, legendary: 0.18, mythic: 0.02 },
  legendary: { rare: 0.15, epic: 0.35, legendary: 0.40, mythic: 0.10 },
  mythic: { rare: 0.05, epic: 0.20, legendary: 0.40, mythic: 0.35 },
};

/** Seed-box grade -> resulting crop-grade probability table (identical structure, doc section 8-1). */
export const SEED_BOX_PROBABILITY_TABLE: GradeProbabilityTable = EGG_PROBABILITY_TABLE;

export const GRADE_RANK: Record<Grade, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
};

/** Egg prices in feathers (design doc 3-2-1). */
export const EGG_FEATHER_PRICE: Record<Grade, number> = {
  common: 50,
  uncommon: 200,
  rare: 800,
  epic: 3000,
  legendary: 15000,
  mythic: 100000,
};

/** No explicit seed-box price table in the design doc; priced at ~60% of the same-grade egg,
 * consistent with 3-2-1's note that crop prices track egg prices as the pricing baseline. */
export const SEED_BOX_FEATHER_PRICE: Record<Grade, number> = {
  common: 30,
  uncommon: 120,
  rare: 480,
  epic: 1800,
  legendary: 9000,
  mythic: 60000,
};

/** Shop egg-slot grade appearance probability (design doc 6-2); seed-box slots reuse the same table (6-3). */
export const SHOP_SLOT_GRADE_WEIGHTS: Record<Grade, number> = {
  common: 55,
  uncommon: 27,
  rare: 12,
  epic: 4.5,
  legendary: 1.2,
  mythic: 0.3,
};

/** Probability a seed slot resolves to a specific confirmed crop vs a random-grade seed box (design doc 6-3). */
export const SHOP_SPECIFIC_SEED_CHANCE = 0.55;

export const REROLL_GEM_COST_BY_ATTEMPT = [0, 10, 20, 40, 80];
export const MAX_DAILY_REROLLS = 5;

export const FERTILIZER_TIER_SUCCESS: Record<'basic' | 'advanced' | 'master', number> = {
  basic: 0.3,
  advanced: 0.6,
  master: 0.9,
};

export const CASTLE_BASE_HP = 150;
export const CASTLE_HP_GROWTH_PER_STAGE = 1.25;

/** Design doc 2-1/추가 고려 요소: free placement anywhere off the path, capped by total deployed count. */
export const BASE_MAX_DEPLOYED = 4;
export const MAX_DEPLOYED_PER_LEVEL = 1;
/** Minimum clearance from the path centerline a placement must keep (world units). */
export const MIN_PATH_CLEARANCE = 34;
/** Minimum distance between two placed birds' centers (world units) — prevents overlap. */
export const MIN_BIRD_SPACING = 42;

export const RUN_STARTING_COINS_BASE = 50;
export const RUN_STARTING_COINS_PER_STAGE = 10;
export const WAVE_BONUS_COINS_PER_WAVE_INDEX = 20;

export const UNSTABLE_ENHANCE_STEP_MULTIPLIER = 5;
export const UNSTABLE_DESTROY_CHANCE = 0.15;
export const STICKY_BASE_MULTIPLIER = 1;
export const STICKY_PER_NEIGHBOR = 0.1;

export const FEED_MUTATION_TIER_UP_BONUS_CHANCE = 0.15;
export const FEED_CRAFT_FEATHER_COST = 25;
export const FEED_CRAFT_MIN_INGREDIENTS = 2;

export const DUPLICATES_FOR_NEXT_TIER: Record<Grade, number> = {
  common: 5,
  uncommon: 6,
  rare: 8,
  epic: 10,
  legendary: 12,
  mythic: 999999,
};
