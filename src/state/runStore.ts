import type { RunState } from '../types/runtime';
import type { StageDefinition } from '../types/stage';
import { CASTLE_BASE_HP, CASTLE_HP_GROWTH_PER_STAGE, BASE_MAX_DEPLOYED, MAX_DEPLOYED_PER_LEVEL } from '../data/balance';
import { buildWaveRuntime } from '../systems/combat/waveManager';
import { gameStore } from './gameStore';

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
    maxDeployed: BASE_MAX_DEPLOYED,
    customFeatherEarned: 0,
  };
}

export let runState: RunState = createEmptyRunState();

export function computeCastleMaxHp(stageIndex: number): number {
  return Math.round(CASTLE_BASE_HP * Math.pow(CASTLE_HP_GROWTH_PER_STAGE, stageIndex));
}

export function computeMaxDeployed(): number {
  return BASE_MAX_DEPLOYED + gameStore.getState().player.placementSlotBonus * MAX_DEPLOYED_PER_LEVEL;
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
    maxDeployed: computeMaxDeployed(),
  };
}

export function resetRun() {
  runState = createEmptyRunState();
}

export function setSpeedMultiplier(mult: 1 | 2) {
  runState.speedMultiplier = mult;
}
