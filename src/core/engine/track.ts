/**
 * Tablas por tramo derivadas de TrackGeom: todo lo que el bucle consulta por posición sale de acá, sin cálculos por tick.
 * Paso propio de ~5 m. Curvatura y desplazamiento: + izquierda.
 */
import type { TrackGeom } from '../types/session';

export interface TrackCorner { i: number; n: number; s: number; s0: number; s1: number; dir: 1 | -1; vApex: number; vEntry: number; brakeS: number; brakeLen: number; /** m de aceleración antes de frenar */ run: number; name?: string; opp: number }

export interface TrackTables {
  readonly L: number; readonly ds: number; readonly n: number;
  readonly geom: TrackGeom;
  sectorOf(s: number): 0 | 1 | 2;
  /** fin del sector 1 y del 2; entrada y salida de boxes en coordenada s */
  readonly sector1: number; readonly sector2: number; readonly pitEntryS: number; readonly pitExitS: number;
  /** velocidad de referencia en seco (m/s) de un auto tipo a ritmo de carrera y tiempo acumulado (s) desde meta */
  vRef(s: number): number; tRef(s: number): number; readonly lapRef: number;
  // tablas crudas (longitud n)
  readonly kr: Float64Array;      // curvatura de la línea de carrera (suavizada)
  readonly kc: Float64Array;      // curvatura del eje
  readonly rl: Float64Array;      // desplazamiento de la línea de carrera
  readonly wl: Float64Array; readonly wr: Float64Array;
  readonly slope: Float64Array;   // dz/ds
  readonly bank: Float64Array;    // rad, + ayuda en la curva
  readonly kv: Float64Array;      // curvatura vertical (compresión +)
  readonly stretch: Float64Array; // metros recorridos sobre la línea por metro de eje
  readonly open: Uint8Array;      // aero activa permitida
  readonly sector: Uint8Array;
  readonly corner: Int16Array;    // curva actual o la próxima
  /** se completan al calibrar (laptime.ts) */
  readonly vref: Float64Array; readonly tref: Float64Array; // tref tiene n+1
  readonly toBrake: Float64Array; // m hasta el próximo punto de frenada
  readonly prio: Float64Array;    // ganancia marginal por energía desplegada en el tramo
  readonly sideL: Float64Array; readonly sideR: Float64Array; // factor de velocidad si el auto va pegado a la izquierda/derecha
  readonly ovC: Int16Array;       // curva donde se puede intentar el pase desde este tramo de recta, -1 si ninguna
  corners: TrackCorner[];
  setLapRef(t: number): void;
}

const mod = (a: number, m: number): number => ((a % m) + m) % m;

/** media gaussiana periódica con sigma en nodos */
export function smoothPeriodic(a: ArrayLike<number>, sigma: number): Float64Array {
  const n = a.length; const out = new Float64Array(n);
  const r = Math.max(1, Math.ceil(sigma * 3)); const w: number[] = []; let tot = 0;
  for (let j = -r; j <= r; j++) { const x = Math.exp(-0.5 * (j / sigma) ** 2); w.push(x); tot += x; }
  for (let i = 0; i < n; i++) { let v = 0; for (let j = -r; j <= r; j++) v += w[j + r]! * a[(i + j + n) % n]!; out[i] = v / tot; }
  return out;
}

function sampler(src: ArrayLike<number>, srcDs: number, L: number): (s: number) => number {
  const n = src.length;
  return (s) => { const u = mod(s, L) / srcDs; const i = Math.floor(u); const f = u - i; const a = src[i % n]!; const b = src[(i + 1) % n]!; return a + (b - a) * f; };
}

