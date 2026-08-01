import type { Grade, GradeProbabilityTable } from '../types/common';

/** Multiplier applied to archetype base stats per bird grade. */
export const GRADE_STAT_MULTIPLIER: Record<Grade, number> = {
  common: 1,
  uncommon: 1.3,
  rare: 1.7,
  epic: 2.2,
  legendary: 3,
  mythic: 4,
};

export const GRADE_DEPLOY_COST_MULTIPLIER: Record<Grade, number> = {
  common: 1,
  uncommon: 1.6,
  rare: 2.4,
  epic: 3.6,
  legendary: 5.2,
  mythic: 7.5,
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

/** Seed-box grade -> resulting crop-grade probability table (identical structure, doc section 8-2). */
export const SEED_BOX_PROBABILITY_TABLE: GradeProbabilityTable = EGG_PROBABILITY_TABLE;

export interface PityRule {
  guaranteeGrade: Grade | null;
  withinPulls: number | null;
}

/** Egg tier -> pity/guarantee rule (design doc section 8-1). Counter accumulates independently per egg tier. */
export const EGG_PITY_RULES: Record<Grade, PityRule> = {
  common: { guaranteeGrade: null, withinPulls: null },
  uncommon: { guaranteeGrade: 'rare', withinPulls: 20 },
  rare: { guaranteeGrade: 'epic', withinPulls: 15 },
  epic: { guaranteeGrade: 'legendary', withinPulls: 10 },
  legendary: { guaranteeGrade: 'mythic', withinPulls: 10 },
  mythic: { guaranteeGrade: 'mythic', withinPulls: 5 },
};

export const GRADE_RANK: Record<Grade, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
};

export const EGG_FEATHER_PRICE: Record<Grade, number> = {
  common: 50,
  uncommon: 150,
  rare: 400,
  epic: 1000,
  legendary: 2500,
  mythic: 6000,
};

export const SEED_BOX_FEATHER_PRICE: Record<Grade, number> = {
  common: 30,
  uncommon: 90,
  rare: 240,
  epic: 600,
  legendary: 1500,
  mythic: 3600,
};

/** Weighting for "which grade of egg/seed-box appears in a shop slot" (design doc 6-1: common-high ~ mythic-low). */
export const SHOP_SLOT_GRADE_WEIGHTS: Record<Grade, number> = {
  common: 70,
  uncommon: 22,
  rare: 6,
  epic: 1.5,
  legendary: 0.4,
  mythic: 0.1,
};

export const REROLL_GEM_COST_BY_ATTEMPT = [0, 10, 20, 40, 80];
export const MAX_DAILY_REROLLS = 5;

export const FERTILIZER_TIER_SUCCESS: Record<'basic' | 'advanced' | 'master', number> = {
  basic: 0.3,
  advanced: 0.6,
  master: 0.9,
};

export const CASTLE_BASE_HP = 150;
export const CASTLE_HP_GROWTH_PER_STAGE = 1.25;

export const MONSTER_BASE_HP = 20;
export const MONSTER_STAGE_HP_GROWTH = 1.3;
export const MONSTER_WAVE_HP_GROWTH = 1.12;
export const MONSTER_BOSS_HP_MULTIPLIER = 8;

export const BASE_PLACEMENT_SLOTS = 4;
export const PLACEMENT_SLOTS_PER_LEVEL = 1;

export const RUN_STARTING_COINS_BASE = 50;
export const RUN_STARTING_COINS_PER_STAGE = 10;
export const WAVE_BONUS_COINS_PER_WAVE_INDEX = 20;

export const UPGRADE_COST_BASE = 15;
export const UPGRADE_COST_GROWTH = 1.5;

export const UNSTABLE_ENHANCE_STEP_MULTIPLIER = 5;
export const UNSTABLE_DESTROY_CHANCE = 0.03;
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
