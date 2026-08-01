export type Grade = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const GRADES: Grade[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

export const GRADE_LABEL_KO: Record<Grade, string> = {
  common: '일반',
  uncommon: '고급',
  rare: '레어',
  epic: '에픽',
  legendary: '전설',
  mythic: '신화',
};

export const GRADE_COLOR: Record<Grade, string> = {
  common: '#d9dde3',
  uncommon: '#4fd67a',
  rare: '#4f8bff',
  epic: '#b45fff',
  legendary: '#f4c94f',
  mythic: '#ff5f6d',
};

export type AttackTypeTag = 'singleTarget' | 'aoe' | 'debuff' | 'support' | 'economy' | 'hybrid';

/** Probability table: grade of the *container* (egg/box) -> probability of each resulting grade. */
export type GradeProbabilityTable = Record<Grade, Partial<Record<Grade, number>>>;
