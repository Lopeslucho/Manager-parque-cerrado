/** RNG determinista (mulberry32). El estado es un entero serializable. */
export interface RngHost { rng: number }

export function nextFloat(host: RngHost): number {
  host.rng = (host.rng + 0x6d2b79f5) | 0;
  let t = host.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export class Rng implements RngHost {
  rng: number;
  constructor(seed: number) { this.rng = seed | 0; }
  float(): number { return nextFloat(this); }
  range(a: number, b: number): number { return a + (b - a) * this.float(); }
  int(a: number, b: number): number { return Math.floor(this.range(a, b + 1)); } // ambos inclusive
  chance(p: number): boolean { return this.float() < p; }
  normal(mean = 0, sd = 1): number { return mean + sd * gauss(this); }
  pick<T>(arr: readonly T[]): T { return arr[Math.floor(this.float() * arr.length)]!; }
  weighted<T>(arr: readonly T[], w: (t: T) => number): T { return weighted(this, arr, w); }
  shuffle<T>(arr: T[]): T[] { return shuffle(this, arr); }
}

/** Funciones sueltas para usar directo con GameState (state.rng) */
export const rnd = (h: RngHost): number => nextFloat(h);
export const rndRange = (h: RngHost, a: number, b: number): number => a + (b - a) * nextFloat(h);
export const rndInt = (h: RngHost, a: number, b: number): number => Math.floor(rndRange(h, a, b + 1));
export const chance = (h: RngHost, p: number): boolean => nextFloat(h) < p;
export const pick = <T>(h: RngHost, arr: readonly T[]): T => arr[Math.floor(nextFloat(h) * arr.length)]!;
export function gauss(h: RngHost): number {
  let u = 0; while (u === 0) u = nextFloat(h);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * nextFloat(h));
}
export const normal = (h: RngHost, mean: number, sd: number): number => mean + sd * gauss(h);
export function weighted<T>(h: RngHost, arr: readonly T[], w: (t: T) => number): T {
  let total = 0; for (const a of arr) total += Math.max(0, w(a));
  let r = nextFloat(h) * total;
  for (const a of arr) { r -= Math.max(0, w(a)); if (r <= 0) return a; }
  return arr[arr.length - 1]!;
}
export function shuffle<T>(h: RngHost, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(nextFloat(h) * (i + 1)); [arr[i], arr[j]] = [arr[j]!, arr[i]!]; }
  return arr;
}
export function hashSeed(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h | 0;
}
