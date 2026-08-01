import type { FeedDefinition } from '../types/farm';
import type { Grade } from '../types/common';

export const FEEDS: FeedDefinition[] = [
  { id: 'feed_power', name: '힘 모이', icon: '💪', statType: 'atk', description: '공격력 영구 증가' },
  { id: 'feed_haste', name: '신속 모이', icon: '⚡', statType: 'atkSpeed', description: '공격속도 영구 증가' },
  { id: 'feed_sight', name: '시야 모이', icon: '👁️', statType: 'range', description: '사거리 영구 증가' },
  { id: 'feed_regen', name: '재생 모이', icon: '❤️', statType: 'hp', description: '체력/보호막 영구 증가' },
  { id: 'feed_golden', name: '황금 모이', icon: '🌟', statType: 'featherGain', description: '스테이지 클리어 시 깃털 획득량 영구 증가' },
];

export const FEED_REGISTRY: Record<string, FeedDefinition> = Object.fromEntries(FEEDS.map((f) => [f.id, f]));

/** Buff magnitude (as a stat percentage) granted per feed grade — matches the 6-tier scheme used elsewhere. */
export const FEED_GRADE_MAGNITUDE: Record<Grade, number> = {
  common: 0.05,
  uncommon: 0.09,
  rare: 0.14,
  epic: 0.2,
  legendary: 0.28,
  mythic: 0.4,
};
