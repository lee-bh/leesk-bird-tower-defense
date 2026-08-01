import type { CropDefinition } from '../types/farm';
import type { Grade } from '../types/common';

export const CROPS: CropDefinition[] = [
  { id: 'wheat', name: '밀', icon: '🌾', grade: 'common', baseValue: 4, growthDurationSec: 45, seedFeatherCost: 6 },
  { id: 'corn', name: '옥수수', icon: '🌽', grade: 'common', baseValue: 5, growthDurationSec: 60, seedFeatherCost: 8 },
  { id: 'sunflower', name: '해바라기씨', icon: '🌻', grade: 'uncommon', baseValue: 10, growthDurationSec: 90, seedFeatherCost: 16 },
  { id: 'strawberry', name: '딸기', icon: '🍓', grade: 'uncommon', baseValue: 12, growthDurationSec: 100, seedFeatherCost: 18 },
  { id: 'grape', name: '포도', icon: '🍇', grade: 'rare', baseValue: 24, growthDurationSec: 150, seedFeatherCost: 34 },
  { id: 'watermelon', name: '수박', icon: '🍉', grade: 'rare', baseValue: 28, growthDurationSec: 170, seedFeatherCost: 38 },
  { id: 'mango', name: '망고', icon: '🥭', grade: 'epic', baseValue: 55, growthDurationSec: 240, seedFeatherCost: 70 },
  { id: 'pineapple', name: '파인애플', icon: '🍍', grade: 'epic', baseValue: 62, growthDurationSec: 260, seedFeatherCost: 78 },
  { id: 'dragonfruit', name: '용과', icon: '🐉', grade: 'legendary', baseValue: 120, growthDurationSec: 360, seedFeatherCost: 150 },
  { id: 'golden_potato', name: '황금감자', icon: '🥔', grade: 'legendary', baseValue: 135, growthDurationSec: 380, seedFeatherCost: 165 },
  { id: 'phoenix_fruit', name: '불사조열매', icon: '🔥', grade: 'mythic', baseValue: 260, growthDurationSec: 540, seedFeatherCost: 320 },
  { id: 'stardust_fruit', name: '별사탕열매', icon: '✨', grade: 'mythic', baseValue: 290, growthDurationSec: 560, seedFeatherCost: 350 },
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
