/* Bird Tower Defense - Main Controller & Bootstrap */

import { stateManager, BIRD_TEMPLATES } from './state.js';
import { getBirdSVG } from './assets.js';
import { GameEngine } from './game/engine.js';
import { FarmSystem } from './farm.js';
import { HatcherySystem } from './hatchery.js';
import { InventorySystem } from './inventory.js';
import { ShopSystem } from './shop.js';

// 시스템 인스턴스 전역 변수
let gameEngine;
let farmSystem;
let hatcherySystem;
let inventorySystem;
let shopSystem;

let lastTime = 0;

// 1. 초기 탭 네비게이션 설정
function initNavigation() {
  const tabs = document.querySelectorAll('.nav-tab');
  const panes = document.querySelectorAll('.tab-pane');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.target;
      
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));
      
      tab.classList.add('active');
      const targetPane = document.getElementById(targetId);
      if (targetPane) targetPane.classList.add('active');

      // 탭 전용 진입 리렌더링
      if (targetId === 'tab-farm' && farmSystem) {
        farmSystem.render();
      }
      else if (targetId === 'tab-hatchery' && hatcherySystem) {
        hatcherySystem.render();
      }
      else if (targetId === 'tab-inventory' && inventorySystem) {
        inventorySystem.render();
      }
    });
  });
}

// 2. 디펜스용 배치 덱(Deck) 슬롯 생성 및 입력 연동
function renderDefenseDeck() {
  const deckContainer = document.getElementById('defense-deck');
  if (!deckContainer) return;
  deckContainer.innerHTML = '';

  const state = stateManager.state;

  // 덱이 비어있으면 안내 메시지
  if (state.deck.length === 0) {
    deckContainer.innerHTML = '<p class="deck-empty-hint">도감 탭에서 새를 덱에 장착하세요</p>';
    return;
  }

  state.deck.forEach(type => {
    const template = BIRD_TEMPLATES[type];
    if (!template) return;

    const cost = gameEngine.getTowerFeatherCost(type);
    const canAfford = gameEngine.feathers >= cost;

    const slot = document.createElement('div');
    slot.className = 'deck-slot' + (canAfford ? '' : ' deck-slot-poor');
    slot.dataset.type = type;
    slot.title = `${template.name} — 배치 비용: 🪶 ${cost}`;

    slot.innerHTML = `
      <div class="deck-slot-bird">${getBirdSVG(type, 32)}</div>
      <div class="deck-slot-name">${template.name}</div>
      <div class="deck-slot-cost ${canAfford ? 'cost-ok' : 'cost-no'}">🪶${cost}</div>
    `;

    slot.addEventListener('click', (e) => {
      e.stopPropagation();

      if (gameEngine.selectedDeckBird === type) {
        gameEngine.selectedDeckBird = null;
        slot.classList.remove('selected');
      } else {
        deckContainer.querySelectorAll('.deck-slot').forEach(s => s.classList.remove('selected'));
        gameEngine.selectedDeckBird = type;
        gameEngine.selectedTower = null;
        slot.classList.add('selected');
      }
      gameEngine.updateUI();
    });

    deckContainer.appendChild(slot);
  });
}


// 3. 디펜스 전투 조작용 버튼 연동
function initDefenseControls() {
  const btnStart = document.getElementById('btn-start-wave');
  if (btnStart) {
    btnStart.addEventListener('click', () => {
      if (gameEngine && !gameEngine.isWaveActive) {
        gameEngine.startWave();
      }
    });
  }

  const btnSpeed = document.getElementById('btn-speed-up');
  if (btnSpeed) {
    btnSpeed.addEventListener('click', () => {
      if (gameEngine) {
        if (gameEngine.timeScale === 1.0) {
          gameEngine.timeScale = 2.0;
          btnSpeed.textContent = '속도 x2';
          btnSpeed.classList.add('btn-success');
        } else {
          gameEngine.timeScale = 1.0;
          btnSpeed.textContent = '속도 x1';
          btnSpeed.classList.remove('btn-success');
        }
      }
    });
  }

  const btnRestart = document.getElementById('btn-restart');
  if (btnRestart) {
    btnRestart.addEventListener('click', () => {
      const overlay = document.getElementById('game-overlay');
      if (overlay) overlay.classList.add('game-overlay-hidden');
      
      if (gameEngine) {
        gameEngine.resetMatch();
        // 타워 배치 덱 UI 다시 생성
        renderDefenseDeck();
        gameEngine.isRunning = true;
      }
    });
  }

  // 타워 상세 창 조작
  const btnUpgrade = document.getElementById('btn-upgrade-tower');
  if (btnUpgrade) {
    btnUpgrade.addEventListener('click', () => {
      if (gameEngine) gameEngine.upgradeSelectedTower();
    });
  }

  const btnSell = document.getElementById('btn-sell-tower');
  if (btnSell) {
    btnSell.addEventListener('click', () => {
      if (gameEngine) gameEngine.sellSelectedTower();
    });
  }
}

