/**
 * Neumáticos. Dos caras del mismo modelo:
 *  - funciones puras por vuelta (tyrePace, tyreWearPerLap…) para estrategia y optimizador;
 *  - estado térmico y de desgaste por rueda en vivo (TyreSim) que usa las mismas curvas.
 * Las pérdidas se expresan como fracción del tiempo de vuelta; el bucle las pasa a agarre con la elasticidad del circuito.
 * Referencias 2026 (OpenF1): degradación corregida por combustible 0,03-0,06 s/vuelta de mediana, 0,10-0,20 en Barcelona; tandas S/M/H 16/20/24 vueltas.
 */
import type { CarRatings, Compound, DriverAttrs, RawCircuit, TyreSet } from '../types/data';
import type { PaceMode, SessionEntry } from '../types/session';
import type { CarTyre } from './internal';

export interface CompoundSpec { pace: number; wear: number; lo: number; hi: number; cliff: number; warm: number; grain: number }
/** pace: fracción del tiempo de vuelta respecto de C3 nuevo a ritmo de carrera (a fondo la diferencia crece, ver QUALI_PACE); wear: desgaste 0-1 por vuelta con abrasión media; lo/hi: ventana °C */
export const COMPOUNDS: Record<Compound, CompoundSpec> = {
  C1: { pace: 0.0034, wear: 0.0144, lo: 102, hi: 138, cliff: 0.82, warm: 1.75, grain: 0.5 },
  C2: { pace: 0.0018, wear: 0.0162, lo: 100, hi: 134, cliff: 0.80, warm: 1.4, grain: 0.7 },
  C3: { pace: 0, wear: 0.0182, lo: 96, hi: 130, cliff: 0.77, warm: 1.1, grain: 1 },
  C4: { pace: -0.0022, wear: 0.0205, lo: 90, hi: 122, cliff: 0.74, warm: 0.85, grain: 1.3 },
  C5: { pace: -0.0046, wear: 0.0230, lo: 86, hi: 116, cliff: 0.70, warm: 0.65, grain: 1.7 },
};
/** a una vuelta el escalón entre compuestos es ~0,5 %; en carrera, cuidando la goma, ~0,2 % */
export const QUALI_PACE = 2.4;
/** la pole de referencia de cada pista se hizo con el blando de ese fin de semana: que lleve C3 y no C5 no la hace una pista más lenta */
export const softShift = (soft: Compound | undefined): number => COMPOUNDS.C5.pace - 0.0011 - COMPOUNDS[soft ?? 'C5'].pace; // −0,0011: desgaste y tránsito de una vuelta de clasificación
const INTER: CompoundSpec = { pace: 0, wear: 0.020, lo: 55, hi: 92, cliff: 0.80, warm: 0.6, grain: 0.3 };
const WET: CompoundSpec = { pace: 0, wear: 0.015, lo: 45, hi: 80, cliff: 0.85, warm: 0.5, grain: 0.2 };
export const specOf = (kind: TyreSet, compound?: Compound): CompoundSpec => (kind === 'I' ? INTER : kind === 'W' ? WET : COMPOUNDS[compound ?? 'C3']);

/** pérdida por desgaste: casi lineal, con primer mordisco de goma nueva y caída */
export const WEAR_LOSS = 0.0435;
export function wearLoss(kind: TyreSet, compound: Compound | undefined, wear: number): number {
  const c = specOf(kind, compound).cliff; const x = wear - c;
  return WEAR_LOSS * (0.86 * wear + 0.14 * Math.min(1, wear * 8) * 0.55) + (x > 0 ? 1.25 * x * x + 0.02 * x : 0);
}
/** pérdida por agua sobre la línea (0-1) según tipo de goma; cruces reales: slick/intermedio ~+7 %, intermedio/lluvia ~+14 % */
export function waterLoss(kind: TyreSet, w: number): number {
  if (kind === 'I') return 0.055 + 0.09 * w + 0.17 * w * w;
  if (kind === 'W') return 0.112 + 0.022 * w + 0.062 * w * w;
  return w <= 0 ? 0 : 0.52 * w + 1.7 * w * w;
}
export const tyreCliffWear = (kind: TyreSet, compound?: Compound): number => specOf(kind, compound).cliff;

/** agua efectiva bajo la goma en la línea de carrera */
export const lineWater = (wetness: number, dryLine: number): number => Math.max(0, wetness * (1 - 0.92 * dryLine));

export interface TyrePaceIn { kind: TyreSet; compound?: Compound; wear: number; ageLaps?: number; trackTemp: number; wetness: number; dryLine: number; entry?: SessionEntry; circuit: RawCircuit; graining?: number }
/** s/vuelta respecto del mismo auto con C3 nuevo en ventana y en seco */
export function tyrePace(p: TyrePaceIn): number {
  const w = lineWater(p.wetness, p.dryLine); const sp = specOf(p.kind, p.compound);
  // fuera de ventana por temperatura de pista: el blando sufre con calor, el duro con frío
  const t = equilibrium(p.trackTemp, p.circuit, p.entry?.car.tyreWarm ?? 70) - (p.kind === 'I' || p.kind === 'W' ? 40 * Math.min(1, w * 4) : 0);
  return p.circuit.refPole * (sp.pace + wearLoss(p.kind, p.compound, p.wear) + waterLoss(p.kind, w) + tempLoss(sp, t) * SENS0 + 0.012 * (p.graining ?? 0));
}
const SENS0 = 0.45;

