/**
 * Historial compacto de cuadros. El dibujo va un tick (0,1 s) detrás del motor para tener siempre un punto anterior
 * y uno posterior: la interpolación queda C1 a cualquier velocidad de simulación. También alimenta las repeticiones.
 */
import type { CarFrame, SessionFrame } from '../../core/types/session';

export const F = {
  s: 0, d: 1, ps: 2, v: 3, ax: 4, ay: 5, yaw: 6, thr: 7, brk: 8, ers: 9, soc: 10, rpm: 11, gear: 12, straight: 13, ot: 14, status: 15, wear: 16, grain: 17, blister: 18, flat: 19, punct: 20,
  comp: 21, bt0: 22, bt1: 23, bt2: 24, bt3: 25, dWing: 26, dSusp: 27, dEng: 28, surf: 29, pos: 30, steer: 31, lap: 32, battle: 33, age: 34,
} as const;
export const F_N = 35;
export const STATUS = ['garage', 'grid', 'track', 'pitEntry', 'pitBox', 'pitExit', 'outLap', 'inLap', 'slowing', 'stopped', 'retired', 'finished'] as const;
export const ST = Object.fromEntries(STATUS.map((s, i) => [s, i])) as Record<(typeof STATUS)[number], number>;
export const COMPS = ['S', 'M', 'H', 'I', 'W'] as const;
const SURF = ['track', 'kerb', 'grass', 'gravel', 'asphalt'] as const;

export interface Tick { t: number; d: Float32Array }

export class FrameHistory {
  readonly cap: number;
  private ring: Tick[];
  private head = -1; // último escrito
  private count = 0;
  constructor(readonly cars: number, seconds = 45) {
    this.cap = Math.ceil(seconds * 10) + 8;
    this.ring = Array.from({ length: this.cap }, () => ({ t: -1e9, d: new Float32Array(cars * F_N) }));
  }
  get last(): Tick | null { return this.count ? this.ring[this.head]! : null; }
  get size(): number { return this.count; }
  clear(): void { this.count = 0; this.head = -1; }
  /** 0 = más viejo disponible */
  at(i: number): Tick { return this.ring[(this.head - this.count + 1 + i + this.cap * 2) % this.cap]!; }
  get tMin(): number { return this.count ? this.at(0).t : 0; }

  push(f: SessionFrame): void {
    const l = this.last; if (l && f.t <= l.t + 1e-4) { if (f.t < l.t - 0.35) this.clear(); else return; }
    // hacen falta dos puntos para dibujar: el primero se repite un instante antes, así la grilla se ve desde el arranque
    if (!this.count) this.write(f, f.t - 0.1); this.write(f, f.t);
  }
  private write(f: SessionFrame, t: number): void {
    this.head = (this.head + 1) % this.cap; this.count = Math.min(this.cap, this.count + 1);
    const k = this.ring[this.head]!; k.t = t; const a = k.d;
    for (const c of f.cars) this.row(a, c.idx * F_N, c);
  }
  private row(a: Float32Array, o: number, c: CarFrame): void {
    a[o] = c.s; a[o + 1] = c.d; a[o + 2] = c.pitS; a[o + 3] = c.v; a[o + 4] = c.ax; a[o + 5] = c.ay; a[o + 6] = c.yaw; a[o + 7] = c.throttle; a[o + 8] = c.brake; a[o + 9] = c.ersKW; a[o + 10] = c.soc; a[o + 11] = c.rpm; a[o + 12] = c.gear;
    a[o + 13] = c.straightMode ? 1 : 0; a[o + 14] = c.overtakeMode ? 1 : 0; a[o + 15] = ST[c.status]; a[o + 16] = c.tyre.wear; a[o + 17] = c.tyre.graining; a[o + 18] = c.tyre.blister; a[o + 19] = c.tyre.flat; a[o + 20] = c.tyre.puncture ? 1 : 0;
    a[o + 21] = COMPS.indexOf(c.tyre.kind); a[o + 22] = c.brakeTemp[0]; a[o + 23] = c.brakeTemp[1]; a[o + 24] = c.brakeTemp[2]; a[o + 25] = c.brakeTemp[3]; a[o + 26] = c.damage.frontWing; a[o + 27] = c.damage.suspension; a[o + 28] = c.damage.engine;
    a[o + 29] = SURF.indexOf(c.surface as (typeof SURF)[number]); a[o + 30] = c.pos; a[o + 31] = c.steer; a[o + 32] = c.lap; a[o + 33] = c.inBattle ? 1 : 0; a[o + 34] = c.tyre.age;
  }
  /** índice i tal que at(i).t ≤ t < at(i+1).t; −1 si no hay dos puntos */
  find(t: number): number {
    if (this.count < 2) return -1;
    let lo = 0, hi = this.count - 2;
    if (t >= this.at(hi).t) return hi; if (t <= this.at(0).t) return 0;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.at(m).t <= t) lo = m; else hi = m - 1; }
    return lo;
  }
}

/** Copia profunda reutilizando memoria. SessionSim.frame() devuelve siempre el mismo objeto: guardá con esto. */
export function copyFrame(src: SessionFrame, dst?: SessionFrame | null): SessionFrame {
  if (!dst) return structuredClone(src);
  const cp = (a: any, b: any): void => {
    for (const k of Object.keys(a)) { const v = a[k];
      if (v !== null && typeof v === 'object') { const w = b[k]; if (w === null || typeof w !== 'object' || (Array.isArray(v) && w.length !== v.length)) b[k] = structuredClone(v); else cp(v, w); } else b[k] = v; }
  };
  cp(src, dst); return dst;
}
