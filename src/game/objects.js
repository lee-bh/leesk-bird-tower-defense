/* Bird Tower Defense - Game Objects (Tower, Enemy, Bullet, Particle) */

import { BIRD_TEMPLATES, GRADES } from '../state.js';
import { drawBirdCanvas, drawEnemyCanvas, drawBulletCanvas } from '../assets.js';

// 적(Enemy) 클래스
export class Enemy {
  constructor(type, path, waveNum) {
    this.type = type; // 'caterpillar', 'slug', 'beetle', 'bee'
    this.path = path; // [[x,y], [x,y], ...]
    this.pathIndex = 0;
    
    // 웨이브 단계에 따른 능력치 스케일링
    const hpMultiplier = Math.pow(1.22, waveNum - 1);
    const speedMultiplier = Math.min(1.5, 1.0 + (waveNum - 1) * 0.03);

    // 기본 스탯 설정
    if (type === 'slug') {
      this.baseHp = 25 * hpMultiplier;
      this.speed = 1.0 * speedMultiplier;
      this.bounty = 6;
    } else if (type === 'beetle') {
      this.baseHp = 60 * hpMultiplier;
      this.speed = 0.6 * speedMultiplier;
      this.bounty = 12;
    } else if (type === 'bee') {
      this.baseHp = 15 * hpMultiplier;
      this.speed = 1.8 * speedMultiplier;
      this.bounty = 8;
    } else {
      // caterpillar (기본)
      this.baseHp = 18 * hpMultiplier;
      this.speed = 1.2 * speedMultiplier;
      this.bounty = 5;
    }

    this.hp = this.baseHp;
    this.x = path[0][0];
    this.y = path[0][1];
    this.radius = 16;
    this.isDead = false;
    this.reachedEnd = false;
    
    // 디버프 상태
    this.slowDuration = 0;
    this.slowRatio = 1.0;
    this.stunDuration = 0;
  }

  update(dt) {
    if (this.isDead || this.reachedEnd) return;

    // 기절 처리
    if (this.stunDuration > 0) {
      this.stunDuration -= dt;
      return;
    }

    // 슬로우 처리
    if (this.slowDuration > 0) {
      this.slowDuration -= dt;
      if (this.slowDuration <= 0) {
        this.slowRatio = 1.0;
      }
    }

    const target = this.path[this.pathIndex + 1];
    if (!target) {
      this.reachedEnd = true;
      return;
    }

    // 목표 웨이포인트 방향 이동 계산
    const dx = target[0] - this.x;
    const dy = target[1] - this.y;
    const dist = Math.hypot(dx, dy);
    
    const currentSpeed = this.speed * this.slowRatio;
    const moveDist = currentSpeed * 60 * dt; // 60fps 기준 보정

    if (dist <= moveDist) {
      this.x = target[0];
      this.y = target[1];
      this.pathIndex++;
      if (this.pathIndex >= this.path.length - 1) {
        this.reachedEnd = true;
      }
    } else {
      this.x += (dx / dist) * moveDist;
      this.y += (dy / dist) * moveDist;
    }
  }

  draw(ctx, animFrame) {
    if (this.isDead || this.reachedEnd) return;
    
    // 기절 상태 표시
    if (this.stunDuration > 0) {
      ctx.save();
      ctx.fillStyle = '#f1c40f';
      ctx.font = '12px Outfit';
      ctx.fillText('💫', this.x - 6, this.y - 28);
      ctx.restore();
    }

    const hpRatio = Math.max(0, this.hp / this.baseHp);
    drawEnemyCanvas(ctx, this.type, this.x, this.y, this.radius * 2, animFrame, hpRatio, this.slowRatio);
  }

  takeDamage(amount) {
    if (this.isDead) return;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.isDead = true;
    }
  }

  applySlow(ratio, duration) {
    this.slowRatio = Math.min(this.slowRatio, ratio);
    this.slowDuration = Math.max(this.slowDuration, duration);
  }

  applyStun(duration) {
    this.stunDuration = Math.max(this.stunDuration, duration);
  }
}

// 타워(배치된 새) 클래스
export class Tower {
  constructor(type, x, y, level, stateData) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.level = level;
    
    const template = BIRD_TEMPLATES[type];
    this.name = template.name;
    this.grade = template.grade;
    this.role = template.role;
    
    // 레벨업당 스탯 상승 (복리 15%)
    const lvlMultiplier = Math.pow(1.15, level - 1);
    
    this.baseDmg = template.baseDmg * lvlMultiplier;
    this.baseRange = template.baseRange;
    this.baseCooldown = template.baseSpeed; // 초

    // 가변 스탯 (지원형 버프 등에 의해 계산됨)
    this.dmg = this.baseDmg;
    this.range = this.baseRange;
    this.cooldown = this.baseCooldown;

