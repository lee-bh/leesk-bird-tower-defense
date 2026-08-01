import { runState } from '../state/runStore';
import type { PrecomputedPath } from '../systems/combat/pathing';
import { pointAtProgress } from '../systems/combat/pathing';
import { getMonsterPosition } from '../systems/combat/targeting';
import { BIRD_REGISTRY } from '../data/birds';
import { MONSTER_REGISTRY } from '../data/monsters';
import { GRADE_COLOR } from '../types/common';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../data/stages';

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let pathCacheForRender: PrecomputedPath | null = null;

export function initRenderer(canvasEl: HTMLCanvasElement) {
  canvas = canvasEl;
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

export function setRenderPath(path: PrecomputedPath | null) {
  pathCacheForRender = path;
}

/**
 * Re-measures the canvas against its parent. Must be called again whenever the battle screen
 * transitions from display:none to visible (e.g. on navigation) — its parent reports a 0x0
 * rect while hidden, so sizing done at mount time (while another screen is active) is wrong.
 */
export function resizeCanvas() {
  if (!canvas) return;
  const rect = canvas.parentElement?.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = rect && rect.width > 0 ? rect.width : WORLD_WIDTH;
  const h = rect && rect.height > 0 ? rect.height : WORLD_HEIGHT;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}

/** Maps world (960x540 logical) coordinates to actual canvas pixel space, preserving aspect ratio (letterboxed). */
export function worldToScreen(x: number, y: number): { x: number; y: number; scale: number } {
  if (!canvas) return { x, y, scale: 1 };
  const dpr = window.devicePixelRatio || 1;
  const cw = canvas.width / dpr;
  const ch = canvas.height / dpr;
  const scale = Math.min(cw / WORLD_WIDTH, ch / WORLD_HEIGHT);
  const offsetX = (cw - WORLD_WIDTH * scale) / 2;
  const offsetY = (ch - WORLD_HEIGHT * scale) / 2;
  return { x: x * scale + offsetX, y: y * scale + offsetY, scale };
}

export function screenToWorld(px: number, py: number): { x: number; y: number } {
  if (!canvas) return { x: px, y: py };
  const dpr = window.devicePixelRatio || 1;
  const cw = canvas.width / dpr;
  const ch = canvas.height / dpr;
  const scale = Math.min(cw / WORLD_WIDTH, ch / WORLD_HEIGHT);
  const offsetX = (cw - WORLD_WIDTH * scale) / 2;
  const offsetY = (ch - WORLD_HEIGHT * scale) / 2;
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}

function drawEmoji(c: CanvasRenderingContext2D, emoji: string, x: number, y: number, size: number) {
  c.font = `${size}px serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(emoji, x, y);
}

export function renderBattle() {
  if (!canvas || !ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.save();
  ctx.scale(dpr, dpr);
  const cw = canvas.width / dpr;
  const ch = canvas.height / dpr;
  ctx.fillStyle = '#0a2a12';
  ctx.fillRect(0, 0, cw, ch);

  if (pathCacheForRender) {
    const pts = pathCacheForRender.points.map((p) => worldToScreen(p.x, p.y));
    ctx.strokeStyle = '#5b4322';
    ctx.lineWidth = Math.max(18, 26 * (pts[0]?.scale ?? 1));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx!.moveTo(p.x, p.y) : ctx!.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.strokeStyle = '#7a5c33';
    ctx.lineWidth = Math.max(10, 16 * (pts[0]?.scale ?? 1));
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx!.moveTo(p.x, p.y) : ctx!.lineTo(p.x, p.y)));
    ctx.stroke();

    // castle marker at path end
    const end = pts[pts.length - 1];
    ctx.font = `${28 * end.scale}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏰', end.x, end.y);
  }

  // hazard zones
  for (const hz of runState.hazardZones) {
    const p = worldToScreen(hz.position.x, hz.position.y);
    ctx.fillStyle = 'rgba(255,90,40,0.25)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, hz.radius * p.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // temp structures
  for (const st of runState.tempStructures) {
    const p = worldToScreen(st.position.x, st.position.y);
    drawEmoji(ctx, '🗼', p.x, p.y, 24 * p.scale);
  }

  // monsters
  if (pathCacheForRender) {
    for (const m of runState.monsters) {
      if (m.currentHp <= 0) continue;
      const worldPos = getMonsterPosition(pathCacheForRender, m);
      const p = worldToScreen(worldPos.x, worldPos.y);
      const def = MONSTER_REGISTRY[m.defId];
      drawEmoji(ctx, def?.icon ?? '👾', p.x, p.y, 22 * p.scale);
      const hpPct = Math.max(0, m.currentHp / m.maxHp);
      const barW = 26 * p.scale;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(p.x - barW / 2, p.y - 20 * p.scale, barW, 4 * p.scale);
      ctx.fillStyle = hpPct > 0.5 ? '#4fd67a' : hpPct > 0.25 ? '#f4c94f' : '#ff5f6d';
      ctx.fillRect(p.x - barW / 2, p.y - 20 * p.scale, barW * hpPct, 4 * p.scale);
    }
  }

  // birds
  for (const bird of runState.birds) {
    const def = BIRD_REGISTRY[bird.defId];
    const p = worldToScreen(bird.position.x, bird.position.y);
    ctx.strokeStyle = def ? GRADE_COLOR[def.grade] : '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18 * p.scale, 0, Math.PI * 2);
    ctx.stroke();
    drawEmoji(ctx, def?.icon ?? '🐦', p.x, p.y, 22 * p.scale);
    if (bird.level > 1) {
      ctx.fillStyle = '#fff';
      ctx.font = `${10 * p.scale}px sans-serif`;
      ctx.fillText(`Lv${bird.level}`, p.x, p.y + 24 * p.scale);
    }
  }

  // projectiles
  for (const proj of runState.projectiles) {
    const p = worldToScreen(proj.position.x, proj.position.y);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4 * p.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
