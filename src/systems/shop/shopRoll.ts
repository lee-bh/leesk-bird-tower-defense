import type { SaveGameV1 } from '../../types/save';
import type { ShopSlot } from '../../types/shop';
import type { Grade } from '../../types/common';
import { GRADES } from '../../types/common';
import type { RNG } from '../../utils/rng';
import { rollWeighted, chance, pickUniform } from '../../utils/rng';
import { SHOP_SLOT_GRADE_WEIGHTS, EGG_FEATHER_PRICE, SEED_BOX_FEATHER_PRICE, SHOP_SPECIFIC_SEED_CHANCE } from '../../data/balance';
import { CROPS } from '../../data/seeds';
import { nextId } from '../../utils/id';
import { todayKey } from '../../utils/time';

function rollShopGrade(rng: RNG): Grade {
  const entries = GRADES.map((g) => ({ weight: SHOP_SLOT_GRADE_WEIGHTS[g], value: g }));
  return rollWeighted(rng, entries);
}

function rollEggSlot(rng: RNG): ShopSlot {
  const grade = rollShopGrade(rng);
  return { id: nextId('shopslot'), kind: 'egg', grade, priceFeathers: EGG_FEATHER_PRICE[grade], purchased: false };
}

function rollSeedSlot(rng: RNG): ShopSlot {
  if (chance(rng, SHOP_SPECIFIC_SEED_CHANCE)) {
    const crop = pickUniform(rng, CROPS);
    return {
      id: nextId('shopslot'),
      kind: 'specificSeed',
      grade: crop.grade,
      cropDefId: crop.id,
      priceFeathers: crop.seedFeatherCost,
      purchased: false,
    };
  }
  const grade = rollShopGrade(rng);
  return { id: nextId('shopslot'), kind: 'seedBox', grade, priceFeathers: SEED_BOX_FEATHER_PRICE[grade], purchased: false };
}

export function rollFullShop(save: SaveGameV1, rng: RNG) {
  const slots: ShopSlot[] = [rollEggSlot(rng), rollEggSlot(rng), rollEggSlot(rng), rollSeedSlot(rng), rollSeedSlot(rng), rollSeedSlot(rng)];
  save.shop = { slots, rolledAt: Date.now(), rerollsUsedToday: save.shop.rerollsUsedToday, rerollDate: save.shop.rerollDate };
}

export function ensureShopFreshToday(save: SaveGameV1, rng: RNG) {
  const today = todayKey();
  if (save.shop.rerollDate !== today || save.shop.slots.length === 0) {
    save.shop.rerollDate = today;
    save.shop.rerollsUsedToday = 0;
    rollFullShop(save, rng);
  }
}
