/**
 * Puesta a punto. Hay un óptimo oculto por circuito, auto, clima y estilo del piloto; nadie lo ve: se estima con vueltas,
 * devoluciones del piloto e ingeniero, y el rango conocido se achica. Alejarse cuesta tiempo por el lado que corresponde
 * (ala de más = punta; ala de menos = curva rápida y goma; auto bajo = rebote y patín…), no un castigo abstracto.
 */
import type { RawCircuit } from '../types/data';
import type { CarSetup, SessionEntry, SetupFeedback, SetupKey, SetupKnowledge } from '../types/session';
import { clamp, clamp01, lerp } from '../util/math';
import { Rng, hashSeed } from '../util/rng';
import type { EngineCtx, LapInfo, SetupCond, SetupEffect, SetupModel } from './internal';

export const SETUP_KEYS: readonly SetupKey[] = ['frontWing', 'rearWing', 'rideHeight', 'suspension', 'antiRoll', 'diff', 'brakeBias', 'cooling'];
export const BASE_SETUP: CarSetup = { frontWing: 50, rearWing: 50, rideHeight: 50, suspension: 50, antiRoll: 50, diff: 50, brakeBias: 50, cooling: 50 };

type Car = Pick<SessionEntry, 'driverId' | 'teamId' | 'car' | 'traits' | 'aggression'>;
const nz = (seed: number, sd: number): number => clamp(new Rng(seed).normal(0, sd), -2.2 * sd, 2.2 * sd);

/** Óptimo oculto. No mostrar nunca al jugador: para la interfaz están SetupKnowledge y las devoluciones. */
export function setupOptimum(c: RawCircuit, year: number, e: Car, cond: Pick<SetupCond, 'airTemp' | 'wetness' | 'trackTemp'>): CarSetup {
  const D = (c.downforce - 50) / 50, P = (c.powerSens - 50) / 50, S = c.street ? 1 : 0, w = clamp01(cond.wetness * 1.6), B = (c.brakeWear - 50) / 50;
  const fast = clamp((c.lengthM / c.refPole) * 3.6 / 230 - 1, -0.35, 0.25) * 3; // circuito rápido o lento, por velocidad media
  const has = (t: string): number => (e.traits.includes(t) ? 1 : 0), calm = (50 - e.aggression) / 50;
  const o: CarSetup = {
    frontWing: 50 + 21 * D - 6 * P + 7 * w,
    rearWing: 50 + 23 * D - 9 * P + 13 * w,
    rideHeight: 50 + 13 * S - 9 * fast + 13 * w,
    suspension: 50 + 13 * fast - 15 * S - 13 * w - (e.car.mech - 60) * 0.12,
    antiRoll: 50 + 4 * D - 5 * w + (e.car.aeroHigh - e.car.aeroLow) * 0.35 + 5 * has('lateBraker') - 4 * calm,
    diff: 50 - 7 * S + 5 * fast - 9 * w + 3 * calm,
    brakeBias: 50 + 6 * B - 11 * w + 5 * has('lateBraker'),
    cooling: 50 + 1.25 * (cond.airTemp - 23) + c.altitude / 90 - (e.car.cooling - 62) * 0.45 + 6 * S,
  };
  for (const k of SETUP_KEYS) {
    o[k] += nz(hashSeed('opt', year, c.id, e.teamId, k), k === 'cooling' ? 3 : 7.5) + (k === 'cooling' ? 0 : nz(hashSeed('estilo', e.driverId, k), 5));
    o[k] = clamp(o[k], 8, 92);
  }
  return o;
}

/** s/vuelta por cada 1 % de cambio en cada multiplicador, para una vuelta de 90 s */
export interface Elasticity { low: number; mid: number; high: number; drag: number; traction: number; braking: number }
export function roughElasticity(c: RawCircuit): Elasticity {
  const k = c.refPole / 90, D = c.downforce / 100, P = c.powerSens / 100, fast = clamp((c.lengthM / c.refPole) * 3.6 / 230, 0.65, 1.2);
  return { low: k * lerp(0.13, 0.05, clamp01((fast - 0.65) / 0.55)), mid: k * 0.09, high: k * (0.03 + 0.07 * D) * fast, drag: k * (0.03 + 0.06 * P), traction: k * 0.04, braking: k * 0.05 };
}

