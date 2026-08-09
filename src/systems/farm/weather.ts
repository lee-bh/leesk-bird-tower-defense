import type { SaveGameV1 } from '../../types/save';
import type { WeatherId, SeedMutationId } from '../../types/farm';
import type { RNG } from '../../utils/rng';
import { rollWeighted, chance, randRange } from '../../utils/rng';
import { WEATHER_DEFS, WEATHER_REGISTRY, WEATHER_CYCLE_MS, WEATHER_MUTATION_APPLY_CHANCE } from '../../data/mutations';

function rollWeather(rng: RNG): WeatherId {
  const entries = WEATHER_DEFS.map((w) => ({ weight: w.weight, value: w.id }));
  return rollWeighted(rng, entries);
}

/** Design doc 5-7-1: weather auto-rotates every 20 minutes. Lazily re-rolled on read/harvest,
 * same pattern as farm growth — no background timer needed. */
export function ensureWeatherFreshNow(save: SaveGameV1, nowMs: number, rng: RNG) {
  if (!save.farm.weather || nowMs >= save.farm.weather.changesAt) {
    save.farm.weather = { current: rollWeather(rng), changesAt: nowMs + WEATHER_CYCLE_MS };
  }
}

export interface WeatherMutationResult {
  mutationId?: SeedMutationId;
  randomRolledMultiplier?: number;
  auroraBoost: boolean;
}

/** Design doc 5-7-3: independent roll, separate from the seed/natural mutation tables. */
export function rollWeatherMutation(weatherId: WeatherId, rng: RNG): WeatherMutationResult {
  const def = WEATHER_REGISTRY[weatherId];
  const auroraBoost = !!def?.doublesNaturalOdds;
  if (!def?.linkedMutationId) return { auroraBoost };
  if (!chance(rng, WEATHER_MUTATION_APPLY_CHANCE)) return { auroraBoost };
  const mutationId = def.linkedMutationId;
  const randomRolledMultiplier = mutationId === 'random' ? randRange(rng, 1, 99) : undefined;
  return { mutationId, randomRolledMultiplier, auroraBoost };
}
