import type { ClientId, GameState, MeterState, Mood } from './types';

/** Shared, client-safe mood helpers (used by both the engine and the UI). */

export const MOOD_THRESHOLDS = { happy: 65, neutral: 42, annoyed: 22 } as const;

export function moodFromPatience(patience: number): Mood {
  if (patience >= MOOD_THRESHOLDS.happy) return 'happy';
  if (patience >= MOOD_THRESHOLDS.neutral) return 'neutral';
  if (patience >= MOOD_THRESHOLDS.annoyed) return 'annoyed';
  return 'furious';
}

export function moodWord(mood: Mood): string {
  switch (mood) {
    case 'happy':
      return 'Happy';
    case 'neutral':
      return 'Neutral';
    case 'annoyed':
      return 'Annoyed';
    case 'furious':
      return 'Furious';
    case 'gone':
      return 'Quit';
  }
}

/** Lightweight meter snapshot of a full game state. */
export function snapshotMeters(state: GameState): MeterState {
  const clients = {} as MeterState['clients'];
  (Object.keys(state.clients) as ClientId[]).forEach((id) => {
    const c = state.clients[id];
    clients[id] = {
      patience: c.patience,
      mood: c.mood,
      left: c.left,
      leftDay: c.leftDay,
      invoices: c.invoices.map((inv) => ({ ...inv })),
    };
  });
  return { scope: state.scope, cash: state.cash, day: state.day, clients };
}

export function moodTone(mood: Mood): 'good' | 'neutral' | 'warn' | 'bad' | 'gone' {
  switch (mood) {
    case 'happy':
      return 'good';
    case 'neutral':
      return 'neutral';
    case 'annoyed':
      return 'warn';
    case 'furious':
      return 'bad';
    case 'gone':
      return 'gone';
  }
}
