import type { BirdAbility, DamageSpec, TargetSelector } from '../../types/effect';
import type { BirdDefinition, BirdRuntimeState, StatusEffectInstance } from '../../types/bird';
import type { MonsterInstance } from '../../types/monster';
import type { RunState } from '../../types/runtime';
import type { PrecomputedPath } from './pathing';
import { resolvePrimaryTarget, resolveTargetSelector, alliesInRadius, livingTargetableMonsters } from './targeting';
import { addStatus } from './statusEffects';
import { randRange, chance, type RNG } from '../../utils/rng';
import { distance } from '../../utils/math';
import { BIRD_REGISTRY } from '../../data/birds';
import { MONSTER_REGISTRY } from '../../data/monsters';
import { spawnProjectile } from './projectile';
import { nextId } from '../../utils/id';

export interface EffectiveStats {
  atk: number;
  atkSpeedPerSec: number;
  range: number;
  critChance: number;
  critDamage: number;
  splashRadiusBonus: number;
}

export interface AuraContribution {
  stat: EffectiveStats extends infer T ? keyof T : never;
  amount: number;
}

function hasAbility(def: BirdDefinition, kind: BirdAbility['kind']): BirdAbility | undefined {
  return def.abilities.find((a) => a.kind === kind);
}

export function computeAurasForBird(
  target: BirdRuntimeState,
  targetDef: BirdDefinition,
  allBirds: BirdRuntimeState[]
): { atkPct: number; atkSpeedPct: number; rangePct: number; critChanceAdd: number; critDamageAdd: number; splashFlat: number } {
  const acc = { atkPct: 0, atkSpeedPct: 0, rangePct: 0, critChanceAdd: 0, critDamageAdd: 0, splashFlat: 0 };
  for (const source of allBirds) {
    if (source.instanceId === target.instanceId) continue;
    const sourceDef = BIRD_REGISTRY[source.defId];
    if (!sourceDef) continue;
    for (const ability of sourceDef.abilities) {
      if (ability.kind !== 'auraBuff') continue;
      if (distance(source.position, target.position) > ability.radius) continue;
      const amount = ability.amountByTag?.[targetDef.attackType] ?? ability.amount;
      switch (ability.stat) {
        case 'atk':
          acc.atkPct += amount;
          break;
        case 'atkSpeed':
          acc.atkSpeedPct += amount;
          break;
        case 'range':
          acc.rangePct += amount;
          break;
        case 'critChance':
          acc.critChanceAdd += amount;
          break;
        case 'critDamage':
          acc.critDamageAdd += amount;
          break;
        case 'splashRadius':
          acc.splashFlat += amount;
          break;
      }
    }
  }
  return acc;
}

export function computeEffectiveStats(
  def: BirdDefinition,
  bird: BirdRuntimeState,
  allBirds: BirdRuntimeState[]
): EffectiveStats {
  const levelStats = def.levels[Math.min(bird.level, def.levels.length) - 1] ?? def.levels[0];
  let atk = levelStats.atk;
  let atkSpeedPerSec = levelStats.atkSpeedPerSec;
  let range = levelStats.range;
  let critChance = 0.05;
  let critDamage = 1.5;

  const buff = bird.buff;
  if (buff) {
    if (buff.stat === 'atk') atk *= 1 + buff.amountPct;
    if (buff.stat === 'atkSpeed') atkSpeedPerSec *= 1 + buff.amountPct;
    if (buff.stat === 'range') range *= 1 + buff.amountPct;
  }

  // Charged Bird style self-stacking buffs, stored generically in customState.
  const chargeAtkBonus = bird.customState['chargeAtkBonusPct'] ?? 0;
  const chargeSpeedBonus = bird.customState['chargeAtkSpeedBonusPct'] ?? 0;
  atk *= 1 + chargeAtkBonus;
  atkSpeedPerSec *= 1 + chargeSpeedBonus;

  const auras = computeAurasForBird(bird, def, allBirds);
  atk *= 1 + auras.atkPct;
  atkSpeedPerSec *= 1 + auras.atkSpeedPct;
  range *= 1 + auras.rangePct;
  critChance += auras.critChanceAdd;
  critDamage += auras.critDamageAdd;

  return { atk, atkSpeedPerSec, range, critChance, critDamage, splashRadiusBonus: auras.splashFlat };
}

