export class Store<T extends object> {
  private listeners = new Set<(state: T) => void>();

  constructor(private state: T) {}

  getState(): T {
    return this.state;
  }

  setState(patch: Partial<T> | ((s: T) => Partial<T>)) {
    const partial = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((l) => l(this.state));
  }

  /** Mutate in place then notify (for nested object updates without full patch construction). */
  mutate(fn: (s: T) => void) {
    fn(this.state);
    this.listeners.forEach((l) => l(this.state));
  }

  /**
   * Runs `fn` against the live state and returns its result, then notifies listeners.
   * Prefer this over `mutate` when the caller needs the mutating function's return value —
   * assigning that return value to an outer `let` from inside a `mutate` callback defeats
   * TypeScript's control-flow narrowing (the closure reassignment isn't tracked), which is a
   * real footgun, not just style.
   */
  mutateWithResult<R>(fn: (s: T) => R): R {
    const result = fn(this.state);
    this.listeners.forEach((l) => l(this.state));
    return result;
  }

  subscribe(listener: (state: T) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

/**
 * Subscribes to a selected slice of the store. System functions mutate state in place
 * (see Store.mutate), so nested object references usually don't change even when their
 * contents do — a reference-equality bailout here would silently miss those updates.
 * We deliberately re-invoke `cb` on every store notification instead of diffing.
 */
export function subscribeSelector<T extends object, S>(
  store: Store<T>,
  select: (s: T) => S,
  cb: (s: S) => void
): () => void {
  return store.subscribe((s) => cb(select(s)));
}
