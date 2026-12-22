/** Daily Client streak stored in the browser. Days use the same IST date key as Daily Client. */

const KEY = 'cfh:streak:v1';

interface StreakRecord {
  lastKey: string;
  streak: number;
}

function parseKey(key: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Whole days from one date key to another. NaN if a key is malformed. */
function daysBetween(fromKey: string, toKey: string): number {
  const a = parseKey(fromKey);
  const b = parseKey(toKey);
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  return Math.round((b - a) / 86_400_000);
}

function read(): StreakRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const rec = parsed as { lastKey?: unknown; streak?: unknown };
    if (typeof rec.lastKey !== 'string' || typeof rec.streak !== 'number' || rec.streak < 1) return null;
    return { lastKey: rec.lastKey, streak: rec.streak };
  } catch {
    return null;
  }
}

function write(rec: StreakRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(rec));
  } catch {
    // Storage may be full or blocked. The streak just does not persist.
  }
}

/** Streak that is still alive today (played today or yesterday). 0 if none or broken. */
export function loadStreak(todayKey: string): number {
  const rec = read();
  if (!rec) return 0;
  const gap = daysBetween(rec.lastKey, todayKey);
  if (gap === 0 || gap === 1) return rec.streak;
  return 0;
}

/** Record that today's Daily Client was started. Returns the new streak count. */
export function recordDailyPlay(todayKey: string): number {
  const rec = read();
  let streak = 1;
  if (rec) {
    const gap = daysBetween(rec.lastKey, todayKey);
    if (gap === 0) streak = rec.streak;
    else if (gap === 1) streak = rec.streak + 1;
  }
  write({ lastKey: todayKey, streak });
  return streak;
}
