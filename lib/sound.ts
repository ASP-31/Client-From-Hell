/**
 * Tiny Web Audio sound effects — no asset files, no audio library.
 * Sound is off by default and stays off until the player turns it on.
 */

const KEY = 'cfh:sound:v1';

let enabled = false;
let ctx: AudioContext | null = null;

/** Read the saved preference. Returns false when missing or blocked. */
export function loadSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** Set the in-memory flag without touching storage or audio (used at boot). */
export function syncSound(on: boolean): void {
  enabled = on;
}

/** Turn sound on or off from the player's toggle, and save the choice. */
export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Storage may be full or blocked. Sound still works for this page.
  }
  if (on) getCtx();
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!ctx) ctx = new Ctor();
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

interface ToneOptions {
  type: OscillatorType;
  freq: number;
  freqEnd?: number;
  startAt?: number;
  duration: number;
  peak: number;
}

function tone(ac: AudioContext, opts: ToneOptions): void {
  const t0 = ac.currentTime + (opts.startAt ?? 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.freq, t0);
  if (opts.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + opts.duration);
  }
  const attack = Math.min(0.012, opts.duration / 3);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(opts.peak, t0 + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + opts.duration + 0.02);
}

/** Short blip for each reply the player sends. */
export function playPop(): void {
  if (!enabled) return;
  const ac = getCtx();
  if (!ac) return;
  tone(ac, { type: 'triangle', freq: 620, freqEnd: 280, duration: 0.09, peak: 0.07 });
}

/** Two-note coin chime for cash coming in. */
export function playCoin(): void {
  if (!enabled) return;
  const ac = getCtx();
  if (!ac) return;
  tone(ac, { type: 'sine', freq: 988, duration: 0.08, peak: 0.08 });
  tone(ac, { type: 'sine', freq: 1319, startAt: 0.08, duration: 0.22, peak: 0.08 });
}

/** Low grumble for patience dropping. */
export function playBuzz(): void {
  if (!enabled) return;
  const ac = getCtx();
  if (!ac) return;
  tone(ac, { type: 'sawtooth', freq: 160, freqEnd: 110, duration: 0.16, peak: 0.045 });
}

/** Short rising fanfare when a run is won. */
export function playWin(): void {
  if (!enabled) return;
  const ac = getCtx();
  if (!ac) return;
  tone(ac, { type: 'triangle', freq: 523, duration: 0.14, peak: 0.08 });
  tone(ac, { type: 'triangle', freq: 659, startAt: 0.11, duration: 0.14, peak: 0.08 });
  tone(ac, { type: 'triangle', freq: 784, startAt: 0.22, duration: 0.14, peak: 0.085 });
  tone(ac, { type: 'triangle', freq: 1047, startAt: 0.33, duration: 0.36, peak: 0.09 });
}

/** Soft falling notes when a run ends in a loss. */
export function playLose(): void {
  if (!enabled) return;
  const ac = getCtx();
  if (!ac) return;
  tone(ac, { type: 'triangle', freq: 392, duration: 0.22, peak: 0.07 });
  tone(ac, { type: 'triangle', freq: 311, startAt: 0.16, duration: 0.24, peak: 0.07 });
  tone(ac, { type: 'triangle', freq: 233, startAt: 0.34, duration: 0.4, peak: 0.075 });
}
