import type { BirdDefinition } from '../../types/bird';
import { makeLevels, duplicatesForNextTier, dmgSpec } from './helpers';

export const UNCOMMON_BIRDS: BirdDefinition[] = [
  {
    id: 'bird_2_0',
    name: '새 2.0',
    grade: 'uncommon',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🐧',
    description: '참새의 업그레이드형. 공격력·공격속도·사거리가 고르게 준수한 범용 유닛.',
    levels: makeLevels([
      [4, 0.85, 3.3, 0],
      [6, 0.72, 3.5, 180],
      [8, 0.59, 3.8, 440],
    ]),
    abilities: [{ id: 'bird20_shot', trigger: 'onAttack', kind: 'damage', base: dmgSpec(4), target: { mode: 'primary' } }],
    duplicatesForNextTier: duplicatesForNextTier('uncommon'),
  },
  {
    id: 'hard_bird',
    name: '단단한 새',
    grade: 'uncommon',
    attackType: 'debuff',
    delivery: 'instant',
    icon: '🪨',
    description: '공격 시 확률로 적을 그 자리에 잠시 묶어(속박) 진행을 막는다.',
    levels: makeLevels([
      [3, 1.1, 2.8, 0],
      [5, 0.94, 3.0, 220],
      [7, 0.77, 3.3, 520],
    ]),
    abilities: [
      { id: 'hardbird_hit', trigger: 'onAttack', kind: 'damage', base: dmgSpec(3), target: { mode: 'primary' } },
      { id: 'hardbird_root', trigger: 'onAttack', kind: 'stunOrRoot', mode: 'root', durationSec: 1.0, chance: 0.1, target: { mode: 'primary' } },
    ],
    duplicatesForNextTier: duplicatesForNextTier('uncommon'),
  },
  {
    id: 'gunslinger_bird',
    name: '총잡이 새',
    grade: 'uncommon',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🤠',
    description: '일직선상의 여러 적을 동시에 관통하는 사격을 한다.',
    levels: makeLevels([
      [5, 0.94, 4.0, 0],
      [8, 0.81, 4.3, 240],
      [12, 0.68, 4.6, 560],
    ]),
    abilities: [{ id: 'gunslinger_pierce', trigger: 'onAttack', kind: 'pierceLine', maxTargets: 3, damageFalloffPct: 0.15 }],
    duplicatesForNextTier: duplicatesForNextTier('uncommon'),
  },
  {
    id: 'fast_bird',
    name: '빠른 새',
    grade: 'uncommon',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🐥',
    description: '공격력은 낮지만 공격속도가 매우 빨라, 짧은 시간에 많은 타격 횟수를 뽑아낸다.',
    levels: makeLevels([
      [3, 0.42, 2.5, 0],
      [4, 0.34, 2.7, 190],
      [6, 0.26, 3.0, 460],
    ]),
    abilities: [{ id: 'fastbird_peck', trigger: 'onAttack', kind: 'damage', base: dmgSpec(3), target: { mode: 'primary' } }],
    duplicatesForNextTier: duplicatesForNextTier('uncommon'),
  },
];
