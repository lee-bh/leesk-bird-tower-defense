import type { StageDefinition } from '../../types/stage';
import { runState, startBattle, resetRun, setSpeedMultiplier } from '../../state/runStore';
import { gameStore } from '../../state/gameStore';
import { BIRD_REGISTRY } from '../../data/birds';
import { GRADES, GRADE_COLOR } from '../../types/common';
import { deployCost, deployBird, upgradeBird, upgradeCost } from '../../systems/combat/economy';
import { forceSkipWave } from '../../systems/combat/waveManager';
import { initRenderer, renderBattle, resizeCanvas, setRenderPath, worldToScreen, screenToWorld } from '../../render/canvasRenderer';
import { setRenderFn, startLoop, stopLoop, invalidatePathCache } from '../../systems/combat/gameLoop';
import { precomputePath } from '../../systems/combat/pathing';
import { fmt, delegate } from '../dom';
import { navigate, onNavigate } from '../router';
import { PLACEMENT_SLOTS_PER_LEVEL } from '../../data/balance';
import { STAGES } from '../../data/stages';
import { incrementDailyProgress } from '../../systems/dailies/dailyQuests';

let selectedDefId: string | null = null;
let resultHandled = false;
let container: HTMLElement | null = null;

export function beginBattleForStage(stage: StageDefinition) {
  startBattle(stage);
  selectedDefId = null;
  resultHandled = false;
  invalidatePathCache();
  setRenderPath(precomputePath(stage.path));
  startLoop();
}

function unlockedSlotCount(stage: StageDefinition): number {
  const bonus = gameStore.getState().player.placementSlotBonus;
  return Math.min(stage.placementSlots.length, stage.baseSlotUnlockCount + bonus * PLACEMENT_SLOTS_PER_LEVEL);
}

export function mountBattleHUD(root: HTMLElement) {
  container = root;
  root.innerHTML = `
    <div id="battle-canvas-wrap">
      <canvas id="battle-canvas"></canvas>
      <div class="hud-top">
        <div class="castle-hp-panel">
          <div>🏰 성 체력: <span id="hud-castle-hp">-</span></div>
          <div class="hp-bar-track"><div id="hud-castle-hp-bar" class="hp-bar-fill"></div></div>
        </div>
        <div class="wave-panel">
          <div>웨이브 <span id="hud-wave">-</span></div>
          <div>🪙 코인 <span id="hud-coins">-</span></div>
        </div>
      </div>
      <div id="hud-slots"></div>
      <div class="hud-bottom">
        <div class="deploy-tray" id="deploy-tray"></div>
        <div class="deploy-tray" id="upgrade-tray"></div>
        <div class="battle-controls">
          <button data-action="skip">웨이브 스킵</button>
          <button data-action="speed">배속: <span id="hud-speed">1x</span></button>
          <button data-action="exit">나가기</button>
        </div>
      </div>
      <div id="hud-result"></div>
    </div>
  `;

  const canvasEl = root.querySelector<HTMLCanvasElement>('#battle-canvas')!;
  initRenderer(canvasEl);
  onNavigate((screen) => {
    if (screen === 'battle') resizeCanvas();
  });
  setRenderFn(() => {
    renderBattle();
    updateFrameHud();
    updatePlacementOverlay();
  });

  canvasEl.addEventListener('click', (ev) => {
    if (!selectedDefId || !runState.stageDef) return;
    const rect = canvasEl.getBoundingClientRect();
    const world = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
    const slot = findNearestFreeSlot(runState.stageDef, world.x, world.y);
    if (slot) tryDeploy(slot.id, slot.position);
  });

  // Bound once here (not inside renderDeployTray/updatePlacementOverlay, which re-run on every
  // store change / animation frame) — event delegation only needs a stable ancestor, and
  // re-binding on every re-render was stacking duplicate listeners on the same nodes.
  delegate(root, 'click', {
    skip: () => forceSkipWave(runState),
    speed: () => setSpeedMultiplier(runState.speedMultiplier === 1 ? 2 : 1),
    exit: () => {
      stopLoop();
      resetRun();
      navigate('stageSelect');
    },
    upgrade: (el) => {
      const id = el.dataset.id!;
      upgradeBird(runState, id);
    },
    playAgain: () => {
      if (runState.stageDef) beginBattleForStage(runState.stageDef);
      const resultEl = root.querySelector('#hud-result');
      if (resultEl) resultEl.innerHTML = '';
    },
    backToStages: () => {
      stopLoop();
      resetRun();
      navigate('stageSelect');
    },
    select: (el) => {
      const id = el.dataset.id!;
      selectedDefId = selectedDefId === id ? null : id;
      renderDeployTray();
    },
    deploySlot: (el) => {
      const id = el.dataset.id!;
      const x = Number(el.dataset.x);
      const y = Number(el.dataset.y);
      tryDeploy(id, { x, y });
    },
  });

  renderDeployTray();
  gameStore.subscribe(() => renderDeployTray());
}

function findNearestFreeSlot(stage: StageDefinition, x: number, y: number) {
  const unlocked = stage.placementSlots.slice(0, unlockedSlotCount(stage));
  let best: (typeof unlocked)[number] | null = null;
  let bestDist = 40; // click tolerance in world units
  for (const slot of unlocked) {
    if (runState.birds.some((b) => b.slotId === slot.id)) continue;
    const d = Math.hypot(slot.position.x - x, slot.position.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = slot;
    }
  }
  return best;
}

