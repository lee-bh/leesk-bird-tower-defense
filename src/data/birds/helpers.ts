import type { Grade } from '../../types/common';
import type { BirdLevelStats } from '../../types/bird';
import type { DamageSpec } from '../../types/effect';
import { DUPLICATES_FOR_NEXT_TIER } from '../balance';

/** [공격력, 공격속도(초/회), 사거리, 강화비용(코인, Lv.1은 0)] rows straight from design doc 10-2~10-7. */
export type LevelRow = [atk: number, atkSpeedSec: number, range: number, upgradeCostCoins: number];

export function makeLevels(rows: LevelRow[]): BirdLevelStats[] {
  return rows.map(([atk, atkSpeedSec, range, upgradeCostCoins]) => ({
    atk,
    atkSpeedPerSec: atkSpeedSec > 0 ? 1 / atkSpeedSec : 0,
    range,
    upgradeCostCoins,
  }));
}

/**
 * The combat engine scales `ability.base` by (current-level atk / level-1 atk) — see
 * scaledDamageSpec in abilityEngine.ts — so a damage ability's `base` must itself be centered
 * on the bird's OWN level-1 atk value for the roll to actually track the design doc's per-level
 * 공격력 column. `atk1` is that bird's levels[0].atk; `fractionOfAtk` lets DoT ticks or secondary
 * hits be authored as a fraction of the main hit instead of the full value.
 */
export function dmgSpec(atk1: number, fractionOfAtk = 1, variance = 0.15): DamageSpec {
  const center = atk1 * fractionOfAtk;
  return { min: Math.round(center * (1 - variance) * 100) / 100, max: Math.round(center * (1 + variance) * 100) / 100 };
}

export function duplicatesForNextTier(grade: Grade): number {
  return DUPLICATES_FOR_NEXT_TIER[grade];
}