export function buildTrack(geom: TrackGeom): TrackTables {
  const L = geom.lengthM; const n = Math.max(60, Math.round(L / 5)); const ds = L / n; const gds = L / geom.n;
  const res = (src: ArrayLike<number>, sigmaM: number): Float64Array => {
    const f = sampler(src, gds, L); const o = new Float64Array(n);
    // promedio de 4 muestras por celda para no perder picos ni hacer aliasing
    for (let i = 0; i < n; i++) { let v = 0; for (let q = 0; q < 4; q++) v += f((i + (q - 1.5) / 4) * ds); o[i] = v / 4; }
    return sigmaM > 0 ? smoothPeriodic(o, sigmaM / ds) : o;
  };
  const kr = res(geom.rk, 7); const kc = res(geom.k, 7); const rl = res(geom.rl, 5);
  const wl = res(geom.wl, 5); const wr = res(geom.wr, 5);
  const y = res(geom.y, 12);
  const slope = new Float64Array(n); const kv = new Float64Array(n); const bank = res(geom.bank, 8); const stretch = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = y[(i - 1 + n) % n]!; const b = y[(i + 1) % n]!;
    slope[i] = Math.max(-0.2, Math.min(0.2, (b - a) / (2 * ds)));
  }
  const slS = smoothPeriodic(slope, 15 / ds);
  for (let i = 0; i < n; i++) {
    kv[i] = Math.max(-0.004, Math.min(0.004, (slS[(i + 1) % n]! - slS[(i - 1 + n) % n]!) / (2 * ds)));
    slope[i] = slS[i]!;
    // el contrato trae grados, + cuando el lado izquierdo está más alto (ayuda a doblar a la derecha)
    bank[i] = Math.max(-0.12, Math.min(0.35, ((-bank[i]! * Math.PI) / 180) * Math.sign(kr[i]!)));
    const drl = (rl[(i + 1) % n]! - rl[(i - 1 + n) % n]!) / (2 * ds);
    stretch[i] = Math.sqrt((1 - kc[i]! * rl[i]!) ** 2 + drl * drl);
  }
  const open = new Uint8Array(n); const sector = new Uint8Array(n);
  const inZone = (s: number, a: number, b: number): boolean => (a <= b ? s >= a && s < b : s >= a || s < b);
  for (let i = 0; i < n; i++) {
    const s = i * ds;
    for (const z of geom.straightZones) if (inZone(s, mod(z.s0, L), mod(z.s1, L))) open[i] = 1;
    sector[i] = s < geom.sectors[0] ? 0 : s < geom.sectors[1] ? 1 : 2;
  }
  const corners: TrackCorner[] = geom.corners.map((c, i) => ({ i, n: c.n, s: c.s, s0: c.s0, s1: c.s1, dir: (c.dir === 'L' ? 1 : -1) as 1 | -1, vApex: 0, vEntry: 0, brakeS: c.s0, brakeLen: 0, run: 0, name: c.name, opp: 0 })).sort((a, b) => a.s - b.s);
  corners.forEach((c, i) => { c.i = i; });
  const corner = new Int16Array(n);
  if (corners.length) {
    let ci = 0;
    for (let i = 0; i < n; i++) { const s = i * ds; while (ci < corners.length && corners[ci]!.s1 < s) ci++; corner[i] = ci < corners.length ? ci : 0; }
  }
  const vref = new Float64Array(n).fill(60); const tref = new Float64Array(n + 1);
  let lapRef = L / 60; for (let i = 0; i <= n; i++) tref[i] = (i * ds) / 60;
  const t: TrackTables = {
    L, ds, n, geom, sector1: geom.sectors[0], sector2: geom.sectors[1], pitEntryS: mod(geom.pit.entryS, L), pitExitS: mod(geom.pit.exitS, L),
    kr, kc, rl, wl, wr, slope, bank, kv, stretch, open, sector, corner, vref, tref,
    toBrake: new Float64Array(n), prio: new Float64Array(n), sideL: new Float64Array(n).fill(1), sideR: new Float64Array(n).fill(1), ovC: new Int16Array(n).fill(-1), corners,
    get lapRef() { return lapRef; },
    setLapRef(v: number) { lapRef = v; },
    sectorOf(s) { return sector[Math.min(n - 1, Math.floor(mod(s, L) / ds))] as 0 | 1 | 2; },
    vRef(s) { const u = mod(s, L) / ds; const i = Math.floor(u) % n; const f = u - Math.floor(u); return vref[i]! + (vref[(i + 1) % n]! - vref[i]!) * f; },
    tRef(s) { const u = mod(s, L) / ds; const i = Math.min(n - 1, Math.floor(u)); const f = u - i; return tref[i]! + (tref[i + 1]! - tref[i]!) * f; },
  };
  return t;
}
