import type { AttackTypeTag, Grade } from './common';
import type { BirdAbility } from './effect';

export interface BirdBaseStats {
  atk: number;
  atkSpeedPerSec: number; // attacks per second
  range: number; // world units
  hp?: number; // only relevant for birds that can take damage (not in v1 combat, reserved)
  deployCost: number; // in-run coins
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
  baseStats: BirdBaseStats;
  statsPerLevel: { atk: number; atkSpeedPerSec?: number; range?: number };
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
}