const huber = (x: number): number => { const a = Math.abs(x); return a < 0.3 ? a * a : 0.6 * a - 0.09; };
/** s/vuelta (vuelta de 90 s) por unidad de desvío² */
const COST = { level: 4, ride: 3.1, susp: 2, roll: 1.4, diff: 1.6, bias: 1.5, bal: 0.5 };

export interface SetupDetail extends SetupEffect {
  dev: CarSetup;
  /** desgaste esperado de la plancha en una carrera completa: 1 = límite legal (nueva mide 10 mm y en 2026 se aceptan 8; reglamento técnico, art. C3.6.1.d); por encima, exclusión en la revisión técnica */
  plank: number;
}
/** Efecto de un reglaje conocido el óptimo. `el` traduce segundos a multiplicadores para que la física pierda justo eso. */
export function setupEffect(c: RawCircuit, opt: CarSetup, s: CarSetup, el: Elasticity): SetupDetail {
  const dev = {} as CarSetup; for (const k of SETUP_KEYS) dev[k] = (s[k] - opt[k]) / 100;
  const k = c.refPole / 90, level = 0.4 * dev.frontWing + 0.6 * dev.rearWing;
  const balance = clamp(2.1 * (dev.frontWing - dev.rearWing) + 1.5 * dev.antiRoll + 0.8 * dev.diff - 0.7 * dev.brakeBias - 0.5 * dev.rideHeight, -1, 1);
  let low = 0, mid = 0, high = 0, drag = 0, traction = 0, braking = 0; // en s/vuelta perdidos (+)
  // nivel de carga: a primer orden lo que se gana en curva se pierde en recta; lejos del óptimo se pierde de los dos lados
  const gain = level * 0.55, cost = huber(level) * COST.level;
  high -= gain * 0.65; mid -= gain * 0.35; drag += gain;
  if (level > 0) drag += cost; else { high += cost * 0.6; mid += cost * 0.4; }
  // altura: bajo da carga pero rebota y golpea; alto pierde piso
  const rh = huber(dev.rideHeight) * COST.ride;
  if (dev.rideHeight < 0) { high += rh * 0.7; braking += rh * 0.3; } else { high += rh * 0.6; mid += rh * 0.4; }
  // suspensión: blanda copia pianos y tracciona; rígida sostiene la plataforma en curva rápida
  const su = huber(dev.suspension) * COST.susp;
  if (dev.suspension > 0) { low += su * 0.6 + dev.suspension * 0.1; traction += su * 0.4; high -= dev.suspension * 0.1; } else { high += su * 0.7 - dev.suspension * 0.1; mid += su * 0.3; low += dev.suspension * 0.1; }
  const ro = huber(dev.antiRoll) * COST.roll; mid += ro * 0.6; low += ro * 0.4;
  const di = huber(dev.diff) * COST.diff; if (dev.diff > 0) traction += di; else low += di;
  braking += huber(dev.brakeBias) * COST.bias;
  const ba = balance * balance * COST.bal; if (balance < 0) { low += ba * 0.6; mid += ba * 0.4; } else { traction += ba * 0.5; high += ba * 0.5; }
  // refrigeración: abrir cuesta resistencia, cerrar regala punta y sube temperaturas (coolingMult)
  drag += dev.cooling * 0.22;
  const m = (loss: number, e: number): number => clamp(1 - (loss * k) / (e * 100), 0.9, 1.05);
  const lapDelta = Math.max(0, (low + mid + high + drag + traction + braking - dev.cooling * 0.22) * k);
  return {
    dev, balance, low: m(low, el.low), mid: m(mid, el.mid), high: m(high, el.high), drag: clamp(1 + (drag * k) / (el.drag * 100), 0.94, 1.12), traction: m(traction, el.traction), braking: m(braking, el.braking),
    wearMult: clamp(1 - 0.22 * level + 0.9 * huber(level) + 0.12 * Math.abs(balance) + 0.16 * dev.suspension + 0.35 * huber(dev.diff), 0.93, 1.25),
    coolingMult: clamp(1 + 0.9 * dev.cooling, 0.72, 1.35), lapDelta, fit: Math.exp(-lapDelta / k / 0.36), plank: clamp(0.7 - 1.2 * dev.rideHeight - 0.18 * dev.suspension, 0.2, 1.6),
  };
}

