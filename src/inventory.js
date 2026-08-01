/* Bird Tower Defense - Inventory & Deck Management */

import { stateManager, BIRD_TEMPLATES } from './state.js';
import { getBirdSVG, RARITY_COLORS } from './assets.js';

export class InventorySystem {
  constructor() {
    this.birdGrid = document.getElementById('bird-grid');
    this.detailPanel = document.getElementById('bird-detail-panel');
    this.deckPreviewRow = document.getElementById('active-deck-preview');

    // 상세 정보 패널 요소들
    this.detSvg = document.getElementById('detail-bird-svg');
    this.detName = document.getElementById('detail-bird-name');
    this.detGrade = document.getElementById('detail-bird-grade');
    this.detLevel = document.getElementById('detail-bird-level');
    this.detAtk = document.getElementById('detail-stat-atk');
    this.detSpd = document.getElementById('detail-stat-spd');
    this.detRng = document.getElementById('detail-stat-rng');
    this.detCount = document.getElementById('detail-bird-count');
    this.detDesc = document.getElementById('detail-bird-desc');

    this.btnEquip = document.getElementById('btn-equip-bird');
    this.btnLevelUp = document.getElementById('btn-level-up-bird');

    this.selectedBirdType = null;
    this.activeGradeFilter = 'all'; // 등급 필터 속성 추가
  }

  init() {
    this.render();
    this.initEvents();
  }

