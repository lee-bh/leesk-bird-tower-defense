import { bootApp } from './app';
import { runState } from './state/runStore';
import { manualTick } from './systems/combat/gameLoop';
import { deployBird } from './systems/combat/economy';
import { BIRD_REGISTRY } from './data/birds';
import { gameStore } from './state/gameStore';
import { precomputePath } from './systems/combat/pathing';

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
    __debugDeploy: (defId: string, x: number, y: number) => void;
    __gameStore: typeof gameStore;
  };
  w.__getRunState = () => runState;
  w.__manualTick = manualTick;
  w.__debugDeploy = (defId, x, y) => {
    const def = BIRD_REGISTRY[defId];
    if (def && runState.stageDef) deployBird(runState, def, precomputePath(runState.stageDef.path), { x, y });
  };
  w.__gameStore = gameStore;
}
