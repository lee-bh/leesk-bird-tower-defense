import type { DailyQuestDef } from '../types/save';

export const DAILY_QUESTS: DailyQuestDef[] = [
  { id: 'clear_stage', name: '스테이지 클리어', description: '아무 스테이지나 1회 클리어하세요', rewardFeathers: 50, trackKey: 'stage_clear', targetCount: 1 },
  { id: 'buy_shop_item', name: '상점 이용', description: '상점에서 알 또는 씨앗을 2회 구매하세요', rewardFeathers: 30, trackKey: 'shop_buy', targetCount: 2 },
  { id: 'harvest_crop', name: '작물 수확', description: '농장에서 작물을 2회 수확하세요', rewardFeathers: 30, trackKey: 'harvest', targetCount: 2 },
];

export const DAILY_QUEST_REGISTRY: Record<string, DailyQuestDef> = Object.fromEntries(DAILY_QUESTS.map((q) => [q.id, q]));
