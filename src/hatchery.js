/* Bird Tower Defense - Hatchery System (Gacha & Incubator) */

import { stateManager, EGG_TIMES, EGG_PROBABILITIES, BIRD_TEMPLATES } from './state.js';
import { getBirdSVG, getEggSVG, RARITY_COLORS } from './assets.js';

const EGG_SHADOWS = {
  normal: 'rgba(255, 255, 255, 0.15)',
  rare: '#0984e3',
  epic: '#6c5ce7',
  legendary: '#fdcb6e'
};

export class HatcherySystem {
  constructor() {
    this.incubatorContainer = document.getElementById('incubator-slots');
    this.eggListContainer = document.getElementById('egg-list');
    
    // 가챠 애니메이션 오버레이 돔 요소
    this.hatchOverlay = document.getElementById('hatch-overlay');
    this.hatchEggContainer = document.getElementById('hatch-egg-container');
    this.hatchResultContainer = document.getElementById('hatch-result-container');
    this.hatchResultCard = document.getElementById('hatch-result-card');
    this.hatchResultSvg = document.getElementById('hatch-result-svg');
    this.hatchResultName = document.getElementById('hatch-result-name');
    this.hatchResultGrade = document.getElementById('hatch-result-grade');
    this.hatchResultDesc = document.getElementById('hatch-result-desc');
    this.btnHatchClose = document.getElementById('btn-hatch-close');

    this.activeIncubatorIndex = null;
    this.shakeCount = 0;
    this.currentRollingEggType = null;
    
    this.initOverlayEvents();
  }

  init() {
    this.render();
    // 1초 단위로 부화 타이머 작동
    setInterval(() => {
      this.updateIncubatorTimers();
    }, 1000);
  }

  // 돔 오버레이 버튼 리스너 바인딩
  initOverlayEvents() {
    if (!this.hatchEggContainer) return;

    // 알을 클릭하여 크랙 유도
    this.hatchEggContainer.addEventListener('click', () => {
      this.shakeEgg();
    });

    if (this.btnHatchClose) {
      this.btnHatchClose.addEventListener('click', () => {
        this.closeHatchOverlay();
      });
    }
  }

  render() {
    this.renderIncubators();
    this.renderEggInventory();
  }

  // 1. 부화기 그리드 그리기
  renderIncubators() {
    if (!this.incubatorContainer) return;
    this.incubatorContainer.innerHTML = '';
    const state = stateManager.state;

    state.incubators.forEach((inc, index) => {
      const card = document.createElement('div');
      card.className = 'incubator-card glass-panel';
      card.dataset.index = index;

      if (inc.status === 'empty') {
        card.classList.add('incubator-empty');
        card.addEventListener('click', () => this.showEggSelector(index));
      } 
      else if (inc.status === 'hatching') {
        card.classList.add('incubator-hatching');
        card.innerHTML = `
          <div class="incubator-egg">${getEggSVG(inc.eggId, 36)}</div>
          <div class="farm-timer" id="inc-timer-${index}">--:--</div>
        `;
      } 
      else if (inc.status === 'ready') {
        card.classList.add('incubator-ready');
        card.innerHTML = `
          <div class="incubator-egg">${getEggSVG(inc.eggId, 36)}</div>
          <div class="farm-timer" style="background-color: var(--success-color); cursor:pointer;">부화 완료!</div>
        `;
        card.addEventListener('click', () => this.startHatchingAnimation(index));
      }

      this.incubatorContainer.appendChild(card);
    });
  }

