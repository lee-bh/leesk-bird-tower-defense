import type { Vector2 } from '../utils/math';
import type { BirdAbility } from './effect';
import type { BirdRuntimeState } from './bird';
import type { MonsterInstance } from './monster';
import type { StageDefinition, WaveDefinition } from './stage';
import type { RNG } from '../utils/rng';
import type { DamageSpec } from './effect';

export interface Projectile {
  id: string;
  sourceInstanceId: string;
  targetInstanceId?: string;
  lockedPoint?: Vector2;
  position: Vector2;
  speed: number;
  ability: BirdAbility;
  attackSnapshot: {
    atk: number;
    critChance: number;
    critDamage: number;
    guaranteedCrit: boolean;
    trueStrike: boolean;
    /** ability's DamageSpec/dot damagePerTick pre-scaled by (level atk / base atk) at spawn time. */
    scaledSpec: DamageSpec;
  };
}

export interface TempStructure {
  id: string;
  structureId: string;
  position: Vector2;
  remainingSec: number;
  damage?: { min: number; max: number };
  radius: number;
  tickIntervalSec: number;
  tickAccumSec: number;
}

export interface HazardZone {
  id: string;
  position: Vector2;
  radius: number;
  remainingSec: number;
  damagePerTick: { min: number; max: number };
  tickIntervalSec: number;
  tickAccumSec: number;
}

export interface WaveRuntime {
  index: number;
  def: WaveDefinition;
  spawnQueueRemaining: { defId: string; count: number; intervalSec: number; delaySec: number; spawnedCount: number; timerSec: number }[];
  totalToSpawn: number;
  spawnedCount: number;
  fullyCleared: boolean;
  skipped: boolean;
  startedAt: number;
}

export type RunStatus = 'idle' | 'battling' | 'won' | 'lost';

export interface RunState {
  status: RunStatus;
  stageDef: StageDefinition | null;
  waveRuntime: WaveRuntime | null;
  monsters: MonsterInstance[];
  projectiles: Projectile[];
  birds: BirdRuntimeState[];
  castle: { hp: number; maxHp: number };
  coins: number;
  elapsedSec: number;
  tempStructures: TempStructure[];
  hazardZones: HazardZone[];
  events: RunEvent[];
  speedMultiplier: 1 | 2;
  stars: 0 | 1 | 2 | 3;
  /** Cap on simultaneously-deployed birds under free placement (design doc 2-1 추가 고려 요소). */
  maxDeployed: number;
  /** Bonus feathers earned mid-battle (e.g. Miner Bird's featherDropChance), paid out at stage-clear. */
  customFeatherEarned?: number;
}

export type RunEvent =
  | { kind: 'toast'; message: string }
  | { kind: 'unstableReady'; cropStackId: string };

export interface EffectContext {
  rng: RNG;
  run: RunState;
  now: number;
  dt: number;
  applyDamage: (monster: MonsterInstance, amount: number) => void;
  applyCastleGems?: () => void;
}