function tryDeploy(slotId: string, position: { x: number; y: number }) {
  if (!selectedDefId) return;
  const def = BIRD_REGISTRY[selectedDefId];
  if (!def) return;
  deployBird(runState, def, slotId, position);
}

function renderDeployTray() {
  if (!container) return;
  const tray = container.querySelector('#deploy-tray');
  if (!tray) return;
  const owned = gameStore.getState().ownedBirds;
  const defIds = Object.keys(owned).filter((id) => (owned[id]?.count ?? 0) > 0);
  const sorted = defIds
    .map((id) => BIRD_REGISTRY[id])
    .filter(Boolean)
    .sort((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade));
  tray.innerHTML = sorted
    .map((def) => {
      const cost = deployCost(def);
      const affordable = runState.coins >= cost;
      return `<div class="deploy-slot ${selectedDefId === def.id ? 'selected' : ''}" data-action="select" data-id="${def.id}"
        style="border-color:${GRADE_COLOR[def.grade]}; opacity:${affordable ? 1 : 0.5}" title="${def.name} (${cost}코인)">
        ${def.icon}<span class="cost-tag">${cost}</span>
      </div>`;
    })
    .join('');
}

function updatePlacementOverlay() {
  if (!container || !runState.stageDef) return;
  const layer = container.querySelector<HTMLElement>('#hud-slots');
  if (!layer) return;
  if (!selectedDefId) {
    if (layer.childElementCount) layer.innerHTML = '';
    return;
  }
  const stage = runState.stageDef;
  const unlocked = stage.placementSlots.slice(0, unlockedSlotCount(stage));
  const free = unlocked.filter((s) => !runState.birds.some((b) => b.slotId === s.id));
  layer.innerHTML = free
    .map((slot) => {
      const p = worldToScreen(slot.position.x, slot.position.y);
      return `<div class="placement-slot" data-action="deploySlot" data-id="${slot.id}" data-x="${slot.position.x}" data-y="${slot.position.y}" style="left:${p.x}px; top:${p.y}px;"></div>`;
    })
    .join('');
}

function updateFrameHud() {
  if (!container) return;
  const hpEl = container.querySelector('#hud-castle-hp');
  const hpBar = container.querySelector<HTMLElement>('#hud-castle-hp-bar');
  const waveEl = container.querySelector('#hud-wave');
  const coinsEl = container.querySelector('#hud-coins');
  const speedEl = container.querySelector('#hud-speed');
  if (hpEl) hpEl.textContent = `${fmt(runState.castle.hp)}/${fmt(runState.castle.maxHp)}`;
  if (hpBar) hpBar.style.width = `${runState.castle.maxHp ? (100 * runState.castle.hp) / runState.castle.maxHp : 0}%`;
  if (waveEl && runState.stageDef) waveEl.textContent = `${(runState.waveRuntime?.index ?? runState.stageDef.waves.length - 1) + 1}/${runState.stageDef.waves.length}`;
  if (coinsEl) coinsEl.textContent = fmt(runState.coins);
  if (speedEl) speedEl.textContent = `${runState.speedMultiplier}x`;

  const upgradeTray = container.querySelector('#upgrade-tray');
  if (upgradeTray) upgradeTray.innerHTML = renderUpgradeButtonsHtml();

  if ((runState.status === 'won' || runState.status === 'lost') && !resultHandled) {
    resultHandled = true;
    handleBattleResult();
  }
}

function handleBattleResult() {
  stopLoop();
  const stage = runState.stageDef!;
  const won = runState.status === 'won';
  let featherReward = 0;
  if (won) {
    featherReward = stage.rewardFeathers + Math.round(runState.customFeatherEarned ?? 0);
    gameStore.mutate((s) => {
      s.currencies.feathers += featherReward;
      if (stage.rewardMaterialId) {
        s.materials[stage.rewardMaterialId] = (s.materials[stage.rewardMaterialId] ?? 0) + (stage.rewardMaterialAmount ?? 0);
      }
      const prev = s.stages[stage.id] ?? { unlocked: false, bestStars: 0 };
      s.stages[stage.id] = { unlocked: true, bestStars: Math.max(prev.bestStars, runState.stars) as 0 | 1 | 2 | 3 };
      const idx = STAGES.findIndex((st) => st.id === stage.id);
      const next = STAGES[idx + 1];
      if (next && !s.stages[next.id]) s.stages[next.id] = { unlocked: true, bestStars: 0 };
      incrementDailyProgress(s, 'stage_clear', 1);
    });
  }
  const resultEl = container?.querySelector('#hud-result');
  if (!resultEl) return;
  resultEl.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box">
        <h3>${won ? `스테이지 클리어! ${'★'.repeat(runState.stars)}${'☆'.repeat(3 - runState.stars)}` : '스테이지 실패...'}</h3>
        ${won ? `<p>깃털 +${fmt(featherReward)} 획득</p>` : `<p>성이 함락되었습니다. 다시 도전해보세요.</p>`}
        <div class="modal-actions">
          <button data-action="playAgain">다시 도전</button>
          <button class="primary" data-action="backToStages">스테이지 목록으로</button>
        </div>
      </div>
    </div>
  `;
}

export function renderUpgradeButtonsHtml(): string {
  return runState.birds
    .map((b) => {
      const def = BIRD_REGISTRY[b.defId];
      return `<button data-action="upgrade" data-id="${b.instanceId}">${def?.icon} Lv${b.level}→${b.level + 1} (${upgradeCost(b.level)}코인)</button>`;
    })
    .join('');
}
