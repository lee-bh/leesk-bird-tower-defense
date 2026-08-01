/* Bird Tower Defense - Farm System */

import { stateManager, SEED_TEMPLATES } from './state.js';
import { getCropSVG } from './assets.js';

export class FarmSystem {
  constructor() {
    this.gridContainer = document.getElementById('farm-grid');
    this.activeSelectPlotIndex = null; // 현재 어떤 밭을 클릭해 씨앗선택창을 켰는지 기록
  }

  init() {
    this.render();
    // 주기적으로 밭 타이머 갱신 (1초마다)
    setInterval(() => {
      this.updateTimers();
    }, 1000);
  }

  render() {
    if (!this.gridContainer) return;
    this.gridContainer.innerHTML = '';
    const state = stateManager.state;

    state.farmPlots.forEach((plot, index) => {
      const plotEl = document.createElement('div');
      plotEl.className = `farm-plot glass-panel`;
      plotEl.dataset.index = index;

      if (plot.status === 'locked') {
        plotEl.classList.add('plot-locked');
        plotEl.title = `잠금해제 비용: 💎 ${plot.unlockCost}`;
        plotEl.innerHTML = `
          <div class="lock-info">💎 ${plot.unlockCost}</div>
        `;
        plotEl.addEventListener('click', () => this.handleUnlockPlot(index));
      } 
      else if (plot.status === 'empty') {
        plotEl.classList.add('plot-empty');
        plotEl.addEventListener('click', () => this.showSeedSelector(index));
      } 
      else if (plot.status === 'growing') {
        plotEl.classList.add('plot-growing');
        const seedTemplate = SEED_TEMPLATES[plot.seedId];
        
        // 실시간 성장 단계 계산 (sprout -> growing)
        const elapsed = (Date.now() - plot.plantTime) / 1000;
        const progress = Math.min(1.0, elapsed / plot.duration);
        const stage = progress >= 0.5 ? 'growing' : 'sprout';

        plotEl.innerHTML = `
          <div class="plant-icon">${getCropSVG(plot.seedId, stage)}</div>
          <div class="farm-timer" id="plot-timer-${index}">--:--</div>
        `;
        plotEl.addEventListener('click', () => this.showGrowingNotification());
      } 
      else if (plot.status === 'ready') {
        plotEl.classList.add('plot-ready');
        plotEl.innerHTML = `
          <div class="plant-icon">${getCropSVG(plot.seedId, 'ready')}</div>
          <div class="farm-timer" style="background-color: var(--success-color);">수확 가능</div>
        `;
        plotEl.addEventListener('click', () => this.handleHarvest(index));
      }

      this.gridContainer.appendChild(plotEl);
    });
  }

  // 밭 실시간 타이머 숫자 갱신
  updateTimers() {
    const state = stateManager.state;
    let anyStateChanged = false;

    state.farmPlots.forEach((plot, index) => {
      if (plot.status === 'growing') {
        const elapsed = (Date.now() - plot.plantTime) / 1000;
        const remaining = Math.max(0, plot.duration - elapsed);

        if (remaining <= 0) {
          // 다 자람! 상태 ready 변경
          plot.status = 'ready';
          anyStateChanged = true;
        } else {
          // 타이머 텍스트 갱신
          const timerEl = document.getElementById(`plot-timer-${index}`);
          if (timerEl) {
            const mins = Math.floor(remaining / 60);
            const secs = Math.floor(remaining % 60);
            timerEl.textContent = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
          }
        }
      }
    });

    if (anyStateChanged) {
      stateManager.save();
      this.render(); // 상태 변화 시 그리드 전체 리렌더링
    }
  }

  // 밭 젬으로 해제 시도
  handleUnlockPlot(index) {
    const plot = stateManager.state.farmPlots[index];
    if (confirm(`이 밭을 💎 ${plot.unlockCost}개로 해제하시겠습니까?`)) {
      const success = stateManager.unlockPlot(index);
      if (success) {
        this.render();
      } else {
        alert('젬이 부족합니다!');
      }
    }
  }

