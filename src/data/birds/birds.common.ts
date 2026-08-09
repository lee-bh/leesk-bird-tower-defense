import type { BirdDefinition } from '../../types/bird';
import { makeLevels, duplicatesForNextTier, dmgSpec } from './helpers';

export const COMMON_BIRDS: BirdDefinition[] = [
  {
    id: 'sparrow',
    name: '참새',
    grade: 'common',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🐦',
    description: '공격속도가 빠르고 사거리가 무난한 기본기 새. 배치 비용이 가장 저렴하다.',
    levels: makeLevels([
      [1, 1.02, 3.0, 0],
      [2, 0.85, 3.2, 80],
      [3, 0.68, 3.5, 180],
    ]),
    abilities: [{ id: 'sparrow_shot', trigger: 'onAttack', kind: 'damage', base: dmgSpec(1), target: { mode: 'primary' } }],
    duplicatesForNextTier: duplicatesForNextTier('common'),
  },
  {
    id: 'heavy_bird',
    name: '무거운 새',
    grade: 'common',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🦤',
    description: '느리지만 한 방 데미지가 크고, 명중 시 확률적으로 적을 잠시 기절시킨다.',
    levels: makeLevels([
      [2, 1.7, 2.5, 0],
      [4, 1.53, 2.7, 110],
      [5, 1.36, 3.0, 260],
    ]),
    abilities: [
      { id: 'heavy_hit', trigger: 'onAttack', kind: 'damage', base: dmgSpec(2), target: { mode: 'primary' } },
      { id: 'heavy_stun', trigger: 'onAttack', kind: 'stunOrRoot', mode: 'stun', durationSec: 0.6, chance: 0.15, target: { mode: 'primary' } },
    ],
    duplicatesForNextTier: duplicatesForNextTier('common'),
  },
  {
    id: 'firebird',
    name: '불새',
    grade: 'common',
    attackType: 'aoe',
    delivery: 'instant',
    icon: '🔥',
    description: '착탄 지점에 화염 범위 피해를 주며, 적에게 화상(지속 피해)을 남긴다.',
    levels: makeLevels([
      [1, 1.27, 2.8, 0],
      [1, 1.1, 3.0, 120],
      [2, 0.94, 3.3, 280],
    ]),
    abilities: [
      { id: 'firebird_blast', trigger: 'onAttack', kind: 'damage', base: dmgSpec(1), target: { mode: 'aoeRadius', radius: 55 } },
      {
        id: 'firebird_burn',
        trigger: 'onAttack',
        kind: 'dot',
        damagePerTick: dmgSpec(1, 0.35),
        durationSec: 3,
        tickIntervalSec: 1,
        target: { mode: 'aoeRadius', radius: 55 },
      },
    ],
    duplicatesForNextTier: duplicatesForNextTier('common'),
  },
  {
    id: 'black_bird',
    name: '검은 새',
    grade: 'common',
    attackType: 'debuff',
    delivery: 'instant',
    icon: '🐦‍⬛',
    description: '직접 데미지는 낮지만, 공격한 적의 이동속도를 감소시킨다.',
    levels: makeLevels([
      [1, 0.85, 3.0, 0],
      [1, 0.77, 3.2, 90],
      [1, 0.68, 3.5, 200],
    ]),
    abilities: [
      { id: 'blackbird_peck', trigger: 'onAttack', kind: 'damage', base: dmgSpec(1), target: { mode: 'primary' } },
      { id: 'blackbird_slow', trigger: 'onAttack', kind: 'slow', amountPct: 0.2, durationSec: 2, target: { mode: 'primary' } },
    ],
    duplicatesForNextTier: duplicatesForNextTier('common'),
  },
];

/** Internal-only summon unit used by Summoner Bird; excluded from gacha/shop/codex. */
export const HIDDEN_BIRDS: BirdDefinition[] = [
  {
    id: 'chick',
    name: '병아리',
    grade: 'common',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🐤',
    description: '소환사 새가 잠시 소환하는 병아리.',
    levels: makeLevels([[2, 1, 100, 0]]),
    abilities: [{ id: 'chick_peck', trigger: 'onAttack', kind: 'damage', base: dmgSpec(2), target: { mode: 'primary' } }],
    hidden: true,
  },
];
