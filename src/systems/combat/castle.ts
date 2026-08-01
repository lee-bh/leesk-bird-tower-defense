import type { RunState } from '../../types/runtime';
import type { MonsterInstance } from '../../types/monster';

/** Design doc 2-2: a leaking monster deals damage to the castle equal to its REMAINING hp, not max hp. */
export function onMonsterReachedEnd(run: RunState, monster: MonsterInstance) {
  run.castle.hp = Math.max(0, run.castle.hp - monster.currentHp);
  run.monsters = run.monsters.filter((m) => m.instanceId !== monster.instanceId);
  if (run.castle.hp <= 0) {
    run.status = 'lost';
  }
}

export function computeStars(castleHp: number, castleMaxHp: number): 0 | 1 | 2 | 3 {
  const pct = castleMaxHp > 0 ? castleHp / castleMaxHp : 0;
  if (castleHp <= 0) return 0;
  if (pct >= 1) return 3;
  if (pct >= 0.5) return 2;
  return 1;
}
