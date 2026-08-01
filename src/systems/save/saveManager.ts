import type { SaveGameV1 } from '../../types/save';
import { createInitialState } from '../../state/initialState';

const SAVE_KEY = 'bird-td-save-v1';

/**
 * Backfills any top-level or known-nested fields missing from an older save with fresh
 * defaults, so shipping a new field (like dailies.progress below) doesn't crash returning
 * players who still have a pre-change save in localStorage. Not a full migration system —
 * just enough to keep saves forward-compatible while the schema is still evolving.
 */
function patchMissingFields(parsed: SaveGameV1): SaveGameV1 {
  const defaults = createInitialState();
  return {
    ...defaults,
    ...parsed,
    currencies: { ...defaults.currencies, ...parsed.currencies },
    materials: { ...defaults.materials, ...parsed.materials },
    shop: { ...defaults.shop, ...parsed.shop },
    farm: { ...defaults.farm, ...parsed.farm },
    player: { ...defaults.player, ...parsed.player },
    dailies: { ...defaults.dailies, ...parsed.dailies },
  };
}

export function loadSave(): SaveGameV1 {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as SaveGameV1;
    if (parsed.version !== 1) return createInitialState();
    return patchMissingFields(parsed);
  } catch {
    return createInitialState();
  }
}

export function writeSave(state: SaveGameV1) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, savedAt: Date.now() }));
  } catch {
    // storage unavailable (private mode / quota) — silently skip persistence
  }
}

let debounceHandle: number | undefined;

export function scheduleSave(getState: () => SaveGameV1) {
  if (debounceHandle) window.clearTimeout(debounceHandle);
  debounceHandle = window.setTimeout(() => {
    writeSave(getState());
    debounceHandle = undefined;
  }, 800);
}

export function resetSave() {
  localStorage.removeItem(SAVE_KEY);
}
