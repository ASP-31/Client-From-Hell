/** Deterministic, dependency-free RNG helpers (shared by server, client, and balance sims). */

export function hashString(input: string): number {
  // xmur3-style string hash -> uint32
  let h = 1779033703 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll a deterministic float in [0, 1) from a seed and any number of labels. */
export function roll01(seed: number, ...parts: (string | number)[]): number {
  const h = hashString(`${seed >>> 0}|${parts.join('|')}`);
  return mulberry32(h)();
}

export function pickIndex(seed: number, length: number, ...parts: (string | number)[]): number {
  if (length <= 1) return 0;
  return Math.floor(roll01(seed, ...parts) * length) % length;
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function randomSeed(): number {
  const g = globalThis as { crypto?: { getRandomValues?: (arr: Uint32Array) => Uint32Array } };
  if (g.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    g.crypto.getRandomValues(arr);
    return arr[0] >>> 0;
  }
  return (Math.random() * 0xffffffff) >>> 0;
}
