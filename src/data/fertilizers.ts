import type { FertilizerDefinition, SeedMutationId } from '../types/farm';
import { FERTILIZER_TIER_SUCCESS } from './balance';

const TARGET_MUTATIONS: { id: SeedMutationId; name: string }[] = [
  { id: 'wet', name: '젖은' },
  { id: 'sweet', name: '달콤한' },
  { id: 'aurora', name: '오로라' },
  { id: 'frozen', name: '얼어붙은' },
  { id: 'cursed', name: '저주받은' },
  { id: 'cooked', name: '요리된' },
  { id: 'charged', name: '충전된' },
  { id: 'sticky', name: '끈적한' },
  // 불안정한(Unstable)은 자연 발생하지 않고 비료로만 얻을 수 있다 (design doc 5-2-1-2).
  { id: 'unstable', name: '불안정한' },
];

const TIERS: { tier: 'basic' | 'advanced' | 'master'; label: string; featherCost: number; materialAmount: number }[] = [
  { tier: 'basic', label: '초급', featherCost: 20, materialAmount: 2 },
  { tier: 'advanced', label: '중급', featherCost: 60, materialAmount: 4 },
  { tier: 'master', label: '고급', featherCost: 150, materialAmount: 8 },
];

export const FERTILIZERS: FertilizerDefinition[] = TARGET_MUTATIONS.flatMap((m) =>
  TIERS.map((t) => ({
    id: `fertilizer_${m.id}_${t.tier}`,
    name: `${m.name} 비료 (${t.label})`,
    tier: t.tier,
    targetMutationId: m.id,
    successChance: FERTILIZER_TIER_SUCCESS[t.tier],
    craftFeatherCost: t.featherCost,
    craftMaterialId: 'stage_material',
    craftMaterialAmount: t.materialAmount,
  }))
);

export const FERTILIZER_REGISTRY: Record<string, FertilizerDefinition> = Object.fromEntries(
  FERTILIZERS.map((f) => [f.id, f])
);