export const PACE_WEAR: Record<PaceMode, number> = { 1: 0.72, 2: 0.85, 3: 1, 4: 1.2, 5: 1.45 };
/** abrasión ajustada para que el plan óptimo dé las paradas reales de cada circuito (2019-25 y 2026, strategyStats/calib2026); reemplaza a `tyreWear` (0-100) donde está. Se rehace con tools/balance/engine-wearfit.ts */
export const WEAR_FIT: Record<string, number> = {
  'albert-park': 60, shanghai: 75, suzuka: 100, miami: 32, montreal: 30, monaco: 22, barcelona: 118, 'red-bull-ring': 47, silverstone: 98, spa: 92, hungaroring: 45, zandvoort: 50, monza: 60, madring: 62,
  baku: 38, singapore: 36, cota: 69, mexico: 35, interlagos: 78, 'las-vegas': 66, lusail: 112, 'yas-marina': 62, bahrain: 110, jeddah: 30, imola: 85,
};
export const circuitWear = (c: Pick<RawCircuit, 'tyreWear'> & { id?: string }): number => 0.304 + 1.392 * ((WEAR_FIT[c.id ?? ''] ?? c.tyreWear) / 100);
export function carWear(car: Pick<CarRatings, 'tyreDeg'>, attrs: Pick<DriverAttrs, 'tyreMgmt'>): number {
  return (1 - (car.tyreDeg - 70) * 0.006) * (1 - (attrs.tyreMgmt - 78) * 0.0055);
}
export interface TyreWearIn { kind: TyreSet; compound?: Compound; trackTemp: number; wetness: number; fuelKg: number; pace: PaceMode; entry: SessionEntry; circuit: RawCircuit; inTraffic?: number; wearMult?: number }
/** desgaste 0-1 por vuelta */
export function tyreWearPerLap(p: TyreWearIn): number {
  return specOf(p.kind, p.compound).wear * circuitWear(p.circuit) * carWear(p.entry.car, p.entry.attrs) * condWear(p.kind, p.trackTemp, p.wetness, p.fuelKg) * PACE_WEAR[p.pace] * (p.wearMult ?? 1) * (1 + 0.10 * Math.min(1.5, p.inTraffic ?? 0));
}
export function condWear(kind: TyreSet, trackTemp: number, water: number, fuelKg: number): number {
  const base = (1 + (fuelKg - 40) * 0.0022) * (1 + (trackTemp - 35) * 0.0065);
  if (kind === 'I') return base * (1 + 4.5 * Math.max(0, 1 - water / 0.14));
  if (kind === 'W') return base * (1 + 7 * Math.max(0, 1 - water / 0.3));
  return base * (1 - 0.75 * Math.min(1, water * 5));
}
/** temperatura media de equilibrio de la goma a ritmo de carrera */
export function equilibrium(trackTemp: number, c: Pick<RawCircuit, 'tyreThermal'>, tyreWarm = 70): number {
  return 108 + (trackTemp - 35) * 0.42 + (c.tyreThermal - 50) * 0.16 + (tyreWarm - 70) * 0.10;
}
/** pérdida relativa de agarre por temperatura fuera de ventana */
export function tempLoss(sp: CompoundSpec, t: number): number {
  if (t < sp.lo) { const x = Math.min(40, sp.lo - t); return 0.00013 * x * x; }
  if (t > sp.hi) { const x = Math.min(50, t - sp.hi); return 0.00007 * x * x; }
  return 0;
}
/** s perdidos en total en la vuelta de salida (y arranque de la siguiente) por goma fría */
export function warmupLoss(p: { kind: TyreSet; compound?: Compound; trackTemp: number; airTemp?: number; entry?: SessionEntry; blanket?: boolean }): number {
  const sp = specOf(p.kind, p.compound); const warm = p.entry?.car.tyreWarm ?? 70;
  return Math.max(0.2, sp.warm * (1 + (32 - p.trackTemp) * 0.02) * (1 - (warm - 70) * 0.008) * (p.blanket === false ? 1.8 : 1));
}

// ───────────────────────── En vivo ─────────────────────────
export const BLANKET: Record<TyreSet, number> = { S: 72, M: 72, H: 72, I: 58, W: 42 };

