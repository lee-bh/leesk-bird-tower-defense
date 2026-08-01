import type { SaveGameV1 } from '../types/save';
import { Store } from './store';
import { loadSave, scheduleSave } from '../systems/save/saveManager';

export const gameStore = new Store<SaveGameV1>(loadSave());

gameStore.subscribe((s) => {
  scheduleSave(() => s);
});

window.addEventListener('beforeunload', () => {
  scheduleSave(() => gameStore.getState());
});
