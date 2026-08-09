import type { RunState } from '../../types/runtime';
import type { MonsterInstance, MonsterDefinition } from '../../types/monster';
import type { PrecomputedPath } from './pathing';
import { spawnMonsters } from './monsterSpawn';
import type { RNG } from '../../utils/rng';
import { pickUniform } from '../../utils/rng';

const SUMMON_INTERVAL_SEC = 15;
const EXPLODE_INTERVAL_SEC = 12;
const EXPLODE_STUN_SEC = 5;
const REGEN_THRESHOLD_PCT = 0.7;
const REGEN_AMOUNT = 1000;
const ENRAGE_THRESHOLD_HP = 5000;
const ENRAGE_STUN_SEC = 3;
const SUMMON_POOL = ['splitter_boss', 'swift_boss', 'odd_boss'];

/**
 * Design doc 12-5-3: 챕터 1 최종 보스 "큐빅"의 네 가지 패턴.
 * - 소환: 15초마다 분열자/신속/특이한 보스 중 3마리 무작위 소환
 * - 큐빅 폭발: 12초마다 무작위 타워 하나를 5초간 기절
 * - 큐빅 리젠: 체력이 70% 이하로 처음 떨어졌을 때 1회, 체력 1000 회복
 * - 큐빅 각성: 체력이 5000 이하로 처음 떨어졌을 때 1회, 이동속도 2배 + 모든 타워 3초 기절 + 특이한 보스 1마리 추가 소환
 */
export function tickCubicBoss(
  run: RunState,
  boss: MonsterInstance,
  def: MonsterDefinition,
  path: PrecomputedPath,
  dt: number,
  rng: RNG,
  applyDamage: (m: MonsterInstance, amount: number) => void
) {
  void path;
  void applyDamage;
  boss.bossState = boss.bossState ?? {};
  const state = boss.bossState;

  state.summonCd = (state.summonCd ?? SUMMON_INTERVAL_SEC) - dt;
  if (state.summonCd <= 0) {
    state.summonCd = SUMMON_INTERVAL_SEC;
    for (let i = 0; i < 3; i++) {
      spawnMonsters(run, pickUniform(rng, SUMMON_POOL), 1, boss.pathProgress);
    }
  }

  state.explodeCd = (state.explodeCd ?? EXPLODE_INTERVAL_SEC) - dt;
  if (state.explodeCd <= 0 && run.birds.length > 0) {
    state.explodeCd = EXPLODE_INTERVAL_SEC;
    const target = pickUniform(rng, run.birds);
    target.stunnedUntil = run.elapsedSec + EXPLODE_STUN_SEC;
  }

  if (!state.regenUsed && boss.currentHp / boss.maxHp <= REGEN_THRESHOLD_PCT) {
    state.regenUsed = 1;
    boss.currentHp = Math.min(boss.maxHp, boss.currentHp + REGEN_AMOUNT);
  }

  if (!state.enrageUsed && boss.currentHp <= ENRAGE_THRESHOLD_HP) {
    state.enrageUsed = 1;
    boss.baseSpeed = def.speed * 2;
    for (const bird of run.birds) bird.stunnedUntil = run.elapsedSec + ENRAGE_STUN_SEC;
    spawnMonsters(run, 'odd_boss', 1, boss.pathProgress);
  }
}
