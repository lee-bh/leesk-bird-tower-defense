import type { AttackTypeTag } from './common';

export type EffectTrigger =
  | 'onAttack'
  | 'onHit'
  | 'onKill'
  | 'onTick'
  | 'periodic'
  | 'onDeploy'
  | 'onDeath'
  | 'onStageStart';

export interface DamageSpec {
  min: number;
  max: number;
  /** Additional damage as a percent of the bird's current effective atk stat. */
  scalingPctOfAtk?: number;
}

export type TargetSelector =
  | { mode: 'primary' }
  | { mode: 'aoeRadius'; radius: number }
  | { mode: 'lineThrough'; maxTargets: number }
  | { mode: 'nearestToCastle'; count?: number }
  | { mode: 'allOnPath' }
  | { mode: 'allOnScreen' }
  | { mode: 'lowestHpPercent'; count?: number }
  | { mode: 'alliesInRadius'; radius: number; excludeSelf?: boolean }
  | { mode: 'randomEnemyInRange'; count: number };

export interface EffectBase {
  id: string;
  trigger: EffectTrigger;
  /** Required when trigger === 'periodic'. */
  intervalSec?: number;
  /** 0..1 gate probability, default 1 (always fires when trigger conditions are met). */
  chance?: number;
  /** Per-effect cooldown in seconds (tracked in BirdRuntimeState.cooldowns). */
  cooldownSec?: number;
}

export type AbilityEffect =
  | { kind: 'damage'; base: DamageSpec; target: TargetSelector }
  | {
      kind: 'dot';
      damagePerTick: DamageSpec;
      durationSec: number;
      tickIntervalSec: number;
      stackable?: boolean;
      maxStacks?: number;
      target: TargetSelector;
      statusLabel?: string;
    }
  | { kind: 'slow'; amountPct: number; durationSec: number; target: TargetSelector }
  | { kind: 'stunOrRoot'; durationSec: number; mode: 'stun' | 'root'; target: TargetSelector }
  | { kind: 'pierceLine'; maxTargets: number; damageFalloffPct?: number }
  | {
      kind: 'poisonStack';
      stackDamage: DamageSpec;
      maxStacks: number;
      burstOnMax: DamageSpec;
      target: TargetSelector;
    }
  | { kind: 'executeBelowHpPct'; thresholdPct: number; target: TargetSelector }
  | {
      kind: 'armorShredStack';
      amountPctPerStack: number;
      maxStacks: number;
      durationSec: number;
      target: TargetSelector;
    }
  | { kind: 'summonTempAlly'; allyId: string; durationSec: number; count: number }
  | {
      kind: 'auraBuff';
      stat: 'atk' | 'atkSpeed' | 'range' | 'critChance' | 'critDamage' | 'splashRadius';
      amount: number;
      amountByTag?: Partial<Record<AttackTypeTag, number>>;
      radius: number;
    }
  | { kind: 'coinGenPerTick'; amount: number; maxAmount?: number }
  | { kind: 'featherDropChance'; dropChance: number; amount: number }
  | { kind: 'curseDamageAmp'; amplifyPct: number; durationSec: number; target: TargetSelector }
  | {
      kind: 'mindControlHijack';
      durationSec: number;
      /** Multiplier applied to the controlled monster's own damage-per-attack-tick while hijacked. */
      controlledAtkBonusPct: number;
      /** Incoming-damage amplification applied to the ex-controlled monster for a bit after control ends. */
      weakenAfterAmp: number;
      weakenAfterDurationSec: number;
      target: TargetSelector;
    }
  | { kind: 'onDeathExplode'; damage: DamageSpec; radius: number }
  | { kind: 'placeTempStructure'; structureId: string; durationSec: number; damage?: DamageSpec }
  | { kind: 'healNearbyAllies'; amount: number; radius: number }
  | {
      kind: 'infectionSpread';
      stackDamage: DamageSpec;
      maxStacks: number;
      spreadRadius: number;
      onMaxStack: 'execute' | 'burst';
      burstDamage?: DamageSpec;
      target: TargetSelector;
    }
  | {
      kind: 'chargeStackUltimate';
      stacksPerAttack: number;
      maxStacks: number;
      everyNthAttackBurst: number;
      burstDamagePctOfCurrentHp: number;
      selfBuffPerStack: { atk?: number; atkSpeed?: number };
      capstone: { targetsPerAttack: number; paralyzeGuaranteed: boolean };
      paralyzeChance?: number;
      paralyzeDurationSec?: number;
    }
  | { kind: 'captureMultiExecute'; maxTargets: number; digestCooldownSec: number }
  | {
      kind: 'hazardZoneDot';
      radius: number;
      durationSec: number;
      damagePerTick: DamageSpec;
      tickIntervalSec: number;
    }
  | { kind: 'globalPathBurn'; damagePerTick: DamageSpec; tickIntervalSec: number }
  | { kind: 'guaranteedCrit' }
  | { kind: 'trueStrike' }
  | { kind: 'targetingOverride'; mode: 'closestToCastle' }
  | { kind: 'damagePercentCurrentHp'; pct: number; minDamage?: number; target: TargetSelector }
  | { kind: 'costScaledByDistanceToCastle'; damageBonusPctPerTile: number }
  | { kind: 'randomEffect'; options: { weight: number; effect: BirdAbility }[] };

export type BirdAbility = EffectBase & AbilityEffect;
