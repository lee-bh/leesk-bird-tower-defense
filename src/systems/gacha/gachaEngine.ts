import type { Grade } from '../../types/common';
import { GRADES } from '../../types/common';
import type { RNG } from '../../utils/rng';
import { rollWeighted } from '../../utils/rng';
import { EGG_PROBABILITY_TABLE } from '../../data/balance';
import type { SaveGameV1 } from '../../types/save';
import { BIRDS_BY_GRADE } from '../../data/birds';
import { pickUniform } from '../../utils/rng';

export function rollBirdGradeFromEgg(eggGrade: Grade, rng: RNG): Grade {
  const table = EGG_PROBABILITY_TABLE[eggGrade];
  const entries = GRADES.filter((g) => table[g]).map((g) => ({ weight: table[g]!, value: g }));
  return rollWeighted(rng, entries);
}

export function rollBirdFromGrade(grade: Grade, rng: RNG): string {
  const pool = BIRDS_BY_GRADE[grade];
  return pickUniform(rng, pool).id;
}

/** Full egg-open flow: returns the resulting bird defId + grade. */
export function openEgg(eggGrade: Grade, rng: RNG): { defId: string; grade: Grade } {
  const grade = rollBirdGradeFromEgg(eggGrade, rng);
  const defId = rollBirdFromGrade(grade, rng);
  return { defId, grade };
}

export function grantBird(save: SaveGameV1, defId: string) {
  const existing = save.ownedBirds[defId];
  if (existing) existing.count += 1;
  else save.ownedBirds[defId] = { defId, count: 1, level: 1 };
}