    this.bulletType = template.bulletType;
    this.cooldownTimer = 0;
    this.isAttacking = false;
    this.attackAnimTimer = 0;
    this.angle = 0;
  }

  update(dt, enemies, spawnBulletCallback, nearbyTowers) {
    // 쿨다운 타이머 차감
    if (this.cooldownTimer > 0) {
      this.cooldownTimer -= dt;
    }

    // 공격 애니메이션 타이머
    if (this.isAttacking) {
      this.attackAnimTimer -= dt;
      if (this.attackAnimTimer <= 0) {
        this.isAttacking = false;
      }
    }

    // 버프 리셋 (오직 버프 타워들이 실시간으로 재부여함)
    this.dmg = this.baseDmg;
    this.cooldown = this.baseCooldown;

    // 지원형(버퍼) 처리: 본인은 공격하지 않고 매 프레임 버프 오라 방사
    if (this.role === '지원형') {
      nearbyTowers.forEach(t => {
        if (t === this) return; // 자가 버프 제외
        const dist = Math.hypot(t.x - this.x, t.y - this.y);
        if (dist <= this.range) {
          if (this.type === 'pigeon') {
            t.cooldown *= 0.80; // 비둘기: 공속 +20%
          } else if (this.type === 'crane') {
            t.dmg *= 1.25; // 두루미: 공격력 +25%
          } else if (this.type === 'magpie') {
            t.range *= 1.15; // 까치: 사거리 +15%
          }
        }
      });
      return;
    }

    // 딜러/광역/방해형: 사거리 내 가장 먼저 도달한 적 조준
    let target = null;
    let maxProgress = -1;

    enemies.forEach(e => {
      if (e.isDead || e.reachedEnd) return;
      const dist = Math.hypot(e.x - this.x, e.y - this.y);
      if (dist <= this.range) {
        const progress = e.pathIndex * 1000 + Math.hypot(e.x - e.path[e.pathIndex][0], e.y - e.path[e.pathIndex][1]);
        if (progress > maxProgress) {
          maxProgress = progress;
          target = e;
        }
      }
    });

    if (target) {
      // 적 바라보기
      this.angle = Math.atan2(target.y - this.y, target.x - this.x);

      // 발사 가능 상태
      if (this.cooldownTimer <= 0) {
        this.cooldownTimer = this.cooldown;
        this.isAttacking = true;
        this.attackAnimTimer = 0.15; // 0.15초간 공격 자세 유지
        
        spawnBulletCallback(this, target);
      }
    }
  }

  draw(ctx, isSelected) {
    drawBirdCanvas(ctx, this.type, this.x, this.y, 38, this.angle, {
      level: this.level,
      isAttacking: this.isAttacking,
      isSelected: isSelected,
      range: this.range
    });

    // 지원형 아우라 시각화
    if (this.role === '지원형') {
      ctx.save();
      let auraStroke, auraFill;
      if (this.type === 'pigeon') {
        auraStroke = 'rgba(9, 132, 227, 0.15)';
        auraFill   = 'rgba(9, 132, 227, 0.02)';
      } else if (this.type === 'magpie') {
        auraStroke = 'rgba(46, 213, 115, 0.20)';
        auraFill   = 'rgba(46, 213, 115, 0.03)';
      } else {
        auraStroke = 'rgba(46, 213, 115, 0.15)';
        auraFill   = 'rgba(46, 213, 115, 0.02)';
      }
      ctx.strokeStyle = auraStroke;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = auraFill;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// 투사체(Bullet) 클래스
export class Bullet {
  constructor(tower, target) {
    this.x = tower.x;
    this.y = tower.y;
    this.type = tower.bulletType;
    this.dmg = tower.dmg;
    this.target = target;
    this.speed = 350; // px/s
    this.radius = 4;
    this.isHit = false;
    
    // 특수 속성 전달
    this.towerType = tower.type;
  }

  update(dt) {
    if (this.isHit) return;

    // 타겟이 이미 죽었을 경우 대비
    if (this.target.isDead || this.target.reachedEnd) {
      this.isHit = true;
      return;
    }

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);
    
    const moveDist = this.speed * dt;

    if (dist <= moveDist) {
      this.x = this.target.x;
      this.y = this.target.y;
      this.isHit = true;
      this.hitTarget();
    } else {
      this.x += (dx / dist) * moveDist;
      this.y += (dy / dist) * moveDist;
    }
  }

  draw(ctx) {
    if (this.isHit) return;
    drawBulletCanvas(ctx, this.type, this.x, this.y, this.radius);
  }

  hitTarget() {
    if (this.target.isDead) return;

    // 1. 단일 대상 데미지 인가
    this.target.takeDamage(this.dmg);

    // 2. 특수 디버프 적용
    if (this.towerType === 'penguin') {
      // 펭귄: 슬로우 40% 감소, 3초
      this.target.applySlow(0.6, 3.0);
    } 
    else if (this.towerType === 'cuckoo') {
      // 뻐꾸기: 15% 확률로 0.8초 기절
      if (Math.random() < 0.15) {
        this.target.applyStun(0.8);
      }
    }

    // 3. 광역 피해 (부엉이, 갈매기, 피닉스)
    if (this.towerType === 'owl' || this.towerType === 'seagull' || this.towerType === 'phoenix') {
      this.areaSplash = this.towerType === 'owl' ? 120 : this.towerType === 'phoenix' ? 150 : 80;
      this.splashDmgRatio = this.towerType === 'owl' ? 0.7 : this.towerType === 'phoenix' ? 0.9 : 0.5;
    }

    // 4. 까마귀: 50% 확률로 강력 슬로우 (50%) 2초
    if (this.towerType === 'crow') {
      if (Math.random() < 0.50) {
        this.target.applySlow(0.5, 2.0);
      }
    }

    // 5. 딱따구리: 100% 방어력 감소 (현재 체력 10% 추가 피해)
    if (this.towerType === 'woodpecker') {
      const bonusDmg = this.target.hp * 0.10;
      this.target.takeDamage(bonusDmg);
    }
  }
}

// 이펙트 파티클 클래스
export class Particle {
  constructor(x, y, color, size, vx, vy, duration) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.size = size;
    this.vx = vx;
    this.vy = vy;
    this.life = duration;
    this.maxLife = duration;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  draw(ctx) {
    if (this.life <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
