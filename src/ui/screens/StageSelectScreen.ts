import { STAGES } from '../../data/stages';
import { gameStore } from '../../state/gameStore';
import { subscribeSelector } from '../../state/store';
import { delegate } from '../dom';
import { navigate } from '../router';
import { beginBattleForStage } from '../screens/BattleHUD';
import { DAILY_QUESTS } from '../../data/dailyQuests';
import { ensureDailyFreshToday, claimDailyQuest } from '../../systems/dailies/dailyQuests';

export function mountStageSelectScreen(container: HTMLElement) {
  gameStore.mutate((s) => ensureDailyFreshToday(s));

  const render = () => {
    const save = gameStore.getState();
    const progress = save.stages;

    const questsHtml = DAILY_QUESTS.map((q) => {
      const count = save.dailies.progress[q.trackKey] ?? 0;
      const completed = save.dailies.completedQuestIds.includes(q.id);
      const claimed = save.dailies.claimedQuestIds.includes(q.id);
      return `<div class="card" style="min-width:200px;">
        <div>${q.name}</div>
        <div class="tag">${q.description}</div>
        <div class="tag">진행 ${Math.min(count, q.targetCount)}/${q.targetCount}</div>
        <button style="margin-top:4px;width:100%;" data-action="claimDaily" data-id="${q.id}" ${completed && !claimed ? '' : 'disabled'}>
          ${claimed ? '수령 완료' : `🪶${q.rewardFeathers} 받기`}
        </button>
      </div>`;
    }).join('');

    container.innerHTML = `
      <h2>스테이지 선택</h2>
      <div class="stage-grid">
        ${STAGES.map((stage) => {
          const p = progress[stage.id] ?? { unlocked: false, bestStars: 0 };
          const stars = '★★★'.slice(0, p.bestStars) + '☆☆☆'.slice(0, 3 - p.bestStars);
          return `
            <div class="stage-card ${p.unlocked ? '' : 'locked'}">
              <h3>${stage.name}</h3>
              <div class="tag">웨이브 ${stage.waves.length}개</div>
              <div class="stars">${p.unlocked ? stars : '🔒'}</div>
              <div style="margin-top:8px;">
                ${p.unlocked ? `<button class="primary" data-action="play" data-id="${stage.id}">전투 시작</button>` : `<span class="tag">잠김</span>`}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <h3 style="margin-top:20px;">일일 퀘스트</h3>
      <div class="card-grid">${questsHtml}</div>
    `;
  };
  render();
  subscribeSelector(gameStore, (s) => s.stages, render);
  subscribeSelector(gameStore, (s) => s.dailies, render);

  delegate(container, 'click', {
    play: (target) => {
      const stageId = target.dataset.id!;
      const stage = STAGES.find((s) => s.id === stageId);
      if (!stage) return;
      beginBattleForStage(stage);
      navigate('battle');
    },
    claimDaily: (target) => {
      const questId = target.dataset.id!;
      gameStore.mutate((s) => claimDailyQuest(s, questId));
    },
  });
}
