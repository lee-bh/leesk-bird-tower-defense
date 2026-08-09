import { gameStore } from '../../state/gameStore';
import { subscribeSelector } from '../../state/store';
import { metaRng } from '../../state/metaRng';
import { isPlotReady, plotGrowthProgress, plantSeed, harvestPlot, enhanceUnstableCropStack, sellCropStack } from '../../systems/farm/growth';
import { applyFertilizerToSeedStack } from '../../systems/crafting/fertilizer';
import { incrementDailyProgress } from '../../systems/dailies/dailyQuests';
import { ensureWeatherFreshNow } from '../../systems/farm/weather';
import { CROP_REGISTRY } from '../../data/seeds';
import { SEED_MUTATION_REGISTRY, WEATHER_REGISTRY } from '../../data/mutations';
import { FERTILIZER_REGISTRY } from '../../data/fertilizers';
import { UNSTABLE_DESTROY_CHANCE } from '../../data/balance';
import { delegate, fmt } from '../dom';
import type { MutationInstance } from '../../types/farm';

let selectedSeedStackId: string | null = null;
let selectedFertilizerId: string | null = null;
let tickHandle: number | undefined;

function mutationBadge(mutation: MutationInstance | undefined): string {
  if (!mutation) return '';
  const parts: string[] = [];
  if (mutation.seedMutationId) {
    const def = SEED_MUTATION_REGISTRY[mutation.seedMutationId];
    parts.push(`<span class="mutation-tag" style="background:${def?.color ?? '#888'}">${def?.name ?? mutation.seedMutationId}</span>`);
  }
  if (mutation.weatherMutationId) {
    const def = SEED_MUTATION_REGISTRY[mutation.weatherMutationId];
    parts.push(`<span class="mutation-tag" style="background:${def?.color ?? '#888'}">🌦️${def?.name ?? mutation.weatherMutationId}</span>`);
  }
  if (mutation.naturalMutationId) {
    parts.push(`<span class="mutation-tag" style="background:#f4c94f">${mutation.naturalMutationId === 'golden' ? '황금' : '다이아몬드'}</span>`);
  }
  return parts.join(' ');
}

