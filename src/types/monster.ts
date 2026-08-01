import type { StatusEffectInstance } from './bird';

export interface MonsterDefinition {
  id: string;
  name: string;
  icon: string;
  baseHp: number;
  speed: number; // path progress per second (0..1 scale handled by pathing)
  coinValue: number;
  isBoss?: boolean;
}

export interface MonsterInstance {
  instanceId: string;
  defId: string;
  maxHp: number;
  currentHp: number;
  pathProgress: number; // 0..1
  baseSpeed: number;
  statuses: StatusEffectInstance[];
  controlledUntil?: number; // timestamp; if > now, hijacked (Hacker Bird) and excluded from normal targeting
  controlledBy?: string;
  isBoss?: boolean;
}
