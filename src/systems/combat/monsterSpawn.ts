import type { RunState } from '../../types/runtime';
import type { MonsterInstance } from '../../types/monster';
import { MONSTER_REGISTRY } from '../../data/monsters';
import { nextId } from '../../utils/id';

function makeInstance(defId: string, hp: number, pathProgress: number): MonsterInstance | null {
  const def = MONSTER_REGISTRY[defId];
  if (!def) return null;
  return {
    instanceId: nextId('mob'),
    defId,
    maxHp: Math.max(1, Math.round(hp)),
    currentHp: Math.max(1, Math.round(hp)),
    pathProgress,
    baseSpeed: def.speed,
    statuses: [],
    isBoss: def.isBoss,
  };
}

/** Design doc 12-5-1 주술사: periodic adds spawned by a living summoner monster, at its own position. */
export function spawnMonsters(run: RunState, childDefId: string, count: number, atProgress: number) {
  const childDef = MONSTER_REGISTRY[childDefId];
  if (!childDef) return;
  for (let i = 0; i < count; i++) {
    const instance = makeInstance(childDefId, childDef.baseHp, atProgress);
    if (instance) run.monsters.push(instance);
  }
}

/** Design doc 12-5-1 분열/분열자 보스: children inherit a fraction of the PARENT's max HP, not a
 * freshly-scaled curve — a hpFraction of 0.5 on a 2000-HP parent gives two 1000-HP children. */
export function spawnSplitChildren(run: RunState, parent: MonsterInstance, childDefId: string, count: number, hpFraction: number) {
  const hp = parent.maxHp * hpFraction;
  for (let i = 0; i < count; i++) {
    const instance = makeInstance(childDefId, hp, parent.pathProgress);
    if (instance) run.monsters.push(instance);
  }
}
