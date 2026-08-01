import type { NaturalMutationId } from '../../types/farm';
import type { RNG } from '../../utils/rng';
import { chance, rollWeighted } from '../../utils/rng';
import { NATURAL_MUTATION_BASE_CHANCE, NATURAL_MUTATION_WEIGHTS } from '../../data/mutations';

/** Rolled fresh at every harvest, independent of any seed mutation. */
export function rollNaturalMutation(rng: RNG): NaturalMutationId | undefined {
  if (!chance(rng, NATURAL_MUTATION_BASE_CHANCE)) return undefined;
  const entries = Object.entries(NATURAL_MUTATION_WEIGHTS).map(([id, weight]) => ({ weight, value: id as NaturalMutationId }));
  return rollWeighted(rng, entries);
}
