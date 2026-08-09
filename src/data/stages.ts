import type { StageDefinition, WaveDefinition, MonsterSpawn } from '../types/stage';
import { RUN_STARTING_COINS_BASE, WAVE_BONUS_COINS_PER_WAVE_INDEX } from './balance';

/** World-space (logical canvas units, 960x540) path for 챕터 1's single 25-wave stage. */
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

function spawn(defId: string, count: number, delaySec = 0, intervalSec = 0.5): MonsterSpawn {
  return { defId, count, intervalSec, delaySec };
}

function wave(index: number, spawns: MonsterSpawn[]): WaveDefinition {
  return { index, spawns, bonusCoins: WAVE_BONUS_COINS_PER_WAVE_INDEX * (index + 1) };
}

/**
 * Design doc 12-5-2: 챕터 1의 25웨이브 구성. 소환형(주술사)과 분열형(분열/분열자 보스)의
 * 하위 개체는 이 표에 직접 나열하지 않는다 — combatState.ts가 살아있는 소환/분열 원본으로부터
 * 자동으로 파생시키기 때문이다 (summon/splitOnDeath 필드, 몬스터 타입 시스템 참고).
 */
const WAVES: WaveDefinition[] = [
  // 1~3: 기본
  wave(0, [spawn('basic', 8)]),
  wave(1, [spawn('basic', 10)]),
  wave(2, [spawn('basic', 12)]),
  // 4~6: 기본 + 빠른
  wave(3, [spawn('basic', 10), spawn('fast', 4, 3)]),
  wave(4, [spawn('basic', 10), spawn('fast', 6, 3)]),
  wave(5, [spawn('basic', 12), spawn('fast', 8, 3)]),
  // 7~9: 기본 + 빠른 + 무거운
  wave(6, [spawn('basic', 10), spawn('fast', 6, 3), spawn('heavy', 3, 6)]),
  wave(7, [spawn('basic', 10), spawn('fast', 6, 3), spawn('heavy', 4, 6)]),
  wave(8, [spawn('basic', 12), spawn('fast', 8, 3), spawn('heavy', 5, 7)]),
  // 10: 일반 보스 (+ 기본 다수)
  wave(9, [spawn('basic', 16), spawn('normal_boss', 1, 8)]),
  // 11~13: 무거운 + 특이한
  wave(10, [spawn('basic', 6), spawn('heavy', 6), spawn('odd', 4, 5)]),
  wave(11, [spawn('basic', 6), spawn('heavy', 7), spawn('odd', 5, 5)]),
  wave(12, [spawn('fast', 6), spawn('heavy', 8), spawn('odd', 6, 5)]),
  // 14: 특이한 보스 (+ 특이한 다수)
  wave(13, [spawn('odd', 10), spawn('odd_boss', 1, 10)]),
  // 15~16: 주술사 (해골/빠른 해골은 소환됨)
  wave(14, [spawn('basic', 8), spawn('shaman', 1, 4)]),
  wave(15, [spawn('fast', 8), spawn('shaman', 2, 4)]),
  // 17: 신속 보스 (+ 신속 다수)
  wave(16, [spawn('swift', 10), spawn('swift_boss', 1, 10)]),
  // 18~19: 분열 + 신속
  wave(17, [spawn('splitter', 4), spawn('swift', 6, 4)]),
  wave(18, [spawn('splitter', 6), spawn('swift', 8, 4)]),
  // 20: 분열자 보스 (+ 분열 다수)
  wave(19, [spawn('splitter', 8), spawn('splitter_boss', 1, 10)]),
  // 21~24: 주술사 + 분열 + 신속 혼합 물량 (후반 강화, 이전 유형도 계속 섞임)
  wave(20, [spawn('basic', 8), spawn('fast', 8, 2), spawn('shaman', 1, 5), spawn('splitter', 4, 8)]),
  wave(21, [spawn('heavy', 6), spawn('swift', 8, 2), spawn('shaman', 2, 5), spawn('splitter', 5, 8)]),
  wave(22, [spawn('odd', 8), spawn('swift', 10, 2), spawn('shaman', 2, 5), spawn('splitter', 6, 8)]),
  wave(23, [spawn('fast', 10), spawn('swift', 10, 2), spawn('shaman', 2, 5), spawn('splitter', 8, 8)]),
  // 25: 큐빅 (최종 보스)
  wave(24, [spawn('cubic', 1)]),
];

function buildChapter1(): StageDefinition {
  return {
    id: 'chapter_1',
    name: '챕터 1',
    index: 0,
    path: PATH,
    waves: WAVES,
    startingCoins: RUN_STARTING_COINS_BASE,
    rewardFeathers: 500,
    rewardMaterialId: 'stage_material',
    rewardMaterialAmount: 10,
  };
}

export const STAGES: StageDefinition[] = [buildChapter1()];

export const STAGE_REGISTRY: Record<string, StageDefinition> = Object.fromEntries(STAGES.map((s) => [s.id, s]));
