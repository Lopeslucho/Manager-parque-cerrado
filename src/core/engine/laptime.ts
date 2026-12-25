/**
 * Vuelta cuasi-estática: velocidad límite por nodo (curva + frenada con elipse de fricción) y pasada hacia adelante con potencia,
 * resistencia, tracción y reparto de energía. El bucle en vivo (session.ts) usa las mismas tablas y fórmulas.
 */
import type { CarRatings, PuRatings, RawCircuit } from '../types/data';
import type { SessionRules } from '../types/session';
import { NEUTRAL_SETUP, type SetupEffect } from './internal';
import { BASE, G, REF_CAR, REF_PU, carPhys, claAt, kLimit, muAt, type CarPhys } from './physics';
import { smoothPeriodic, type TrackTables } from './track';

/** niveles de agarre de las tablas */
export const G_MIN = 0.32; export const G_STEP = 0.095; export const G_N = 11;
export const M_LO = 0; export const M_HI = 110; // kg de combustible en las dos tablas de masa
export const V_CAP = 108;

/** Tabla de velocidad límite [masa][agarre][nodo] aplanada. */
export type SpeedTable = Float32Array;

/** velocidad máxima en curva de curvatura k (m/s) */
export function cornerSpeed(p: CarPhys, g: number, m: number, k: number, bank: number, kv: number, v0: number): number {
  const ak = Math.abs(k); if (ak < 2.2e-4) return V_CAP;
  let v = v0; const W0 = 800 * G;
  for (let it = 0; it < 5; it++) {
    const q = 0.5 * p.rho * claAt(p, v);
    const fz = m * (G + kv * v * v) + q * v * v;
    const mu = muAt(p, v, fz / W0) * g;
    const den = m * ak - mu * (q + m * kv);
    const num = mu * m * G + m * G * bank;
    const nv = den <= 1e-6 ? V_CAP : Math.min(V_CAP, Math.sqrt(num / den));
    v = 0.35 * v + 0.65 * nv;
  }
  return v;
}

const tmpC = new Float64Array(4096);
/** velocidad límite (curva + frenada) para un agarre y una masa dados; escribe en out[off..off+n) */
export function limitProfile(t: TrackTables, p: CarPhys, g: number, m: number, k: Float64Array, out: Float32Array | Float64Array, off: number): void {
  const n = t.n; const c = n <= tmpC.length ? tmpC : new Float64Array(n); const W0 = 800 * G;
  let guess = 50; let lo = 0; let vlo = 1e9;
  for (let i = 0; i < n; i++) {
    const v = cornerSpeed(p, g, m, k[i]!, t.bank[i]!, t.kv[i]!, guess); c[i] = v; guess = Math.min(v, 70);
    if (v < vlo) { vlo = v; lo = i; }
  }
  // hacia atrás desde el punto más lento
  let v = vlo; out[off + lo] = v;
  for (let q = 1; q < n; q++) {
    const i = (lo - q + n) % n; const lim = c[i]!;
    const kk = Math.abs(k[i]!); const v2 = v * v;
    const qz = 0.5 * p.rho * claAt(p, v); const fz = m * (G + t.kv[i]! * v2) + qz * v2;
    const cap = (muAt(p, v, fz / W0) * g * fz) / m; const ay = v2 * kk;
    const r = ay / cap; const ell = r >= 1 ? 0 : Math.sqrt(1 - r * r);
    const ab = p.brk * cap * ell + (0.5 * p.rho * p.cdaZ * v2) / m + G * t.slope[i]!;
    const nv = Math.sqrt(v2 + 2 * Math.max(0.5, ab) * t.ds * t.stretch[i]!);
    v = nv < lim ? nv : lim; out[off + i] = v;
  }
}

export function buildSpeedTable(t: TrackTables, p: CarPhys, k: Float64Array = t.kr, into?: SpeedTable): SpeedTable {
  const n = t.n; const out = into && into.length === 2 * G_N * n ? into : new Float32Array(2 * G_N * n);
  for (let mi = 0; mi < 2; mi++) for (let gi = 0; gi < G_N; gi++) limitProfile(t, p, G_MIN + gi * G_STEP, p.m0 + 0 + (mi ? M_HI : M_LO), k, out, (mi * G_N + gi) * n);
  return out;
}

