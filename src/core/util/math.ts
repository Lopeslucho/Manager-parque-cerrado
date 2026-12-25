export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number): number => clamp(v, 0, 1);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number): number => (a === b ? 0 : (v - a) / (b - a));
export const smooth = (t: number): number => { const x = clamp01(t); return x * x * (3 - 2 * x); };
export const sum = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0);
export const avg = (a: readonly number[]): number => (a.length ? sum(a) / a.length : 0);
/** sin menos cero: −0 no sobrevive al guardado */
export const round = (v: number, d = 0): number => { const f = 10 ** d; return Math.round(v * f) / f + 0; };
/** módulo siempre positivo */
export const mod = (v: number, m: number): number => ((v % m) + m) % m;
