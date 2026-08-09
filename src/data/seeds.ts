import type { CropDefinition } from '../types/farm';
import type { Grade } from '../types/common';

// Growth durations and seed feather costs are not specified in the design doc (5-1-2 only gives
// sell price ranges); kept as reasonable placeholders scaled with grade, tunable in one place.
const GROWTH_SEC: Record<Grade, number> = {
  common: 45,
  uncommon: 90,
  rare: 160,
  epic: 260,
  legendary: 380,
  mythic: 560,
};

const SEED_COST_RATIO = 0.4; // seed cost as a fraction of the crop's min sell price

function seed(
  id: string,
  name: string,
  icon: string,
  grade: Grade,
  minSellPrice: number,
  maxSellPrice: number,
  harvestType: 'single' | 'repeat'
): CropDefinition {
  return {
    id,
    name,
    icon,
    grade,
    minSellPrice,
    maxSellPrice,
    growthDurationSec: GROWTH_SEC[grade],
    seedFeatherCost: Math.max(1, Math.round(minSellPrice * SEED_COST_RATIO)),
    harvestType,
  };
}

export const CROPS: CropDefinition[] = [
  // 일반 (design doc 5-1-1/5-1-2)
  seed('carrot', '당근', '🥕', 'common', 5, 6, 'single'),
  seed('tomato', '토마토', '🍅', 'common', 5, 7, 'repeat'),
  seed('cabbage', '양배추', '🥬', 'common', 7, 9, 'repeat'),
  seed('strawberry', '딸기', '🍓', 'common', 8, 12, 'repeat'),

  // 고급
  seed('tulip', '튤립', '🌷', 'uncommon', 20, 25, 'single'),
  seed('basil', '바질', '🌿', 'uncommon', 22, 28, 'repeat'),
  seed('blueberry', '블루베리', '🫐', 'uncommon', 25, 32, 'repeat'),
  seed('sugarcane', '사탕수수', '🎋', 'uncommon', 28, 36, 'repeat'),
  seed('wheat', '밀', '🌾', 'uncommon', 32, 42, 'repeat'),
  seed('raspberry', '산딸기', '🍇', 'uncommon', 36, 50, 'repeat'),

  // 레어
  seed('pumpkin', '호박', '🎃', 'rare', 80, 95, 'repeat'),
  seed('plum', '자두', '🟣', 'rare', 90, 110, 'repeat'),
  seed('apple', '사과', '🍎', 'rare', 100, 130, 'repeat'),
  seed('pear', '배', '🍐', 'rare', 120, 160, 'repeat'),
  seed('watermelon', '수박', '🍉', 'rare', 140, 200, 'repeat'),

  // 에픽
  seed('orange', '오렌지', '🍊', 'epic', 300, 360, 'repeat'),
  seed('grapefruit', '자몽', '🍊', 'epic', 330, 400, 'repeat'),
  seed('grape', '포도', '🍇', 'epic', 360, 450, 'repeat'),
  seed('mango', '망고', '🥭', 'epic', 420, 550, 'repeat'),
  seed('coconut', '코코넛', '🥥', 'epic', 480, 750, 'repeat'),

  // 전설
  seed('potato', '감자', '🥔', 'legendary', 750, 900, 'repeat'),
  seed('durian', '두리안', '🥭', 'legendary', 900, 1100, 'repeat'),
  seed('cactus', '선인장', '🌵', 'legendary', 1050, 1350, 'repeat'),
  seed('aloe', '알로에', '🪴', 'legendary', 1250, 1875, 'repeat'),

  // 신화
  seed('golden_apple', '황금사과', '🍏', 'mythic', 5000, 6500, 'repeat'),
  seed('dragonfruit', '용과', '🐉', 'mythic', 6000, 8000, 'repeat'),
  seed('cacao', '카카오', '🍫', 'mythic', 7000, 9500, 'repeat'),
  seed('chili', '고추', '🌶️', 'mythic', 8500, 12500, 'repeat'),
];

export const CROP_REGISTRY: Record<string, CropDefinition> = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const CROPS_BY_GRADE: Record<Grade, CropDefinition[]> = {
  common: CROPS.filter((c) => c.grade === 'common'),
  uncommon: CROPS.filter((c) => c.grade === 'uncommon'),
  rare: CROPS.filter((c) => c.grade === 'rare'),
  epic: CROPS.filter((c) => c.grade === 'epic'),
  legendary: CROPS.filter((c) => c.grade === 'legendary'),
  mythic: CROPS.filter((c) => c.grade === 'mythic'),
};
