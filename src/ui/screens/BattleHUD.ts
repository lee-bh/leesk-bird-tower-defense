import type { StageDefinition } from '../../types/stage';
import { runState, startBattle, resetRun, setSpeedMultiplier } from '../../state/runStore';
import { gameStore } from '../../state/gameStore';
import { BIRD_REGISTRY } from '../../data/birds';
import { GRADES, GRADE_COLOR } from '../../types/common';
import { deployCost, deployBird, upgradeBird, upgradeCost, computeBirdStatsAtLevel, canPlaceAt, isMaxLevel } from '../../systems/combat/economy';
import { forceSkipWave } from '../../systems/combat/waveManager';
import { initRenderer, renderBattle, resizeCanvas, setRenderPath, worldToScreen, screenToWorld } from '../../render/canvasRenderer';
import { setRenderFn, startLoop, stopLoop, invalidatePathCache } from '../../systems/combat/gameLoop';
import { precomputePath, type PrecomputedPath } from '../../systems/combat/pathing';
import { fmt, delegate } from '../dom';
import { navigate, onNavigate } from '../router';
import { STAGES } from '../../data/stages';
import { incrementDailyProgress } from '../../systems/dailies/dailyQuests';

let selectedDefId: string | null = null;
let resultHandled = false;
let container: HTMLElement | null = null;
let battlePath: PrecomputedPath | null = null;
let lastUpgradeHtml = '';

const PLACEMENT_REJECT_MESSAGE: Record<string, string> = {
  path: '경로와 너무 가까워요',
  overlap: '다른 새와 너무 가까워요',
  cap: '배치 가능한 새 마리 수를 초과했어요',
  cost: '코인이 부족해요',
};

export function beginBattleForStage(stage: StageDefinition) {
  startBattle(stage);
  selectedDefId = null;
  resultHandled = false;
  invalidatePathCache();
  battlePath = precomputePath(stage.path);
  setRenderPath(battlePath);
  startLoop();
}

