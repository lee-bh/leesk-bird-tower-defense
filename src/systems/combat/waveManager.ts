import type { RunState, WaveRuntime } from '../../types/runtime';
import type { StageDefinition, WaveDefinition } from '../../types/stage';
import type { MonsterInstance } from '../../types/monster';
import { MONSTER_REGISTRY } from '../../data/monsters';
import { MONSTER_BASE_HP, MONSTER_STAGE_HP_GROWTH, MONSTER_WAVE_HP_GROWTH, MONSTER_BOSS_HP_MULTIPLIER } from '../../data/balance';
import { nextId } from '../../utils/id';

export function computeMonsterHp(stageIndex: number, waveIndex: number, isBoss: boolean, speciesMultiplier: number): number {
  const hp =
    MONSTER_BASE_HP *
    speciesMultiplier *
    Math.pow(MONSTER_STAGE_HP_GROWTH, stageIndex) *
    Math.pow(MONSTER_WAVE_HP_GROWTH, waveIndex);
  return Math.round(isBoss ? hp * MONSTER_BOSS_HP_MULTIPLIER : hp);
}

export function buildWaveRuntime(wave: WaveDefinition, startedAt: number): WaveRuntime {
  const spawnQueueRemaining = wave.spawns.map((s) => ({
    defId: s.defId,
    count: s.count,
    intervalSec: s.intervalSec,
    delaySec: s.delaySec,
    spawnedCount: 0,
    timerSec: s.delaySec,
  }));
  const totalToSpawn = wave.spawns.reduce((sum, s) => sum + s.count, 0);
  return { index: wave.index, def: wave, spawnQueueRemaining, totalToSpawn, spawnedCount: 0, fullyCleared: false, skipped: false, startedAt };
}

export function startStage(stage: StageDefinition, nowSec: number): { wave: WaveRuntime } {
  return { wave: buildWaveRuntime(stage.waves[0], nowSec) };
}

export function updateWaveSpawning(run: RunState, stage: StageDefinition, dt: number, nowSec: number) {
  const wr = run.waveRuntime;
  if (!wr) return;
  for (const entry of wr.spawnQueueRemaining) {
    if (entry.spawnedCount >= entry.count) continue;
    entry.timerSec -= dt;
    if (entry.timerSec <= 0) {
      entry.timerSec = entry.intervalSec;
      entry.spawnedCount += 1;
      wr.spawnedCount += 1;
      const monsterDef = MONSTER_REGISTRY[entry.defId];
      if (!monsterDef) continue;
      const isBoss = !!monsterDef.isBoss;
      const hp = computeMonsterHp(stage.index, wr.index, isBoss, monsterDef.baseHp);
      const instance: MonsterInstance = {
        instanceId: nextId('mob'),
        defId: entry.defId,
        maxHp: hp,
        currentHp: hp,
        pathProgress: 0,
        baseSpeed: monsterDef.speed,
        statuses: [],
        isBoss,
      };
      run.monsters.push(instance);
    }
  }
  void nowSec;
}

export function isWaveSpawningDone(wr: WaveRuntime): boolean {
  return wr.spawnedCount >= wr.totalToSpawn;
}

export function forceSkipWave(run: RunState) {
  const wr = run.waveRuntime;
  if (!wr) return;
  wr.skipped = true;
  advanceToNextWave(run, run.stageDef!, run.elapsedSec);
}

export function advanceToNextWave(run: RunState, stage: StageDefinition, nowSec: number) {
  const wr = run.waveRuntime;
  if (wr && !wr.skipped) {
    run.coins += wr.def.bonusCoins;
    wr.fullyCleared = true;
  }
  const nextIndex = (wr?.index ?? -1) + 1;
  if (nextIndex >= stage.waves.length) {
    run.status = 'won';
    run.waveRuntime = null;
    return;
  }
  run.waveRuntime = buildWaveRuntime(stage.waves[nextIndex], nowSec);
}

/** Called each tick to see if the current wave's monsters are all spawned+dead so we can auto-advance. */
export function checkWaveClear(run: RunState, stage: StageDefinition) {
  const wr = run.waveRuntime;
  if (!wr || wr.skipped) return;
  if (isWaveSpawningDone(wr) && run.monsters.length === 0) {
    advanceToNextWave(run, stage, run.elapsedSec);
  }
}