/** consulta bilineal agarre × masa en un nodo entero */
export function tableAt(tab: SpeedTable, n: number, i: number, g: number, fuel: number): number {
  let u = (g - G_MIN) / G_STEP; if (u < 0) u = 0; else if (u > G_N - 1.001) u = G_N - 1.001;
  const gi = u | 0; const f = u - gi; const b = gi * n + i; const h = G_N * n;
  const a0 = tab[b]!; const a1 = tab[b + n]!; const b0 = tab[b + h]!; const b1 = tab[b + h + n]!;
  const w = fuel / M_HI; const x = a0 + (a1 - a0) * f; const y = b0 + (b1 - b0) * f;
  return x + (y - x) * w;
}

export interface EnergyRules { capJ: number; harvestJ: number; superclipW: number; partW: number }
export const energyRules = (r: SessionRules): EnergyRules => ({
  capJ: r.esUsableMJ * 1e6, harvestJ: r.harvestPerLapMJ * 1e6,
  superclipW: Number(r.extra?.superclipKW ?? 250) * 1000, partW: 110e3,
});

export interface LapOut { time: number; vmax: number; vmin: number; deployed: number; harvested: number; v?: Float64Array; ers?: Float64Array; fullShare: number; iceJ: number }

/** histéresis entre zona de despliegue y de recuperación a fondo */
export const CLIP_BAND = 0.62;

/**
 * Pasada hacia adelante a régimen (dos vueltas; mide la segunda).
 * theta: umbral de prioridad de despliegue. bonusJ se controla desde afuera eligiendo theta.
 */
export function forwardLap(t: TrackTables, p: CarPhys, tab: SpeedTable, g: number, fuel: number, theta: number, er: EnergyRules, keep = false, vOut?: Float64Array): LapOut {
  const n = t.n; const m = p.m0 + fuel; const W0 = 800 * G;
  let v = 45; let time = 0; let dep = 0; let har = 0; let vmax = 0; let vmin = 999; let full = 0; let ice = 0;
  const V = keep ? (vOut ?? new Float64Array(n)) : undefined; const E = keep ? new Float64Array(n) : undefined;
  for (let lap = 0; lap < 2; lap++) {
    time = 0; dep = 0; har = 0; vmax = 0; vmin = 999; full = 0; ice = 0;
    for (let i = 0; i < n; i++) {
      const j = i + 1 === n ? 0 : i + 1; const h = t.ds * t.stretch[i]!; const v2 = v * v;
      const lim = tableAt(tab, n, j, g, fuel);
      const kk = Math.abs(t.kr[i]!);
      const open = t.open[i] === 1;
      const qz = 0.5 * p.rho * claAt(p, v) * (open ? 0.6 : 1); const fz = m * (G + t.kv[i]! * v2) + qz * v2;
      const cap = (muAt(p, v, fz / W0) * g * fz) / m; const r = (v2 * kk) / cap; const ell = r >= 1 ? 0.12 : Math.max(0.12, Math.sqrt(1 - r * r));
      const drag = (0.5 * p.rho * (open ? p.cdaX : p.cdaZ) * v2) / m + 0.012 * G + G * t.slope[i]!;
      const tr = p.trac * cap * ell;
      const pr = t.prio[i]!; let k = 0;
      if (pr >= theta) k = kLimit(p.kMax, p.taperA, v, false) * Math.min(1, (pr - theta) / (0.12 * theta + 1e-12) + 0.35);
      else if (pr < theta * CLIP_BAND && v > 55) k = -er.superclipW;
      const aPow = (p.pIce + (k > 0 ? k : k)) / (m * v);
      let a = (aPow < tr ? aPow : tr) - drag; const isTr = aPow > tr;
      let nv2 = v2 + 2 * a * h; let nv = nv2 > 1 ? Math.sqrt(nv2) : 1;
      let iUse = isTr ? Math.min(p.pIce, tr * m * v) : p.pIce; let kUse = isTr && k > 0 ? Math.max(0, tr * m * v - p.pIce) : k;
      if (nv > lim) {
        a = (lim * lim - v2) / (2 * h); nv = lim; const need = (a + drag) * m * v; // W a la rueda
        iUse = Math.max(p.pIce * 0.06, Math.min(p.pIce, need * 1.04)); if (need < 0) kUse = Math.max(-350e3, need * 0.85); else { kUse = -Math.min(er.partW, Math.max(0, p.pIce - need) * 0.5); iUse = Math.min(p.pIce, iUse - kUse); }
      } else full += h / v;
      const dt = (2 * h) / (v + nv);
      if (kUse > 0) dep += (kUse * dt) / p.kEff; else har += -kUse * dt * p.hEff;
      time += dt; ice += iUse * dt; if (nv > vmax) vmax = nv; if (nv < vmin) vmin = nv;
      if (V) { V[i] = v; E![i] = kUse; }
      v = nv;
    }
  }
  return { time, vmax, vmin, deployed: dep, harvested: har, v: V, ers: E, fullShare: full / time, iceJ: ice };
}