export function rollDamage(rng: RNG, spec: DamageSpec, atk: number): number {
  const base = randRange(rng, spec.min, spec.max);
  const scaling = spec.scalingPctOfAtk ? atk * spec.scalingPctOfAtk : 0;
  return base + scaling;
}

/**
 * Bird ability data (`ability.base`, `stackDamage`, `damagePerTick`, ...) is authored as a flat
 * min/max range at level 1. Without this, leveling up only moved the `atk` stat (used for aura/
 * buff math) while the actual damage roll stayed frozen at its level-1 range — upgrades would
 * cost coins and visibly do nothing. Scaling the flat range by (current atk / level-1 base atk)
 * makes every damage-dealing ability grow with level, using the same ratio the UI preview uses
 * so the upgrade panel's displayed numbers match what combat actually rolls.
 */
export function scaledDamageSpec(spec: DamageSpec, currentAtk: number, baseAtk: number): DamageSpec {
  const ratio = baseAtk > 0 ? currentAtk / baseAtk : 1;
  return { min: spec.min * ratio, max: spec.max * ratio, scalingPctOfAtk: spec.scalingPctOfAtk };
}

function applyCrit(dmg: number, stats: EffectiveStats, guaranteed: boolean, rng: RNG): number {
  if (guaranteed || chance(rng, stats.critChance)) return dmg * stats.critDamage;
  return dmg;
}

/** Design doc 11 회피형: a direct hit can whiff entirely unless the attacker has trueStrike. */
function monsterEvades(target: MonsterInstance, trueStrike: boolean, rng: RNG): boolean {
  if (trueStrike) return false;
  const evasionChance = MONSTER_REGISTRY[target.defId]?.evasionChance ?? 0;
  return evasionChance > 0 && chance(rng, evasionChance);
}

export interface DispatchContext {
  run: RunState;
  path: PrecomputedPath;
  rng: RNG;
  now: number;
  dt: number;
  def: BirdDefinition;
  bird: BirdRuntimeState;
  stats: EffectiveStats;
  primary?: MonsterInstance;
  applyDamage: (monster: MonsterInstance, amount: number) => void;
  addCoins: (amount: number) => void;
  addFeatherReward: (amount: number) => void;
}

function selectorCtx(ctx: DispatchContext) {
  return {
    monsters: ctx.run.monsters,
    path: ctx.path,
    origin: ctx.bird.position,
    primary: ctx.primary,
    birds: ctx.run.birds,
    selfBird: ctx.bird,
    nowSec: ctx.now,
  };
}

