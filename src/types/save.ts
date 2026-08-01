import type { Grade } from './common';
import type { OwnedBird } from './bird';
import type { FarmPlotState, SeedStack, HarvestedCropStack, FertilizerStack, FeedItemStack } from './farm';
import type { ShopState } from './shop';

export interface PityState {
  counter: number;
}

export interface StageProgress {
  unlocked: boolean;
  bestStars: 0 | 1 | 2 | 3;
}

export interface DailyQuestDef {
  id: string;
  name: string;
  description: string;
  rewardFeathers: number;
  trackKey: string;
  targetCount: number;
}

export interface SaveGameV1 {
  version: 1;
  currencies: { feathers: number; gems: number };
  materials: Record<string, number>;
  ownedBirds: Record<string, OwnedBird>;
  pity: Record<Grade, PityState>;
  shop: ShopState;
  farm: {
    plots: FarmPlotState[];
    seedInventory: SeedStack[];
    cropInventory: HarvestedCropStack[];
    fertilizerInventory: FertilizerStack[];
    feedInventory: FeedItemStack[];
  };
  stages: Record<string, StageProgress>;
  player: { level: number; xp: number; placementSlotBonus: number };
  dailies: { completedQuestIds: string[]; claimedQuestIds: string[]; progress: Record<string, number>; resetDate: string };
  savedAt: number;
}
