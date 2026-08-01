import type { BirdDefinition } from '../../types/bird';
import { makeBaseStats, makeStatsPerLevel, duplicatesForNextTier } from './helpers';

export const COMMON_BIRDS: BirdDefinition[] = [
  {
    id: 'sparrow',
    name: '참새',
    grade: 'common',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🐦',
    description: '공격속도가 빠르고 사거리가 무난한 기본기 새. 배치 비용이 가장 저렴하다.',
    baseStats: makeBaseStats('singleTarget', 'common', { atkSpeedPerSec: 1.3, deployCost: 15 }),
    statsPerLevel: makeStatsPerLevel(makeBaseStats('singleTarget', 'common')),
    abilities: [{ id: 'sparrow_shot', trigger: 'onAttack', kind: 'damage', base: { min: 3, max: 5 }, target: { mode: 'primary' } }],
    duplicatesForNextTier: duplicatesForNextTier('common'),
  },
  {
    id: 'heavy_bird',
    name: '무거운 새',
    grade: 'common',
    attackType: 'singleTarget',
    delivery: 'instant',
    icon: '🦤',
    description: '느리지만 한 방 데미지가 크고, 명중 시 확률적으로 적을 넉백/기절시킨다.',
    baseStats: makeBaseStats('singleTarget', 'common', { atkSpeedPerSec: 0.55, atk: 16 }),
    statsPerLevel: makeStatsPerLevel(makeBaseStats('singleTarget', 'common', { atk: 16 })),
    abilities: [
      { id: 'heavy_hit', trigger: 'onAttack', kind: 'damage', base: { min: 12, max: 18 }, target: { mode: 'primary' } },
      { id: 'heavy_stun', trigger: 'onAttack', kind: 'stunOrRoot', mode: 'stun', durationSec: 0.6, chance: 0.25, target: { mode: 'primary' } },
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
    baseStats: makeBaseStats('aoe', 'common'),
    statsPerLevel: makeStatsPerLevel(makeBaseStats('aoe', 'common')),
    abilities: [
      { id: 'firebird_blast', trigger: 'onAttack', kind: 'damage', base: { min: 4, max: 6 }, target: { mode: 'aoeRadius', radius: 55 } },
      {
        id: 'firebird_burn',
        trigger: 'onAttack',
        kind: 'dot',
        damagePerTick: { min: 1, max: 2 },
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
    baseStats: makeBaseStats('debuff', 'common', { atk: 3 }),
    statsPerLevel: makeStatsPerLevel(makeBaseStats('debuff', 'common', { atk: 3 })),
    abilities: [
      { id: 'blackbird_peck', trigger: 'onAttack', kind: 'damage', base: { min: 2, max: 3 }, target: { mode: 'primary' } },
      { id: 'blackbird_slow', trigger: 'onAttack', kind: 'slow', amountPct: 0.3, durationSec: 1.5, target: { mode: 'primary' } },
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
    baseStats: makeBaseStats('singleTarget', 'common', { atk: 2, deployCost: 0 }),
    statsPerLevel: { atk: 0 },
    abilities: [{ id: 'chick_peck', trigger: 'onAttack', kind: 'damage', base: { min: 1, max: 2 }, target: { mode: 'primary' } }],
    hidden: true,
  },
];
