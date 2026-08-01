import { gameStore } from '../../state/gameStore';
import { subscribeSelector } from '../../state/store';
import { applyFeedBuffToBird } from '../../systems/crafting/buffApply';
import { BIRDS_BY_GRADE, BIRD_REGISTRY } from '../../data/birds';
import { FEED_REGISTRY } from '../../data/feeds';
import { GRADES, GRADE_LABEL_KO } from '../../types/common';
import { delegate } from '../dom';
import { showConfirmModal } from '../components/Modal';

let feedTargetBirdDefId: string | null = null;

export function mountRosterScreen(container: HTMLElement) {
  const render = () => {
    const save = gameStore.getState();

    const birdCards = GRADES.flatMap((grade) =>
      BIRDS_BY_GRADE[grade].map((def) => {
        const owned = save.ownedBirds[def.id];
        if (!owned) {
          return `<div class="card" style="opacity:0.35;">
            <div class="grade-badge ${grade}">${GRADE_LABEL_KO[grade]}</div>
            <div style="font-size:28px;text-align:center;">❔</div>
            <div style="text-align:center;">미보유</div>
          </div>`;
        }
        const buffDef = owned.buff ? FEED_REGISTRY[owned.buff.feedDefId] : null;
        return `<div class="card">
          <div class="grade-badge ${grade}">${GRADE_LABEL_KO[grade]}</div>
          <div style="font-size:28px;text-align:center;">${def.icon}</div>
          <div style="text-align:center;">${def.name}</div>
          <div class="tag">보유 ${owned.count}마리 · Lv${owned.level}</div>
          <div class="tag">${buffDef ? `버프: ${buffDef.icon} ${buffDef.name} (${owned.buff!.grade})` : '버프 없음'}</div>
          <button style="width:100%;margin-top:4px;" data-action="pickFeedTarget" data-id="${def.id}">모이 급여</button>
        </div>`;
      })
    ).join('');

    const feedPicker = feedTargetBirdDefId
      ? `<div class="card" style="margin-top:12px;">
          <h4>${BIRD_REGISTRY[feedTargetBirdDefId]?.name}에게 급여할 모이 선택</h4>
          <div class="inventory-row">
            ${
              save.farm.feedInventory
                .map((f) => {
                  const def = FEED_REGISTRY[f.feedDefId];
                  return `<div class="pick-chip" data-action="feedBird" data-id="${f.id}">${def?.icon} ${def?.name} (${f.grade}) x${f.count}</div>`;
                })
                .join('') || '<span class="tag">보유한 모이가 없습니다. 제작소에서 만들어보세요.</span>'
            }
          </div>
          <button data-action="cancelFeed" style="margin-top:6px;">취소</button>
        </div>`
      : '';

    container.innerHTML = `
      <h2>로스터</h2>
      <p class="tag">보유한 새를 확인하고 모이(버프)를 급여할 수 있습니다. 새 1마리당 버프는 1개만 유지됩니다.</p>
      <div class="card-grid">${birdCards}</div>
      ${feedPicker}
    `;
  };

  render();
  subscribeSelector(gameStore, (s) => s.ownedBirds, render);
  subscribeSelector(gameStore, (s) => s.farm.feedInventory, render);

  delegate(container, 'click', {
    pickFeedTarget: (el) => {
      feedTargetBirdDefId = el.dataset.id!;
      render();
    },
    cancelFeed: () => {
      feedTargetBirdDefId = null;
      render();
    },
    feedBird: (el) => {
      const feedStackId = el.dataset.id!;
      const birdDefId = feedTargetBirdDefId;
      if (!birdDefId) return;
      const owned = gameStore.getState().ownedBirds[birdDefId];

      const doApply = () => {
        gameStore.mutate((s) => applyFeedBuffToBird(s, birdDefId, feedStackId));
        feedTargetBirdDefId = null;
        render();
      };

      if (owned?.buff) {
        const oldDef = FEED_REGISTRY[owned.buff.feedDefId];
        showConfirmModal({
          title: '기존 버프를 교체하시겠습니까?',
          body: `현재 버프: ${oldDef?.name ?? ''} (${owned.buff.grade}). 새 모이를 급여하면 기존 버프는 사라집니다.`,
          confirmLabel: '교체하기',
          onConfirm: doApply,
        });
      } else {
        doApply();
      }
    },
  });
}
