import type { AttackTypeTag, Grade } from './common';
import type { BirdAbility } from './effect';

/** Exact hand-authored stats for one level (design doc section 10: 10-2~10-7 tables). */
export interface BirdLevelStats {
  atk: number;
  atkSpeedPerSec: number; // derived as 1 / "공격속도(초/회)"
  range: number;
  /** Coin cost to reach THIS level from the previous one (0 for level 1, the deploy-time level). */
  upgradeCostCoins: number;
}

export interface BirdDefinition {
  id: string;
  name: string;
  grade: Grade;
  attackType: AttackTypeTag;
  delivery: 'instant' | 'projectile';
  projectileSpeed?: number;
  icon: string; // emoji placeholder art
  description: string;
  /** index 0 = level 1. Length = this grade's max level (design doc 10-1: 3/3/4/4/5/5). */
  levels: BirdLevelStats[];
  abilities: BirdAbility[];
  duplicatesForNextTier?: number;
  /** Internal-only definitions (e.g. summoned chicks) excluded from gacha pools / codex / shop. */
  hidden?: boolean;
}

export interface StatusEffectInstance {
  id: string; // ability id that applied this
  kind: 'slow' | 'stun' | 'root' | 'dot' | 'poisonStack' | 'curse' | 'infection' | 'armorShred' | 'paralyze';
  remainingSec: number;
  amountPct?: number;
  stacks?: number;
  tickIntervalSec?: number;
  tickAccumSec?: number;
  damagePerTick?: { min: number; max: number };
  sourceBirdInstanceId?: string;
  // infection-specific metadata
  maxStacks?: number;
  spreadRadius?: number;
  onMaxStack?: 'execute' | 'burst';
  burstDamage?: { min: number; max: number };
}

/** Permanent buff granted by feeding a bird a crafted feed (모이). Only one active at a time. */
export interface PermanentBuff {
  feedDefId: string;
  grade: Grade;
  stat: 'atk' | 'atkSpeed' | 'range' | 'hp' | 'featherGain';
  amountPct: number;
  appliedAt: number;
}

/** Ownership record persisted in the save file (not battle runtime). */
export interface OwnedBird {
  defId: string;
  count: number; // duplicates owned, used for ascension/upgrade material
  level: number;
  buff?: PermanentBuff;
}

/** Live in-battle state for a deployed bird instance. */
export interface BirdRuntimeState {
  instanceId: string;
  defId: string;
  level: number;
  slotId: string;
  position: { x: number; y: number };
  attackCooldownSec: number;
  cooldowns: Record<string, number>; // ability.id -> seconds remaining
  stacks: Record<string, number>; // ability.id -> stack count
  customState: Record<string, number>; // arbitrary bespoke bookkeeping (digestUntil, chargeStacks, etc.)
  attackCount: number;
  buff?: PermanentBuff;
  /** Set by boss patterns (e.g. 큐빅's 큐빅 폭발/큐빅 각성) to disable attacks for a while. */
  stunnedUntil?: number;
}
