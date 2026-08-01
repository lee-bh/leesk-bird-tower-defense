import type { AttackTypeTag, Grade } from '../../types/common';
import type { BirdBaseStats } from '../../types/bird';
import { GRADE_STAT_MULTIPLIER, DUPLICATES_FOR_NEXT_TIER } from '../balance';

interface ArchetypeTemplate {
  atk: number;
  atkSpeedPerSec: number;
  range: number;
  deployCost: number;
}

const ARCHETYPE_TEMPLATE: Record<AttackTypeTag, ArchetypeTemplate> = {
  singleTarget: { atk: 9, atkSpeedPerSec: 1.1, range: 150, deployCost: 20 },
  aoe: { atk: 6, atkSpeedPerSec: 0.7, range: 135, deployCost: 26 },
  debuff: { atk: 5, atkSpeedPerSec: 0.9, range: 150, deployCost: 22 },
  support: { atk: 2, atkSpeedPerSec: 0.6, range: 130, deployCost: 24 },
  economy: { atk: 0, atkSpeedPerSec: 0, range: 0, deployCost: 26 },
  hybrid: { atk: 7, atkSpeedPerSec: 0.85, range: 145, deployCost: 28 },
};

export function makeBaseStats(
  attackType: AttackTypeTag,
  grade: Grade,
  overrides: Partial<BirdBaseStats> = {}
): BirdBaseStats {
  const t = ARCHETYPE_TEMPLATE[attackType];
  const mult = GRADE_STAT_MULTIPLIER[grade];
  return {
    atk: Math.round(t.atk * mult * 10) / 10,
    atkSpeedPerSec: t.atkSpeedPerSec,
    range: Math.round(t.range * (1 + (mult - 1) * 0.15)),
    deployCost: Math.round(t.deployCost * (1 + (mult - 1) * 0.5)),
    ...overrides,
  };
}

export function makeStatsPerLevel(base: BirdBaseStats): { atk: number; atkSpeedPerSec?: number; range?: number } {
  return { atk: Math.round(base.atk * 0.12 * 10) / 10 };
}

export function duplicatesForNextTier(grade: Grade): number {
  return DUPLICATES_FOR_NEXT_TIER[grade];
}
