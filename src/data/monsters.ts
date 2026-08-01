import type { MonsterDefinition } from '../types/monster';

export const MONSTERS: MonsterDefinition[] = [
  { id: 'slime', name: '슬라임', icon: '🟢', baseHp: 1, speed: 55, coinValue: 2 },
  { id: 'rat', name: '들쥐', icon: '🐀', baseHp: 0.7, speed: 85, coinValue: 2 },
  { id: 'beetle', name: '딱정벌레', icon: '🪲', baseHp: 1.6, speed: 45, coinValue: 3 },
  { id: 'bat', name: '박쥐', icon: '🦇', baseHp: 0.9, speed: 100, coinValue: 3 },
  { id: 'boar', name: '멧돼지', icon: '🐗', baseHp: 2.4, speed: 60, coinValue: 5 },
  { id: 'wolf', name: '늑대', icon: '🐺', baseHp: 1.8, speed: 90, coinValue: 5 },
  { id: 'golem', name: '골렘', icon: '🗿', baseHp: 4.5, speed: 30, coinValue: 9 },
  { id: 'wraith', name: '망령', icon: '👻', baseHp: 1.3, speed: 70, coinValue: 6 },
  { id: 'ogre_boss', name: '오우거 대장', icon: '👹', baseHp: 1, speed: 35, coinValue: 40, isBoss: true },
  { id: 'dragon_boss', name: '어린 드래곤', icon: '🐉', baseHp: 1.4, speed: 32, coinValue: 80, isBoss: true },
];

export const MONSTER_REGISTRY: Record<string, MonsterDefinition> = Object.fromEntries(
  MONSTERS.map((m) => [m.id, { ...m, baseHp: m.baseHp }])
);
