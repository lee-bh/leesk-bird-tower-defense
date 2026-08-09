import type { RunState } from '../../types/runtime';
import type { BirdDefinition, BirdRuntimeState } from '../../types/bird';
import { GRADE_DEPLOY_COST_COINS, MIN_PATH_CLEARANCE, MIN_BIRD_SPACING } from '../../data/balance';
import { nextId } from '../../utils/id';
import type { Vector2 } from '../../utils/math';
import { distance } from '../../utils/math';
import { scaledDamageSpec } from './abilityEngine';
import type { PrecomputedPath } from './pathing';
import { distanceToPath } from './pathing';

/** Design doc 10-1-2: flat per-grade deploy cost, same regardless of which bird of that grade. */
export function deployCost(def: BirdDefinition): number {
  return GRADE_DEPLOY_COST_COINS[def.grade];
}

/** Cost (coins) to upgrade FROM `currentLevel` to the next; null if already at max level. */
export function upgradeCost(def: BirdDefinition, currentLevel: number): number | null {
  const nextLevelStats = def.levels[currentLevel]; // index = currentLevel (0-based array, 1-based level)
  return nextLevelStats ? nextLevelStats.upgradeCostCoins : null;
}

export function isMaxLevel(def: BirdDefinition, level: number): boolean {
  return level >= def.levels.length;
}

export function canAffordDeploy(run: RunState, def: BirdDefinition): boolean {
  return run.coins >= deployCost(def);
}

export type PlacementRejection = 'path' | 'overlap' | 'cap' | 'cost';

/** Design doc 2-1/추가 고려 요소: free placement anywhere off the path, up to run.maxDeployed birds, no overlap. */
export function canPlaceAt(run: RunState, path: PrecomputedPath, pos: Vector2): PlacementRejection | null {
  if (run.birds.length >= run.maxDeployed) return 'cap';
  if (distanceToPath(path, pos) < MIN_PATH_CLEARANCE) return 'path';
  for (const b of run.birds) {
    if (distance(b.position, pos) < MIN_BIRD_SPACING) return 'overlap';
  }
  return null;
}

export function deployBird(run: RunState, def: BirdDefinition, path: PrecomputedPath, position: Vector2): BirdRuntimeState | null {
  const cost = deployCost(def);
  if (run.coins < cost) return null;
  if (canPlaceAt(run, path, position) !== null) return null;
  run.coins -= cost;
  const bird: BirdRuntimeState = {
    instanceId: nextId('bird'),
    defId: def.id,
    level: 1,
    slotId: nextId('placed'),
    position: { ...position },
    attackCooldownSec: 0,
    cooldowns: {},
    stacks: {},
    customState: {},
    attackCount: 0,
  };
  run.birds.push(bird);
  return bird;
}

export function upgradeBird(run: RunState, def: BirdDefinition, instanceId: string): boolean {
  const bird = run.birds.find((b) => b.instanceId === instanceId);
  if (!bird) return false;
  if (isMaxLevel(def, bird.level)) return false;
  const cost = upgradeCost(def, bird.level);
  if (cost === null || run.coins < cost) return false;
  run.coins -= cost;
  bird.level += 1;
  return true;
}

export interface BirdStatPreview {
  atk: number;
  atkSpeedPerSec: number;
  range: number;
  /** Only set when the bird's primary onAttack ability is a plain 'damage' effect. */
  damageRange?: { min: number; max: number };
}

/** Used both to preview "level N -> N+1" deltas in the upgrade UI and (via the same scaledDamageSpec
 *  ratio the combat engine uses) to match what combat actually rolls at that level. */
export function computeBirdStatsAtLevel(def: BirdDefinition, level: number): BirdStatPreview {
  const clamped = Math.min(Math.max(level, 1), def.levels.length);
  const levelStats = def.levels[clamped - 1];
  const { atk, atkSpeedPerSec, range } = levelStats;

  const primaryDamage = def.abilities.find((a) => a.trigger === 'onAttack' && a.kind === 'damage');
  let damageRange: { min: number; max: number } | undefined;
  if (primaryDamage && primaryDamage.kind === 'damage') {
    const scaled = scaledDamageSpec(primaryDamage.base, atk, def.levels[0].atk);
    damageRange = { min: scaled.min, max: scaled.max };
  }

  return { atk, atkSpeedPerSec, range, damageRange };
}