const HANDLERS: Record<string, (ability: BirdAbility, ctx: DispatchContext) => void> = {
  damage(ability, ctx) {
    if (ability.kind !== 'damage') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    const guaranteed = !!hasAbility(ctx.def, 'guaranteedCrit');
    const trueStrike = !!hasAbility(ctx.def, 'trueStrike');
    const spec = scaledDamageSpec(ability.base, ctx.stats.atk, ctx.def.levels[0].atk);
    for (const t of targets) {
      if (monsterEvades(t, trueStrike, ctx.rng)) continue;
      const dmg = applyCrit(rollDamage(ctx.rng, spec, ctx.stats.atk), ctx.stats, guaranteed, ctx.rng);
      ctx.applyDamage(t, dmg);
    }
  },
  dot(ability, ctx) {
    if (ability.kind !== 'dot') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    const scaled = scaledDamageSpec(ability.damagePerTick, ctx.stats.atk, ctx.def.levels[0].atk);
    for (const t of targets) {
      const status: StatusEffectInstance = {
        id: ability.id,
        kind: 'dot',
        remainingSec: ability.durationSec,
        stacks: ability.stackable ? 1 : undefined,
        tickIntervalSec: ability.tickIntervalSec,
        tickAccumSec: 0,
        damagePerTick: { min: scaled.min, max: scaled.max },
      };
      addStatus(t, status);
    }
  },
  slow(ability, ctx) {
    if (ability.kind !== 'slow') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    for (const t of targets) {
      addStatus(t, { id: ability.id, kind: 'slow', remainingSec: ability.durationSec, amountPct: ability.amountPct });
    }
  },
  stunOrRoot(ability, ctx) {
    if (ability.kind !== 'stunOrRoot') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    for (const t of targets) {
      addStatus(t, { id: ability.id, kind: ability.mode, remainingSec: ability.durationSec });
    }
  },
  pierceLine(ability, ctx) {
    if (ability.kind !== 'pierceLine') return;
    const targets = resolveTargetSelector({ mode: 'lineThrough', maxTargets: ability.maxTargets }, selectorCtx(ctx));
    const guaranteed = !!hasAbility(ctx.def, 'guaranteedCrit');
    const trueStrike = !!hasAbility(ctx.def, 'trueStrike');
    const falloff = ability.damageFalloffPct ?? 0;
    targets.forEach((t, i) => {
      if (monsterEvades(t, trueStrike, ctx.rng)) return;
      const base: DamageSpec = { min: ctx.stats.atk * 0.8, max: ctx.stats.atk * 1.2 };
      const raw = rollDamage(ctx.rng, base, ctx.stats.atk) * Math.pow(1 - falloff, i);
      ctx.applyDamage(t, applyCrit(raw, ctx.stats, guaranteed, ctx.rng));
    });
  },
  poisonStack(ability, ctx) {
    if (ability.kind !== 'poisonStack') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    const stackSpec = scaledDamageSpec(ability.stackDamage, ctx.stats.atk, ctx.def.levels[0].atk);
    const burstSpec = scaledDamageSpec(ability.burstOnMax, ctx.stats.atk, ctx.def.levels[0].atk);
    for (const t of targets) {
      const existing = t.statuses.find((s) => s.id === ability.id && s.kind === 'poisonStack');
      const nextStacks = Math.min((existing?.stacks ?? 0) + 1, ability.maxStacks);
      if (existing) existing.stacks = nextStacks;
      else t.statuses.push({ id: ability.id, kind: 'poisonStack', remainingSec: 9999, stacks: nextStacks });
      const dmg = rollDamage(ctx.rng, stackSpec, ctx.stats.atk);
      ctx.applyDamage(t, dmg);
      if (nextStacks >= ability.maxStacks) {
        ctx.applyDamage(t, rollDamage(ctx.rng, burstSpec, ctx.stats.atk));
        t.statuses = t.statuses.filter((s) => !(s.id === ability.id && s.kind === 'poisonStack'));
      }
    }
  },
  executeBelowHpPct(ability, ctx) {
    if (ability.kind !== 'executeBelowHpPct') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    for (const t of targets) {
      if (t.currentHp / t.maxHp <= ability.thresholdPct) {
        ctx.applyDamage(t, t.currentHp);
      } else {
        const dmg = applyCrit(
          rollDamage(ctx.rng, { min: ctx.stats.atk * 1.5, max: ctx.stats.atk * 2 }, ctx.stats.atk),
          ctx.stats,
          !!hasAbility(ctx.def, 'guaranteedCrit'),
          ctx.rng
        );
        ctx.applyDamage(t, dmg);
      }
    }
  },
  armorShredStack(ability, ctx) {
    if (ability.kind !== 'armorShredStack') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    for (const t of targets) {
      const existing = t.statuses.find((s) => s.id === ability.id && s.kind === 'armorShred');
      const stacks = Math.min((existing?.stacks ?? 0) + 1, ability.maxStacks);
      if (existing) {
        existing.stacks = stacks;
        existing.remainingSec = ability.durationSec;
        existing.amountPct = ability.amountPctPerStack;
      } else {
        t.statuses.push({
          id: ability.id,
          kind: 'armorShred',
          remainingSec: ability.durationSec,
          amountPct: ability.amountPctPerStack,
          stacks,
        });
      }
    }
  },
  summonTempAlly(ability, ctx) {
    if (ability.kind !== 'summonTempAlly') return;
    for (let i = 0; i < ability.count; i++) {
      ctx.run.birds.push({
        instanceId: nextId('chick'),
        defId: ability.allyId,
        level: 1,
        slotId: `summon_${ctx.bird.instanceId}_${i}`,
        position: { ...ctx.bird.position },
        attackCooldownSec: 0,
        cooldowns: {},
        stacks: {},
        customState: { despawnAt: ctx.now + ability.durationSec },
        attackCount: 0,
      });
    }
  },
  auraBuff() {
    // Passive; applied continuously via computeAurasForBird, no discrete trigger action needed.
  },
  coinGenPerTick(ability, ctx) {
    if (ability.kind !== 'coinGenPerTick') return;
    const amount = ability.maxAmount ? randRange(ctx.rng, ability.amount, ability.maxAmount) : ability.amount;
    ctx.addCoins(Math.round(amount));
  },
  featherDropChance(ability, ctx) {
    if (ability.kind !== 'featherDropChance') return;
    if (chance(ctx.rng, ability.dropChance)) ctx.addFeatherReward(ability.amount);
  },
  curseDamageAmp(ability, ctx) {
    if (ability.kind !== 'curseDamageAmp') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    for (const t of targets) {
      addStatus(t, { id: ability.id, kind: 'curse', remainingSec: ability.durationSec, amountPct: ability.amplifyPct });
    }
  },
  mindControlHijack(ability, ctx) {
    if (ability.kind !== 'mindControlHijack') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    for (const t of targets) {
      t.controlledUntil = ctx.now + ability.durationSec;
      t.controlledBy = ctx.bird.instanceId;
      // Design doc 9-6: "조종 중인 적은 공격력이 강화된 상태로 싸운다" — while hijacked, the
      // monster periodically damages another monster (see combatState.ts tick loop) using this
      // boosted amount; "해제 후 잠시 약화" is applied as an incoming-damage debuff when control
      // lapses (see combatState.ts's controlled-expiry check).
      t.controlledDamage = ctx.stats.atk * (1 + ability.controlledAtkBonusPct);
      t.controlledTickAccumSec = 0;
      t.weakenAfterAmp = ability.weakenAfterAmp;
      t.weakenAfterDurationSec = ability.weakenAfterDurationSec;
    }
  },
  onDeathExplode() {
    // Handled centrally when a bird instance is removed (not reachable in v1: birds have no HP/death).
  },
  placeTempStructure(ability, ctx) {
    if (ability.kind !== 'placeTempStructure') return;
    ctx.run.tempStructures.push({
      id: nextId('structure'),
      structureId: ability.structureId,
      position: { ...ctx.bird.position },
      remainingSec: ability.durationSec,
      damage: ability.damage ? scaledDamageSpec(ability.damage, ctx.stats.atk, ctx.def.levels[0].atk) : undefined,
      radius: ctx.stats.range,
      tickIntervalSec: 0.5,
      tickAccumSec: 0,
    });
  },
  healNearbyAllies(ability, ctx) {
    if (ability.kind !== 'healNearbyAllies') return;
    const allies = alliesInRadius(ctx.run.birds, ctx.bird.position, ability.radius, ctx.bird.instanceId);
    for (const ally of allies) {
      ally.customState['healAccum'] = (ally.customState['healAccum'] ?? 0) + ability.amount;
    }
  },
  infectionSpread(ability, ctx) {
    if (ability.kind !== 'infectionSpread') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    const stackSpec = scaledDamageSpec(ability.stackDamage, ctx.stats.atk, ctx.def.levels[0].atk);
    const burstSpec = ability.burstDamage ? scaledDamageSpec(ability.burstDamage, ctx.stats.atk, ctx.def.levels[0].atk) : undefined;
    for (const t of targets) {
      const existing = t.statuses.find((s) => s.id === ability.id && s.kind === 'infection');
      const stacks = Math.min((existing?.stacks ?? 0) + 1, ability.maxStacks);
      addStatus(t, {
        id: ability.id,
        kind: 'infection',
        remainingSec: 20,
        stacks,
        maxStacks: ability.maxStacks,
        spreadRadius: ability.spreadRadius,
        onMaxStack: ability.onMaxStack,
        burstDamage: burstSpec,
      });
      const dmg = rollDamage(ctx.rng, stackSpec, ctx.stats.atk);
      ctx.applyDamage(t, dmg);
    }
  },
  chargeStackUltimate(ability, ctx) {
    if (ability.kind !== 'chargeStackUltimate') return;
    const stacks = Math.min((ctx.bird.stacks['charge'] ?? 0) + ability.stacksPerAttack, ability.maxStacks);
    ctx.bird.stacks['charge'] = stacks;
    ctx.bird.customState['chargeAtkBonusPct'] =
      (ctx.bird.customState['chargeAtkBonusPct'] ?? 0) + (ability.selfBuffPerStack.atk ?? 0);
    ctx.bird.customState['chargeAtkSpeedBonusPct'] =
      (ctx.bird.customState['chargeAtkSpeedBonusPct'] ?? 0) + (ability.selfBuffPerStack.atkSpeed ?? 0);

    const maxed = stacks >= ability.maxStacks;
    const paralyzeChance = maxed && ability.capstone.paralyzeGuaranteed ? 1 : ability.paralyzeChance ?? 0.15;
    if (ctx.primary && chance(ctx.rng, paralyzeChance)) {
      addStatus(ctx.primary, { id: `${ability.id}_paralyze`, kind: 'paralyze', remainingSec: ability.paralyzeDurationSec ?? 1 });
    }

    if (ctx.bird.attackCount > 0 && ctx.bird.attackCount % ability.everyNthAttackBurst === 0) {
      const targetCount = maxed ? ability.capstone.targetsPerAttack : 1;
      const targets = livingTargetableMonsters(ctx.run.monsters, ctx.now).slice(0, Math.max(targetCount, 1));
      for (const t of targets) {
        const dmg = t.currentHp * ability.burstDamagePctOfCurrentHp;
        ctx.applyDamage(t, dmg);
      }
    }
  },
  captureMultiExecute(ability, ctx) {
    if (ability.kind !== 'captureMultiExecute') return;
    const targets = livingTargetableMonsters(ctx.run.monsters, ctx.now)
      .sort((a, b) => a.currentHp - b.currentHp)
      .slice(0, ability.maxTargets);
    for (const t of targets) ctx.applyDamage(t, t.currentHp);
    ctx.bird.customState['digestUntil'] = ctx.now + ability.digestCooldownSec;
  },
  hazardZoneDot(ability, ctx) {
    if (ability.kind !== 'hazardZoneDot') return;
    ctx.run.hazardZones.push({
      id: nextId('hazard'),
      position: { ...ctx.bird.position },
      radius: ability.radius,
      remainingSec: ability.durationSec,
      damagePerTick: scaledDamageSpec(ability.damagePerTick, ctx.stats.atk, ctx.def.levels[0].atk),
      tickIntervalSec: ability.tickIntervalSec,
      tickAccumSec: 0,
    });
  },
  globalPathBurn(ability, ctx) {
    if (ability.kind !== 'globalPathBurn') return;
    const spec = scaledDamageSpec(ability.damagePerTick, ctx.stats.atk, ctx.def.levels[0].atk);
    for (const m of livingTargetableMonsters(ctx.run.monsters, ctx.now)) {
      ctx.applyDamage(m, rollDamage(ctx.rng, spec, ctx.stats.atk));
    }
  },
  guaranteedCrit() {},
  trueStrike() {},
  targetingOverride() {},
  damagePercentCurrentHp(ability, ctx) {
    if (ability.kind !== 'damagePercentCurrentHp') return;
    const targets = resolveTargetSelector(ability.target, selectorCtx(ctx));
    for (const t of targets) {
      const dmg = Math.max(ability.minDamage ?? 0, t.currentHp * ability.pct);
      ctx.applyDamage(t, dmg);
    }
  },
  costScaledByDistanceToCastle(ability, ctx) {
    if (ability.kind !== 'costScaledByDistanceToCastle') return;
    if (!ctx.primary) return;
    const bonus = 1 + ability.damageBonusPctPerTile * ctx.primary.pathProgress * 10;
    const dmg = rollDamage(ctx.rng, { min: ctx.stats.atk, max: ctx.stats.atk * 1.3 }, ctx.stats.atk) * bonus;
    ctx.applyDamage(ctx.primary, applyCrit(dmg, ctx.stats, !!hasAbility(ctx.def, 'guaranteedCrit'), ctx.rng));
  },
  randomEffect(ability, ctx) {
    if (ability.kind !== 'randomEffect') return;
    const total = ability.options.reduce((s, o) => s + o.weight, 0);
    let r = ctx.rng() * total;
    for (const opt of ability.options) {
      if (r < opt.weight) {
        dispatchAbility(opt.effect, ctx);
        return;
      }
      r -= opt.weight;
    }
  },
};

