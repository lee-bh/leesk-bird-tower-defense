import type { Grade } from './common';

export type ShopSlotKind = 'egg' | 'specificSeed' | 'seedBox';

export interface ShopSlot {
  id: string;
  kind: ShopSlotKind;
  grade: Grade; // egg grade, or seed-box grade (unused for specificSeed)
  cropDefId?: string; // only for specificSeed
  priceFeathers: number;
  purchased: boolean;
}

export interface ShopState {
  slots: ShopSlot[];
  rolledAt: number;
  rerollsUsedToday: number;
  rerollDate: string;
}
