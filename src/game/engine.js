/* Bird Tower Defense - Game Engine */

import { stateManager, BIRD_TEMPLATES } from '../state.js';
import { Enemy, Tower, Bullet, Particle } from './objects.js';

export class GameEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.isRunning = false;
    
    // 배율 (배속 기능 x1, x2)
    this.timeScale = 1.0;

    // 경로 정의: S자 커브 길
    this.path = [
      [0, 140],
      [240, 140],
      [240, 340],
      [520, 340],
      [520, 200],
      [800, 200]
    ];

    // 배치 가능 고정 슬롯
    this.slots = [
      { id: 0, x: 120, y: 220, tower: null },
      { id: 1, x: 200, y: 80, tower: null },
      { id: 2, x: 300, y: 200, tower: null },
      { id: 3, x: 180, y: 340, tower: null },
      { id: 4, x: 320, y: 410, tower: null },
      { id: 5, x: 440, y: 270, tower: null },
      { id: 6, x: 440, y: 130, tower: null },
      { id: 7, x: 600, y: 130, tower: null },
      { id: 8, x: 600, y: 270, tower: null },
      { id: 9, x: 700, y: 270, tower: null }
    ];

    this.slotRadius = 24;

    // 실시간 게임 상태
    this.resetMatch();

    // 입력 관리
    this.selectedDeckBird = null; // 덱에서 선택한 배치 대기 상태인 새
    this.selectedTower = null;    // 이미 배치되어 선택한 맵 상의 타워

    // 이벤트 리스너 등록
    this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
  }

  resetMatch() {
    this.towers = [];
    this.enemies = [];
    this.bullets = [];
    this.particles = [];
    
    // 매치 내 전용 재화 및 상태
    this.feathers = 150; // 기본 배치 깃털
    this.gateHp = 20;
    this.maxGateHp = 20;
    this.wave = 0;
    
    this.enemiesToSpawn = [];
    this.spawnTimer = 0;
    this.spawnInterval = 1.0; // 1초 간격 스폰

    this.isWaveActive = false;
    this.animFrame = 0;
    this.selectedTower = null;
    this.selectedDeckBird = null;

    // 슬롯 초기화
    this.slots.forEach(s => s.tower = null);

    this.updateUI();
  }

  // 1. 디펜스 상태 UI 갱신 함수
  updateUI() {
    const elWave = document.getElementById('current-wave');
    const elEnemies = document.getElementById('remaining-enemies');
    const elGateHp = document.getElementById('gate-hp');
    const elGateHpBar = document.getElementById('gate-hp-bar');
    const elStartWave = document.getElementById('btn-start-wave');
    
    if (elWave) elWave.textContent = this.wave;
    if (elEnemies) elEnemies.textContent = this.enemiesToSpawn.length + this.enemies.filter(e => !e.isDead && !e.reachedEnd).length;
    if (elGateHp) elGateHp.textContent = Math.max(0, this.gateHp);
    
    if (elGateHpBar) {
      const pct = Math.max(0, (this.gateHp / this.maxGateHp) * 100);
      elGateHpBar.style.width = `${pct}%`;
    }

    if (elStartWave) {
      if (this.isWaveActive) {
        elStartWave.textContent = '방어 중...';
        elStartWave.disabled = true;
        elStartWave.classList.remove('btn-glow');
      } else {
        elStartWave.textContent = '웨이브 시작';
        elStartWave.disabled = false;
        elStartWave.classList.add('btn-glow');
      }
    }

    // 깃털 재화 UI 반영 (HTML에 추가된 깃털 바)
    const elFeathers = document.getElementById('battle-feathers');
    if (elFeathers) {
      elFeathers.textContent = this.feathers;
    }

    // 덱 슬롯 배치 비용 색상 갱신 (깃털 증감 시 실시간 반영)
    const deckSlots = document.querySelectorAll('#defense-deck .deck-slot');
    deckSlots.forEach(slot => {
      const type = slot.dataset.type;
      if (!type) return;
      const cost = this.getTowerFeatherCost(type);
      const canAfford = this.feathers >= cost;
      const costEl = slot.querySelector('.deck-slot-cost');
      if (costEl) {
        costEl.className = `deck-slot-cost ${canAfford ? 'cost-ok' : 'cost-no'}`;
      }
      slot.classList.toggle('deck-slot-poor', !canAfford);
    });

    this.renderSelectedTowerPanel();
  }

  // 2. 웨이브 데이터 생성 및 시작
  startWave() {
    if (this.isWaveActive) return;

    this.wave++;
    this.isWaveActive = true;
    
    // 웨이브별 몬스터 리스트 구성
    const enemyList = [];
    const count = 4 + this.wave * 2;
    
    for (let i = 0; i < count; i++) {
      // 웨이브 단계별 몬스터 등장 분포
      let type = 'caterpillar';
      const rand = Math.random();
      
      if (this.wave >= 2 && rand > 0.8) {
        type = 'bee';
      }
      if (this.wave >= 3 && rand > 0.6 && rand <= 0.8) {
        type = 'slug';
      }
      if (this.wave >= 4 && rand > 0.4 && rand <= 0.6) {
        type = 'beetle';
      }
      
      enemyList.push(type);
    }

    this.enemiesToSpawn = enemyList;
    this.spawnTimer = 0;
    this.spawnInterval = Math.max(0.4, 1.2 - this.wave * 0.05); // 갈수록 스폰 속도 빨라짐

    this.updateUI();
  }

  // 3. 루프 핵심 (업데이트 및 렌더링)
  tick(dt) {
    // 배속 처리
    const scaledDt = dt * this.timeScale;
    
    this.animFrame++;

    if (this.isWaveActive) {
      this.updateWave(scaledDt);
    }

    // 오브젝트 업데이트
    this.updateObjects(scaledDt);

    // 그리기
    this.draw();

    // 상태 변화 감지 및 UI 주기적 갱신
    if (this.animFrame % 10 === 0) {
      this.updateUI();
    }
  }

  updateWave(dt) {
    // 몬스터 스폰 스케줄링
    if (this.enemiesToSpawn.length > 0) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= this.spawnInterval) {
        this.spawnTimer = 0;
        const nextEnemyType = this.enemiesToSpawn.shift();
        this.enemies.push(new Enemy(nextEnemyType, this.path, this.wave));
      }
    }

    // 웨이브 종료 감지 (스폰 완료 및 맵에 남은 적 전멸)
    if (this.enemiesToSpawn.length === 0) {
      const activeEnemies = this.enemies.filter(e => !e.isDead && !e.reachedEnd);
      if (activeEnemies.length === 0) {
        this.isWaveActive = false;
        
        // 웨이브 성공 보상 지급
        const coinReward = 40 + this.wave * 15;
        const gemReward = this.wave % 5 === 0 ? 5 : 1; // 5웨이브마다 젬 추가
        stateManager.addCoins(coinReward);
        stateManager.addGems(gemReward);
        stateManager.addExp(20);
        
        // 디펜스 매치 내 깃털 보너스
        this.feathers += 40 + this.wave * 5;
        
        // 10% 확률로 알 획득
        if (Math.random() < 0.15) {
          const eggTypes = ['normal', 'normal', 'rare'];
          const rolledType = eggTypes[Math.floor(Math.random() * eggTypes.length)];
          stateManager.addEgg(rolledType);
        }

        // 최고 도달 기록 저장
        if (this.wave > stateManager.state.highWave) {
          stateManager.state.highWave = this.wave;
          stateManager.save();
        }

        this.updateUI();
      }
    }
  }

  updateObjects(dt) {
    // 1. 적 이동 및 사망 검증
    this.enemies.forEach(e => {
      e.update(dt);
      if (e.reachedEnd) {
        this.gateHp--;
        if (this.gateHp <= 0) {
          this.triggerGameOver();
        }
      }
    });

    // 제거 대상 정리
    const killedEnemies = this.enemies.filter(e => e.isDead);
    killedEnemies.forEach(e => {
      // 깃털 및 경험치 보너스 획득
      this.feathers += e.bounty;
      
      // 데스 파티클 폭발
      for (let i = 0; i < 6; i++) {
        this.particles.push(new Particle(
          e.x, e.y,
          '#ff7675', 2 + Math.random() * 3,
          (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80,
          0.4 + Math.random() * 0.3
        ));
      }
    });

    this.enemies = this.enemies.filter(e => !e.isDead && !e.reachedEnd);

    // 2. 타워 공격 관리
    this.towers.forEach(t => {
      t.update(dt, this.enemies, (tower, target) => {
        // 투사체 생성 콜백
        this.bullets.push(new Bullet(tower, target));
        
        // 날갯짓 날아가는 작은 깃털 파티클
        this.particles.push(new Particle(
          tower.x, tower.y,
          'rgba(255,255,255,0.4)', 2,
          (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40,
          0.3
        ));
      }, this.towers);
    });

    // 3. 투사체 이동 및 충돌
    this.bullets.forEach(b => {
      b.update(dt);
      
      if (b.isHit) {
        // 광역 스플래시 데미지 처리
        if (b.areaSplash && b.splashDmgRatio) {
          this.enemies.forEach(e => {
            const dist = Math.hypot(e.x - b.x, e.y - b.y);
            if (dist <= b.areaSplash) {
              e.takeDamage(b.dmg * b.splashDmgRatio);
            }
          });

          // 스플래시 파티클 연출
          const pColor = b.towerType === 'owl' ? '#a29bfe' : '#ffeaa7';
          const pCount = b.towerType === 'owl' ? 12 : 6;
          for (let i = 0; i < pCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = Math.random() * 120 + 30;
            this.particles.push(new Particle(
              b.x, b.y,
              pColor, 2.5 + Math.random() * 2,
              Math.cos(angle) * spd, Math.sin(angle) * spd,
              0.5 + Math.random() * 0.3
            ));
          }
        } else {
          // 단일 충돌 불꽃 이펙트
          for (let i = 0; i < 3; i++) {
            this.particles.push(new Particle(
              b.x, b.y,
              '#ffeaa7', 2,
              (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60,
              0.2
            ));
          }
        }
      }
    });
    this.bullets = this.bullets.filter(b => !b.isHit);

    // 4. 파티클 수명 처리
    this.particles.forEach(p => p.update(dt));
    this.particles = this.particles.filter(p => p.life > 0);
  }

  // 4. 게임 오버
  triggerGameOver() {
    this.isRunning = false;
    const overlay = document.getElementById('game-overlay');
    const title = document.getElementById('overlay-title');
    const subtitle = document.getElementById('overlay-subtitle');
    
    if (title) title.textContent = '성문 파괴!';
    if (subtitle) subtitle.textContent = `웨이브 ${this.wave} 단계 방어에 실패했습니다.`;
    if (overlay) overlay.classList.remove('game-overlay-hidden');
  }

  // 5. 그리기 핵심
  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // 배경 청소
    ctx.fillStyle = '#14141d';
    ctx.fillRect(0, 0, w, h);

    // 잔디 질감 격자 배경 데코레이션
    ctx.strokeStyle = '#1a1a26';
    ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 40; y < h; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // 1. 적 경로 맵 드로잉
    ctx.save();
    ctx.strokeStyle = '#3d2511'; // 도로 색
    ctx.lineWidth = 32;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // 길 외곽 그림자
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 10;
    
    ctx.beginPath();
    ctx.moveTo(this.path[0][0], this.path[0][1]);
    for (let i = 1; i < this.path.length; i++) {
      ctx.lineTo(this.path[i][0], this.path[i][1]);
    }
    ctx.stroke();
    ctx.restore();

    // 안쪽 길 디테일선
    ctx.save();
    ctx.strokeStyle = '#573b22';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(this.path[0][0], this.path[0][1]);
    for (let i = 1; i < this.path.length; i++) {
      ctx.lineTo(this.path[i][0], this.path[i][1]);
    }
    ctx.stroke();
    ctx.restore();

    // 2. 포탈 성문 그리기
    // 출발 포탈
    ctx.fillStyle = '#26af5a';
    ctx.beginPath(); ctx.arc(0, 140, 20, 0, Math.PI * 2); ctx.fill();
    // 성문 (목표지점)
    ctx.fillStyle = '#ff4757';
    ctx.beginPath(); ctx.arc(800, 200, 25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14141d';
    ctx.beginPath(); ctx.arc(800, 200, 15, 0, Math.PI * 2); ctx.fill();

    // 3. 타워 배치 슬롯 (파란색 디스크 원)
    this.slots.forEach(slot => {
      const isHovered = false; // 마우스 호버 처리 가능
      ctx.save();
      
      if (slot.tower) {
        // 이미 타워가 배치된 경우 원 그리지 않음
      } else {
        // 비어있는 배치 가능 슬롯 표시
        ctx.strokeStyle = this.selectedDeckBird ? 'rgba(0, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(slot.x, slot.y, this.slotRadius, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.fillStyle = this.selectedDeckBird ? 'rgba(0, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.02)';
        ctx.beginPath();
        ctx.arc(slot.x, slot.y, this.slotRadius, 0, Math.PI * 2);
        ctx.fill();
        
        // 중앙 조준 마크
        ctx.fillStyle = this.selectedDeckBird ? 'rgba(0, 255, 255, 0.3)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(slot.x, slot.y, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    // 4. 타워 렌더링
    this.towers.forEach(t => {
      const isSelected = this.selectedTower === t;
      t.draw(ctx, isSelected);
    });

    // 5. 몬스터 렌더링
    this.enemies.forEach(e => e.draw(ctx, this.animFrame));

    // 6. 투사체 렌더링
    this.bullets.forEach(b => b.draw(ctx));

    // 7. 이펙트 파티클 렌더링
    this.particles.forEach(p => p.draw(ctx));
  }

  // 6. 마우스/터치 클릭 충돌 처리
  handleCanvasClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const clickY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    // 1. 배치된 타워 선택 클릭 감지
    let clickedTower = null;
    this.towers.forEach(t => {
      const dist = Math.hypot(t.x - clickX, t.y - clickY);
      if (dist <= 24) {
        clickedTower = t;
      }
    });

    if (clickedTower) {
      this.selectedTower = clickedTower;
      this.selectedDeckBird = null; // 덱 배치 모드 취소
      
      // 덱 슬롯 활성 스타일 초기화
      const slots = document.querySelectorAll('.deck-slot');
      slots.forEach(s => s.classList.remove('selected'));
      
      this.updateUI();
      return;
    }

    // 2. 타워 배치 가능 슬롯 클릭 감지
    let clickedSlot = null;
    this.slots.forEach(s => {
      const dist = Math.hypot(s.x - clickX, s.y - clickY);
      if (dist <= this.slotRadius) {
        clickedSlot = s;
      }
    });

    if (clickedSlot) {
      // 이미 타워가 있는 슬롯인 경우 선택됨으로 전환
      if (clickedSlot.tower) {
        this.selectedTower = clickedSlot.tower;
        this.selectedDeckBird = null;
        this.updateUI();
        return;
      }

      // 비어있고 덱의 새가 선택된 경우 설치 진행
      if (this.selectedDeckBird) {
        const type = this.selectedDeckBird;
        const owned = stateManager.state.ownedBirds.find(b => b.type === type);
        const level = owned ? owned.level : 1;
        
        // 소모 깃털 비용 계산
        const cost = this.getTowerFeatherCost(type);
        
        if (this.feathers >= cost) {
          this.feathers -= cost;
          
          const newTower = new Tower(type, clickedSlot.x, clickedSlot.y, level);
          this.towers.push(newTower);
          clickedSlot.tower = newTower;
          
          // 파티클 생성 피드백
          for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = Math.random() * 50 + 20;
            this.particles.push(new Particle(
              clickedSlot.x, clickedSlot.y,
              '#00ffff', 2,
              Math.cos(angle) * spd, Math.sin(angle) * spd,
              0.4
            ));
          }

          // 배치 완료 후 해제
          this.selectedDeckBird = null;
          const slots = document.querySelectorAll('.deck-slot');
          slots.forEach(s => s.classList.remove('selected'));
          
          this.updateUI();
        } else {
          // 깃털 부족 알림 시각화 (임시 붉은 플래시 같은 연출 가능)
          this.particles.push(new Particle(
            clickedSlot.x, clickedSlot.y,
            '#ff4757', 4,
            0, -10, 0.5
          ));
        }
      } else {
        // 선택 해제
        this.selectedTower = null;
        this.updateUI();
      }
      return;
    }

    // 아무것도 아닌 빈 공간 클릭 시 선택 취소
    this.selectedTower = null;
    this.selectedDeckBird = null;
    const slots = document.querySelectorAll('.deck-slot');
    slots.forEach(s => s.classList.remove('selected'));
    this.updateUI();
  }

  // 타워 깃털 소모 비용 정의
  getTowerFeatherCost(type) {
    const costs = {
      sparrow: 50,
      cuckoo: 70,
      woodpecker: 80,
      magpie: 90,
      pigeon: 100,
      seagull: 120,
      penguin: 150,
      crane: 180,
      owl: 250,
      falcon: 300,
      phoenix: 350,
      crow: 300
    };
    return costs[type] || 50;
  }

  // 타워 인게임(깃털) 업그레이드 비용 정의
  getTowerUpgradeFeatherCost(tower) {
    // 기본 배치 비용의 1.2배씩 누적 상승
    const base = this.getTowerFeatherCost(tower.type);
    return Math.floor(base * 0.8 * tower.level);
  }

  // 7. 선택 타워 정보 판넬(HTML) 업데이트
  renderSelectedTowerPanel() {
    const panel = document.getElementById('selected-tower-panel');
    if (!panel) return;

    if (!this.selectedTower) {
      panel.classList.add('hidden');
      return;
    }

    panel.classList.remove('hidden');

    const t = this.selectedTower;
    const nameEl = document.getElementById('sel-tower-name');
    const gradeEl = document.getElementById('sel-tower-grade');
    const levelEl = document.getElementById('sel-tower-level');
    const dmgEl = document.getElementById('sel-tower-dmg');
    const dmgNextEl = document.getElementById('sel-tower-dmg-next');
    const speedEl = document.getElementById('sel-tower-speed');
    const upgradeCostEl = document.getElementById('upgrade-cost');
    const sellValueEl = document.getElementById('sell-value');

    nameEl.textContent = t.name;
    gradeEl.textContent = t.grade;
    gradeEl.className = `grade-badge grade-${t.grade}`;
    levelEl.textContent = t.level;
    
    // 스탯 계산
    dmgEl.textContent = Math.floor(t.dmg);
    const nextDmg = Math.floor(t.dmg * 1.15) - Math.floor(t.dmg);
    dmgNextEl.textContent = nextDmg;

    // 공격 속도 표시 (초당 공격 횟수)
    speedEl.textContent = (1 / t.cooldown).toFixed(1);

    const upgradeCost = this.getTowerUpgradeFeatherCost(t);
    const sellVal = Math.floor((this.getTowerFeatherCost(t.type) + (t.level - 1) * upgradeCost * 0.5) * 0.5);

    upgradeCostEl.textContent = upgradeCost;
    sellValueEl.textContent = sellVal;

    // 업그레이드 단추 연결
    const upgradeBtn = document.getElementById('btn-upgrade-tower');
    if (this.feathers < upgradeCost) {
      upgradeBtn.disabled = true;
      upgradeBtn.classList.remove('btn-primary');
      upgradeBtn.classList.add('btn-secondary');
    } else {
      upgradeBtn.disabled = false;
      upgradeBtn.classList.remove('btn-secondary');
      upgradeBtn.classList.add('btn-primary');
    }
  }

  // 타워 업그레이드 실행
  upgradeSelectedTower() {
    if (!this.selectedTower) return;
    const t = this.selectedTower;
    const cost = this.getTowerUpgradeFeatherCost(t);
    if (this.feathers >= cost) {
      this.feathers -= cost;
      t.level++;
      
      // 스탯 갱신
      t.dmg = t.dmg * 1.15;
      
      // 레벨업 깃털 이펙트
      for (let i = 0; i < 10; i++) {
        this.particles.push(new Particle(
          t.x, t.y,
          '#fdcb6e', 2.5,
          (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50 - 30,
          0.5
        ));
      }

      this.updateUI();
    }
  }

  // 타워 판매 실행
  sellSelectedTower() {
    if (!this.selectedTower) return;
    const t = this.selectedTower;
    const upgradeCost = this.getTowerUpgradeFeatherCost(t);
    const sellVal = Math.floor((this.getTowerFeatherCost(t.type) + (t.level - 1) * upgradeCost * 0.5) * 0.5);

    // 깃털 환급
    this.feathers += sellVal;

    // 슬롯 해제
    const slot = this.slots.find(s => s.tower === t);
    if (slot) slot.tower = null;

    // 타워 배열에서 제거
    this.towers = this.towers.filter(tow => tow !== t);

    // 흙먼지 연출
    for (let i = 0; i < 6; i++) {
      this.particles.push(new Particle(
        t.x, t.y,
        '#8b5a2b', 3,
        (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 20,
        0.4
      ));
    }

    this.selectedTower = null;
    this.updateUI();
  }

  // 웨이브 강제 승리 (디버그 치트용)
  cheatWinWave() {
    if (!this.isWaveActive) return;
    this.enemies.forEach(e => e.takeDamage(99999));
    this.enemiesToSpawn = [];
    this.updateUI();
  }
}