  // 2. 알 보유 목록 그리기
  renderEggInventory() {
    if (!this.eggListContainer) return;
    this.eggListContainer.innerHTML = '';
    const state = stateManager.state;
    const eggKeys = Object.keys(state.inventory.eggs);

    const eggDisplayNames = {
      normal: '일반 알',
      advanced: '고급 알',
      rare: '희귀 알',
      epic: '영웅 알',
      legendary: '전설 알',
      mythic: '신화 알'
    };

    eggKeys.forEach(type => {
      const count = state.inventory.eggs[type];
      if (count > 0) {
        const item = document.createElement('div');
        item.className = 'egg-item';
        item.style.borderColor = EGG_SHADOWS[type];
        
        item.innerHTML = `
          <div class="egg-icon">${getEggSVG(type, 32)}</div>
          <div class="egg-name">${eggDisplayNames[type]}</div>
          <div class="egg-count">${count}개 보유</div>
        `;
        this.eggListContainer.appendChild(item);
      }
    });

    if (this.eggListContainer.innerHTML === '') {
      this.eggListContainer.innerHTML = '<div style="color:var(--text-muted); font-size:0.85rem; padding: 1rem;">현재 보유 중인 알이 없습니다. 상점에서 구매해 보세요!</div>';
    }
  }

  // 부화기 타이머 주기적 계산
  updateIncubatorTimers() {
    const state = stateManager.state;
    let changed = false;

    state.incubators.forEach((inc, index) => {
      if (inc.status === 'hatching') {
        const elapsed = (Date.now() - inc.startTime) / 1000;
        const remaining = Math.max(0, inc.duration - elapsed);

        if (remaining <= 0) {
          inc.status = 'ready';
          changed = true;
        } else {
          const timerEl = document.getElementById(`inc-timer-${index}`);
          if (timerEl) {
            const mins = Math.floor(remaining / 60);
            const secs = Math.floor(remaining % 60);
            timerEl.textContent = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
          }
        }
      }
    });

    if (changed) {
      stateManager.save();
      this.render();
    }
  }

  // 빈 부화기에 넣을 알 선택 창 띄우기
  showEggSelector(incIndex) {
    const state = stateManager.state;
    const eggKeys = Object.keys(state.inventory.eggs);
    const hasEggs = eggKeys.some(type => state.inventory.eggs[type] > 0);

    if (!hasEggs) {
      alert('보유 중인 알이 없습니다. 상점에서 먼저 알을 획득하세요!');
      return;
    }

    const popup = document.createElement('div');
    popup.className = 'seed-select-modal glass-panel';

    let eggOptions = '';

    eggKeys.forEach(type => {
      const count = state.inventory.eggs[type];
      if (count > 0) {
        eggOptions += `
          <div class="seed-opt-card" data-id="${type}">
            <div class="seed-opt-icon">${getEggSVG(type, 28)}</div>
            <div class="seed-opt-name">${type.toUpperCase()} EGG</div>
            <div class="seed-opt-cost">수량: ${count}개</div>
          </div>
        `;
      }
    });

    popup.innerHTML = `
      <h4>🥚 부화할 알을 선택하세요</h4>
      <div class="seed-options">
        ${eggOptions}
      </div>
      <button class="btn btn-secondary btn-sm" id="btn-close-egg-select">닫기</button>
    `;

    const incCard = this.incubatorContainer.querySelector(`[data-index="${incIndex}"]`);
    incCard.style.position = 'relative';
    incCard.appendChild(popup);

    popup.querySelectorAll('.seed-opt-card').forEach(card => {
      card.addEventListener('click', () => {
        const type = card.dataset.id;
        this.putEggInIncubator(incIndex, type);
      });
    });

    popup.querySelector('#btn-close-egg-select').addEventListener('click', (e) => {
      e.stopPropagation();
      popup.remove();
    });
  }

  // 알 부화 시작 처리
  putEggInIncubator(incIndex, eggType) {
    const success = stateManager.spendEgg(eggType, 1);
    if (success) {
      const inc = stateManager.state.incubators[incIndex];
      inc.status = 'hatching';
      inc.eggId = eggType;
      inc.startTime = Date.now();
      inc.duration = EGG_TIMES[eggType];

      stateManager.save();
      this.render();
    }
  }

