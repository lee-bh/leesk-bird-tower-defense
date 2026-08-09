import type { Grade } from './common';

export type SeedMutationId =
  | 'wet'
  | 'cursed'
  | 'aurora'
  | 'charged'
  | 'sweet'
  | 'cooked'
  | 'frozen'
  | 'random'
  | 'sticky'
  | 'unstable';

export type NaturalMutationId = 'golden' | 'diamond';

export type WeatherId = 'clear' | 'rain' | 'heatwave' | 'coldSnap' | 'thunderstorm' | 'fog' | 'fullMoon' | 'rainbow' | 'aurora';

export interface SeedMutationDef {
  id: SeedMutationId;
  name: string;
  color: string;
  /** Fixed multiplier; undefined for special-cased mutations (random/sticky/unstable). */
  multiplier?: number;
  special?: 'random' | 'sticky' | 'unstable';
}

export interface NaturalMutationDef {
  id: NaturalMutationId;
  name: string;
  color: string;
  multiplier: number;
}

/** Design doc 5-7: weather cycles every 20min and independently rolls its linked mutation onto harvests. */
export interface WeatherDef {
  id: WeatherId;
  name: string;
  icon: string;
  weight: number;
  /** Seed-mutation type this weather can bless onto a harvest; undefined for 맑음(clear). */
  linkedMutationId?: SeedMutationId;
  /** Aurora doubles natural (golden/diamond) mutation odds while active. */
  doublesNaturalOdds?: boolean;
}

export interface FarmWeatherState {
  current: WeatherId;
  changesAt: number;
}

export type HarvestType = 'single' | 'repeat';

export interface CropDefinition {
  id: string;
  name: string;
  icon: string;
  grade: Grade;
  /** Sell price range (feathers) rolled at harvest, before mutation multiplier (design doc 5-1-2). */
  minSellPrice: number;
  maxSellPrice: number;
  growthDurationSec: number;
  seedFeatherCost: number;
  /** 'single' = seed consumed on harvest (needs replanting); 'repeat' = plot regrows automatically. */
  harvestType: HarvestType;
}

/** A mutation instance actually attached to a seed/crop, with any rolled/derived state. */
export interface MutationInstance {
  seedMutationId?: SeedMutationId;
  /** For 'random' mutation: the multiplier rolled at harvest time (re-rolled every harvest). */
  randomRolledMultiplier?: number;
  /** For 'unstable': current enhancement multiplier (starts at 1, +5 per successful attempt). */
  unstableMultiplier?: number;
  /** For 'sticky': cluster size computed at harvest (adjacency flood-fill). */
  stickyClusterSize?: number;
  /** Rolled independently at harvest from the active weather (design doc 5-7); adds to seedMutation. */
  weatherMutationId?: SeedMutationId;
  /** If the weather mutation was 'random', its independently-rolled 1~99 multiplier. */
  weatherRandomRolledMultiplier?: number;
  naturalMutationId?: NaturalMutationId;
}

export interface FarmPlotState {
  id: string;
  cropDefId?: string;
  plantedAt?: number;
  seedMutation?: MutationInstance;
  ready?: boolean;
}

export interface SeedStack {
  id: string;
  cropDefId: string;
  count: number;
  seedMutation?: MutationInstance;
}

export interface HarvestedCropStack {
  id: string;
  cropDefId: string;
  count: number;
  mutation?: MutationInstance;
  /** Combined multiplier ((seed+weather) x natural) baked in at harvest time. */
  valueMultiplier: number;
  /** Base sell price rolled at harvest, before valueMultiplier (design doc 5-1-2 min~max range). */
  baseSellValue: number;
}

export type FertilizerTier = 'basic' | 'advanced' | 'master';

export interface FertilizerDefinition {
  id: string;
  name: string;
  tier: FertilizerTier;
  targetMutationId: SeedMutationId;
  successChance: number;
  craftFeatherCost: number;
  craftMaterialId: string;
  craftMaterialAmount: number;
}

export interface FertilizerStack {
  id: string;
  fertilizerDefId: string;
  count: number;
}

export type FeedStatType = 'atk' | 'atkSpeed' | 'range' | 'hp' | 'featherGain';

export interface FeedDefinition {
  id: string;
  name: string;
  icon: string;
  statType: FeedStatType;
  description: string;
}

export interface FeedItemStack {
  id: string;
  feedDefId: string;
  grade: Grade;
  count: number;
}
