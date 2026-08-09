import type { MonsterDefinition } from '../types/monster';

/** World units/sec per 1.0 of the design doc's abstract "이동속도" figure (12-5-1). */
const SPEED_UNIT = 40;

function coinFor(hp: number): number {
  return Math.max(1, Math.round(hp / 8));
}

/** Design doc 12-5-1: 챕터 1 몬스터 스탯. HP is used as an absolute value (no per-wave scaling) —
 * the doc's difficulty curve comes from which types appear in which waves (12-5-2), not from a
 * multiplicative HP-growth curve layered on top of these numbers. */
export const MONSTERS: MonsterDefinition[] = [
  { id: 'basic', name: '기본', icon: '🟢', baseHp: 2, speed: 1 * SPEED_UNIT, coinValue: coinFor(2), archetype: 'normal' },
  { id: 'fast', name: '빠른', icon: '🐀', baseHp: 3, speed: 2 * SPEED_UNIT, coinValue: coinFor(3), archetype: 'fast' },
  { id: 'heavy', name: '무거운', icon: '🐗', baseHp: 8, speed: 0.5 * SPEED_UNIT, coinValue: coinFor(8), archetype: 'tanker' },
  { id: 'normal_boss', name: '일반 보스', icon: '👹', baseHp: 140, speed: 0.8 * SPEED_UNIT, coinValue: coinFor(140), isBoss: true, archetype: 'boss' },
  { id: 'odd', name: '특이한', icon: '👾', baseHp: 60, speed: 1 * SPEED_UNIT, coinValue: coinFor(60), archetype: 'normal' },
  {
    id: 'shaman',
    name: '주술사',
    icon: '🧙',
    baseHp: 300,
    speed: 1 * SPEED_UNIT,
    coinValue: coinFor(300),
    archetype: 'summoner',
    summon: { childDefId: 'skeleton', intervalSec: 6, count: 1 },
  },
  { id: 'skeleton', name: '해골', icon: '💀', baseHp: 40, speed: 1 * SPEED_UNIT, coinValue: coinFor(40), archetype: 'normal' },
  { id: 'fast_skeleton', name: '빠른 해골', icon: '☠️', baseHp: 30, speed: 1.5 * SPEED_UNIT, coinValue: coinFor(30), archetype: 'fast' },
  {
    id: 'splitter',
    name: '분열',
    icon: '🟣',
    baseHp: 80,
    speed: 1 * SPEED_UNIT,
    coinValue: coinFor(80),
    archetype: 'split',
    splitOnDeath: { childDefId: 'splitter_child', count: 2, hpFraction: 0.625 },
  },
  { id: 'splitter_child', name: '분열체', icon: '🔴', baseHp: 50, speed: 1.5 * SPEED_UNIT, coinValue: coinFor(50), archetype: 'normal' },
  { id: 'swift', name: '신속', icon: '🐇', baseHp: 90, speed: 4 * SPEED_UNIT, coinValue: coinFor(90), archetype: 'fast' },
  { id: 'odd_boss', name: '특이한 보스', icon: '👺', baseHp: 1200, speed: 0.5 * SPEED_UNIT, coinValue: coinFor(1200), isBoss: true, archetype: 'boss' },
  { id: 'swift_boss', name: '신속 보스', icon: '🦅', baseHp: 1600, speed: 2 * SPEED_UNIT, coinValue: coinFor(1600), isBoss: true, archetype: 'boss' },
  {
    id: 'splitter_boss',
    name: '분열자 보스',
    icon: '🟪',
    baseHp: 2000,
    speed: 1 * SPEED_UNIT,
    coinValue: coinFor(2000),
    isBoss: true,
    archetype: 'boss',
    splitOnDeath: { childDefId: 'splitter_boss_gen1', count: 2, hpFraction: 0.5 },
  },
  {
    id: 'splitter_boss_gen1',
    name: '분열자 보스 (1차 분열)',
    icon: '🟪',
    baseHp: 1000,
    speed: 1 * SPEED_UNIT,
    coinValue: coinFor(1000),
    archetype: 'split',
    splitOnDeath: { childDefId: 'splitter_boss_gen2', count: 2, hpFraction: 0.5 },
  },
  { id: 'splitter_boss_gen2', name: '분열자 보스 (2차 분열)', icon: '🟪', baseHp: 500, speed: 1 * SPEED_UNIT, coinValue: coinFor(500), archetype: 'normal' },
  {
    id: 'cubic',
    name: '큐빅',
    icon: '🧊',
    baseHp: 10000,
    speed: 0.4 * SPEED_UNIT,
    coinValue: coinFor(10000),
    isBoss: true,
    archetype: 'boss',
    bossPattern: 'cubic',
  },
];

export const MONSTER_REGISTRY: Record<string, MonsterDefinition> = Object.fromEntries(MONSTERS.map((m) => [m.id, m]));