export function mountBattleHUD(root: HTMLElement) {
  container = root;
  lastUpgradeHtml = '';
  root.innerHTML = `
    <div id="battle-canvas-wrap">
      <canvas id="battle-canvas"></canvas>
      <div id="placement-preview"></div>
      <div class="hud-top">
        <div class="castle-hp-panel">
          <div>🏰 성 체력: <span id="hud-castle-hp">-</span></div>
          <div class="hp-bar-track"><div id="hud-castle-hp-bar" class="hp-bar-fill"></div></div>
        </div>
        <div class="wave-panel">
          <div>웨이브 <span id="hud-wave">-</span></div>
          <div>🪙 코인 <span id="hud-coins">-</span></div>
          <div>🐦 배치 <span id="hud-deployed-count">-</span></div>
        </div>
      </div>
      <div class="toast-stack" id="hud-toast-stack"></div>
      <div class="upgrade-row" id="upgrade-tray"></div>
      <div class="hud-bottom">
        <div class="deploy-tray" id="deploy-tray"></div>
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
  const previewEl = root.querySelector<HTMLElement>('#placement-preview')!;
  initRenderer(canvasEl);
  onNavigate((screen) => {
    if (screen === 'battle') resizeCanvas();
  });
  setRenderFn(() => {
    renderBattle();
    updateFrameHud();
  });

  canvasEl.addEventListener('mousemove', (ev) => {
    if (!selectedDefId || !runState.stageDef || !battlePath) {
      previewEl.style.display = 'none';
      return;
    }
    const rect = canvasEl.getBoundingClientRect();
    const world = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
    const rejection = canPlaceAt(runState, battlePath, world);
    const p = worldToScreen(world.x, world.y);
    previewEl.style.display = 'block';
    previewEl.style.left = `${p.x}px`;
    previewEl.style.top = `${p.y}px`;
    previewEl.className = rejection === null ? 'valid' : 'invalid';
  });
  canvasEl.addEventListener('mouseleave', () => {
    previewEl.style.display = 'none';
  });

  canvasEl.addEventListener('click', (ev) => {
    if (!selectedDefId || !runState.stageDef || !battlePath) return;
    const rect = canvasEl.getBoundingClientRect();
    const world = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
    tryDeploy(world);
  });

  // Bound once here (not inside renderDeployTray, which re-runs on every store change) — event
  // delegation only needs a stable ancestor, and re-binding on every re-render was stacking
  // duplicate listeners on the same nodes.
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
      const bird = runState.birds.find((b) => b.instanceId === id);
      const def = bird ? BIRD_REGISTRY[bird.defId] : undefined;
      if (def) upgradeBird(runState, def, id);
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
  });

  renderDeployTray();
  gameStore.subscribe(() => renderDeployTray());
}

function showToast(message: string) {
  const stack = container?.querySelector('#hud-toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  stack.appendChild(el);
  window.setTimeout(() => el.remove(), 1600);
}

function tryDeploy(position: { x: number; y: number }) {
  if (!selectedDefId || !battlePath) return;
  const def = BIRD_REGISTRY[selectedDefId];
  if (!def) return;
  if (runState.coins < deployCost(def)) {
    showToast(PLACEMENT_REJECT_MESSAGE.cost);
    return;
  }
  const rejection = canPlaceAt(runState, battlePath, position);
  if (rejection !== null) {
    showToast(PLACEMENT_REJECT_MESSAGE[rejection]);
    return;
  }
  deployBird(runState, def, battlePath, position);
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

function updateFrameHud() {
  if (!container) return;
  const hpEl = container.querySelector('#hud-castle-hp');
  const hpBar = container.querySelector<HTMLElement>('#hud-castle-hp-bar');
  const waveEl = container.querySelector('#hud-wave');
  const coinsEl = container.querySelector('#hud-coins');
  const speedEl = container.querySelector('#hud-speed');
  const deployedEl = container.querySelector('#hud-deployed-count');
  if (hpEl) hpEl.textContent = `${fmt(runState.castle.hp)}/${fmt(runState.castle.maxHp)}`;
  if (hpBar) hpBar.style.width = `${runState.castle.maxHp ? (100 * runState.castle.hp) / runState.castle.maxHp : 0}%`;
  if (waveEl && runState.stageDef) waveEl.textContent = `${(runState.waveRuntime?.index ?? runState.stageDef.waves.length - 1) + 1}/${runState.stageDef.waves.length}`;
  if (deployedEl) deployedEl.textContent = `${runState.birds.length}/${runState.maxDeployed}`;
  if (coinsEl) coinsEl.textContent = fmt(runState.coins);
  if (speedEl) speedEl.textContent = `${runState.speedMultiplier}x`;

  const upgradeTray = container.querySelector('#upgrade-tray');
  if (upgradeTray) {
    const html = renderUpgradeButtonsHtml();
    if (html !== lastUpgradeHtml) {
      lastUpgradeHtml = html;
      upgradeTray.innerHTML = html;
    }
  }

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

function formatStatNum(n: number): string {
  return `${Math.round(n * 10) / 10}`;
}

function formatAttackInterval(atkSpeedPerSec: number): string {
  if (atkSpeedPerSec <= 0) return '-';
  return `${(1 / atkSpeedPerSec).toFixed(2)}초`;
}

export function renderUpgradeButtonsHtml(): string {
  return runState.birds
    .map((b) => {
      const def = BIRD_REGISTRY[b.defId];
      if (!def) return '';

      if (isMaxLevel(def, b.level)) {
        return `<div class="card upgrade-card">
          <div><b>${def.icon} ${def.name}</b> Lv${b.level} (최대)</div>
          <div class="tag">최대 레벨에 도달했습니다</div>
        </div>`;
      }

      const cur = computeBirdStatsAtLevel(def, b.level);
      const next = computeBirdStatsAtLevel(def, b.level + 1);
      const cost = upgradeCost(def, b.level) ?? 0;
      const affordable = runState.coins >= cost;

      const statLines: string[] = [];
      if (cur.damageRange && next.damageRange) {
        statLines.push(
          `피해량 ${formatStatNum(cur.damageRange.min)}~${formatStatNum(cur.damageRange.max)} → ${formatStatNum(next.damageRange.min)}~${formatStatNum(next.damageRange.max)}`
        );
      } else if (cur.atk !== next.atk) {
        statLines.push(`공격력 ${formatStatNum(cur.atk)} → ${formatStatNum(next.atk)}`);
      }
      if (cur.atkSpeedPerSec > 0 && cur.atkSpeedPerSec !== next.atkSpeedPerSec) {
        statLines.push(`공격속도 ${formatAttackInterval(cur.atkSpeedPerSec)} → ${formatAttackInterval(next.atkSpeedPerSec)}`);
      }
      if (cur.range > 0 && cur.range !== next.range) {
        statLines.push(`사거리 ${formatStatNum(cur.range)} → ${formatStatNum(next.range)}`);
      }
      if (statLines.length === 0) statLines.push('전투 능력치 변화 없음 (경제/지원형 새)');

      return `<div class="card upgrade-card">
        <div><b>${def.icon} ${def.name}</b> Lv${b.level} → Lv${b.level + 1}</div>
        ${statLines.map((s) => `<div class="tag">${s}</div>`).join('')}
        <button style="width:100%;margin-top:4px;" data-action="upgrade" data-id="${b.instanceId}" ${affordable ? '' : 'disabled'}>
          🪙${cost} 업그레이드
        </button>
      </div>`;
    })
    .join('');
}
