/* Bird Tower Defense - SVG Assets & Rendering System */

import { BIRD_TEMPLATES } from './state.js';

// 등급별 메인 컬러
export const RARITY_COLORS = {
  normal: '#747d8c',
  advanced: '#2ed573', // 고급 추가
  rare: '#0984e3',
  epic: '#6c5ce7',
  legendary: '#fdcb6e',
  mythic: '#ff4757'    // 신화 추가
};

// 3D 계란형 난형 SVG 렌더러 (고급: 초록, 신화: 빨강 반영)
export function getEggSVG(type, size = 40) {
  const colors = {
    normal: { base: '#f1f2f6', border: '#b2bec3', glow: 'rgba(255, 255, 255, 0.15)' },
    advanced: { base: '#2ed573', border: '#20bf6b', glow: '#2ed573' }, // 고급 (초록)
    rare: { base: '#0984e3', border: '#0652dd', glow: '#0984e3' },
    epic: { base: '#8854d0', border: '#3b3b98', glow: '#6c5ce7' },
    legendary: { base: '#f7b731', border: '#fa8231', glow: '#fdcb6e' },
    mythic: { base: '#ff4757', border: '#eb3b5a', glow: '#ff4757' }    // 신화 (빨강)
  };
  
  const col = colors[type] || colors.normal;
  const height = size * 1.25;

  return `
    <svg width="${size}" height="${height}" viewBox="0 0 40 50" style="display:inline-block; overflow:visible; filter: drop-shadow(0 0 8px ${col.glow});">
      <defs>
        <radialGradient id="egg-grad-${type}" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.75"/>
          <stop offset="45%" stop-color="${col.base}"/>
          <stop offset="100%" stop-color="${col.border}"/>
        </radialGradient>
      </defs>
      <path d="M20,4 C30,4 36,20 36,32 C36,42 29,47 20,47 C11,47 4,42 4,32 C4,20 10,4 20,4 Z" 
            fill="url(#egg-grad-${type})" 
            stroke="rgba(0,0,0,0.2)" 
            stroke-width="1" />
    </svg>
  `;
}

// 등급별 조류 세부 색상
const BIRD_COLORS = {
  sparrow: { body: '#d2b48c', wing: '#8b5a2b', belly: '#f5f5dc', beak: '#ffa500' },
  cuckoo: { body: '#a0a0a0', wing: '#707070', belly: '#e0e0e0', beak: '#e58e26' },
  woodpecker: { body: '#dfe4ea', wing: '#747d8c', belly: '#ffffff', beak: '#2f3542', crest: '#ff4757' }, // 딱따구리
  magpie: { body: '#2f3542', wing: '#1e90ff', belly: '#ffffff', beak: '#2f3542' },                         // 까치
  pigeon: { body: '#cbd5e1', wing: '#94a3b8', belly: '#f1f5f9', beak: '#fda4af', collar: '#0d9488' },
  seagull: { body: '#f8fafc', wing: '#cbd5e1', belly: '#ffffff', beak: '#facc15' },
  penguin: { body: '#1e293b', wing: '#0f172a', belly: '#ffffff', beak: '#f97316' },
  crane: { body: '#ffffff', wing: '#334155', belly: '#f1f5f9', beak: '#e2e8f0', crown: '#ef4444' },
  owl: { body: '#7c2d12', wing: '#451a03', belly: '#fed7aa', beak: '#f97316', eyeRing: '#facc15' },
  falcon: { body: '#78350f', wing: '#451a03', belly: '#fef3c7', beak: '#fbbf24' },
  phoenix: { body: '#ff6b6b', wing: '#ff9f43', belly: '#ffeaa7', beak: '#ee5253', tail: '#ff9f43' },       // 피닉스
  crow: { body: '#1e272e', wing: '#0f1418', belly: '#2c3e50', beak: '#000000', eye: '#ff4757' }            // 까마귀
};

