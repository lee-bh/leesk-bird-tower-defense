import type { NaturalMutationId } from '../../types/farm';
import type { RNG } from '../../utils/rng';
import { chance, rollWeighted } from '../../utils/rng';
import { NATURAL_MUTATION_BASE_CHANCE, NATURAL_MUTATION_WEIGHTS } from '../../data/mutations';

/** Rolled fresh at every harvest, independent of any seed mutation. Aurora weather doubles the
 * odds (design doc 5-7-3's "만능 축제" clause), independent of whether its linked mutation procs. */
export function rollNaturalMutation(rng: RNG, auroraBoost = false): NaturalMutationId | undefined {
  const chanceValue = auroraBoost ? NATURAL_MUTATION_BASE_CHANCE * 2 : NATURAL_MUTATION_BASE_CHANCE;
  if (!chance(rng, chanceValue)) return undefined;
  const entries = Object.entries(NATURAL_MUTATION_WEIGHTS).map(([id, weight]) => ({ weight, value: id as NaturalMutationId }));
  return rollWeighted(rng, entries);
}
