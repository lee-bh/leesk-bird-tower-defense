import { makeDefaultRng } from '../utils/rng';

/** Shared RNG for meta-game actions (gacha, shop rolls, farm mutations) — separate from the battle-sim RNG. */
export const metaRng = makeDefaultRng();
