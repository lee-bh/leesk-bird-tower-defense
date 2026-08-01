import type { RunState } from '../types/runtime';
import type { StageDefinition } from '../types/stage';
import { CASTLE_BASE_HP, CASTLE_HP_GROWTH_PER_STAGE } from '../data/balance';
import { buildWaveRuntime } from '../systems/combat/waveManager';

function createEmptyRunState(): RunState {
  return {
    status: 'idle',
    stageDef: null,
    waveRuntime: null,
    monsters: [],
    projectiles: [],
    birds: [],
    castle: { hp: 0, maxHp: 0 },
    coins: 0,
    elapsedSec: 0,
    tempStructures: [],
    hazardZones: [],
    events: [],
    speedMultiplier: 1,
    stars: 0,
    customFeatherEarned: 0,
  };
}

export let runState: RunState = createEmptyRunState();

export function computeCastleMaxHp(stageIndex: number): number {
  return Math.round(CASTLE_BASE_HP * Math.pow(CASTLE_HP_GROWTH_PER_STAGE, stageIndex));
}

export function startBattle(stage: StageDefinition) {
  const maxHp = computeCastleMaxHp(stage.index);
  runState = {
    ...createEmptyRunState(),
    status: 'battling',
    stageDef: stage,
    waveRuntime: buildWaveRuntime(stage.waves[0], 0),
    castle: { hp: maxHp, maxHp },
    coins: stage.startingCoins,
  };
}

export function resetRun() {
  runState = createEmptyRunState();
}

export function setSpeedMultiplier(mult: 1 | 2) {
  runState.speedMultiplier = mult;
}
