import type { RunState, Projectile } from '../../types/runtime';
import type { BirdDefinition, BirdRuntimeState } from '../../types/bird';
import type { BirdAbility } from '../../types/effect';
import type { MonsterInstance } from '../../types/monster';
import type { PrecomputedPath } from './pathing';
import { getMonsterPosition } from './targeting';
import { distance } from '../../utils/math';
import { nextId } from '../../utils/id';
import { rollDamage, scaledDamageSpec, type EffectiveStats } from './abilityEngine';
import { addStatus } from './statusEffects';
import type { RNG } from '../../utils/rng';
import { chance } from '../../utils/rng';

export function spawnProjectile(
  run: RunState,
  bird: BirdRuntimeState,
  def: BirdDefinition,
  ability: BirdAbility,
  stats: EffectiveStats,
  target: MonsterInstance
) {
  const guaranteedCrit = def.abilities.some((a) => a.kind === 'guaranteedCrit');
  const trueStrike = def.abilities.some((a) => a.kind === 'trueStrike');
  const rawSpec = ability.kind === 'damage' ? ability.base : ability.kind === 'dot' ? ability.damagePerTick : { min: 0, max: 0 };
  const proj: Projectile = {
    id: nextId('proj'),
    sourceInstanceId: bird.instanceId,
    targetInstanceId: target.instanceId,
    position: { ...bird.position },
    speed: def.projectileSpeed ?? 400,
    ability,
    attackSnapshot: {
      atk: stats.atk,
      critChance: stats.critChance,
      critDamage: stats.critDamage,
      guaranteedCrit,
      trueStrike,
      scaledSpec: scaledDamageSpec(rawSpec, stats.atk, def.levels[0].atk),
    },
  };
  run.projectiles.push(proj);
}

export function updateProjectiles(
  run: RunState,
  path: PrecomputedPath,
  dt: number,
  rng: RNG,
  applyDamage: (m: MonsterInstance, amount: number) => void
) {
  const remaining: Projectile[] = [];
  for (const p of run.projectiles) {
    const target = p.targetInstanceId ? run.monsters.find((m) => m.instanceId === p.targetInstanceId) : undefined;
    if (p.targetInstanceId && (!target || target.currentHp <= 0)) {
      continue; // target died mid-flight; projectile whiffs
    }
    const destPoint = target ? getMonsterPosition(path, target) : p.lockedPoint!;
    const d = distance(p.position, destPoint);
    const step = p.speed * dt;
    if (step >= d) {
      if (target) {
        resolveProjectileHit(p, target, rng, applyDamage);
      }
      continue;
    }
    const t = step / d;
    p.position = {
      x: p.position.x + (destPoint.x - p.position.x) * t,
      y: p.position.y + (destPoint.y - p.position.y) * t,
    };
    remaining.push(p);
  }
  run.projectiles = remaining;
}

function resolveProjectileHit(
  p: Projectile,
  target: MonsterInstance,
  rng: RNG,
  applyDamage: (m: MonsterInstance, amount: number) => void
) {
  const snap = p.attackSnapshot;
  if (p.ability.kind === 'damage') {
    let dmg = rollDamage(rng, snap.scaledSpec, snap.atk);
    if (snap.guaranteedCrit || chance(rng, snap.critChance)) dmg *= snap.critDamage;
    applyDamage(target, dmg);
  } else if (p.ability.kind === 'dot') {
    addStatus(target, {
      id: p.ability.id,
      kind: 'dot',
      remainingSec: p.ability.durationSec,
      stacks: p.ability.stackable ? 1 : undefined,
      tickIntervalSec: p.ability.tickIntervalSec,
      tickAccumSec: 0,
      damagePerTick: { min: snap.scaledSpec.min, max: snap.scaledSpec.max },
    });
  }
}