/** umbral de despliegue para que lo gastado menos lo recuperado sea netJ */
export function solveTheta(t: TrackTables, p: CarPhys, tab: SpeedTable, g: number, fuel: number, er: EnergyRules, netJ: number): number {
  let lo = 0; let hi = 0; for (let i = 0; i < t.n; i++) if (t.prio[i]! > hi) hi = t.prio[i]!;
  hi *= 1.02;
  for (let it = 0; it < 14; it++) {
    const mid = (lo + hi) / 2; const o = forwardLap(t, p, tab, g, fuel, mid, er);
    if (o.deployed - Math.min(er.harvestJ, o.harvested) > netJ) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** vaivén de la batería en una vuelta (MJ respecto de la meta): mínimo, máximo y dónde; si se pide, lo deja nodo por nodo */
function swing(t: TrackTables, o: LapOut, p: CarPhys, out?: Float32Array): [number, number, number, number] {
  let e = 0; let lo = 0; let hi = 0; let a = 0; let b = 0;
  for (let i = 0; i < t.n; i++) { if (out) out[i] = e; const k = o.ers![i]!; const dt = (t.ds * t.stretch[i]!) / Math.max(5, o.v![i]!); e -= (k > 0 ? (k * dt) / p.kEff : k * dt * p.hEff) / 1e6; if (e < lo) { lo = e; a = i; } if (e > hi) { hi = e; b = i; } }
  return [lo, hi, a, b];
}

/** ganancia marginal de tiempo por energía entregada en cada nodo: ∑ ds/v³ hasta la próxima frenada, con amortiguación */
export function computePriority(t: TrackTables, v: Float64Array, p: CarPhys, lim: (i: number) => number): void {
  const n = t.n; const m = p.m0 + 40; let acc = 0; let dist = 0; const pr = t.prio;
  // hacia atrás dos vueltas
  for (let q = 2 * n - 1; q >= 0; q--) {
    const i = q % n; const vi = v[i]!; const atLimit = vi >= lim(i) * 0.998;
    if (atLimit) { acc = 0; dist = 0; }
    const h = t.ds; const dec = p.pIce / (m * vi * vi * vi) + (p.rho * p.cdaX) / m;
    acc = acc * Math.exp(-dec * h) + h / (vi * vi * vi); dist += h;
    pr[i] = atLimit ? 0 : acc; t.toBrake[i] = dist;
  }
  const s = smoothPeriodic(pr, 1.2); for (let i = 0; i < n; i++) pr[i] = pr[i]! > 0 ? s[i]! : 0;
}

// ───────────────────────── Calibración por circuito ─────────────────────────
export interface CircuitCal {
  /** multiplicador de agarre que lleva al auto de referencia a refPole */
  grip: number;
  /** elasticidad: caída relativa de tiempo por aumento relativo de agarre (≈ 0,35-0,5) */
  sens: number;
  /** s/vuelta por kg de combustible */
  perKg: number;
  thetas: { net: number; theta: number }[];
  /** s/vuelta que vale 1 MJ alrededor del reparto parejo */ perMJ: number;
  /** carga (MJ) por nodo respecto de la línea de meta en una vuelta de carrera pareja, con su mínimo y su máximo */ eRel: Float32Array; eLo: number; eHi: number;
  refLap: number; /** kg por vuelta a ritmo de carrera */ fuelLap: number; polePhys: CarPhys; residual: number;
}
export const QUALI_FUEL = 6;
/** parte de la batería que se gasta neta en una vuelta de clasificación (ajustado a trazas de pole 2026) */
export const QUALI_NET = 0.48;
/** lo que le falta a la pista en Q3 para tener toda la goma (% de vuelta): la pole de referencia ya se hizo en esas condiciones */
export const QUALI_TRIM = -0.45;
/** fracción del agarre que se usa a ritmo de carrera normal (modo 3) respecto de clasificación */
export const RACE_G = 0.938;
/** J útiles en el cigüeñal por kg de combustible (≈ 48 % de 43 MJ) */
export const FUEL_J = 20.6e6;

/** Completa las tablas de referencia de la pista (vref, tref, prio, toBrake, laterales) y devuelve la calibración. */
export function calibrate(t: TrackTables, circuit: RawCircuit, rules: SessionRules): CircuitCal {
  const er = energyRules(rules); const p = carPhys(REF_CAR, REF_PU, circuit, rules, 25, NEUTRAL_SETUP);
  const tab = buildSpeedTable(t, p); const n = t.n;
  // prioridad inicial con despliegue parejo, dos rondas
  const v = new Float64Array(n);
  let g = 1; let lapQ: LapOut = { time: 0, vmax: 0, vmin: 0, deployed: 0, harvested: 0, fullShare: 0, iceJ: 0 };
  t.prio.fill(1);
  let theta = 0.5;
  // agarre por bisección contra la pole
  const fitGrip = (): void => { let lo = 0.55; let hi = 1.30; for (let it = 0; it < 16; it++) { const mid = (lo + hi) / 2; const o = forwardLap(t, p, tab, mid, QUALI_FUEL, theta, er); if (o.time > circuit.refPole) lo = mid; else hi = mid; } g = (lo + hi) / 2; };
  const refit = (): void => { theta = solveTheta(t, p, tab, g, QUALI_FUEL, er, er.capJ * QUALI_NET); fitGrip(); };
  for (let round = 0; round < 3; round++) {
    lapQ = forwardLap(t, p, tab, g, QUALI_FUEL, round === 0 ? 2 : theta, round === 0 ? { ...er, superclipW: 0 } : er, true, v);
    computePriority(t, v, p, (i) => tableAt(tab, n, i, g, QUALI_FUEL));
    theta = solveTheta(t, p, tab, g, QUALI_FUEL, er, er.capJ * QUALI_NET);
    fitGrip();
  }
  // si en una vuelta la batería tendría que bajar más de lo que le entra (Spa, Melbourne), se reparte menos en el tramo que la vacía y más en el resto
  for (let it = 0; it < 14; it++) {
    const o = forwardLap(t, p, tab, g * RACE_G, 50, solveTheta(t, p, tab, g * RACE_G, 50, er, 0), er, true); const [lo, hi, iLo, iHi] = swing(t, o, p);
    if (hi - lo <= er.capJ * 0.84e-6) { if (it) refit(); break; }
    for (let i = iHi; i !== iLo; i = i + 1 === n ? 0 : i + 1) t.prio[i] = t.prio[i]! * 0.93;
  }
  lapQ = forwardLap(t, p, tab, g, QUALI_FUEL, theta, er);
  const residual = lapQ.time - circuit.refPole;
  const a = forwardLap(t, p, tab, g * 0.97, QUALI_FUEL, theta, er).time; const b = forwardLap(t, p, tab, g * 1.03 > 1.27 ? 1.27 : g * 1.03, QUALI_FUEL, theta, er).time;
  const sens = Math.max(0.15, (Math.log(a) - Math.log(b)) / Math.log((g * 1.03 > 1.27 ? 1.27 : g * 1.03) / (g * 0.97)));
  // referencia de carrera
  const gr = g * RACE_G; const th0 = solveTheta(t, p, tab, gr, 50, er, 0);
  const race = forwardLap(t, p, tab, gr, 50, th0, er, true, t.vref);
  const heavy = forwardLap(t, p, tab, gr, 100, th0, er).time; const light = forwardLap(t, p, tab, gr, 0, th0, er).time;
  const eRel = new Float32Array(n); const [eLo, eHi] = swing(t, race, p, eRel);
  t.tref[0] = 0; for (let i = 0; i < n; i++) { const vv = (t.vref[i]! + t.vref[(i + 1) % n]!) / 2; t.tref[i + 1] = t.tref[i]! + (t.ds * t.stretch[i]!) / vv; }
  t.setLapRef(t.tref[n]!);
  const thetas: CircuitCal['thetas'] = [];
  for (const net of [-3, -2, -1, 0, 1, 2, 3, 4]) thetas.push({ net, theta: solveTheta(t, p, tab, gr, 50, er, net * 1e6) });
  const at = (net: number): number => forwardLap(t, p, tab, gr, 50, thetas.find((x) => x.net === net)!.theta, er).time; const perMJ = Math.max(0, (at(-1) - at(1)) / 2);
  // líneas pegadas a cada lado: curvatura del eje desplazado
  const kL = new Float64Array(n); const kR = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const dl = Math.max(0, t.wl[i]! - 1.6); const dr = -Math.max(0, t.wr[i]! - 1.6); const kc = t.kc[i]!;
    const a1 = kc / Math.max(0.35, 1 - kc * dl); const a2 = kc / Math.max(0.35, 1 - kc * dr);
    kL[i] = Math.abs(a1) > Math.abs(t.kr[i]!) ? a1 : t.kr[i]!; kR[i] = Math.abs(a2) > Math.abs(t.kr[i]!) ? a2 : t.kr[i]!;
  }
  const oB = new Float64Array(n); const oL = new Float64Array(n); const oR = new Float64Array(n);
  limitProfile(t, p, gr, p.m0 + 50, t.kr, oB, 0); limitProfile(t, p, gr, p.m0 + 50, kL, oL, 0); limitProfile(t, p, gr, p.m0 + 50, kR, oR, 0);
  for (let i = 0; i < n; i++) { t.sideL[i] = Math.max(0.72, Math.min(1, oL[i]! / oB[i]!)); t.sideR[i] = Math.max(0.72, Math.min(1, oR[i]! / oB[i]!)); }
  // datos por curva
  for (const c of t.corners) {
    const i0 = Math.floor(c.s0 / t.ds) % n; const len = Math.max(1, Math.round((((c.s1 - c.s0) % t.L) + t.L) % t.L / t.ds));
    let vm = 1e9; let im = i0; for (let q = 0; q <= len; q++) { const i = (i0 + q) % n; if (t.vref[i]! < vm) { vm = t.vref[i]!; im = i; } }
    // frenada: desde el vértice hacia atrás mientras se frena de verdad (el auto ya venía perdiendo velocidad por superclipping)
    c.vApex = vm; const V = t.vref; const dec = (j: number): number => { const u = V[(j - 1 + n) % n]!; return (u * u - V[j]! * V[j]!) / (2 * t.ds); }; let j = im; let q = 0; const skip = Math.round(110 / t.ds);
    while (q < skip && dec(j) <= 7 && V[(j - 1 + n) % n]! > V[j]! - 0.4) { j = (j - 1 + n) % n; q++; } if (dec(j) <= 7) { j = im; q = 0; }
    while (q < n && (dec(j) > 7 || dec((j - 1 + n) % n) > 7)) { j = (j - 1 + n) % n; q++; }
    c.brakeS = j * t.ds; c.brakeLen = q * t.ds; c.vEntry = V[j]!;
    // cuánto hay desde la curva anterior: recta larga + frenada fuerte = lugar para pasar
    let a = j; let run = 0; let mn = c.vEntry; while (run < n) { const u = V[(a - 1 + n) % n]!; if (u < mn) mn = u; else if (u > mn + 2 && mn < c.vEntry - 4) break; if (dec(a) > 12) break; a = (a - 1 + n) % n; run++; }
    const drop = Math.max(0, Math.min(1, (c.vEntry - c.vApex - 6) / 42)); c.opp = drop * Math.min(1, (run * t.ds) / 650); c.run = run * t.ds;
  }
  t.ovC.fill(-1); for (const c of t.corners) if (c.opp > 0.015) { const b = Math.round(c.brakeS / t.ds); const m = Math.round((c.run * 0.94) / t.ds); for (let q = 3; q < m; q++) t.ovC[(b - q + 2 * n) % n] = c.i; }
  return { grip: g, sens, perKg: (heavy - light) / 100, thetas, perMJ, eRel, eLo, eHi, refLap: race.time, fuelLap: race.iceJ / (BASE.pEff * FUEL_J), polePhys: p, residual };
}

/** Vuelta de clasificación limpia, sin tráfico ni errores. Sirve para comparar autos y puestas a punto. */
export function quickLap(t: TrackTables, cal: CircuitCal, car: CarRatings, pu: PuRatings, circuit: RawCircuit, rules: SessionRules, fx: SetupEffect = NEUTRAL_SETUP, opt: { grip?: number; fuel?: number; netMJ?: number; airC?: number } = {}): LapOut {
  const er = energyRules(rules); const p = carPhys(car, pu, circuit, rules, opt.airC ?? 25, fx); const tab = buildSpeedTable(t, p);
  const g = cal.grip * (opt.grip ?? 1); const fuel = opt.fuel ?? QUALI_FUEL;
  const th = solveTheta(t, p, tab, g, fuel, er, (opt.netMJ ?? er.capJ * QUALI_NET * 1e-6) * 1e6);
  return forwardLap(t, p, tab, g, fuel, th, er, true);
}
