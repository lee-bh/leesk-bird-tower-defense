import { runState } from '../../state/runStore';
import { updateCombat, getPathCache } from './combatState';
import type { PrecomputedPath } from './pathing';
import { makeDefaultRng, type RNG } from '../../utils/rng';

const STEP = 1 / 30;
const MAX_FRAME_SEC = 0.25;

let acc = 0;
let lastTime = 0;
let rafHandle = 0;
let running = false;
let pathCache: PrecomputedPath | null = null;
const rng: RNG = makeDefaultRng();

export type RenderFn = () => void;

let renderFn: RenderFn = () => {};

export function setRenderFn(fn: RenderFn) {
  renderFn = fn;
}

function frame(now: number) {
  if (!running) return;
  const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_SEC);
  lastTime = now;
  acc += dt;

  if (runState.stageDef && (!pathCache || pathCache.points !== runState.stageDef.path)) {
    pathCache = getPathCache(runState.stageDef);
  }

  while (acc >= STEP) {
    if (pathCache) {
      const stepsThisFrame = runState.speedMultiplier;
      for (let i = 0; i < stepsThisFrame; i++) {
        updateCombat(runState, pathCache, STEP, rng);
      }
    }
    acc -= STEP;
  }

  renderFn();
  rafHandle = requestAnimationFrame(frame);
}

export function startLoop() {
  if (running) return;
  running = true;
  lastTime = performance.now();
  acc = 0;
  rafHandle = requestAnimationFrame(frame);
}

export function stopLoop() {
  running = false;
  if (rafHandle) cancelAnimationFrame(rafHandle);
}

export function invalidatePathCache() {
  pathCache = null;
}

/**
 * Advances the simulation by `steps` fixed ticks and renders once, bypassing requestAnimationFrame.
 * rAF is spec-paused while `document.visibilityState === 'hidden'` (e.g. a backgrounded/occluded
 * tab) — normal and desirable for a real player, but it means automated/headless browser tooling
 * can't rely on the rAF-driven loop to advance. Dev-only escape hatch for that case.
 */
export function manualTick(steps: number) {
  if (runState.stageDef && (!pathCache || pathCache.points !== runState.stageDef.path)) {
    pathCache = getPathCache(runState.stageDef);
  }
  if (pathCache) {
    for (let i = 0; i < steps; i++) updateCombat(runState, pathCache, STEP, rng);
  }
  renderFn();
}
