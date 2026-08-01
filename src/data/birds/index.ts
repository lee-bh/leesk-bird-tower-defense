import type { BirdDefinition } from '../../types/bird';
import type { Grade } from '../../types/common';
import { COMMON_BIRDS, HIDDEN_BIRDS } from './birds.common';
import { UNCOMMON_BIRDS } from './birds.uncommon';
import { RARE_BIRDS } from './birds.rare';
import { EPIC_BIRDS } from './birds.epic';
import { LEGENDARY_BIRDS } from './birds.legendary';
import { MYTHIC_BIRDS } from './birds.mythic';

export const ALL_VISIBLE_BIRDS: BirdDefinition[] = [
  ...COMMON_BIRDS,
  ...UNCOMMON_BIRDS,
  ...RARE_BIRDS,
  ...EPIC_BIRDS,
  ...LEGENDARY_BIRDS,
  ...MYTHIC_BIRDS,
];

export const ALL_BIRDS: BirdDefinition[] = [...ALL_VISIBLE_BIRDS, ...HIDDEN_BIRDS];

export const BIRD_REGISTRY: Record<string, BirdDefinition> = Object.fromEntries(ALL_BIRDS.map((b) => [b.id, b]));

export const BIRDS_BY_GRADE: Record<Grade, BirdDefinition[]> = {
  common: COMMON_BIRDS,
  uncommon: UNCOMMON_BIRDS,
  rare: RARE_BIRDS,
  epic: EPIC_BIRDS,
  legendary: LEGENDARY_BIRDS,
  mythic: MYTHIC_BIRDS,
};
