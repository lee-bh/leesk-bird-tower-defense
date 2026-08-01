import type { RunState } from '../../types/runtime';
import type { BirdDefinition, BirdRuntimeState } from '../../types/bird';
import { UPGRADE_COST_BASE, UPGRADE_COST_GROWTH, GRADE_DEPLOY_COST_MULTIPLIER } from '../../data/balance';
import { nextId } from '../../utils/id';
import type { Vector2 } from '../../utils/math';

export function deployCost(def: BirdDefinition): number {
  return Math.round(def.baseStats.deployCost * GRADE_DEPLOY_COST_MULTIPLIER[def.grade]);
}

export function upgradeCost(currentLevel: number): number {
  return Math.round(UPGRADE_COST_BASE * Math.pow(UPGRADE_COST_GROWTH, currentLevel - 1));
}

export function canAffordDeploy(run: RunState, def: BirdDefinition): boolean {
  return run.coins >= deployCost(def);
}

export function deployBird(run: RunState, def: BirdDefinition, slotId: string, position: Vector2): BirdRuntimeState | null {
  const cost = deployCost(def);
  if (run.coins < cost) return null;
  if (run.birds.some((b) => b.slotId === slotId)) return null;
  run.coins -= cost;
  const bird: BirdRuntimeState = {
    instanceId: nextId('bird'),
    defId: def.id,
    level: 1,
    slotId,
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

export function upgradeBird(run: RunState, instanceId: string): boolean {
  const bird = run.birds.find((b) => b.instanceId === instanceId);
  if (!bird) return false;
  const cost = upgradeCost(bird.level);
  if (run.coins < cost) return false;
  run.coins -= cost;
  bird.level += 1;
  return true;
}