  // 3. 가챠 부화 연출 시작
  startHatchingAnimation(incIndex) {
    this.activeIncubatorIndex = incIndex;
    const inc = stateManager.state.incubators[incIndex];
    this.currentRollingEggType = inc.eggId;

    this.shakeCount = 0;
    
    // 오버레이 초기화
    this.hatchOverlay.classList.remove('hidden');
    this.hatchEggContainer.classList.remove('hidden', 'wiggle-heavy', 'crack-open');
    this.hatchResultContainer.classList.add('hidden');

    const eggColors = { normal: '#fff', advanced: '#2ed573', rare: '#0984e3', epic: '#6c5ce7', legendary: '#fdcb6e', mythic: '#ff4757' };
    
    this.hatchEggContainer.innerHTML = getEggSVG(this.currentRollingEggType, 100);
    this.hatchEggContainer.style.filter = `drop-shadow(0 0 30px ${eggColors[this.currentRollingEggType]}80)`;
  }

  // 알 클릭 시 미세 흔들림 -> 큰 흔들림 -> 부화
  shakeEgg() {
    if (this.shakeCount >= 3) return;

    this.shakeCount++;
    
    // 흔들림 애니메이션 트리거
    this.hatchEggContainer.classList.add('wiggle-heavy');
    
    setTimeout(() => {
      this.hatchEggContainer.classList.remove('wiggle-heavy');
      
      if (this.shakeCount === 3) {
        // 부화 시작
        this.crackEggOpen();
      }
    }, 500);
  }

  // 알 깨기 및 결과 롤링
  crackEggOpen() {
    this.hatchEggContainer.classList.add('crack-open');

    // 0.6초 뒤 가챠 결과 전시
    setTimeout(() => {
      this.hatchEggContainer.classList.add('hidden');
      this.showHatchResult();
    }, 600);
  }

  // 새 등급 및 캐릭터 확률 롤링
  rollGachaResult(eggType) {
    const table = EGG_PROBABILITIES[eggType];
    const rand = Math.random();
    
    let selectedGrade = 'normal';
    let cumulative = 0;

    const grades = Object.keys(table);
    for (let i = 0; i < grades.length; i++) {
      const g = grades[i];
      cumulative += table[g];
      if (rand <= cumulative) {
        selectedGrade = g;
        break;
      }
    }

    // 해당 등급의 새 템플릿 필터링
    const eligibleBirds = Object.keys(BIRD_TEMPLATES).filter(key => {
      return BIRD_TEMPLATES[key].grade === selectedGrade;
    });

    // 안전장치: 조건에 맞는 새가 없으면 참새
    if (eligibleBirds.length === 0) return 'sparrow';

    // 최종 무작위 1종 결정
    return eligibleBirds[Math.floor(Math.random() * eligibleBirds.length)];
  }

  // 가챠 결과 돔 그리기 및 지급
  showHatchResult() {
    const birdType = this.rollGachaResult(this.currentRollingEggType);
    const template = BIRD_TEMPLATES[birdType];

    // 상태 관리 추가 및 저장
    stateManager.addBird(birdType);

    // 결과 돔 주입
    this.hatchResultSvg.innerHTML = getBirdSVG(birdType, 100);
    this.hatchResultName.textContent = template.name;
    this.hatchResultGrade.textContent = template.grade;
    this.hatchResultGrade.className = `grade-badge grade-${template.grade}`;
    this.hatchResultDesc.textContent = template.desc;

    // 카드의 그림자 색상을 테마에 맞게 갱신
    this.hatchResultCard.style.boxShadow = `0 10px 40px ${RARITY_COLORS[template.grade]}60`;
    this.hatchResultCard.style.borderColor = RARITY_COLORS[template.grade];

    this.hatchResultContainer.classList.remove('hidden');
  }

  closeHatchOverlay() {
    this.hatchOverlay.classList.add('hidden');

    // 부화기 밭 자리 비우기
    const inc = stateManager.state.incubators[this.activeIncubatorIndex];
    inc.status = 'empty';
    inc.eggId = null;
    inc.startTime = null;
    inc.duration = null;

    stateManager.save();
    
    // 화면 전체 갱신
    this.render();
  }
}
