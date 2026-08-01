import { gameStore } from '../../state/gameStore';
import { subscribeSelector } from '../../state/store';
import { metaRng } from '../../state/metaRng';
import { ensureShopFreshToday } from '../../systems/shop/shopRoll';
import { rerollShop, nextRerollCost } from '../../systems/shop/reroll';
import { buyShopSlot } from '../../systems/shop/purchase';
import { incrementDailyProgress } from '../../systems/dailies/dailyQuests';
import { BIRD_REGISTRY } from '../../data/birds';
import { CROP_REGISTRY } from '../../data/seeds';
import { GRADE_LABEL_KO, GRADE_COLOR } from '../../types/common';
import { MAX_DAILY_REROLLS } from '../../data/balance';
import { fmt, delegate } from '../dom';
import type { ShopSlot } from '../../types/shop';

function slotLabel(slot: ShopSlot): { title: string; icon: string } {
  if (slot.kind === 'egg') return { title: `${GRADE_LABEL_KO[slot.grade]} 알`, icon: '🥚' };
  if (slot.kind === 'specificSeed' && slot.cropDefId) {
    const crop = CROP_REGISTRY[slot.cropDefId];
    return { title: `${crop?.name ?? '씨앗'} (확정)`, icon: crop?.icon ?? '🌱' };
  }
  return { title: `${GRADE_LABEL_KO[slot.grade]} 씨앗 상자`, icon: '📦' };
}

export function mountShopScreen(container: HTMLElement) {
  ensureShopFreshToday(gameStore.getState(), metaRng);

  const render = () => {
    const save = gameStore.getState();
    const cost = nextRerollCost(save);
    container.innerHTML = `
      <h2>상점</h2>
      <p class="tag">오늘 리셋 ${save.shop.rerollsUsedToday}/${MAX_DAILY_REROLLS}회 사용</p>
      <button data-action="reroll" ${cost === null ? 'disabled' : ''} class="primary">
        상점 새로고침 (${cost === null ? '오늘 소진' : `💎${cost}`})
      </button>
      <div class="shop-slot-grid" style="margin-top:12px;">
        ${save.shop.slots
          .map((slot) => {
            const { title, icon } = slotLabel(slot);
            return `
              <div class="card">
                <div class="grade-badge ${slot.grade}">${GRADE_LABEL_KO[slot.grade]}</div>
                <div style="font-size:34px; text-align:center; margin:6px 0;">${icon}</div>
                <div>${title}</div>
                <div class="tag">🪶 ${fmt(slot.priceFeathers)}</div>
                <button style="margin-top:6px; width:100%;" data-action="buy" data-id="${slot.id}" ${slot.purchased ? 'disabled' : ''}>
                  ${slot.purchased ? '구매 완료' : '구매'}
                </button>
              </div>
            `;
          })
          .join('')}
      </div>
      <div id="shop-result"></div>
    `;
  };
  render();
  subscribeSelector(gameStore, (s) => s.shop, render);
  subscribeSelector(gameStore, (s) => s.currencies, render);

  delegate(container, 'click', {
    reroll: () => {
      const result = gameStore.mutateWithResult((s) => rerollShop(s, metaRng));
      if (result === 'no_gems') alert('보석이 부족합니다.');
      if (result === 'limit_reached') alert('오늘의 리셋 횟수를 모두 사용했습니다.');
    },
    buy: (el) => {
      const slotId = el.dataset.id!;
      const result = gameStore.mutateWithResult((s) => {
        const r = buyShopSlot(s, slotId, metaRng);
        if (r.ok) incrementDailyProgress(s, 'shop_buy', 1);
        return r;
      });
      const resultEl = container.querySelector('#shop-result');
      if (!resultEl) return;
      if (!result.ok) {
        resultEl.innerHTML = `<p class="tag">${result.reason}</p>`;
        return;
      }
      if (result.kind === 'egg') {
        const def = BIRD_REGISTRY[result.birdDefId];
        resultEl.innerHTML = `<div class="card">🎉 ${GRADE_LABEL_KO[result.birdGrade]} <b style="color:${GRADE_COLOR[result.birdGrade]}">${def?.name}</b> 획득!</div>`;
      } else {
        const crop = CROP_REGISTRY[result.cropDefId];
        resultEl.innerHTML = `<div class="card">🌱 ${crop?.name} 씨앗 획득!</div>`;
      }
    },
  });
}
