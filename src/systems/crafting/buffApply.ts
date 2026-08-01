import type { SaveGameV1 } from '../../types/save';
import { FEED_REGISTRY, FEED_GRADE_MAGNITUDE } from '../../data/feeds';

export type ApplyBuffResult = { ok: true } | { ok: false; reason: string };

/** Caller is responsible for surfacing the replace-confirmation dialog before calling this (design doc 5-5). */
export function applyFeedBuffToBird(save: SaveGameV1, birdDefId: string, feedStackId: string): ApplyBuffResult {
  const owned = save.ownedBirds[birdDefId];
  if (!owned) return { ok: false, reason: '보유하지 않은 새' };
  const feedStack = save.farm.feedInventory.find((f) => f.id === feedStackId);
  if (!feedStack || feedStack.count <= 0) return { ok: false, reason: '모이가 없습니다' };
  const feedDef = FEED_REGISTRY[feedStack.feedDefId];
  if (!feedDef) return { ok: false, reason: '알 수 없는 모이' };

  owned.buff = {
    feedDefId: feedStack.feedDefId,
    grade: feedStack.grade,
    stat: feedDef.statType,
    amountPct: FEED_GRADE_MAGNITUDE[feedStack.grade],
    appliedAt: Date.now(),
  };

  feedStack.count -= 1;
  if (feedStack.count <= 0) save.farm.feedInventory = save.farm.feedInventory.filter((f) => f.id !== feedStack.id);

  return { ok: true };
}
