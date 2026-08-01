import type { SaveGameV1 } from '../../types/save';
import { DAILY_QUESTS } from '../../data/dailyQuests';
import { todayKey } from '../../utils/time';

export function ensureDailyFreshToday(save: SaveGameV1) {
  const today = todayKey();
  if (save.dailies.resetDate !== today) {
    save.dailies = { completedQuestIds: [], claimedQuestIds: [], progress: {}, resetDate: today };
  }
}

export function incrementDailyProgress(save: SaveGameV1, trackKey: string, amount = 1) {
  ensureDailyFreshToday(save);
  save.dailies.progress[trackKey] = (save.dailies.progress[trackKey] ?? 0) + amount;
  for (const quest of DAILY_QUESTS) {
    if (quest.trackKey !== trackKey) continue;
    if ((save.dailies.progress[trackKey] ?? 0) >= quest.targetCount && !save.dailies.completedQuestIds.includes(quest.id)) {
      save.dailies.completedQuestIds.push(quest.id);
    }
  }
}

export function claimDailyQuest(save: SaveGameV1, questId: string): boolean {
  ensureDailyFreshToday(save);
  if (!save.dailies.completedQuestIds.includes(questId)) return false;
  if (save.dailies.claimedQuestIds.includes(questId)) return false;
  const quest = DAILY_QUESTS.find((q) => q.id === questId);
  if (!quest) return false;
  save.currencies.feathers += quest.rewardFeathers;
  save.dailies.claimedQuestIds.push(questId);
  return true;
}
