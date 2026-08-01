import type { Vector2 } from '../utils/math';

export interface PlacementSlot {
  id: string;
  position: Vector2;
}

export interface MonsterSpawn {
  defId: string;
  count: number;
  intervalSec: number; // spacing between spawns within this entry
  delaySec: number; // delay after wave start before this entry begins
}

export interface WaveDefinition {
  index: number;
  spawns: MonsterSpawn[];
  bonusCoins: number;
}

export interface StageDefinition {
  id: string;
  name: string;
  index: number; // 0-based difficulty index, drives HP scaling
  path: Vector2[];
  placementSlots: PlacementSlot[];
  baseSlotUnlockCount: number;
  waves: WaveDefinition[];
  startingCoins: number;
  rewardFeathers: number;
  rewardMaterialId?: string;
  rewardMaterialAmount?: number;
}