  initEvents() {
    // 등급 필터 버튼 이벤트 바인딩
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeGradeFilter = btn.dataset.grade;
        this.renderBirdList();

        // 필터 변경 시 해당 필터 내의 첫 번째 보유 조류로 상세 정보 변경
        const state = stateManager.state;
        let templates = Object.keys(BIRD_TEMPLATES);
        if (this.activeGradeFilter !== 'all') {
          templates = templates.filter(type => BIRD_TEMPLATES[type].grade === this.activeGradeFilter);
        }
        const firstOwnedInFilter = templates.find(type => state.ownedBirds.some(b => b.type === type));
        if (firstOwnedInFilter) {
          this.showBirdDetails(firstOwnedInFilter);
        } else {
          this.detailPanel.classList.add('hidden');
          this.selectedBirdType = null;
        }
      });
    });

    // 덱 장착 버튼 이벤트
    if (this.btnEquip) {
      this.btnEquip.addEventListener('click', () => {
        if (!this.selectedBirdType) return;
        const state = stateManager.state;
        const isEquipped = state.deck.includes(this.selectedBirdType);
        
        const success = stateManager.toggleEquip(this.selectedBirdType);
        if (success) {
          this.render();
          this.showBirdDetails(this.selectedBirdType);
        } else {
          if (isEquipped) {
            alert('전투에 참가할 새는 최소 1마리 이상 지정되어야 합니다!');
          } else {
            alert('덱 장착 제한(최대 6마리)을 초과했습니다!');
          }
        }
      });
    }

    // 새 성장 레벨업 버튼 이벤트
    if (this.btnLevelUp) {
      this.btnLevelUp.addEventListener('click', () => {
        if (!this.selectedBirdType) return;
        
        const success = stateManager.levelUpBird(this.selectedBirdType);
        if (success) {
          this.render();
          this.showBirdDetails(this.selectedBirdType);
        } else {
          alert('코인 또는 중복 조류 카드가 부족합니다!');
        }
      });
    }
  }

  render() {
    this.renderBirdList();
    this.renderDeckPreview();
  }

  // 1. 도감 카드 목록 렌더링
  renderBirdList() {
    if (!this.birdGrid) return;
    this.birdGrid.innerHTML = '';
    const state = stateManager.state;

    // 등급 필터링 적용
    let templates = Object.keys(BIRD_TEMPLATES);
    if (this.activeGradeFilter !== 'all') {
      templates = templates.filter(type => BIRD_TEMPLATES[type].grade === this.activeGradeFilter);
    }

    templates.forEach(type => {
      const template = BIRD_TEMPLATES[type];
      const owned = state.ownedBirds.find(b => b.type === type);
      const isEquipped = state.deck.includes(type);

      const card = document.createElement('div');
      card.className = 'bird-card glass-panel';
      card.dataset.type = type;
      
      if (this.selectedBirdType === type) {
        card.classList.add('selected');
      }

      if (owned) {
        if (isEquipped) {
          card.classList.add('equipped');
        }
        card.innerHTML = `
          <div class="bird-card-svg">${getBirdSVG(type, 44)}</div>
          <div class="bird-card-name">${template.name}</div>
          <div class="bird-card-level">Lv.${owned.level}</div>
        `;
        card.addEventListener('click', () => this.showBirdDetails(type));
      } else {
        // 미획득 새 암전 처리
        card.style.opacity = '0.3';
        card.innerHTML = `
          <div class="bird-card-svg" style="filter: grayscale(1);">${getBirdSVG(type, 44)}</div>
          <div class="bird-card-name" style="color:var(--text-muted);">${template.name}</div>
          <div class="bird-card-level">미획득</div>
        `;
        card.addEventListener('click', () => {
          alert('아직 획득하지 못한 새입니다. 부화장에서 획득해 보세요!');
        });
      }

      this.birdGrid.appendChild(card);
    });

    // 아무것도 선택하지 않았고, 도감 탭 진입 시 첫 번째 새 자동 조명
    if (!this.selectedBirdType && state.ownedBirds.length > 0) {
      this.showBirdDetails(state.ownedBirds[0].type);
    }
  }

  // 2. 상단 덱 실시간 슬롯 미리보기 렌더링
  renderDeckPreview() {
    if (!this.deckPreviewRow) return;
    this.deckPreviewRow.innerHTML = '';
    const state = stateManager.state;

    for (let i = 0; i < 6; i++) {
      const slot = document.createElement('div');
      slot.className = 'deck-preview-slot';

      const type = state.deck[i];
      if (type) {
        slot.innerHTML = getBirdSVG(type, 26);
        slot.style.borderColor = RARITY_COLORS[BIRD_TEMPLATES[type].grade];
        slot.title = BIRD_TEMPLATES[type].name;
      } else {
        slot.textContent = '';
        slot.style.borderColor = 'rgba(255,255,255,0.05)';
      }

      this.deckPreviewRow.appendChild(slot);
    }
  }

  // 3. 특정 조류 카드 상세 전시
  showBirdDetails(type) {
    this.selectedBirdType = type;
    const state = stateManager.state;
    const owned = state.ownedBirds.find(b => b.type === type);
    const template = BIRD_TEMPLATES[type];

    if (!owned || !template) {
      this.detailPanel.classList.add('hidden');
      return;
    }

    this.detailPanel.classList.remove('hidden');

    // 그리드 하이라이트 동기화
    const cards = this.birdGrid.querySelectorAll('.bird-card');
    cards.forEach(c => {
      if (c.dataset.type === type) c.classList.add('selected');
      else c.classList.remove('selected');
    });

    // 상세 값 매핑
    this.detSvg.innerHTML = getBirdSVG(type, 70);
    this.detName.textContent = template.name;
    this.detGrade.textContent = template.grade.toUpperCase();
    this.detGrade.className = `grade-badge grade-${template.grade}`;
    this.detLevel.textContent = owned.level;
    this.detDesc.textContent = template.desc;

    // 공격 사양 계산식 (레벨 배율)
    const lvlMult = Math.pow(1.15, owned.level - 1);
    this.detAtk.textContent = Math.floor(template.baseDmg * lvlMult);
    this.detSpd.textContent = `${template.baseSpeed.toFixed(1)}s`;
    this.detRng.textContent = template.baseRange;

    // 중복 카드 수량
    const neededDuplicates = owned.level; // 다음 레벨업 필요량
    this.detCount.textContent = `${owned.count} / ${neededDuplicates}`;
    if (owned.count >= neededDuplicates) {
      this.detCount.style.color = 'var(--success-color)';
    } else {
      this.detCount.style.color = 'var(--text-muted)';
    }

    // 장착 단추 텍스트
    const isEquipped = state.deck.includes(type);
    this.btnEquip.textContent = isEquipped ? '덱에서 해제 ❌' : '덱에 장착 ⚔️';
    this.btnEquip.className = isEquipped ? 'btn btn-danger w-100 mb-2' : 'btn btn-success w-100 mb-2';

    // 업그레이드 비용 텍스트
    const cost = Math.floor(owned.level * 100 * template.upgradeCostMult);
    const costEl = document.getElementById('level-up-cost');
    if (costEl) costEl.textContent = cost;

    // 업그레이드 자격 검증 후 버튼 상태
    if (state.coins >= cost && owned.count >= neededDuplicates) {
      this.btnLevelUp.disabled = false;
      this.btnLevelUp.classList.remove('btn-secondary');
      this.btnLevelUp.classList.add('btn-primary');
    } else {
      this.btnLevelUp.disabled = true;
      this.btnLevelUp.classList.remove('btn-primary');
      this.btnLevelUp.classList.add('btn-secondary');
    }
  }
}
