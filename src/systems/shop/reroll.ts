import type { SaveGameV1 } from '../../types/save';
import type { RNG } from '../../utils/rng';
import { MAX_DAILY_REROLLS, REROLL_GEM_COST_BY_ATTEMPT } from '../../data/balance';
import { rollFullShop, ensureShopFreshToday } from './shopRoll';

export function nextRerollCost(save: SaveGameV1): number | null {
  if (save.shop.rerollsUsedToday >= MAX_DAILY_REROLLS) return null;
  return REROLL_GEM_COST_BY_ATTEMPT[save.shop.rerollsUsedToday] ?? REROLL_GEM_COST_BY_ATTEMPT[REROLL_GEM_COST_BY_ATTEMPT.length - 1];
}

export type RerollResult = 'ok' | 'no_gems' | 'limit_reached';

export function rerollShop(save: SaveGameV1, rng: RNG): RerollResult {
  ensureShopFreshToday(save, rng);
  const cost = nextRerollCost(save);
  if (cost === null) return 'limit_reached';
  if (save.currencies.gems < cost) return 'no_gems';
  save.currencies.gems -= cost;
  save.shop.rerollsUsedToday += 1;
  rollFullShop(save, rng);
  return 'ok';
}