// 4. 개발자 치트키 모드 설정
function initDebugMode() {
  const toggleBtn = document.getElementById('btn-debug-toggle');
  const debugContent = document.querySelector('.debug-content');

  if (toggleBtn && debugContent) {
    toggleBtn.addEventListener('click', () => {
      debugContent.classList.toggle('hidden');
    });
  }

  document.getElementById('cheat-coin')?.addEventListener('click', () => {
    stateManager.addCoins(1000);
  });

  document.getElementById('cheat-gem')?.addEventListener('click', () => {
    stateManager.addGems(100);
  });

  document.getElementById('cheat-eggs')?.addEventListener('click', () => {
    stateManager.addEgg('normal', 3);
    stateManager.addEgg('advanced', 3);
    stateManager.addEgg('rare', 2);
    stateManager.addEgg('epic', 1);
    stateManager.addEgg('legendary', 1);
    stateManager.addEgg('mythic', 1);
  });

  document.getElementById('cheat-hatch-now')?.addEventListener('click', () => {
    let hatchedAny = false;
    stateManager.state.incubators.forEach(inc => {
      if (inc.status === 'hatching') {
        inc.status = 'ready';
        hatchedAny = true;
      }
    });
    if (hatchedAny) {
      stateManager.save();
      stateManager.notify();
      alert('⚡ 모든 부화 중인 알이 즉시 부화 완료 상태가 되었습니다!');
    } else {
      alert('부화기에서 부화 중인 알이 없습니다. 먼저 부화장에 알을 배치하세요!');
    }
  });

  document.getElementById('cheat-win-wave')?.addEventListener('click', () => {
    if (gameEngine) gameEngine.cheatWinWave();
  });

  document.getElementById('cheat-reset')?.addEventListener('click', () => {
    if (confirm('모든 진척도 데이터가 사라집니다. 초기화하시겠습니까?')) {
      stateManager.reset();
      window.location.reload();
    }
  });
}

// 5. 실시간 메인 루프 (RequestAnimationFrame)
function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  // 디펜스엔진 업데이트 작동 (백그라운드에서도 물리계산은 유지)
  if (gameEngine && gameEngine.isRunning) {
    // 탭이 활성화 상태일 때만 Canvas 렌더링을 지시함 (CPU 보존)
    const isDefenseTabActive = document.getElementById('tab-defense').classList.contains('active');
    
    // tick 내부에서 isDefenseTabActive를 확인하여 canvas render를 조건부 수행
    gameEngine.tick(Math.min(0.1, dt)); // 프레임 드랍 시 순간이동 폭주 방지 캡핑
  }

  requestAnimationFrame(gameLoop);
}

// 6. 상태 변화 구독 등록 (모든 모듈 UI 실시간 연동)
function subscribeStateChanges() {
  stateManager.subscribe((state) => {
    // 공통 헤더 화폐 연동
    const coinText = document.getElementById('player-coins');
    const gemText = document.getElementById('player-gems');
    const levelText = document.getElementById('player-level');

    if (coinText) coinText.textContent = state.coins.toLocaleString();
    if (gemText) gemText.textContent = state.gems.toLocaleString();
    if (levelText) levelText.textContent = state.level;

    // 농장 및 가차 아이템 갱신
    if (farmSystem) farmSystem.render();
    if (hatcherySystem) hatcherySystem.render();
    
    // 도감 갱신
    if (inventorySystem) {
      inventorySystem.renderDeckPreview();
      // 인벤토리 리스트는 열려있을 때 갱신이 자연스러움
      if (document.getElementById('tab-inventory').classList.contains('active')) {
        inventorySystem.renderBirdList();
        if (inventorySystem.selectedBirdType) {
          inventorySystem.showBirdDetails(inventorySystem.selectedBirdType);
        }
      }
    }

    // 전투 중인 배치 덱 목록 리렌더링
    renderDefenseDeck();
  });
}

// 7. 앱 진입점 메인 실행기
window.addEventListener('DOMContentLoaded', () => {
  // 모듈 인스턴스화
  gameEngine = new GameEngine('game-canvas');
  farmSystem = new FarmSystem();
  hatcherySystem = new HatcherySystem();
  inventorySystem = new InventorySystem();
  shopSystem = new ShopSystem();

  // 리스너 바인딩
  initNavigation();
  initDefenseControls();
  initDebugMode();
  subscribeStateChanges();

  // 로컬 저장 데이터 로드 (오프라인 시간 계산 포함)
  stateManager.load();

  // 서브시스템들 초기화 실행
  farmSystem.init();
  hatcherySystem.init();
  inventorySystem.init();
  shopSystem.init();

  // 디펜스 매치 강제 리셋 (기본 깃털 등 초기화)
  gameEngine.resetMatch();
  renderDefenseDeck();

  // 게임엔진 실행 상태 전환 및 루프 시동
  gameEngine.isRunning = true;
  requestAnimationFrame(gameLoop);
});