// ───────────── Conocimiento ─────────────
/**
 * Lo que el equipo cree saber al llegar al circuito. `prep` 0-1: simulador, correlación y horas; `memory` = reglaje del año anterior.
 * La llama gestión al armar el fin de semana.
 */
export function initialKnowledge(c: RawCircuit, year: number, e: Car, prep: number, seed: number, airTemp = 23, memory?: CarSetup): SetupKnowledge {
  const opt = setupOptimum(c, year, e, { airTemp, trackTemp: airTemp + 15, wetness: 0 }), out = {} as SetupKnowledge, r = new Rng(hashSeed('prep', seed, e.driverId, c.id));
  for (const k of SETUP_KEYS) {
    // el patín se mide con calibre: por abajo la altura nunca queda muy lejos de lo legal
    const half = lerp(25, 13, clamp01(prep)) * (memory ? 0.85 : 1), err = r.normal(0, half * 0.5), mid = clamp(opt[k] + (k === 'rideHeight' ? Math.max(err, -0.5 * half) : err), 5, 95), m = memory ? lerp(mid, memory[k], 0.15) : mid;
    out[k] = { lo: clamp(m - half, 0, 100), hi: clamp(m + half, 0, 100) };
  }
  return out;
}
/** reglaje de compromiso con lo que se sabe; con dudas el auto se levanta un poco para no gastar la plancha de más */
export const suggestSetup = (kn: SetupKnowledge): CarSetup => { const o = {} as CarSetup; for (const k of SETUP_KEYS) o[k] = Math.round((kn[k].lo + kn[k].hi) / 2 + (k === 'rideHeight' ? 0.15 * (kn[k].hi - kn[k].lo) : 0)); return o; };
/** 0-1: cuánto se sabe del óptimo */
export const knowledgeLevel = (kn: SetupKnowledge): number => clamp01(1 - (SETUP_KEYS.reduce((a, k) => a + (kn[k].hi - kn[k].lo), 0) / SETUP_KEYS.length - 6) / 44);

const FOCUS: Partial<Record<string, { rate: number; keys?: readonly SetupKey[] }>> = {
  setup: { rate: 0.034 }, qualiSim: { rate: 0.028 }, longRun: { rate: 0.013 }, tyreTest: { rate: 0.011 }, startPractice: { rate: 0.003 }, installation: { rate: 0.006 },
  aeroTest: { rate: 0.045, keys: ['frontWing', 'rearWing', 'rideHeight', 'cooling'] },
};
/** Una vuelta de aprendizaje: el rango se angosta y se corre hacia lo que se midió, con error según piloto e ingeniero. */
export function learnLap(kn: SetupKnowledge, opt: CarSetup, program: string | undefined, feedback: number, engineer: number, changed: ReadonlySet<SetupKey>, r: Rng, scale = 1, bias?: Partial<CarSetup>): void {
  const f = FOCUS[program ?? 'setup'] ?? { rate: 0.013 }, q = 0.55 + 0.0055 * feedback + 0.0035 * engineer, floor = 3.5 + (100 - feedback) * 0.06 + (100 - engineer) * 0.04;
  for (const k of SETUP_KEYS) {
    const v = kn[k], half = (v.hi - v.lo) / 2, mid = (v.hi + v.lo) / 2, rate = clamp(f.rate * q * scale * (f.keys && !f.keys.includes(k) ? 0.15 : 1) * (changed.has(k) ? 1.35 : 1), 0, 0.3);
    if (half <= floor) continue;
    const seen = opt[k] + (bias?.[k] ?? 0) + r.normal(0, half * 0.9), nh = Math.max(floor, half * (1 - rate)), nm = clamp(mid + (seen - mid) * rate * 1.5, 2, 98);
    v.lo = clamp(nm - nh, 0, 100); v.hi = clamp(nm + nh, 0, 100);
  }
}

