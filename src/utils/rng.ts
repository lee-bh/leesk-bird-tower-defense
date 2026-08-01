export type RNG = () => number;

export function mulberry32(seed: number): RNG {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeDefaultRng(): RNG {
  return mulberry32((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0);
}

export function randRange(rng: RNG, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function randInt(rng: RNG, min: number, max: number): number {
  return Math.floor(randRange(rng, min, max + 1));
}

export function chance(rng: RNG, probability: number): boolean {
  return rng() < probability;
}

export interface WeightedEntry<T> {
  weight: number;
  value: T;
}

export function rollWeighted<T>(rng: RNG, entries: WeightedEntry<T>[]): T {
  const total = entries.reduce((s, e) => s + e.weight, 0);
  let r = rng() * total;
  for (const e of entries) {
    if (r < e.weight) return e.value;
    r -= e.weight;
  }
  return entries[entries.length - 1].value;
}

export function pickUniform<T>(rng: RNG, items: T[]): T {
  return items[Math.floor(rng() * items.length)];
}