// 1. HTML용 Bird SVG 생성기
export function getBirdSVG(type, size = 60) {
  const colors = BIRD_COLORS[type] || { body: '#ffffff', wing: '#cccccc', belly: '#eeeeee', beak: '#ffaa00' };
  
  let extraSVG = '';
  if (type === 'pigeon' && colors.collar) {
    extraSVG = `<ellipse cx="30" cy="27" rx="14" ry="4" fill="${colors.collar}" />`;
  } else if (type === 'crane' && colors.crown) {
    extraSVG = `<path d="M26,10 C26,5 34,5 34,10 Z" fill="${colors.crown}" />`;
  } else if (type === 'owl' && colors.eyeRing) {
    extraSVG = `
      <circle cx="21" cy="20" r="7" fill="${colors.eyeRing}" />
      <circle cx="39" cy="20" r="7" fill="${colors.eyeRing}" />
    `;
  } else if (type === 'woodpecker' && colors.crest) {
    extraSVG = `<path d="M25,12 Q30,2 35,12 Z" fill="${colors.crest}" />`; // 머리 빨간 깃
  } else if (type === 'phoenix' && colors.tail) {
    extraSVG = `
      <path d="M24,44 L30,55 L36,44" stroke="${colors.tail}" stroke-width="4" stroke-linecap="round" fill="none" />
      <path d="M20,44 L30,58 L40,44" stroke="#ff4757" stroke-width="2" stroke-linecap="round" fill="none" />
    `;
  }

  // 기본 눈동자 색깔 (까마귀는 빨간색 적안)
  const eyeColor = type === 'crow' ? '#ff4757' : '#1e293b';

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 60 60" style="display:block; overflow:visible;">
      <!-- 그림자 -->
      <ellipse cx="30" cy="52" rx="18" ry="4" fill="rgba(0,0,0,0.2)" />
      
      <!-- 부가 장식 (크라운 등) -->
      ${extraSVG}

      <!-- 몸통 -->
      <circle cx="30" cy="30" r="18" fill="${colors.body}" />
      <circle cx="30" cy="34" r="14" fill="${colors.belly}" />
      
      <!-- 눈 -->
      <circle cx="23" cy="20" r="3" fill="${eyeColor}" />
      <circle cx="24" cy="19" r="1" fill="#ffffff" />
      <circle cx="37" cy="20" r="3" fill="${eyeColor}" />
      <circle cx="38" cy="19" r="1" fill="#ffffff" />
      
      <!-- 부리 -->
      <polygon points="27,24 33,24 30,32" fill="${colors.beak}" />
      
      <!-- 날개 -->
      <path d="M12,30 C7,25 7,37 12,38 Z" fill="${colors.wing}" transform="rotate(-10 12 30)" />
      <path d="M48,30 C53,25 53,37 48,38 Z" fill="${colors.wing}" transform="rotate(10 48 30)" />
      
      <!-- 발 -->
      <ellipse cx="22" cy="48" rx="3" ry="2" fill="${colors.beak}" />
      <ellipse cx="38" cy="48" rx="3" ry="2" fill="${colors.beak}" />
    </svg>
  `;
}

// 2. Canvas에 새 그리기
export function drawBirdCanvas(ctx, type, x, y, size, angle = 0, state = {}) {
  const colors = BIRD_COLORS[type] || { body: '#ffffff', wing: '#cccccc', belly: '#eeeeee', beak: '#ffaa00' };
  
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // 그림자
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.45, size * 0.4, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // 버프 효과 범위 표시 (지원형일 때 범위 가이드)
  if (state.isSelected) {
    const rangeColor = (type === 'magpie') ? 'rgba(46, 213, 115, 0.3)' : 'rgba(108, 92, 231, 0.3)';
    const rangeFill = (type === 'magpie') ? 'rgba(46, 213, 115, 0.05)' : 'rgba(108, 92, 231, 0.05)';
    ctx.strokeStyle = rangeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, state.range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = rangeFill;
    ctx.fill();
  }

  // 1. 머리 장식
  if (type === 'crane' && colors.crown) {
    ctx.fillStyle = colors.crown;
    ctx.beginPath();
    ctx.arc(0, -size * 0.5, size * 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'woodpecker' && colors.crest) {
    ctx.fillStyle = colors.crest;
    ctx.beginPath();
    ctx.moveTo(-size * 0.1, -size * 0.45);
    ctx.quadraticCurveTo(0, -size * 0.65, size * 0.1, -size * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  // 2. 피닉스 꼬리깃발
  if (type === 'phoenix' && colors.tail) {
    ctx.strokeStyle = colors.tail;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.4);
    ctx.lineTo(0, size * 0.6);
    ctx.stroke();

    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-size * 0.15, size * 0.4);
    ctx.lineTo(-size * 0.2, size * 0.55);
    ctx.moveTo(size * 0.15, size * 0.4);
    ctx.lineTo(size * 0.2, size * 0.55);
    ctx.stroke();
  }

  // 3. 몸통
  ctx.fillStyle = colors.body;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
  ctx.fill();

  // 4. 배
  ctx.fillStyle = colors.belly;
  ctx.beginPath();
  ctx.arc(0, size * 0.08, size * 0.35, 0, Math.PI * 2);
  ctx.fill();

  // 목걸이/카라 (비둘기)
  if (type === 'pigeon' && colors.collar) {
    ctx.fillStyle = colors.collar;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.1, size * 0.3, size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. 눈과 안경/안광 효과
  if (type === 'owl' && colors.eyeRing) {
    ctx.fillStyle = colors.eyeRing;
    ctx.beginPath();
    ctx.arc(-size * 0.18, -size * 0.18, size * 0.15, 0, Math.PI * 2);
    ctx.arc(size * 0.18, -size * 0.18, size * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // 실제 눈동자 (까마귀는 붉은색)
  ctx.fillStyle = type === 'crow' ? '#ff4757' : '#1e293b';
  ctx.beginPath();
  ctx.arc(-size * 0.18, -size * 0.18, size * 0.07, 0, Math.PI * 2);
  ctx.arc(size * 0.18, -size * 0.18, size * 0.07, 0, Math.PI * 2);
  ctx.fill();

  // 하이라이트
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-size * 0.20, -size * 0.20, size * 0.02, 0, Math.PI * 2);
  ctx.arc(size * 0.16, -size * 0.20, size * 0.02, 0, Math.PI * 2);
  ctx.fill();

  // 6. 부리
  ctx.fillStyle = colors.beak;
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, -size * 0.08);
  ctx.lineTo(size * 0.08, -size * 0.08);
  ctx.lineTo(0, size * 0.1);
  ctx.closePath();
  ctx.fill();

  // 7. 날개
  const wingOffset = state.isAttacking ? Math.sin(Date.now() * 0.05) * 8 : 0;
  ctx.save();
  ctx.fillStyle = colors.wing;
  ctx.translate(-size * 0.4, 0);
  ctx.rotate(Math.PI / 6 + wingOffset * Math.PI / 180);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.12, size * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = colors.wing;
  ctx.translate(size * 0.4, 0);
  ctx.rotate(-Math.PI / 6 - wingOffset * Math.PI / 180);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.12, size * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 8. 발
  ctx.fillStyle = colors.beak;
  ctx.beginPath();
  ctx.arc(-size * 0.15, size * 0.42, size * 0.07, 0, Math.PI * 2);
  ctx.arc(size * 0.15, size * 0.42, size * 0.07, 0, Math.PI * 2);
  ctx.fill();

  // 9. 레벨 텍스트 표기
  if (state.level) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Outfit';
    ctx.textAlign = 'center';
    ctx.fillText(`Lv.${state.level}`, 0, size * 0.65);
  }

  ctx.restore();
}

// 3. Canvas에 적(벌레) 그리기
export function drawEnemyCanvas(ctx, type, x, y, size, animFrame, hpRatio, speedDebuff = 1) {
  ctx.save();
  ctx.translate(x, y);

  const isSlowed = speedDebuff < 1;
  const offset = Math.sin(animFrame * 0.15) * 4;

  if (type === 'slug') {
    ctx.fillStyle = isSlowed ? '#0984e3' : '#a8e6cf';
    ctx.beginPath();
    ctx.ellipse(-size * 0.1, size * 0.2, size * 0.4, size * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isSlowed ? '#74b9ff' : '#dcedc1';
    ctx.beginPath();
    ctx.arc(size * 0.2, size * 0.1 + offset * 0.3, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isSlowed ? '#74b9ff' : '#dcedc1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size * 0.15, size * 0.05);
    ctx.lineTo(size * 0.15, -size * 0.15);
    ctx.moveTo(size * 0.25, size * 0.05);
    ctx.lineTo(size * 0.25, -size * 0.15);
    ctx.stroke();
  } 
  else if (type === 'beetle') {
    ctx.fillStyle = isSlowed ? '#2d3436' : '#5758bb';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.38, size * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-size * 0.38, 0);
    ctx.lineTo(size * 0.38, 0);
    ctx.stroke();

    ctx.fillStyle = isSlowed ? '#0984e3' : '#1287a5';
    ctx.beginPath();
    ctx.moveTo(size * 0.38, -size * 0.1);
    ctx.lineTo(size * 0.55, -size * 0.15);
    ctx.lineTo(size * 0.38, size * 0.1);
    ctx.lineTo(size * 0.55, size * 0.15);
    ctx.fill();
  } 
  else if (type === 'bee') {
    ctx.fillStyle = isSlowed ? '#0984e3' : '#ffd32a';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.35, size * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#000000';
    ctx.fillRect(-size * 0.15, -size * 0.22, size * 0.08, size * 0.44);
    ctx.fillRect(size * 0.05, -size * 0.22, size * 0.08, size * 0.44);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.save();
    ctx.translate(0, -size * 0.2);
    ctx.rotate(Math.sin(animFrame * 0.5) * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.1, size * 0.25, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } 
  else {
    ctx.fillStyle = isSlowed ? '#0984e3' : '#0be881';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-size * 0.25 + i * size * 0.18, Math.sin(animFrame * 0.2 + i) * 2, size * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 눈
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(size * 0.2, -size * 0.05, 3, 0, Math.PI * 2);
  ctx.fill();

  // 체력 바
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(-size * 0.4, -size * 0.55, size * 0.8, 5);
  ctx.fillStyle = hpRatio > 0.5 ? '#2ed573' : (hpRatio > 0.2 ? '#ffa500' : '#ff4757');
  ctx.fillRect(-size * 0.4, -size * 0.55, size * 0.8 * hpRatio, 5);

  ctx.restore();
}

// 4. 투사체 그리기
export function drawBulletCanvas(ctx, type, x, y, size) {
  ctx.save();
  ctx.translate(x, y);

  if (type === 'snow_bullet') {
    ctx.fillStyle = '#00ffff';
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'magic_bullet') {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 2);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.3, '#a29bfe');
    glow.addColorStop(1, 'rgba(108, 92, 231, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 2.5, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'potato_bullet') {
    ctx.fillStyle = '#fdcb6e';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.5, size, Math.PI/4, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'feather_bullet') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-size * 1.5, 0);
    ctx.lineTo(size * 1.5, 0);
    ctx.stroke();
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.2, size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } 
  else if (type === 'slash_bullet') {
    ctx.fillStyle = '#ffeaa7';
    ctx.beginPath();
    ctx.moveTo(size * 2, 0);
    ctx.lineTo(-size, -size * 0.8);
    ctx.lineTo(-size * 0.5, 0);
    ctx.lineTo(-size, size * 0.8);
    ctx.closePath();
    ctx.fill();
  }
  else if (type === 'wood_bullet') {
    // 나무가시 (딱따구리 탄환)
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(size * 2, 0);
    ctx.lineTo(-size, -size * 0.4);
    ctx.lineTo(-size, size * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  else if (type === 'leaf_bullet') {
    // 나뭇잎 (까치 탄환)
    ctx.fillStyle = '#2ed573';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.4, size * 0.7, Math.PI/6, 0, Math.PI * 2);
    ctx.fill();
  }
  else if (type === 'fire_bullet') {
    // 불꽃 탄환 (피닉스)
    const fire = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 2.5);
    fire.addColorStop(0, '#ffffff');
    fire.addColorStop(0.3, '#ff7675');
    fire.addColorStop(0.8, '#ff3030');
    fire.addColorStop(1, 'rgba(255, 48, 48, 0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.arc(0, 0, size * 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  else if (type === 'dark_bullet') {
    // 어둠의 기운 탄환 (까마귀)
    const dark = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 2);
    dark.addColorStop(0, '#ff4757'); // 붉은 적안 불빛
    dark.addColorStop(0.3, '#2f3542');
    dark.addColorStop(0.8, '#1e272e');
    dark.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 0, size * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  else {
    ctx.fillStyle = '#ffeaa7';
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// 5. 농작물 성장 상태 SVG 생성
export function getCropSVG(type, stage) {
  let mainColor = '#00b894';
  
  if (type === 'advanced') {
    mainColor = '#2ed573';
  } else if (type === 'premium') {
    mainColor = '#e84393';
  }

  if (stage === 'sprout') {
    return `
      <svg width="60" height="60" viewBox="0 0 60 60">
        <ellipse cx="30" cy="50" rx="20" ry="6" fill="#8b5a2b" />
        <path d="M30,50 C30,40 28,35 25,30" stroke="#00b894" stroke-width="4" fill="none" stroke-linecap="round" />
        <path d="M25,30 C20,25 25,20 28,25 C28,25 25,30 25,30 Z" fill="#55efc4" />
        <path d="M25,33 C30,30 35,32 32,37 C32,37 28,35 25,33 Z" fill="#55efc4" />
      </svg>
    `;
  } else if (stage === 'growing') {
    return `
      <svg width="60" height="60" viewBox="0 0 60 60">
        <ellipse cx="30" cy="50" rx="22" ry="7" fill="#8b5a2b" />
        <path d="M30,50 Q32,35 28,22" stroke="#00b894" stroke-width="6" fill="none" stroke-linecap="round" />
        <path d="M28,22 Q20,15 15,22 Q22,28 28,22" fill="#55efc4" />
        <path d="M30,38 Q42,32 40,42 Q32,45 30,38" fill="#55efc4" />
      </svg>
    `;
  } else {
    let fruit = '';
    if (type === 'basic') {
      fruit = `<circle cx="28" cy="20" r="8" fill="#ff7675" />`;
    } else if (type === 'advanced') {
      fruit = `
        <ellipse cx="22" cy="18" rx="7" ry="9" fill="#ff9f43" />
        <ellipse cx="34" cy="22" rx="6" ry="8" fill="#ff9f43" />
      `;
    } else {
      fruit = `
        <circle cx="28" cy="12" r="6" fill="#fd79a8" />
        <circle cx="20" cy="20" r="6" fill="#fd79a8" />
        <circle cx="36" cy="20" r="6" fill="#fd79a8" />
        <circle cx="28" cy="28" r="6" fill="#fd79a8" />
        <circle cx="28" cy="20" r="6" fill="#ffeaa7" />
      `;
    }

    return `
      <svg width="60" height="60" viewBox="0 0 60 60">
        <ellipse cx="30" cy="50" rx="22" ry="7" fill="#8b5a2b" />
        <path d="M30,50 Q33,30 28,20" stroke="#00b894" stroke-width="7" fill="none" stroke-linecap="round" />
        <path d="M30,40 Q15,35 18,43" stroke="#00b894" stroke-width="4" fill="none" />
        <path d="M30,32 Q45,28 42,36" stroke="#00b894" stroke-width="4" fill="none" />
        ${fruit}
      </svg>
    `;
  }
}
