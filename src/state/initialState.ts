import type { SaveGameV1 } from '../types/save';
import { GRADES } from '../types/common';
import { todayKey } from '../utils/time';

export function createInitialState(): SaveGameV1 {
  return {
    version: 1,
    currencies: { feathers: 300, gems: 50 },
    materials: { stage_material: 0 },
    ownedBirds: {
      sparrow: { defId: 'sparrow', count: 1, level: 1 },
      heavy_bird: { defId: 'heavy_bird', count: 1, level: 1 },
      firebird: { defId: 'firebird', count: 1, level: 1 },
      black_bird: { defId: 'black_bird', count: 1, level: 1 },
    },
    pity: Object.fromEntries(GRADES.map((g) => [g, { counter: 0 }])) as SaveGameV1['pity'],
    shop: { slots: [], rolledAt: 0, rerollsUsedToday: 0, rerollDate: todayKey() },
    farm: {
      plots: Array.from({ length: 9 }, (_, i) => ({ id: `plot_${i + 1}` })),
      seedInventory: [],
      cropInventory: [],
      fertilizerInventory: [],
      feedInventory: [],
    },
    stages: { stage_1: { unlocked: true, bestStars: 0 } },
    player: { level: 1, xp: 0, placementSlotBonus: 0 },
    dailies: { completedQuestIds: [], claimedQuestIds: [], progress: {}, resetDate: todayKey() },
    savedAt: Date.now(),
  };
}