export function mountFarmScreen(container: HTMLElement) {
  const render = () => {
    const save = gameStore.getState();
    const now = Date.now();
    ensureWeatherFreshNow(save, now, metaRng);
    const weatherDef = WEATHER_REGISTRY[save.farm.weather.current];
    const minutesLeft = Math.max(0, Math.ceil((save.farm.weather.changesAt - now) / 60000));

    const plotsHtml = save.farm.plots
      .map((plot) => {
        if (!plot.cropDefId) {
          return `<div class="farm-plot" data-action="plotClick" data-id="${plot.id}" title="빈 밭">➕</div>`;
        }
        const def = CROP_REGISTRY[plot.cropDefId];
        const ready = isPlotReady(plot, now);
        const progress = plotGrowthProgress(plot, now);
        return `<div class="farm-plot" data-action="plotClick" data-id="${plot.id}" title="${def?.name}${ready ? ' (수확 가능)' : ''}">
          ${def?.icon ?? '🌱'}${ready ? ' ✅' : ''}
          <div class="plot-progress"><div style="width:${Math.round(progress * 100)}%"></div></div>
        </div>`;
      })
      .join('');

    const seedInvHtml = save.farm.seedInventory
      .map((s) => {
        const crop = CROP_REGISTRY[s.cropDefId];
        const singleUseTag = crop?.harvestType === 'single' ? '<span class="tag">1회용</span>' : '';
        return `<div class="pick-chip ${selectedSeedStackId === s.id ? 'selected' : ''}" data-action="pickSeed" data-id="${s.id}">
          ${crop?.icon ?? '🌱'} ${crop?.name} x${s.count} ${singleUseTag} ${mutationBadge(s.seedMutation)}
        </div>`;
      })
      .join('') || '<span class="tag">보유한 씨앗이 없습니다</span>';

    const cropInvHtml = save.farm.cropInventory
      .map((c) => {
        const def = CROP_REGISTRY[c.cropDefId];
        const isUnstable = c.mutation?.seedMutationId === 'unstable';
        const sellValue = Math.round(c.baseSellValue * c.valueMultiplier);
        return `<div class="card" style="min-width:150px;">
          <div>${def?.icon} ${def?.name} x${c.count}</div>
          <div>${mutationBadge(c.mutation)}</div>
          <div class="tag">가치 배율 x${c.valueMultiplier.toFixed(1)} · 개당 🪶${fmt(sellValue)}</div>
          <div class="inventory-row" style="margin-top:4px;">
            <button data-action="sell" data-id="${c.id}">🪶 판매</button>
            ${isUnstable ? `<button data-action="enhance" data-id="${c.id}">⚡ 강화 시도 (${Math.round(UNSTABLE_DESTROY_CHANCE * 100)}% 파괴)</button>` : ''}
          </div>
        </div>`;
      })
      .join('') || '<span class="tag">수확한 작물이 없습니다</span>';

    const fertInvHtml = save.farm.fertilizerInventory
      .map((f) => {
        const def = FERTILIZER_REGISTRY[f.fertilizerDefId];
        return `<div class="pick-chip ${selectedFertilizerId === f.id ? 'selected' : ''}" data-action="pickFertilizer" data-id="${f.id}">
          🧪 ${def?.name} x${f.count} (${Math.round((def?.successChance ?? 0) * 100)}%)
        </div>`;
      })
      .join('') || '<span class="tag">보유한 비료가 없습니다</span>';

    container.innerHTML = `
      <h2>농장</h2>
      <div class="card" style="max-width:280px;">
        <div>${weatherDef?.icon ?? '☀️'} 현재 날씨: <b>${weatherDef?.name ?? '맑음'}</b></div>
        <div class="tag">${minutesLeft}분 후 날씨가 바뀝니다${weatherDef?.linkedMutationId ? ` · 수확 시 ${SEED_MUTATION_REGISTRY[weatherDef.linkedMutationId]?.name} 돌연변이 확률 상승` : ''}</div>
      </div>
      <p class="tag" style="margin-top:8px;">씨앗을 선택한 뒤 빈 밭을 클릭해 심으세요. 다 자란 밭을 클릭하면 수확합니다.</p>
      <div class="farm-plot-grid">${plotsHtml}</div>

      <h3 style="margin-top:16px;">보유 씨앗</h3>
      <div class="inventory-row">${seedInvHtml}</div>

      <h3 style="margin-top:16px;">비료로 돌연변이 지정 부여</h3>
      <div class="inventory-row">${fertInvHtml}</div>
      <p class="tag">비료와 씨앗을 각각 선택한 뒤 적용하세요.</p>
      <button data-action="applyFertilizer" ${selectedFertilizerId && selectedSeedStackId ? '' : 'disabled'}>선택한 비료 적용</button>

      <h3 style="margin-top:16px;">수확한 작물</h3>
      <div class="inventory-row">${cropInvHtml}</div>
      <div id="farm-toast"></div>
    `;
  };

  render();
  subscribeSelector(gameStore, (s) => s.farm, render);

  if (tickHandle) window.clearInterval(tickHandle);
  tickHandle = window.setInterval(render, 1000);

  delegate(container, 'click', {
    plotClick: (el) => {
      const plotId = el.dataset.id!;
      const save = gameStore.getState();
      const plot = save.farm.plots.find((p) => p.id === plotId);
      if (!plot) return;
      if (plot.cropDefId) {
        if (isPlotReady(plot, Date.now())) {
          gameStore.mutate((s) => {
            const harvested = harvestPlot(s, plotId, Date.now(), metaRng);
            if (harvested) incrementDailyProgress(s, 'harvest', 1);
          });
        }
        return;
      }
      if (!selectedSeedStackId) return;
      gameStore.mutate((s) => plantSeed(s, plotId, selectedSeedStackId!, Date.now()));
    },
    pickSeed: (el) => {
      const id = el.dataset.id!;
      selectedSeedStackId = selectedSeedStackId === id ? null : id;
      render();
    },
    pickFertilizer: (el) => {
      const id = el.dataset.id!;
      selectedFertilizerId = selectedFertilizerId === id ? null : id;
      render();
    },
    applyFertilizer: () => {
      if (!selectedFertilizerId || !selectedSeedStackId) return;
      let result: string = 'invalid';
      gameStore.mutate((s) => {
        result = applyFertilizerToSeedStack(s, selectedFertilizerId!, selectedSeedStackId!, metaRng);
      });
      const toast = container.querySelector('#farm-toast');
      if (toast) toast.innerHTML = `<p class="tag">${result === 'success' ? '돌연변이 부여 성공!' : result === 'failed' ? '적용 실패했습니다.' : '적용할 수 없습니다.'}</p>`;
      selectedFertilizerId = null;
      selectedSeedStackId = null;
    },
    enhance: (el) => {
      const id = el.dataset.id!;
      let result: string = 'invalid';
      gameStore.mutate((s) => {
        result = enhanceUnstableCropStack(s, id, metaRng);
      });
      const toast = container.querySelector('#farm-toast');
      if (toast) {
        toast.innerHTML =
          result === 'destroyed'
            ? '<p class="tag">💥 강화 실패로 작물이 파괴되었습니다!</p>'
            : result === 'success'
              ? '<p class="tag">✨ 강화 성공! 배율이 상승했습니다.</p>'
              : '';
      }
    },
    sell: (el) => {
      const id = el.dataset.id!;
      let gained = 0;
      gameStore.mutate((s) => {
        gained = sellCropStack(s, id, 1);
      });
      const toast = container.querySelector('#farm-toast');
      if (toast) toast.innerHTML = gained > 0 ? `<p class="tag">🪶 ${fmt(gained)} 획득!</p>` : '';
    },
  });
}
