import type { StatusEffectInstance } from './bird';

/** Design doc 11: purely descriptive category used for codex grouping and spawn tables. */
export type MonsterArchetype =
  | 'normal'
  | 'fast'
  | 'tanker'
  | 'armored'
  | 'evasive'
  | 'stealth'
  | 'regen'
  | 'split'
  | 'summoner'
  | 'support'
  | 'boss';

export interface SplitOnDeathDef {
  childDefId: string;
  count: number;
  /** Fraction of the ORIGINAL monster's (not the current split generation's) base HP each child gets. */
  hpFraction: number;
}

export interface SummonDef {
  childDefId: string;
  intervalSec: number;
  count: number;
}

export interface MonsterDefinition {
  id: string;
  name: string;
  icon: string;
  baseHp: number;
  speed: number; // path progress per second (0..1 scale handled by pathing)
  coinValue: number;
  isBoss?: boolean;
  archetype?: MonsterArchetype;
  /** Design doc 11 방어형: flat damage reduction (0~1), applied centrally in combatState. */
  armorPct?: number;
  /** Design doc 11 회피형: chance an incoming direct hit whiffs entirely; bypassed by trueStrike. */
  evasionChance?: number;
  /** Design doc 11 은신형: untargetable as a primary target unless the attacker has trueStrike. */
  stealthed?: boolean;
  /** Design doc 11 재생형: flat HP/sec regenerated while alive. */
  regenPerSec?: number;
  /** Design doc 12-5-1 분열: spawns children on death (works for multi-generation splits too). */
  splitOnDeath?: SplitOnDeathDef;
  /** Design doc 12-5-1 주술사: periodically spawns adds while alive. */
  summon?: SummonDef;
  /** Chapter 1 final boss "큐빅" — see bossPatterns.ts for the actual pattern logic. */
  bossPattern?: 'cubic';
}

export interface MonsterInstance {
  instanceId: string;
  defId: string;
  maxHp: number;
  currentHp: number;
  pathProgress: number; // 0..1
  baseSpeed: number;
  statuses: StatusEffectInstance[];
  controlledUntil?: number; // timestamp; if > now, hijacked (Hacker Bird) and excluded from normal targeting
  controlledBy?: string;
  /** Damage the controlled monster deals to other monsters each attack tick, and its tick accumulator. */
  controlledDamage?: number;
  controlledTickAccumSec?: number;
  /** Incoming-damage debuff to apply once (design doc 9-6: 해제 후 잠시 약화) when control lapses. */
  weakenAfterAmp?: number;
  weakenAfterDurationSec?: number;
  isBoss?: boolean;
  summonTickAccumSec?: number;
  /** Cubic boss pattern bookkeeping (timers for summon/explosion cycles, one-shot regen used flag, enrage flag). */
  bossState?: Record<string, number>;
}
