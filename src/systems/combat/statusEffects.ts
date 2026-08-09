import type { MonsterInstance } from '../../types/monster';
import type { StatusEffectInstance } from '../../types/bird';
import type { RNG } from '../../utils/rng';
import { randRange } from '../../utils/rng';
import { distance } from '../../utils/math';
import type { PrecomputedPath } from './pathing';
import { getMonsterPosition } from './targeting';

export function addStatus(monster: MonsterInstance, status: StatusEffectInstance) {
  if (status.kind === 'dot' || status.kind === 'infection') {
    const existing = monster.statuses.find((s) => s.id === status.id && s.kind === status.kind);
    if (existing) {
      existing.remainingSec = Math.max(existing.remainingSec, status.remainingSec);
      if (status.stacks !== undefined) {
        existing.stacks = Math.min((existing.stacks ?? 0) + (status.stacks ?? 1), status.stacks ?? Infinity);
      }
      return;
    }
  } else {
    // slow/stun/root/curse/armorShred/paralyze: refresh duration, keep strongest amount
    const existing = monster.statuses.find((s) => s.kind === status.kind && s.id === status.id);
    if (existing) {
      existing.remainingSec = Math.max(existing.remainingSec, status.remainingSec);
      if (status.amountPct !== undefined) existing.amountPct = Math.max(existing.amountPct ?? 0, status.amountPct);
      if (status.stacks !== undefined) existing.stacks = Math.min((existing.stacks ?? 0) + 1, 999);
      return;
    }
  }
  monster.statuses.push({ ...status });
}

export function getSpeedMultiplier(monster: MonsterInstance): number {
  let mult = 1;
  let stunned = false;
  for (const s of monster.statuses) {
    if (s.kind === 'slow') mult *= Math.max(0, 1 - (s.amountPct ?? 0));
    if (s.kind === 'stun' || s.kind === 'root' || s.kind === 'paralyze') stunned = true;
  }
  return stunned ? 0 : mult;
}

export function isImmobilized(monster: MonsterInstance): boolean {
  return monster.statuses.some((s) => s.kind === 'stun' || s.kind === 'root' || s.kind === 'paralyze');
}

/** Combined incoming-damage multiplier from curse (damage amp) and armor shred stacks. */
export function getIncomingDamageMultiplier(monster: MonsterInstance): number {
  let mult = 1;
  for (const s of monster.statuses) {
    if (s.kind === 'curse') mult *= 1 + (s.amountPct ?? 0);
    if (s.kind === 'armorShred') mult *= 1 + (s.amountPct ?? 0) * (s.stacks ?? 1);
  }
  return mult;
}

export interface StatusTickResult {
  damageEvents: { monster: MonsterInstance; amount: number }[];
  executions: MonsterInstance[];
  burstAoeCenters: { position: { x: number; y: number }; damage: { min: number; max: number } }[];
}

export function tickStatuses(
  monsters: MonsterInstance[],
  path: PrecomputedPath,
  dt: number,
  rng: RNG
): StatusTickResult {
  const result: StatusTickResult = { damageEvents: [], executions: [], burstAoeCenters: [] };

  for (const m of monsters) {
    if (m.currentHp <= 0) continue;
    const toRemove: StatusEffectInstance[] = [];
    for (const s of m.statuses) {
      s.remainingSec -= dt;
      if (s.kind === 'dot' && s.damagePerTick && s.tickIntervalSec) {
        s.tickAccumSec = (s.tickAccumSec ?? 0) + dt;
        while (s.tickAccumSec >= s.tickIntervalSec) {
          s.tickAccumSec -= s.tickIntervalSec;
          const dmg = randRange(rng, s.damagePerTick.min, s.damagePerTick.max) * Math.max(1, s.stacks ?? 1);
          result.damageEvents.push({ monster: m, amount: dmg });
        }
      }
      if (s.remainingSec <= 0) toRemove.push(s);
    }
    if (toRemove.length) {
      m.statuses = m.statuses.filter((s) => !toRemove.includes(s));
    }
  }

  // Infection spread: infected monsters propagate a stack to nearby uninfected monsters.
  const infected = monsters.filter((m) => m.currentHp > 0 && m.statuses.some((s) => s.kind === 'infection'));
  for (const source of infected) {
    const srcStatus = source.statuses.find((s) => s.kind === 'infection')!;
    const spreadRadius = srcStatus.spreadRadius ?? 0;
    if (!spreadRadius) continue;
    const pos = getMonsterPosition(path, source);
    for (const other of monsters) {
      if (other === source || other.currentHp <= 0) continue;
      if (other.statuses.some((s) => s.kind === 'infection')) continue;
      if (distance(getMonsterPosition(path, other), pos) <= spreadRadius) {
        addStatus(other, { ...srcStatus, stacks: 1, remainingSec: srcStatus.remainingSec });
      }
    }
  }

  // Resolve max-stack infection payoff (execute or AoE burst) then clear the status.
  for (const m of monsters) {
    if (m.currentHp <= 0) continue;
    const infStatus = m.statuses.find((s) => s.kind === 'infection');
    if (infStatus && infStatus.maxStacks !== undefined && (infStatus.stacks ?? 0) >= infStatus.maxStacks) {
      // 'execute' and the AoE burst aren't mutually exclusive — Dove executes AND releases poison
      // gas on the 3rd stack, so both fire whenever their respective conditions are present.
      if (infStatus.onMaxStack === 'execute') {
        result.executions.push(m);
      }
      if (infStatus.burstDamage) {
        result.burstAoeCenters.push({ position: getMonsterPosition(path, m), damage: infStatus.burstDamage });
        if (infStatus.onMaxStack !== 'execute') {
          result.damageEvents.push({
            monster: m,
            amount: randRange(rng, infStatus.burstDamage.min, infStatus.burstDamage.max),
          });
        }
      }
      m.statuses = m.statuses.filter((s) => s !== infStatus);
    }
  }

  return result;
}
