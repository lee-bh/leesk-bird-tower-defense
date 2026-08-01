import { bootApp } from './app';
import { runState } from './state/runStore';
import { manualTick } from './systems/combat/gameLoop';
import { deployBird } from './systems/combat/economy';
import { BIRD_REGISTRY } from './data/birds';
import { gameStore } from './state/gameStore';

const root = document.querySelector<HTMLDivElement>('#app')!;
bootApp(root);

if (import.meta.env.DEV) {
  // Dev-only debug hooks used solely for automated/manual QA in environments where
  // requestAnimationFrame is spec-paused (document.visibilityState === 'hidden').
  // `runState` is reassigned (not mutated) by startBattle, so capture it via a getter closure —
  // a plain property copy would freeze on the pre-battle placeholder object.
  const w = window as unknown as {
    __getRunState: () => typeof runState;
    __manualTick: typeof manualTick;
    __debugDeploy: (defId: string, slotId: string) => void;
    __gameStore: typeof gameStore;
  };
  w.__getRunState = () => runState;
  w.__manualTick = manualTick;
  w.__debugDeploy = (defId, slotId) => {
    const def = BIRD_REGISTRY[defId];
    const slot = runState.stageDef?.placementSlots.find((s) => s.id === slotId);
    if (def && slot) deployBird(runState, def, slotId, slot.position);
  };
  w.__gameStore = gameStore;
}