export function mountTyre(t: CarTyre, set: { id: string; kind: TyreSet; compound?: Compound; ageLaps: number; wear: number }, air: number): void {
  t.set = set.id; t.kind = set.kind; t.compound = set.kind === 'I' || set.kind === 'W' ? undefined : set.compound; t.age = set.ageLaps; t.stintLaps = 0; t.wear = set.wear;
  t.wheelWear.fill(set.wear); const b = Math.max(air, BLANKET[set.kind]); t.surf.fill(b); t.core.fill(b);
  t.graining = 0; t.blister = 0; t.flat = 0; t.puncture = false; t.cliff = 0;
}
export const newTyre = (): CarTyre => ({ set: '', kind: 'M', compound: 'C3', age: 0, stintLaps: 0, wear: 0, wheelWear: new Float64Array(4), surf: new Float64Array(4).fill(70), core: new Float64Array(4).fill(70), graining: 0, blister: 0, flat: 0, puncture: false, cliff: 0, gripF: 1, gripR: 1 });

export interface TyreStep {
  dt: number;
  /** energía de deslizamiento relativa a la vuelta de referencia (1 = ritmo de carrera medio) */
  eLat: number; eLon: number;
  /** -1 curva a la izquierda … +1 a la derecha (media ponderada): carga el lado de afuera */
  side: number;
  v: number; trackTemp: number; airTemp: number; water: number; thermal: number; warmMul: number;
  /** desgaste por vuelta ya con auto, piloto, circuito, modo y combustible */
  wearLap: number; lapRef: number; dirty: number; balance: number; sens: number; braking: number;
  /** multiplica la diferencia de ritmo entre compuestos (vuelta a fondo) */
  paceMul: number;
  /** corrimiento de ritmo del fin de semana, ver softShift */ shift?: number;
}
/** avanza térmica, desgaste y agarre por eje de un juego */
export function stepTyre(t: CarTyre, k: TyreStep): void {
  const sp = specOf(t.kind, t.compound); const wetK = t.kind === 'I' || t.kind === 'W';
  const amb = 0.45 * k.trackTemp + 0.55 * k.airTemp; const dT = 108 + (k.trackTemp - 35) * 0.42 + k.thermal - amb;
  const e = 0.78 * k.eLat + 0.22 * k.eLon; const cool = 1 + 1.6 * k.water; const air = 0.14 + 0.86 * Math.min(1, k.v / 30); // parado casi no hay ventilación
  let sum = 0; let f = 0; let r = 0; let wmax = 0;
  const wearE = (0.25 + 0.75 * Math.min(1.8, e)) * k.dt / k.lapRef * k.wearLap;
  for (let w = 0; w < 4; w++) {
    const front = w < 2; const left = (w & 1) === 0;
    // en curva a la derecha (side>0) trabaja más la izquierda
    const share = 1 + (left ? k.side : -k.side) * 0.16 + (front ? -k.balance : k.balance) * 0.10 + (front ? 0.02 * k.braking : 0.03 - 0.02 * k.braking);
    const heat = dT * (0.34 + 0.66 * Math.min(2.2, e)) * share * k.warmMul * (1 + 0.10 * k.dirty) * (wetK ? 0.72 + 0.35 * Math.max(0, 1 - k.water * 5) : 1);
    let s = t.surf[w]!; let c = t.core[w]!;
    s += (((heat - (s - amb) * cool) / 13) * air + (c - s) / 22) * k.dt; c += ((s - c) / 80) * k.dt;
    t.surf[w] = s; t.core[w] = c;
    const te = 0.35 * s + 0.65 * c;
    const over = Math.max(0, te - sp.hi); const under = Math.max(0, sp.lo - 6 - te);
    const ww = t.wheelWear[w]! + wearE * share * (1 + 0.022 * over + 0.004 * under); t.wheelWear[w] = ww > 1.05 ? 1.05 : ww; sum += t.wheelWear[w]!;
    if (ww > wmax) wmax = ww;
    const g = 1 - tempLoss(sp, te); if (front) f += g / 2; else r += g / 2;
    if (over > 9 && !wetK) t.blister = Math.min(1, t.blister + (over - 9) * 0.00006 * k.dt * e);
    if (front && under > 2 && e > 0.75 && !wetK) t.graining = Math.min(1, t.graining + under * 0.00022 * sp.grain * k.dt * e);
  }
  if (t.graining > 0) t.graining = Math.max(0, t.graining - 0.0011 * k.dt * e);
  t.wear = sum / 4; const wf = (t.wheelWear[0]! + t.wheelWear[1]!) / 2; const wr = (t.wheelWear[2]! + t.wheelWear[3]!) / 2;
  t.cliff = Math.max(0, Math.min(1, (t.wear - (sp.cliff - 0.06)) / 0.14));
  const base = (sp.pace + (wetK ? 0 : k.shift ?? 0)) * k.paceMul + waterLoss(t.kind, k.water) + 0.010 * t.blister + 0.006 * t.flat + (t.puncture ? 0.35 : 0);
  const lf = base + wearLoss(t.kind, t.compound, wf) + 0.012 * t.graining; const lr = base + wearLoss(t.kind, t.compound, wr) + 0.003 * t.graining;
  t.gripF = f * Math.exp(-lf / k.sens); t.gripR = r * Math.exp(-lr / k.sens);
}
/** agarre combinado: manda el eje más flojo, con algo de compensación */
export const axleGrip = (t: CarTyre): number => 0.62 * Math.min(t.gripF, t.gripR) + 0.38 * (t.gripF + t.gripR) / 2;
