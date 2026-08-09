import type { Vector2 } from '../../utils/math';
import { distance, lerpVec } from '../../utils/math';

export interface PrecomputedPath {
  points: Vector2[];
  segmentLengths: number[];
  cumulativeLengths: number[];
  totalLength: number;
}

export function precomputePath(points: Vector2[]): PrecomputedPath {
  const segmentLengths: number[] = [];
  const cumulativeLengths: number[] = [0];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = distance(points[i], points[i + 1]);
    segmentLengths.push(len);
    total += len;
    cumulativeLengths.push(total);
  }
  return { points, segmentLengths, cumulativeLengths, totalLength: total || 1 };
}

export function pointAtProgress(path: PrecomputedPath, progress: number): Vector2 {
  const clamped = Math.max(0, Math.min(1, progress));
  const targetLen = clamped * path.totalLength;
  for (let i = 0; i < path.segmentLengths.length; i++) {
    const segStart = path.cumulativeLengths[i];
    const segEnd = path.cumulativeLengths[i + 1];
    if (targetLen <= segEnd || i === path.segmentLengths.length - 1) {
      const segLen = segEnd - segStart || 1;
      const t = (targetLen - segStart) / segLen;
      return lerpVec(path.points[i], path.points[i + 1], Math.max(0, Math.min(1, t)));
    }
  }
  return path.points[path.points.length - 1];
}

export function progressDeltaFromSpeed(path: PrecomputedPath, unitsPerSec: number, dt: number): number {
  return (unitsPerSec * dt) / path.totalLength;
}

/** Shortest distance from `point` to the nearest point on any path segment (for free-placement clearance checks). */
export function distanceToPath(path: PrecomputedPath, point: Vector2): number {
  let min = Infinity;
  for (let i = 0; i < path.points.length - 1; i++) {
    const a = path.points[i];
    const b = path.points[i + 1];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby || 1;
    let t = ((point.x - a.x) * abx + (point.y - a.y) * aby) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const projX = a.x + abx * t;
    const projY = a.y + aby * t;
    const d = Math.hypot(point.x - projX, point.y - projY);
    if (d < min) min = d;
  }
  return min;
}
