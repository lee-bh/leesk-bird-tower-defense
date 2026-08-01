import type { SaveGameV1 } from '../../types/save';
import type { RNG } from '../../utils/rng';
import { pickUniform } from '../../utils/rng';
import { openEgg, grantBird } from '../gacha/gachaEngine';
import { rollSeedMutationOnAcquire } from '../farm/seedMutation';
import { addSeedToInventory } from '../farm/growth';
import { CROPS_BY_GRADE } from '../../data/seeds';
import type { Grade } from '../../types/common';

export type PurchaseResult =
  | { ok: true; kind: 'egg'; birdDefId: string; birdGrade: Grade }
  | { ok: true; kind: 'seed'; cropDefId: string; cropGrade: Grade }
  | { ok: false; reason: string };

export function buyShopSlot(save: SaveGameV1, slotId: string, rng: RNG): PurchaseResult {
  const slot = save.shop.slots.find((s) => s.id === slotId);
  if (!slot) return { ok: false, reason: '진열되지 않은 항목' };
  if (slot.purchased) return { ok: false, reason: '이미 구매함' };
  if (save.currencies.feathers < slot.priceFeathers) return { ok: false, reason: '깃털 부족' };

  save.currencies.feathers -= slot.priceFeathers;
  slot.purchased = true;

  if (slot.kind === 'egg') {
    const { defId, grade } = openEgg(save, slot.grade, rng);
    grantBird(save, defId);
    return { ok: true, kind: 'egg', birdDefId: defId, birdGrade: grade };
  }

  if (slot.kind === 'specificSeed' && slot.cropDefId) {
    const mutation = rollSeedMutationOnAcquire(rng);
    addSeedToInventory(save, slot.cropDefId, mutation);
    const cropGrade = CROPS_BY_GRADE[slot.grade].find((c) => c.id === slot.cropDefId)?.grade ?? slot.grade;
    return { ok: true, kind: 'seed', cropDefId: slot.cropDefId, cropGrade };
  }

  // seedBox: grade already resolved at shop-roll time (slot.grade), pick a uniform random crop within that grade.
  const pool = CROPS_BY_GRADE[slot.grade];
  const crop = pickUniform(rng, pool);
  const mutation = rollSeedMutationOnAcquire(rng);
  addSeedToInventory(save, crop.id, mutation);
  return { ok: true, kind: 'seed', cropDefId: crop.id, cropGrade: crop.grade };
}
