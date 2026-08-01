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

export interface CropDefinition {
  id: string;
  name: string;
  icon: string;
  grade: Grade;
  baseValue: number;
  growthDurationSec: number;
  seedFeatherCost: number;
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
  /** Combined multiplier (seed x natural, multiplicative) baked in at harvest time. */
  valueMultiplier: number;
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