/** Qué dice el piloto al bajarse, en sus términos. Con poco feedback se equivoca de diagnóstico o se queda en vaguedades. */
export function driverFeedback(fx: SetupDetail, feedback: number, r: Rng): SetupFeedback[] {
  const d = fx.dev, out: { w: number; f: SetupFeedback }[] = [];
  const say = (w: number, key: SetupFeedback['key'], textKey: string): void => {
    if (w < 0.045) return;
    if (r.chance(clamp(0.32 - feedback * 0.0031, 0.02, 0.3))) { if (r.chance(0.5)) return; key = 'balance'; textKey = 'fb.vague'; }
    out.push({ w, f: { key, mood: w > 0.17 ? -2 : -1, textKey } });
  };
  const b = fx.balance, level = 0.4 * d.frontWing + 0.6 * d.rearWing;
  if (b < 0) say(-b * 0.42, d.rearWing - d.frontWing > Math.max(-d.antiRoll, -d.diff) ? 'highSpeed' : 'lowSpeed', d.rearWing - d.frontWing > Math.max(-d.antiRoll, -d.diff) ? 'fb.understeer.fast' : 'fb.understeer.slow');
  else say(b * 0.42, d.frontWing - d.rearWing > Math.max(d.antiRoll, d.diff) ? 'highSpeed' : 'lowSpeed', d.frontWing - d.rearWing > Math.max(d.antiRoll, d.diff) ? 'fb.oversteer.fast' : 'fb.oversteer.exit');
  if (level > 0) say(level, 'straight', 'fb.topspeed.low'); else say(-level, 'highSpeed', 'fb.grip.fast.low');
  if (d.rideHeight < 0) say(-d.rideHeight, 'rideHeight', 'fb.bounce.straight'); else say(d.rideHeight, 'rideHeight', 'fb.floor.high');
  if (d.suspension > 0) say(d.suspension * 0.9, 'suspension', 'fb.kerbs.harsh'); else say(-d.suspension * 0.9, 'suspension', 'fb.platform.lazy');
  if (d.diff > 0) say(d.diff * 0.8, 'traction', 'fb.traction.poor');
  if (d.brakeBias > 0) say(d.brakeBias, 'braking', 'fb.brakes.frontLock'); else say(-d.brakeBias, 'braking', 'fb.brakes.rearLock');
  if (d.cooling < -0.06) say(-d.cooling * 0.8, 'cooling', 'fb.temps.high'); else if (d.cooling > 0.1) say(d.cooling * 0.5, 'cooling', 'fb.cooling.open');
  out.sort((x, y) => y.w - x.w);
  const res = out.slice(0, 3).map((o) => o.f);
  if (!res.length || fx.fit > 0.8) res.unshift({ key: 'balance', mood: fx.fit > 0.9 ? 2 : fx.fit > 0.6 ? 1 : 0, textKey: fx.fit > 0.9 ? 'fb.great' : fx.fit > 0.6 ? 'fb.good' : 'fb.ok' });
  return res;
}

/** Sesgo del fin de semana: lo que el equipo cree ver y no es (correlación, viento, sensaciones). No se corrige dando más vueltas. */
export function weekendBias(seed: number, driverId: string, feedback: number, engineer: number): CarSetup {
  const o = {} as CarSetup, sd = 2 + (100 - feedback) * 0.05 + (100 - engineer) * 0.035;
  for (const k of SETUP_KEYS) o[k] = nz(hashSeed('sesgo', seed, driverId, k), sd);
  return o;
}

// ───────────── Módulo de sesión ─────────────
/** prueba del modelo de vuelta de motor-fisica: s/vuelta para un juego de multiplicadores */
export type LapProbe = (fx: SetupEffect) => number;
export function probeElasticity(lap: LapProbe, neutral: SetupEffect, rough: Elasticity): Elasticity {
  const base = lap(neutral), out = { ...rough };
  for (const k of ['low', 'mid', 'high', 'drag', 'traction', 'braking'] as const) {
    const up = k === 'drag' ? 1.03 : 0.97, v = (lap({ ...neutral, [k]: up }) - base) / 3;
    out[k] = clamp(isFinite(v) ? v : rough[k], rough[k] * 0.35, rough[k] * 3);
  }
  return out;
}

