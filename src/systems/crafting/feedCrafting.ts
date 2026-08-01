import type { SaveGameV1 } from '../../types/save';
import type { HarvestedCropStack } from '../../types/farm';
import type { Grade } from '../../types/common';
import { GRADES } from '../../types/common';
import { CROP_REGISTRY } from '../../data/seeds';
import { FEED_REGISTRY } from '../../data/feeds';
import { GRADE_RANK, FEED_CRAFT_FEATHER_COST, FEED_CRAFT_MIN_INGREDIENTS, FEED_MUTATION_TIER_UP_BONUS_CHANCE } from '../../data/balance';
import type { RNG } from '../../utils/rng';
import { chance } from '../../utils/rng';
import { nextId } from '../../utils/id';

export type CraftFeedResult = { ok: true; grade: Grade } | { ok: false; reason: string };

export function craftFeed(save: SaveGameV1, cropStackIds: string[], feedDefId: string, rng: RNG): CraftFeedResult {
  if (!FEED_REGISTRY[feedDefId]) return { ok: false, reason: 'unknown feed type' };
  if (cropStackIds.length < FEED_CRAFT_MIN_INGREDIENTS) return { ok: false, reason: `최소 ${FEED_CRAFT_MIN_INGREDIENTS}개 재료 필요` };
  if (save.currencies.feathers < FEED_CRAFT_FEATHER_COST) return { ok: false, reason: '깃털 부족' };

  const stacks: HarvestedCropStack[] = [];
  for (const id of cropStackIds) {
    const s = save.farm.cropInventory.find((c) => c.id === id);
    if (!s) return { ok: false, reason: '재료를 찾을 수 없음' };
    stacks.push(s);
  }

  let minRank = Infinity;
  let hasMutation = false;
  for (const s of stacks) {
    const def = CROP_REGISTRY[s.cropDefId];
    if (!def) return { ok: false, reason: '알 수 없는 작물' };
    minRank = Math.min(minRank, GRADE_RANK[def.grade]);
    if (s.mutation) hasMutation = true;
  }

  let resultGrade: Grade = GRADES[Math.min(minRank, GRADES.length - 1)];
  if (hasMutation && chance(rng, FEED_MUTATION_TIER_UP_BONUS_CHANCE)) {
    const nextRank = Math.min(GRADES.length - 1, GRADE_RANK[resultGrade] + 1);
    resultGrade = GRADES[nextRank];
  }

  save.currencies.feathers -= FEED_CRAFT_FEATHER_COST;
  for (const id of cropStackIds) {
    const stack = save.farm.cropInventory.find((c) => c.id === id);
    if (!stack) continue;
    stack.count -= 1;
  }
  save.farm.cropInventory = save.farm.cropInventory.filter((c) => c.count > 0);

  const existing = save.farm.feedInventory.find((f) => f.feedDefId === feedDefId && f.grade === resultGrade);
  if (existing) existing.count += 1;
  else save.farm.feedInventory.push({ id: nextId('feed'), feedDefId, grade: resultGrade, count: 1 });

  return { ok: true, grade: resultGrade };
}
