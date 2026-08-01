import { gameStore } from '../../state/gameStore';
import { subscribeSelector } from '../../state/store';
import { metaRng } from '../../state/metaRng';
import { craftFertilizer } from '../../systems/crafting/fertilizer';
import { craftFeed } from '../../systems/crafting/feedCrafting';
import { FERTILIZERS } from '../../data/fertilizers';
import { FEEDS } from '../../data/feeds';
import { CROP_REGISTRY } from '../../data/seeds';
import { fmt, delegate } from '../dom';

const selectedCropStackIds = new Set<string>();
let selectedFeedDefId: string = FEEDS[0].id;

export function mountCraftingScreen(container: HTMLElement) {
  const render = () => {
    const save = gameStore.getState();
    const fertilizerCards = FERTILIZERS.map((f) => {
      const material = save.materials[f.craftMaterialId] ?? 0;
      const affordable = save.currencies.feathers >= f.craftFeatherCost && material >= f.craftMaterialAmount;
      return `<div class="card" style="min-width:170px;">
        <div>${f.name}</div>
        <div class="tag">성공률 ${Math.round(f.successChance * 100)}%</div>
        <div class="tag">🪶${f.craftFeatherCost} + 재료${f.craftMaterialAmount}</div>
        <button data-action="craftFert" data-id="${f.id}" ${affordable ? '' : 'disabled'}>제작</button>
      </div>`;
    }).join('');

    const cropChips = save.farm.cropInventory
      .map((c) => {
        const def = CROP_REGISTRY[c.cropDefId];
        const selected = selectedCropStackIds.has(c.id);
        return `<div class="pick-chip ${selected ? 'selected' : ''}" data-action="pickCrop" data-id="${c.id}">
          ${def?.icon} ${def?.name} (x${c.valueMultiplier.toFixed(1)})
        </div>`;
      })
      .join('') || '<span class="tag">수확한 작물이 없습니다. 농장에서 먼저 수확하세요.</span>';

    const feedOptions = FEEDS.map((f) => `<option value="${f.id}" ${selectedFeedDefId === f.id ? 'selected' : ''}>${f.icon} ${f.name}</option>`).join('');

    const feedInvHtml = save.farm.feedInventory
      .map((f) => {
        const def = FEEDS.find((d) => d.id === f.feedDefId);
        return `<div class="card" style="min-width:120px;"><div class="grade-badge ${f.grade}">${f.grade}</div><div>${def?.icon} ${def?.name} x${f.count}</div></div>`;
      })
      .join('') || '<span class="tag">보유한 모이가 없습니다</span>';

    container.innerHTML = `
      <h2>제작소</h2>
      <p class="tag">재료: 🧱 ${fmt(save.materials.stage_material ?? 0)} (스테이지 클리어로 획득) · 🪶 ${fmt(save.currencies.feathers)}</p>

      <h3>돌연변이 비료</h3>
      <div class="card-grid">${fertilizerCards}</div>

      <h3 style="margin-top:16px;">모이 제작 (작물 2개 이상 선택)</h3>
      <div class="inventory-row">${cropChips}</div>
      <div style="margin-top:8px; display:flex; gap:8px; align-items:center;">
        <label>모이 종류: <select id="feed-select">${feedOptions}</select></label>
        <button data-action="craftFeed">모이 제작 (🪶25)</button>
      </div>

      <h3 style="margin-top:16px;">보유 모이</h3>
      <div class="inventory-row">${feedInvHtml}</div>
      <div id="craft-result"></div>
    `;

    container.querySelector('#feed-select')?.addEventListener('change', (ev) => {
      selectedFeedDefId = (ev.target as HTMLSelectElement).value;
    });
  };

  render();
  subscribeSelector(gameStore, (s) => s.farm, render);
  subscribeSelector(gameStore, (s) => s.currencies, render);
  subscribeSelector(gameStore, (s) => s.materials, render);

  delegate(container, 'click', {
    craftFert: (el) => {
      const id = el.dataset.id!;
      const ok = gameStore.mutateWithResult((s) => craftFertilizer(s, id));
      const resultEl = container.querySelector('#craft-result');
      if (resultEl) resultEl.innerHTML = `<p class="tag">${ok ? '비료 제작 완료!' : '재료가 부족합니다.'}</p>`;
    },
    pickCrop: (el) => {
      const id = el.dataset.id!;
      if (selectedCropStackIds.has(id)) selectedCropStackIds.delete(id);
      else selectedCropStackIds.add(id);
      render();
    },
    craftFeed: () => {
      const ids = Array.from(selectedCropStackIds);
      const result = gameStore.mutateWithResult((s) => craftFeed(s, ids, selectedFeedDefId, metaRng));
      const resultEl = container.querySelector('#craft-result');
      if (resultEl) {
        resultEl.innerHTML = result.ok
          ? `<p class="tag">✨ ${result.grade} 등급 모이 제작 완료!</p>`
          : `<p class="tag">${result.reason}</p>`;
      }
      if (result.ok) selectedCropStackIds.clear();
    },
  });
}