export class Setup implements SetupModel {
  private el: Elasticity; private readonly optCache = new Map<string, CarSetup>(); private readonly last: CarSetup[] = []; private laps: number[] = []; private readonly bias: CarSetup[] = [];
  constructor(private readonly ctx: EngineCtx, probe?: LapProbe, neutral?: SetupEffect) {
    this.el = roughElasticity(ctx.cfg.circuit);
    if (probe && neutral) this.el = probeElasticity(probe, neutral, this.el);
  }
  /** para que el motor pase su modelo de vuelta cuando esté listo */
  calibrate(probe: LapProbe, neutral: SetupEffect): void { this.el = probeElasticity(probe, neutral, roughElasticity(this.ctx.cfg.circuit)); }
  optimum(e: SessionEntry, cond: Pick<SetupCond, 'airTemp' | 'wetness' | 'trackTemp'>): CarSetup {
    const a = Math.round(cond.airTemp / 2) * 2, w = Math.round(clamp01(cond.wetness) * 10) / 10, key = `${e.idx}|${a}|${w}`;
    let o = this.optCache.get(key);
    if (!o) this.optCache.set(key, (o = setupOptimum(this.ctx.cfg.circuit, this.ctx.cfg.year, e, { airTemp: a, wetness: w, trackTemp: cond.trackTemp })));
    return o;
  }
  effect(entry: SessionEntry, setup: CarSetup, cond: SetupCond): SetupDetail { return setupEffect(this.ctx.cfg.circuit, this.optimum(entry, cond), setup, this.el); }
  private cond(): SetupCond { const w = this.ctx.weather; return { trackTemp: w.now.track, airTemp: w.now.air, wetness: w.wetness, wind: w.now.wind, rubber: w.rubber, fuelKg: 30 }; }
  onLap(car: number, info: LapInfo): void {
    const c = this.ctx.cars[car]!; if (info.type !== 'push' && info.type !== 'race') return;
    const prev = this.last[car], ch = new Set<SetupKey>(); if (prev) for (const k of SETUP_KEYS) if (Math.abs(prev[k] - c.setup[k]) > 2) ch.add(k);
    this.laps[car] = (this.laps[car] ?? 0) + 1;
    // lo aprendido con agua sirve poco para seco (y al revés): el conocimiento es sobre la referencia en seco
    learnLap(c.setupKnowledge, this.optimum(c.entry, { ...this.cond(), wetness: 0 }), info.type === 'race' ? 'longRun' : c.run?.program, c.entry.attrs.feedback, c.entry.engineer, ch, this.ctx.rng('setup'), (info.valid ? 1 : 0.5) * (this.ctx.weather.wetness > 0.1 ? 0.25 : 1), (this.bias[car] ??= weekendBias(hashSeed(this.ctx.cfg.year, this.ctx.cfg.round), c.entry.driverId, c.entry.attrs.feedback, c.entry.engineer)));
  }
  onRunDone(car: number): void {
    const c = this.ctx.cars[car]!, n = this.laps[car] ?? 0; this.laps[car] = 0;
    if (n >= 2 && !this.ctx.isRace) {
      const fb = driverFeedback(this.effect(c.entry, c.setup, this.cond()), c.entry.attrs.feedback, this.ctx.rng('setup'));
      this.ctx.emit('setupFeedback', { car, weight: c.entry.isPlayer ? 2 : 1, data: { feedback: fb, textKey: fb[0]?.textKey ?? 'fb.ok', laps: n, known: Math.round(knowledgeLevel(c.setupKnowledge) * 100) } });
    }
    this.last[car] = { ...c.setup };
  }
  save(): unknown { return { last: this.last, laps: this.laps }; }
  load(d: unknown): void { const x = d as { last: CarSetup[]; laps: number[] }; x.last.forEach((v, i) => { this.last[i] = v; }); this.laps = [...x.laps]; }
}
export const createSetupModel = (ctx: EngineCtx): SetupModel => new Setup(ctx);
