import type { GameState } from './types';

const KEY = 'cfh:run:v3';

/** Load an in-progress run saved in this browser. Returns null if missing or unusable. */
export function loadRun(): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const state = (parsed as { state?: unknown }).state as GameState | undefined;
    if (
      !state ||
      state.version !== 1 ||
      state.status !== 'playing' ||
      !Array.isArray(state.log) ||
      !state.pending ||
      !state.clients ||
      !Array.isArray(state.plan) ||
      state.plan.length !== 10
    ) {
      return null;
    }
    return state;
  } catch {
    return null;
  }
}

export function saveRun(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ state, savedAt: Date.now() }));
  } catch {
    // Storage may be full or blocked (private mode). The game still works without saves.
  }
}

export function clearRun(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
