import type { StageDefinition, WaveDefinition, MonsterSpawn } from '../types/stage';
import { BASE_PLACEMENT_SLOTS, RUN_STARTING_COINS_BASE, RUN_STARTING_COINS_PER_STAGE, WAVE_BONUS_COINS_PER_WAVE_INDEX } from './balance';

/** World-space (logical canvas units, 960x540) path shared by all stages; difficulty scales via HP/wave curves instead. */
export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 540;

const PATH = [
  { x: -30, y: 270 },
  { x: 170, y: 270 },
  { x: 170, y: 90 },
  { x: 400, y: 90 },
  { x: 400, y: 450 },
  { x: 630, y: 450 },
  { x: 630, y: 180 },
  { x: 830, y: 180 },
  { x: 925, y: 180 },
];

const PLACEMENT_SLOTS = [
  { id: 'slot_1', position: { x: 90, y: 190 } },
  { id: 'slot_2', position: { x: 250, y: 190 } },
  { id: 'slot_3', position: { x: 250, y: 360 } },
  { id: 'slot_4', position: { x: 480, y: 190 } },
  { id: 'slot_5', position: { x: 480, y: 360 } },
  { id: 'slot_6', position: { x: 480, y: 500 } },
  { id: 'slot_7', position: { x: 710, y: 360 } },
  { id: 'slot_8', position: { x: 710, y: 260 } },
  { id: 'slot_9', position: { x: 800, y: 90 } },
  { id: 'slot_10', position: { x: 880, y: 100 } },
];

const EARLY_POOL = ['slime', 'rat', 'beetle'];
const MID_POOL = ['bat', 'boar', 'wolf', 'beetle'];
const LATE_POOL = ['golem', 'wraith', 'wolf', 'bat'];

function pickPool(stageIndex: number, waveIndex: number): string[] {
  const difficulty = stageIndex + waveIndex / 10;
  if (difficulty < 1.2) return EARLY_POOL;
  if (difficulty < 3) return MID_POOL;
  return LATE_POOL;
}

function buildWave(stageIndex: number, waveIndex: number, waveCount: number): WaveDefinition {
  const isFinalWave = waveIndex === waveCount - 1;
  const pool = pickPool(stageIndex, waveIndex);
  const spawns: MonsterSpawn[] = [];
  const groupCount = 2 + Math.min(2, Math.floor(waveIndex / 3));
  let delay = 0;
  for (let g = 0; g < groupCount; g++) {
    const defId = pool[(waveIndex + g) % pool.length];
    const count = 4 + waveIndex;
    spawns.push({ defId, count, intervalSec: 0.6, delaySec: delay });
    delay += 1.2;
  }
  if (isFinalWave) {
    const bossId = stageIndex % 2 === 0 ? 'ogre_boss' : 'dragon_boss';
    spawns.push({ defId: bossId, count: 1, intervalSec: 1, delaySec: delay + 1 });
  }
  return { index: waveIndex, spawns, bonusCoins: WAVE_BONUS_COINS_PER_WAVE_INDEX * (waveIndex + 1) };
}

function buildStage(stageIndex: number, name: string, waveCount: number): StageDefinition {
  const waves: WaveDefinition[] = [];
  for (let w = 0; w < waveCount; w++) waves.push(buildWave(stageIndex, w, waveCount));
  return {
    id: `stage_${stageIndex + 1}`,
    name,
    index: stageIndex,
    path: PATH,
    placementSlots: PLACEMENT_SLOTS,
    baseSlotUnlockCount: BASE_PLACEMENT_SLOTS,
    waves,
    startingCoins: RUN_STARTING_COINS_BASE + stageIndex * RUN_STARTING_COINS_PER_STAGE,
    rewardFeathers: 80 + stageIndex * 40,
    rewardMaterialId: 'stage_material',
    rewardMaterialAmount: 3 + stageIndex * 2,
  };
}

export const STAGES: StageDefinition[] = [
  buildStage(0, '숲 어귀', 6),
  buildStage(1, '이끼 계곡', 7),
  buildStage(2, '자갈 능선', 8),
  buildStage(3, '얼어붙은 강', 9),
  buildStage(4, '용의 둥지', 10),
];

export const STAGE_REGISTRY: Record<string, StageDefinition> = Object.fromEntries(STAGES.map((s) => [s.id, s]));
