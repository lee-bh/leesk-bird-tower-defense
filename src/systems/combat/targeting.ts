import type { Vector2 } from '../../utils/math';
import { distance } from '../../utils/math';
import type { MonsterInstance } from '../../types/monster';
import type { TargetSelector } from '../../types/effect';
import type { PrecomputedPath } from './pathing';
import { pointAtProgress } from './pathing';
import type { BirdRuntimeState } from '../../types/bird';
import { MONSTER_REGISTRY } from '../../data/monsters';

export function getMonsterPosition(path: PrecomputedPath, monster: MonsterInstance): Vector2 {
  return pointAtProgress(path, monster.pathProgress);
}

/**
 * `nowSec` must be the battle-sim clock (RunState.elapsedSec), NOT wall-clock Date.now() — monster
 * `controlledUntil` is stamped from the same sim clock (see abilityEngine's mindControlHijack
 * handler), so comparing against Date.now() would silently never expire/never-trigger.
 */
export function isControlled(monster: MonsterInstance, nowSec: number): boolean {
  return !!monster.controlledUntil && monster.controlledUntil > nowSec;
}

export function livingTargetableMonsters(monsters: MonsterInstance[], nowSec: number): MonsterInstance[] {
  return monsters.filter((m) => m.currentHp > 0 && !isControlled(m, nowSec));
}

export function monstersInRange(
  monsters: MonsterInstance[],
  path: PrecomputedPath,
  origin: Vector2,
  range: number,
  nowSec: number
): MonsterInstance[] {
  return livingTargetableMonsters(monsters, nowSec).filter((m) => distance(getMonsterPosition(path, m), origin) <= range);
}

/**
 * Default primary-target resolution: nearest enemy (by physical distance) within range.
 * `targetingOverride: closestToCastle` (Assassin Bird) instead prefers furthest-along-path within range.
 * Design doc 11 은신형: stealthed monsters can't be acquired as a primary target at all unless the
 * attacking bird has trueStrike (정확한 새/암살자 새).
 */
export function resolvePrimaryTarget(
  monsters: MonsterInstance[],
  path: PrecomputedPath,
  origin: Vector2,
  range: number,
  closestToCastleOverride: boolean,
  nowSec: number,
  bypassStealth = false
): MonsterInstance | undefined {
  const inRange = monstersInRange(monsters, path, origin, range, nowSec).filter(
    (m) => bypassStealth || !MONSTER_REGISTRY[m.defId]?.stealthed
  );
  if (inRange.length === 0) return undefined;
  if (closestToCastleOverride) {
    return inRange.reduce((best, m) => (m.pathProgress > best.pathProgress ? m : best));
  }
  return inRange.reduce((best, m) =>
    distance(getMonsterPosition(path, m), origin) < distance(getMonsterPosition(path, best), origin) ? m : best
  );
}

export interface TargetSelectorCtx {
  monsters: MonsterInstance[];
  path: PrecomputedPath;
  origin: Vector2;
  primary?: MonsterInstance;
  birds: BirdRuntimeState[];
  selfBird: BirdRuntimeState;
  nowSec: number;
}

export function resolveTargetSelector(selector: TargetSelector, ctx: TargetSelectorCtx): MonsterInstance[] {
  const living = livingTargetableMonsters(ctx.monsters, ctx.nowSec);
  switch (selector.mode) {
    case 'primary':
      return ctx.primary ? [ctx.primary] : [];
    case 'aoeRadius': {
      const center = ctx.primary ? getMonsterPosition(ctx.path, ctx.primary) : ctx.origin;
      return living.filter((m) => distance(getMonsterPosition(ctx.path, m), center) <= selector.radius);
    }
    case 'lineThrough': {
      // Approximate a line as: all targets within a corridor around the origin->primary ray, sorted by distance.
      const sorted = [...monstersInRange(ctx.monsters, ctx.path, ctx.origin, Number.MAX_SAFE_INTEGER, ctx.nowSec)].sort(
        (a, b) => distance(getMonsterPosition(ctx.path, a), ctx.origin) - distance(getMonsterPosition(ctx.path, b), ctx.origin)
      );
      return sorted.slice(0, selector.maxTargets);
    }
    case 'nearestToCastle': {
      const sorted = [...living].sort((a, b) => b.pathProgress - a.pathProgress);
      return sorted.slice(0, selector.count ?? 1);
    }
    case 'allOnPath':
      return living;
    case 'allOnScreen':
      return living;
    case 'lowestHpPercent': {
      const sorted = [...living].sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp);
      return sorted.slice(0, selector.count ?? 1);
    }
    case 'alliesInRadius':
      return [];
    case 'randomEnemyInRange': {
      const inRange = monstersInRange(ctx.monsters, ctx.path, ctx.origin, Number.MAX_SAFE_INTEGER, ctx.nowSec);
      const shuffled = [...inRange].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, selector.count);
    }
    default:
      return [];
  }
}

export function alliesInRadius(
  birds: BirdRuntimeState[],
  origin: Vector2,
  radius: number,
  excludeSelfId?: string
): BirdRuntimeState[] {
  return birds.filter((b) => b.instanceId !== excludeSelfId && distance(b.position, origin) <= radius);
}