export function dispatchAbility(ability: BirdAbility, ctx: DispatchContext) {
  const handler = HANDLERS[ability.kind];
  if (handler) handler(ability, ctx);
}

/** True if this bird's attack requires a resolved target before it can fire (most onAttack abilities). */
function attackNeedsTarget(kind: BirdAbility['kind']): boolean {
  return !['auraBuff', 'coinGenPerTick', 'guaranteedCrit', 'trueStrike', 'targetingOverride'].includes(kind);
}

export function processBirdTick(
  bird: BirdRuntimeState,
  run: RunState,
  path: PrecomputedPath,
  rng: RNG,
  nowSec: number,
  dt: number,
  applyDamage: (m: MonsterInstance, amount: number) => void,
  addCoins: (n: number) => void,
  addFeatherReward: (n: number) => void
) {
  const def = BIRD_REGISTRY[bird.defId];
  if (!def) return;
  const stats = computeEffectiveStats(def, bird, run.birds);

  for (const key of Object.keys(bird.cooldowns)) {
    bird.cooldowns[key] = Math.max(0, bird.cooldowns[key] - dt);
  }

  // periodic-trigger abilities (independent of attack cadence)
  for (const ability of def.abilities) {
    if (ability.trigger !== 'periodic' || !ability.intervalSec) continue;
    const timerKey = `periodic_${ability.id}`;
    bird.cooldowns[timerKey] = (bird.cooldowns[timerKey] ?? ability.intervalSec) - dt;
    if (bird.cooldowns[timerKey] <= 0) {
      bird.cooldowns[timerKey] = ability.intervalSec;
      const primary = resolvePrimaryTarget(
        run.monsters,
        path,
        bird.position,
        stats.range,
        def.abilities.some((a) => a.kind === 'targetingOverride' && a.mode === 'closestToCastle'),
        nowSec,
        def.abilities.some((a) => a.kind === 'trueStrike')
      );
      dispatchAbility(ability, {
        run,
        path,
        rng,
        now: nowSec,
        dt,
        def,
        bird,
        stats,
        primary,
        applyDamage,
        addCoins,
        addFeatherReward,
      });
    }
  }

  const isDigesting = (bird.customState['digestUntil'] ?? 0) > nowSec;
  const isStunned = (bird.stunnedUntil ?? 0) > nowSec;
  if (isDigesting || isStunned) return;

  const attackAbilities = def.abilities.filter((a) => a.trigger === 'onAttack');
  if (attackAbilities.length === 0) return;

  bird.attackCooldownSec -= dt;
  if (bird.attackCooldownSec > 0) return;

  const needsTarget = attackAbilities.some((a) => attackNeedsTarget(a.kind));
  const closestOverride = def.abilities.some((a) => a.kind === 'targetingOverride' && a.mode === 'closestToCastle');
  const bypassStealth = def.abilities.some((a) => a.kind === 'trueStrike');
  const primary = resolvePrimaryTarget(run.monsters, path, bird.position, stats.range, closestOverride, nowSec, bypassStealth);

  if (needsTarget && !primary) {
    bird.attackCooldownSec = 0;
    return;
  }

  const ctx: DispatchContext = {
    run,
    path,
    rng,
    now: nowSec,
    dt,
    def,
    bird,
    stats,
    primary,
    applyDamage,
    addCoins,
    addFeatherReward,
  };

  for (const ability of attackAbilities) {
    if (ability.chance !== undefined && !chance(rng, ability.chance)) continue;
    if (ability.cooldownSec) {
      if ((bird.cooldowns[ability.id] ?? 0) > 0) continue;
      bird.cooldowns[ability.id] = ability.cooldownSec;
    }
    if (def.delivery === 'projectile' && (ability.kind === 'damage' || ability.kind === 'dot') && primary) {
      spawnProjectile(run, bird, def, ability, stats, primary);
    } else {
      dispatchAbility(ability, ctx);
    }
  }

  // onKill abilities (e.g. Miner Bird's feather drop): fire if this attack just killed its primary target.
  if (primary && primary.currentHp <= 0) {
    for (const ability of def.abilities) {
      if (ability.trigger !== 'onKill') continue;
      if (ability.chance !== undefined && !chance(rng, ability.chance)) continue;
      dispatchAbility(ability, ctx);
    }
  }

  bird.attackCount += 1;
  bird.attackCooldownSec += 1 / Math.max(0.01, stats.atkSpeedPerSec);
}