  // 씨앗 선택 오버레이(모달) 띄우기
  showSeedSelector(index) {
    this.activeSelectPlotIndex = index;
    const state = stateManager.state;

    // 이미 다른 창이 떠있다면 닫기
    const oldModal = document.querySelector('.seed-select-modal');
    if (oldModal) oldModal.remove();

    const modal = document.createElement('div');
    modal.className = 'seed-select-modal glass-panel';
    
    let seedListHTML = '';
    const seedKeys = Object.keys(state.inventory.seeds);
    
    seedKeys.forEach(key => {
      const count = state.inventory.seeds[key];
      const template = SEED_TEMPLATES[key];
      seedListHTML += `
        <div class="seed-opt-card" data-id="${key}">
          <div class="seed-opt-icon">${template.icon}</div>
          <div class="seed-opt-name">${template.name}</div>
          <div class="seed-opt-cost">보유: ${count}개</div>
        </div>
      `;
    });

    modal.innerHTML = `
      <h4>🌱 심을 씨앗을 선택하세요</h4>
      <div class="seed-options">
        ${seedListHTML}
      </div>
      <button class="btn btn-secondary btn-sm" id="btn-close-seed-select">닫기</button>
    `;

    // 밭 컨테이너 내부에 임시 삽입
    const plotEl = this.gridContainer.querySelector(`[data-index="${index}"]`);
    plotEl.style.position = 'relative';
    plotEl.appendChild(modal);

    // 이벤트 바인딩
    modal.querySelectorAll('.seed-opt-card').forEach(card => {
      card.addEventListener('click', (e) => {
        const seedId = card.dataset.id;
        this.handlePlantSeed(index, seedId);
      });
    });

    modal.querySelector('#btn-close-seed-select').addEventListener('click', (e) => {
      e.stopPropagation();
      modal.remove();
    });
  }

  // 씨앗 심기 동작
  handlePlantSeed(plotIndex, seedId) {
    const success = stateManager.spendSeed(seedId, 1);
    if (success) {
      const template = SEED_TEMPLATES[seedId];
      const plot = stateManager.state.farmPlots[plotIndex];
      
      plot.status = 'growing';
      plot.seedId = seedId;
      plot.plantTime = Date.now();
      plot.duration = template.duration;
      
      stateManager.save();
      this.render();
    } else {
      alert('보유한 씨앗이 없습니다! 상점에서 구매하세요.');
    }
  }

  showGrowingNotification() {
    // 성장 중인 작물 클릭 시 알림
    // 추가 효과 불필요
  }

  // 작물 수확 동작
  handleHarvest(index) {
    const plot = stateManager.state.farmPlots[index];
    const template = SEED_TEMPLATES[plot.seedId];
    
    // 수확 금액 범위 무작위 결정
    const coins = Math.floor(Math.random() * (template.rewardMaxCoins - template.rewardMinCoins + 1)) + template.rewardMinCoins;
    let gems = template.rewardGems;
    
    // 프리미엄/고급 추가 가챠 보상 처리
    let eggGot = false;
    let gotEggType = null;
    if (template.rewardEggChance && template.rewardEggChance > 0) {
      if (Math.random() < template.rewardEggChance) {
        eggGot = true;
        gotEggType = template.rewardEggType;
        stateManager.addEgg(gotEggType, 1);
      }
    }

    // 경험치 보상
    const expReward = plot.seedId === 'basic' ? 5 : (plot.seedId === 'advanced' ? 15 : 40);

    // 보상 적용
    stateManager.addCoins(coins);
    if (gems > 0) stateManager.addGems(gems);
    stateManager.addExp(expReward);

    // 알림 메시지 출력
    let msg = `🎉 수확 완료!\n🪙 ${coins} 코인을 획득했습니다.`;
    if (gems > 0) msg += `\n💎 ${gems} 젬을 획득했습니다.`;
    if (eggGot) {
      const eggNames = { normal: '일반 알', rare: '희귀 알', epic: '영웅 알', legendary: '전설 알' };
      msg += `\n🥚 추가 보상으로 [${eggNames[gotEggType]}]을 획득했습니다!`;
    }
    
    alert(msg);

    // 밭 상태 비우기
    plot.status = 'empty';
    plot.seedId = null;
    plot.plantTime = null;
    plot.duration = null;

    stateManager.save();
    this.render();
  }
}
