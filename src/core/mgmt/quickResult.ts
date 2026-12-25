/**
 * Resultado rápido sin física ni pista: mismo SessionConfig de entrada y mismo SessionResult de salida que el motor.
 * Carrera vuelta a vuelta con goma, paradas, aire sucio, autos de seguridad, fallas y lluvia, calibrada con 2019-2026
 * (abandonos, paradas, adelantamientos, brecha por posición). Sirve para «simular al instante» y para el balance de muchas temporadas.
 */
import type {
  CarRatings, CarSetup, Compound, DriverAttrs, PuRatings, RawCircuit, SessionCarResult, SessionConfig, SessionEntry, SessionResult, SetupKey, SetupKnowledge, SimEvent,
  SimEventType, TyreSet, TyreSetState,
} from '../types';
import { hashSeed, Rng } from '../util/rng';
import { avg, clamp, clamp01, lerp, round } from '../util/math';
import { SETUP_KEYS } from './defaults';
import { setupOptimum } from '../engine/setup';
import { TUNE } from '../engine/tune';
import { areaWeight, lapValue, puLapValue, REF_LAP_S, SENS } from './tech/lapgain';
import { traitsOf } from './tech/circuits';

// ───────────── Ritmo ─────────────
/** Peso de cada área del auto según el circuito: la misma sensibilidad con que la fábrica valora las piezas, medida en el motor. Suman 1. */
export function areaWeights(c: RawCircuit): Partial<Record<keyof CarRatings, number>> {
  const w: Partial<Record<keyof CarRatings, number>> = {}, tr = traitsOf(c); let sum = 0;
  for (const k of ['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'mech', 'brakes', 'cooling', 'tyreWarm'] as const) sum += w[k] = SENS[k] * areaWeight(k, tr);
  for (const k of Object.keys(w) as (keyof CarRatings)[]) w[k]! /= sum; return w;
}
export const puPower = (p: PuRatings): number => p.icePower * 0.42 + p.ersDeploy * 0.26 + p.ersHarvest * 0.16 + p.driveability * 0.1 + p.fuelEff * 0.06;
/** % de vuelta por punto de nota. */
export const PCT_PER_POINT = 0.112;
/** Ritmo del auto en ese circuito: nota única (más = mejor), con motor y peso. 78 = el auto que hizo la pole de referencia. */
export function carScore(car: CarRatings, pu: PuRatings, c: RawCircuit): number {
  const tr = traitsOf(c), v = (x: Partial<CarRatings>, p: PuRatings): number => lapValue(x, { circuit: tr }) + puLapValue(p, tr);
  return 78 + ((v(car, pu) - v(POLE_CAR, POLE_PU)) / REF_LAP_S) * 100 / PCT_PER_POINT;
}
/** Auto con que se hicieron las poles de referencia: el mejor de 2026. */
const POLE_CAR = { aeroLow: 76, aeroMid: 77, aeroHigh: 76, dragEff: 68, mech: 73, brakes: 72, tyreWarm: 72, cooling: 72, weightOver: 1 }, POLE_PU: PuRatings = { icePower: 80, ersDeploy: 90, ersHarvest: 88, reliability: 83, driveability: 84, fuelEff: 86, weight: 82 };
export const qualiSkill = (a: DriverAttrs): number => a.pace * 0.86 + a.composure * 0.04 + a.adaptability * 0.04 + a.energyMgmt * 0.06;
export const raceSkill = (a: DriverAttrs): number => a.racePace * 0.55 + a.pace * 0.25 + a.tyreMgmt * 0.08 + a.consistency * 0.07 + a.energyMgmt * 0.05;
/** % de vuelta por punto de piloto, medido en el motor (clasificación y carrera). */
export const DRIVER_PCT = 0.042;

/** Óptimo oculto de puesta a punto: el mismo que usa el motor, en seco y con temperatura media. */
export const quickOptimum = (cfg: SessionConfig, e: SessionEntry): CarSetup => setupOptimum(cfg.circuit, cfg.year, e, { airTemp: 23, trackTemp: 38, wetness: 0 });
export const setupFit = (x: CarSetup, o: CarSetup): number => { const d = avg(SETUP_KEYS.map(k => Math.abs(x[k] - o[k]))); return clamp01(1 - (d / 36) ** 1.35); };

interface Car {
  e: SessionEntry; q: number; r: number; fit: number; wetSkill: number;
}
const prep = (cfg: SessionConfig, e: SessionEntry): Car => {
  const s = carScore(e.car, e.pu, cfg.circuit), base = (78 - s) * PCT_PER_POINT, fit = setupFit(e.setup, quickOptimum(cfg, e)), know = (1 - e.trackKnowledge) * 0.12, st = (1 - fit) * 0.75;
  // la ventana de goma y el asfalto no le caen igual a todos: varía por equipo y por fin de semana, igual para los dos autos
  const day = new Rng(hashSeed(cfg.weatherSeed, 'form', e.teamId)).normal(0, 0.25), own = new Rng(hashSeed(cfg.weatherSeed, 'pilot', e.driverId)).normal(0, 0.09);
  return { e, fit, q: day + own + base + (90 - qualiSkill(e.attrs)) * DRIVER_PCT + st + know, r: day * 0.9 + own + base * 0.92 + (90 - raceSkill(e.attrs)) * DRIVER_PCT + st * 0.8 + know, wetSkill: e.attrs.wet };
};

interface Wx { wet: number; air: number; track: number; start: number; end: number }
/** wet: 0 seco, 1 lluvia fuerte. start/end: tramo mojado de la sesión, 0-1. */
function weather(cfg: SessionConfig): Wx {
  const g = new Rng(hashSeed(cfg.weatherSeed, 'wx')), day = cfg.kind === 'RACE' ? 2 : cfg.kind.startsWith('FP') && cfg.kind !== 'FP3' ? 0 : 1; for (let i = 0; i < day * 5; i++) g.float();
  const m = cfg.circuit.climate.find(x => x.month === cfg.month) ?? cfg.circuit.climate[0], p = (m?.rainProb ?? 0.15) * 0.57, rain = (cfg.startWetness ?? 0) > 0.3 || g.chance(p), air = m ? g.range(m.airMin, m.airMax) : 24;
  if (!rain) return { wet: 0, air, track: Math.min(m?.trackMax ?? 45, air + g.range(6, 20)), start: 1, end: 1 };
  const full = g.chance(0.45), a = full ? 0 : g.range(0, 0.75); return { wet: g.range(0.25, 1), air: air - 4, track: air, start: a, end: full && g.chance(0.6) ? 1 : clamp01(a + g.range(0.15, 0.7)) };
}

// ───────────── Salida común ─────────────
const WEAR = { FP: { ice: 0.012, es: 0.008, gb: 0.03 }, Q: { ice: 0.012, es: 0.007, gb: 0.025 }, SPRINT: { ice: 0.024, es: 0.016, gb: 0.05 }, RACE: { ice: 0.072, es: 0.046, gb: 0.13 } };
const wearOf = (e: SessionEntry, k: keyof typeof WEAR, share: number, g: Rng): SessionCarResult['wear'] => {
  const w = WEAR[k], f = share * (1.55 - e.pu.reliability / 160) * g.range(0.9, 1.12), ice = w.ice * f, es = w.es * f; return { ice, tc: ice * 0.98, es, ce: es * 0.95, mguk: es, exh: ice * 0.95, gearbox: w.gb * f };
};
const blank = (e: SessionEntry): SessionCarResult => ({
  idx: e.idx, driverId: e.driverId, teamId: e.teamId, pos: 0, status: 'finished', laps: 0, time: 0, gap: 0, lapsDown: 0, bestLap: 0, bestLapNo: 0, points: 0, gridPos: e.gridPos ?? 0, stops: 0, stints: [], pitTimes: [], lapTimes: [], positions: [],
  penaltyS: 0, newPenaltyPoints: 0, overtakes: 0, overtaken: 0, ledLaps: 0, incidents: 0, wear: { ice: 0, tc: 0, es: 0, ce: 0, mguk: 0, exh: 0, gearbox: 0 }, damageCost: 0, partsBroken: [], tyreSets: e.tyreSets.map(t => ({ ...t })), setupKnowledge: structuredClone(e.setupKnowledge), setupFit: 0.8, rating: 6,
});
class Events { list: SimEvent[] = []; id = 0; add(type: SimEventType, t: number, lap: number, weight: number, car?: number, other?: number, data?: SimEvent['data']): void { this.list.push({ id: this.id++, t: round(t, 1), lap, type, weight, ...(car !== undefined ? { car } : {}), ...(other !== undefined ? { other } : {}), ...(data ? { data } : {}) }); } }
const result = (cfg: SessionConfig, cls: SessionCarResult[], ev: Events, wx: Wx, x: Partial<SessionResult>): SessionResult => {
  for (const c of cls) c.gap += 0; /* -0 no sobrevive a JSON */ const f = cls.filter(c => c.bestLap > 0).sort((a, b) => a.bestLap - b.bestLap)[0];
  return { kind: cfg.kind, circuit: cfg.circuit.id, year: cfg.year, round: cfg.round, classification: cls, fastest: f ? { driverId: f.driverId, time: f.bestLap, lap: f.bestLapNo } : null, weatherSummary: { rainShare: wx.wet ? round(wx.end - wx.start, 2) : 0, airAvg: round(wx.air, 1), trackAvg: round(wx.track, 1) }, sc: 0, vsc: 0, red: 0, events: ev.list, leaders: [], rubberEnd: clamp01(cfg.rubber + 0.15), duration: cfg.durationS ?? 3600, ...x };
};
const takeSet = (sets: TyreSetState[], kinds: TyreSet[], fresh = true): TyreSetState | undefined => {
  for (const k of kinds) { const l = sets.filter(t => t.kind === k && !t.returned).sort((a, b) => (fresh ? a.wear - b.wear : b.wear - a.wear)); if (l[0]) return l[0]; } return sets.find(t => !t.returned && t.kind !== 'I' && t.kind !== 'W');
};
const use = (t: TyreSetState | undefined, laps: number, wear: number): void => { if (!t) return; t.used = true; t.ageLaps += laps; t.wear = clamp01(t.wear + wear); };
const crashParts = (g: Rng, sev: number): { cost: number; parts: string[] } => {
  const all: [string, number, number][] = [['frontWing', 0.9, 0.25], ['floor', 0.6, 0.35], ['suspension', 0.55, 0.2], ['sidepods', 0.35, 0.2], ['rearWing', 0.35, 0.15], ['gearbox', 0.2, 0.45], ['chassis', 0.1, 0.9]];
  const hit = all.filter(p => g.chance(p[1] * sev)); return { parts: hit.map(p => p[0]), cost: round(0.12 + hit.reduce((a, p) => a + p[2], 0) * g.range(0.8, 1.3), 2) };
};

// ───────────── Prácticas ─────────────
function practice(cfg: SessionConfig): SessionResult {
  const g = new Rng(cfg.seed), wx = weather(cfg), ev = new Events(), wetSes = wx.wet > 0.2 && wx.end - wx.start > 0.4;
  const cls = cfg.entries.map(e => {
    const c = prep(cfg, e), out = blank(e), opt = quickOptimum(cfg, e), dur = (cfg.durationS ?? 3600) / 3600;
    let laps = Math.round(g.normal(26, 4) * dur * (wetSes ? 0.6 : 1)); const fail = g.chance(0.03 + (90 - e.car.reliability) / 900), crash = !fail && g.chance((wetSes ? 0.05 : 0.018) * (1.8 - e.attrs.consistency / 100));
    if (fail || crash) { laps = Math.round(laps * g.range(0.15, 0.8)); out.status = 'dnf'; out.dnfKind = fail ? 'mechanical' : 'crash'; out.dnfCause = fail ? 'mechanical' : 'crash'; ev.add(fail ? 'mechanical' : 'crash', g.range(200, 3300), laps, 3, e.idx); if (crash) { const d = crashParts(g, 0.7); out.damageCost = d.cost; out.partsBroken = d.parts; } }
    out.laps = Math.max(1, laps); const learn = clamp01(laps / 26) * (0.24 + e.attrs.feedback / 420 + e.engineer / 700) * (wetSes ? 0.45 : 1), k = {} as SetupKnowledge;
    for (const key of SETUP_KEYS as SetupKey[]) { const r = e.setupKnowledge[key], w = Math.max(5, (r.hi - r.lo) * (1 - learn)), mid = clamp(opt[key] + g.normal(0, w * 0.2), w / 2, 100 - w / 2); k[key] = { lo: round(clamp(mid - w / 2, 0, 100), 1), hi: round(clamp(mid + w / 2, 0, 100), 1) }; }
    out.setupKnowledge = k; out.setupFit = c.fit;
    const soft = takeSet(out.tyreSets, wetSes ? ['I'] : ['S', 'M']), med = takeSet(out.tyreSets, wetSes ? ['W', 'I'] : ['M', 'H']); use(soft, Math.round(laps * 0.35), 0.3); use(med, Math.round(laps * 0.65), 0.45);
    // cada equipo esconde nafta y modo de motor: por eso los viernes engañan
    out.bestLap = round(cfg.circuit.refPole * (1 + (c.q + 0.9 - cfg.rubber * 0.35 + Math.abs(g.normal(0, 0.45)) + (wetSes ? 9 + (90 - c.wetSkill) * 0.05 : 0)) / 100), 3); out.bestLapNo = g.int(3, Math.max(4, laps)); out.wear = wearOf(e, 'FP', clamp01(laps / 28), g);
    out.practice = { setup: round(learn * 100), tyres: round(clamp01(laps / 30) * 60), aero: round(clamp01(laps / 30) * 50), racePaceEst: round(c.r + g.normal(0, 0.18), 2) + 0, qualiEst: round(c.q + g.normal(0, 0.15), 2) + 0 }; out.rating = 6; return out;
  }).sort((a, b) => a.bestLap - b.bestLap);
  cls.forEach((c, i) => { c.pos = i + 1; c.gap = round(c.bestLap - cls[0]!.bestLap, 3); c.time = c.bestLap; });
  return result(cfg, cls, ev, wx, {});
}

// ───────────── Clasificación ─────────────
function qualifying(cfg: SessionConfig): SessionResult {
  const g = new Rng(cfg.seed), wx = weather(cfg), wet = wx.wet > 0.2, ev = new Events(), segs = cfg.kind === 'SQ' ? cfg.rules.sprintQualiSegments : cfg.rules.qualiSegments, pole = cfg.circuit.refPole;
  let alive = cfg.entries.map(e => ({ c: prep(cfg, e), out: blank(e), last: 0 })); const done: typeof alive = []; let red = 0;
  segs.forEach((sg, si) => {
    const evo = (segs.length - 1 - si) * 0.36 + (1 - cfg.rubber) * 0.25;
    // en Q1 y Q2 los de adelante no arriesgan: la misma cuenta que engine/quali.ts
    const edge = sg.advance ? [...alive].sort((x, y) => x.c.q - y.c.q)[Math.min(sg.advance, alive.length - 1)]!.c.q : -9;
    for (const a of alive) {
      const e = a.c.e, sd = 0.1 + (100 - e.attrs.consistency) * 0.0035 + (wet ? 0.35 : 0), hold = Math.max(0, Math.min(0.75, (edge - a.c.q - 0.25) * 0.45)); let t = 99; const tries = cfg.kind === 'SQ' ? 1 : 2;
      for (let k = 0; k < tries; k++) t = Math.min(t, a.c.q + hold + evo + Math.abs(g.normal(0, sd)) - (k ? 0.04 : 0) + (g.chance(0.05) ? 0.6 : 0) + (wet ? 11 + (90 - a.c.wetSkill) * 0.055 + g.normal(0, 0.25) : 0));
      const crash = g.chance((wet ? 0.03 : 0.009) * (1.8 - e.attrs.consistency / 100)); if (crash) { const d = crashParts(g, 0.85); a.out.damageCost += d.cost; a.out.partsBroken.push(...d.parts); a.out.incidents++; ev.add('crash', 0, 0, 4, e.idx); if (g.chance(0.5)) { red++; ev.add('redFlag', 0, 0, 4); } if (g.chance(0.6)) t += 1.5; }
      a.last = round(pole * (1 + t / 100), 3); (a.out.segmentTimes ??= []).push(a.last); a.out.laps += tries * 3; const kind: TyreSet = wet ? 'I' : 'compound' in sg && sg.compound === 'M' ? 'M' : 'S';
      for (let k = 0; k < tries; k++) use(takeSet(a.out.tyreSets, wet ? ['I'] : si === 0 && k === 0 && e.car.aeroLow > 66 && kind === 'S' ? ['S'] : [kind]), 3, 0.12);
      if (a.last < (a.out.bestLap || 1e9)) { a.out.bestLap = a.last; a.out.bestLapNo = a.out.laps; }
    }
    alive.sort((a, b) => a.last - b.last); const keep = sg.advance || 0; if (keep && si < segs.length - 1) { const out = alive.splice(keep); done.unshift(...out); for (const x of out) ev.add('eliminated', 0, 0, 2, x.out.idx); }
  });
  const cls = [...alive, ...done].map((a, i) => { const o = a.out; o.pos = i + 1; o.time = a.last; o.setupFit = a.c.fit; o.wear = wearOf(a.c.e, 'Q', 0.6 + 0.2 * (o.segmentTimes?.length ?? 1), g); return o; });
  const exp = [...cfg.entries].map(e => prep(cfg, e)).sort((a, b) => a.q - b.q).map(c => c.e.idx); cls.forEach(c => { c.gap = round(c.time - cls[0]!.time, 3); c.rating = round(clamp(6.6 + (exp.indexOf(c.idx) + 1 - c.pos) * 0.35 + (c.pos === 1 ? 1 : 0), 2, 10), 1); });
  return result(cfg, cls, ev, wx, { red, rubberEnd: clamp01(cfg.rubber + 0.12) });
}

// ───────────── Carrera y sprint ─────────────
interface Tyre { off: number; deg: number; life: number }
const COMP: Record<'S' | 'M' | 'H', Tyre> = { S: { off: 0, deg: 0.098, life: 88 }, M: { off: 0.42, deg: 0.064, life: 138 }, H: { off: 0.8, deg: 0.043, life: 195 } }; // off y deg en % de vuelta; life en km a desgaste 50
interface Stint { kind: TyreSet; end: number; set?: string }
interface RCar extends Car { out: SessionCarResult; T: number; pos: number; alive: boolean; plan: Stint[]; stint: number; from: number; kind: TyreSet; age: number; used: Set<TyreSet>; degK: number; mech: number; crash: number; pen: number; slowFix: number; dead: number; box: boolean }

/** Ventaja del que va solo adelante, en % de vuelta: aire limpio y goma más fría. */
const CLEAN_AIR = 0.26;
const PACE_K = 0.055; // el ritmo de carrera corre ~5-6 % por encima de la pole
function race(cfg: SessionConfig): SessionResult {
  const g = new Rng(cfg.seed), c = cfg.circuit, wx = weather(cfg), ev = new Events(), sprint = cfg.kind === 'SPRINT', N = cfg.laps ?? c.laps, km = c.lengthM / 1000, L = c.refPole, wearF = 0.55 + (c.tyreWear * 0.72 + c.tyreThermal * 0.4) / 111, loss = c.pitLossGreen;
  const isWet = (lap: number): boolean => wx.wet > 0.2 && lap / N >= wx.start && lap / N < wx.end;
  const lapPct = (k: TyreSet, age: number, degK: number): number => { if (k === 'I' || k === 'W') return 0.3 + age * 0.05; const t = COMP[k], lim = t.life / wearF / km / degK; return t.off + t.deg * wearF * degK * age * (km / 5.3) + (age > lim ? (age - lim) * 0.35 : 0); };
  /** pérdida total del plan en % de vuelta sumado, para comparar estrategias */
  const planCost = (p: ('S' | 'M' | 'H')[], ends: number[], degK: number): number => { let t = 0, a = 1; p.forEach((k, i) => { for (let l = a; l <= ends[i]!; l++) t += lapPct(k, l - a, degK); a = ends[i]! + 1; }); return t + (p.length - 1) * (loss / L) * 100; };
  const makePlan = (e: SessionEntry, degK: number): Stint[] => {
    if (e.plan?.stints.length) return e.plan.stints.map(x => ({ kind: x.kind, end: x.endLap, set: x.set }));
    const have = (k: TyreSet): number => e.tyreSets.filter(t => t.kind === k && !t.returned).length || (e.tyreSets.length ? 0 : 3);
    if (sprint) { const k: TyreSet = have('M') ? 'M' : 'S'; return [{ kind: k, end: N }]; }
    const mix: ('S' | 'M' | 'H')[][] = [['M', 'H'], ['H', 'M'], ['S', 'H'], ['M', 'H', 'M'], ['M', 'M', 'H'], ['S', 'M', 'H'], ['M', 'H', 'S'], ['S', 'H', 'M'], ['M', 'H', 'H'], ['S', 'H', 'S', 'M']];
    let best: Stint[] = [{ kind: 'M', end: Math.round(N * 0.45) }, { kind: 'H', end: N }], bt = 1e9; const noise = 6 + (100 - e.strategist) * 0.22;
    for (const p of mix) {
      if (p.length - 1 < cfg.rules.minStops) continue; if (new Set(p).size < cfg.rules.mandatoryCompounds) continue; if ((['S', 'M', 'H'] as const).some(k => p.filter(x => x === k).length > have(k))) continue;
      const w = p.map(k => COMP[k].life), sum = w.reduce((a, b) => a + b, 0); let acc = 0; const ends = w.map((x, i) => (i === w.length - 1 ? N : Math.round((acc += (x / sum) * N))));
      const t = planCost(p, ends, degK) + g.normal(0, noise); if (t < bt) { bt = t; best = p.map((k, i) => ({ kind: k, end: clamp(ends[i]! + (i === p.length - 1 ? 0 : g.int(-3, 3)), 1, N) })); }
    }
    return best;
  };
  const cars: RCar[] = cfg.entries.map(e => {
    const b = prep(cfg, e), worn = Math.max(0, ...e.pu.elements.map(x => x.wear)), scale = N / c.laps, degK = clamp(1.16 - (e.car.tyreDeg - 50) * 0.0065 - (e.attrs.tyreMgmt - 72) * 0.0055, 0.6, 1.5);
    // misma cuenta que el motor (sim.ts): la falla crece rápido cuando el auto es frágil, y así caen Aston Martin y Cadillac y no los de adelante
    const pm = Math.min(0.6, 0.036 * Math.exp((82 - e.car.reliability) * 0.062)) * TUNE.mechRate * (0.78 + 1.1 * worn ** 3) * scale, pc = 0.054 * (1.95 - e.attrs.consistency / 84) * (0.75 + e.aggression / 200) * (wx.wet > 0.2 ? 1.8 : 1) * (c.street ? 1.35 : 0.92) * (0.35 + 0.65 * scale);
    const mech = g.chance(pm) ? g.int(1, N) : 0, crash = !mech && g.chance(clamp(pc, 0.005, 0.5)) ? (g.chance(0.27) ? 1 : g.int(2, N)) : 0, plan = makePlan(e, degK);
    return { ...b, out: blank(e), T: 0, pos: e.gridPos ?? cfg.entries.length, alive: true, plan, stint: 0, from: 1, kind: plan[0]!.kind, age: 0, used: new Set<TyreSet>([plan[0]!.kind]), degK, mech, crash, pen: 0, slowFix: 0, dead: 0, box: false };
  });
  for (const x of cars) if (isWet(0) || isWet(1)) { x.kind = wx.wet > 0.8 ? 'W' : 'I'; x.used.add(x.kind); }
  // neutralizaciones
  const cr = cars.filter(x => x.crash > 0).map(x => x.crash), sc = new Map<number, 'sc' | 'vsc'>(); let nSc = 0, nVsc = 0, nRed = 0;
  const addSc = (lap: number, k: 'sc' | 'vsc'): void => { const n = k === 'sc' ? g.int(3, 6) : g.int(1, 2); if ([...sc.keys()].some(q => Math.abs(q - lap) < 6)) return; for (let i = 0; i < n && lap + i < N; i++) sc.set(lap + i, k); if (k === 'sc') nSc++; else nVsc++; };
  if (g.chance(c.scProb * (cr.length ? 1.12 : 0.55) * (sprint ? 0.45 : 1))) addSc(Math.min(N - 2, cr.length ? g.pick(cr) : g.int(2, N - 4)), 'sc');
  if (nSc && g.chance(0.28)) addSc(g.int(3, Math.max(4, N - 5)), 'sc'); if (g.chance(c.vscProb * (sprint ? 0.4 : 1.7))) addSc(g.int(3, Math.max(4, N - 4)), 'vsc'); if (nSc && g.chance(c.redFlagProb * 1.65)) nRed = 1;
  // largada
  let order = [...cars].sort((a, b) => (a.e.pitLaneStart ? 99 : a.pos) - (b.e.pitLaneStart ? 99 : b.pos));
  const startScore = new Map(order.map((x, i) => [x, x.e.pitLaneStart ? 60 + i : i * 1.05 - (x.e.attrs.starts - 78) * 0.05 - (x.kind === 'S' ? 0.55 : x.kind === 'H' ? -0.4 : 0) + g.normal(0, 0.85 + i * 0.05)]));
  order.sort((a, b) => startScore.get(a)! - startScore.get(b)!); order.forEach((x, i) => { x.T = i * 0.42 + (x.e.pitLaneStart ? 6 : 0); });
  const leaders: SessionResult['leaders'] = []; let time0 = 0, laps = N;
  ev.add('lightsOut', 0, 1, 5);
  for (let lap = 1; lap <= N; lap++) {
    const neutral = sc.get(lap), wet = isWet(lap), fuel = (N - lap) / N * 1.75;
    if (neutral && sc.get(lap - 1) === undefined) ev.add(neutral === 'sc' ? 'scStart' : 'vscStart', time0, lap, 5);
    for (const x of order) {
      const o = x.out; if (!x.alive) continue;
      if (x.mech === lap || x.crash === lap) {
        x.alive = false; x.dead = lap; o.status = 'dnf'; o.laps = lap - 1; const cr2 = x.crash === lap;
        if (cr2) { const col = lap === 1 || g.chance(0.45); o.dnfKind = col ? 'collision' : 'crash'; o.dnfCause = o.dnfKind; o.incidents++; const d = crashParts(g, lap === 1 ? 0.7 : 1); o.damageCost = d.cost; o.partsBroken = d.parts; ev.add('crash', x.T, lap, 5, x.e.idx); if (col && g.chance(0.35)) { const other = order.find(y => y.alive && y !== x && Math.abs(y.T - x.T) < 4); if (other) { const p = g.pick([5, 10]); other.pen += p; other.out.penaltyS += p; other.out.newPenaltyPoints += p === 10 ? 2 : 1; other.out.incidents++; ev.add('penalty', x.T, lap, 3, other.e.idx, x.e.idx, { s: p, reason: 'collision' }); } } }
        else { o.dnfKind = 'mechanical'; const cause = g.weighted(['engine', 'gearbox', 'brakes', 'battery', 'hydraulics', 'suspension', 'overheating', 'electrical', 'waterPressure'], k => ({ engine: 11, gearbox: 8, brakes: 7, battery: 5, hydraulics: 5, suspension: 4, overheating: 3, electrical: 3, waterPressure: 3 })[k]!); o.dnfCause = cause; if (cause === 'engine') o.partsBroken = g.chance(0.6) ? ['ICE', 'TC'] : ['ICE']; if (cause === 'battery') o.partsBroken = ['ES']; if (cause === 'gearbox') o.partsBroken = ['gearboxInternals']; ev.add('mechanical', x.T, lap, 4, x.e.idx, undefined, { cause }); }
        ev.add('retire', x.T, lap, 4, x.e.idx); continue;
      }
      let p = x.r + lapPct(x.kind, x.age, x.degK) + fuel - (x === order[0] ? CLEAN_AIR : 0) + g.normal(0, 0.12 + (100 - x.e.attrs.consistency) * 0.006);
      const slick = x.kind !== 'I' && x.kind !== 'W'; if (wet) p += slick ? 9 + wx.wet * 9 : 7 + wx.wet * 4 + (90 - x.wetSkill) * 0.07 + g.normal(0, 0.3); else if (!slick) p += 6 + x.age * 0.15;
      if (g.chance(0.006 * (1.9 - x.e.attrs.consistency / 100) * (wet ? 2.4 : 1))) { p += g.range(1.5, 8); o.incidents++; ev.add(g.chance(0.5) ? 'offTrack' : 'lockup', x.T, lap, 2, x.e.idx); }
      let t = L * (1 + PACE_K + p / 100) + x.slowFix; if (neutral === 'sc') t = L * 1.48 + g.range(0, 0.4); else if (neutral === 'vsc') t = L * 1.36 + g.range(0, 0.4); if (lap === 1) t += 4.5;
      // paradas
      const cur = x.plan[x.stint]!, last = x.stint >= x.plan.length - 1, sIQ = x.e.strategist / 100; let stop: TyreSet | null = null; x.box = false;
      if (wet && slick && lap < N && g.chance(0.45 + sIQ * 0.5)) stop = wx.wet > 0.8 ? 'W' : 'I'; else if (!wet && !slick && lap < N - 1 && g.chance(0.5 + sIQ * 0.45)) stop = N - lap > 22 / (km / 5.3) ? 'M' : 'S';
      else if (!wet && slick && !last && lap >= cur.end && lap < N) stop = x.plan[x.stint + 1]!.kind;
      else if (neutral && slick && !last && !wet && sc.get(lap - 1) !== undefined === false && lap > 5 && N - lap > 4 && cur.end - lap < (neutral === 'sc' ? 0.34 : 0.2) * N && g.chance(0.35 + sIQ * 0.6)) stop = x.plan[x.stint + 1]!.kind;
      else if (slick && !wet && last && x.age > (COMP[x.kind as 'S'].life / wearF / km / x.degK) * 1.25 && N - lap > 8) stop = x.kind === 'H' ? 'M' : 'H';
      if (stop) {
        x.box = true; const err = g.chance(x.e.crew.errorProb), pt = round(Math.max(1.85, g.normal(x.e.crew.stopMean, x.e.crew.stopSigma * 0.7)) + (err ? g.range(2, 11) : 0), 2);
        t += loss * (neutral === 'sc' ? 0.45 : neutral === 'vsc' ? 0.55 : 1) - 2.3 + pt + (x.pen || 0); x.pen = 0; o.pitTimes.push(pt); o.stops++; if (err) ev.add('pitError', x.T, lap, 4, x.e.idx, undefined, { time: pt }); ev.add('pitStop', x.T, lap, 2, x.e.idx, undefined, { time: pt, neutral: neutral ?? 'none' });
        o.stints.push(stintOf(cfg, x.kind, x.from, lap)); if (x.stint < x.plan.length - 1) x.stint++; else x.plan.push({ kind: stop, end: N }), x.stint++; x.plan[x.stint]!.kind = stop; x.kind = stop; x.used.add(stop); x.from = lap + 1; x.age = -1;
      }
      x.age++; x.T += t; o.lapTimes.push(round(t, 3)); if (!stop && !neutral && lap > 1 && (!o.bestLap || t < o.bestLap)) { o.bestLap = round(t, 3); o.bestLapNo = lap; }
    }
    // tránsito y adelantamientos, de adelante hacia atrás
    let run = order.filter(x => x.alive); const pre = new Map(run.map((x, i) => [x, i]));
    run = [...run].sort((a, b) => a.T - b.T);
    const res: RCar[] = [];
    for (const x of [...pre.keys()]) { // recorre en el orden previo: x sólo pasa a quien estaba adelante si gana el duelo
      let i = res.length;
      while (i > 0) {
        const a = res[i - 1]!; if (x.T >= a.T) break; const jumped = x.box !== a.box || a.box, adv = a.T - x.T;
        if (jumped || adv > 3 || (!neutral && g.chance(clamp((0.01 + adv * 0.24) * (0.25 + c.overtaking / 58) * (1 + (x.e.attrs.overtaking - a.e.attrs.defending) / 130) * (0.85 + x.e.aggression / 330), 0.01, 0.97)))) { if (!jumped && !neutral) { x.out.overtakes++; a.out.overtaken++; } i--; if (i === 0 && lap > 1) ev.add('overtake', x.T, lap, 5, x.e.idx, a.e.idx, { pos: 1 }); }
        else { x.T = a.T + g.range(0.25, 0.8); break; }
      }
      if (i > 0) { const a = res[i - 1]!; if (x.T - a.T < 1.4 && !neutral) x.T += clamp((1.4 - (x.T - a.T)) * 0.22 * (1.35 - x.e.car.following / 130), 0, 0.4); }
      res.splice(i, 0, x);
    }
    order = res.sort((a, b) => a.T - b.T); if (neutral === 'sc' && sc.get(lap + 1) !== undefined) order.forEach((x, i) => { x.T = Math.min(x.T, order[0]!.T + i * 0.55); }); if (neutral === 'sc' && sc.get(lap + 1) === undefined) ev.add('scIn', order[0]?.T ?? 0, lap, 3);
    if (!order.length) { laps = lap; break; }
    order.forEach((x, i) => { x.pos = i + 1; x.out.positions.push(i + 1); x.out.laps = lap; }); order[0]!.out.ledLaps++; time0 = order[0]!.T;
    const ld = leaders[leaders.length - 1]; if (!ld || ld.idx !== order[0]!.e.idx) leaders.push({ idx: order[0]!.e.idx, from: lap, to: lap }); else ld.to = lap;
  }
  // meta: límites de pista, castigos sin cumplir, doblados
  for (const x of order) { if (g.chance(0.045)) { x.pen += 5; x.out.penaltyS += 5; ev.add('penalty', x.T, N, 3, x.e.idx, undefined, { s: 5, reason: 'trackLimits' }); } const u = x.used, dry = !u.has('I') && !u.has('W'); if (dry && u.size < cfg.rules.mandatoryCompounds) x.pen += 30; x.T += x.pen; }
  order.sort((a, b) => a.T - b.T); const win = order[0]?.T ?? 0, avgLap = win / Math.max(1, laps);
  for (const x of order) { const over = Math.floor((x.T - win) / avgLap); x.out.lapsDown = Math.max(0, over); x.out.laps = laps - x.out.lapsDown; if (x.out.lapsDown) { x.out.lapTimes.length = x.out.laps; x.out.positions.length = x.out.laps; } }
  order.sort((a, b) => a.out.lapsDown - b.out.lapsDown || a.T - b.T);
  const dead = cars.filter(x => !x.alive).sort((a, b) => b.dead - a.dead), exp = [...cars].sort((a, b) => a.r - b.r);
  const cls = [...order, ...dead].map((x, i) => {
    const o = x.out; o.pos = i + 1; o.time = round(x.T, 3); o.gap = x.alive ? (o.lapsDown ? -o.lapsDown : round(x.T - win, 3)) : 0; o.setupFit = x.fit; o.stints.push(stintOf(cfg, x.kind, x.from, Math.max(x.from, o.laps))); o.wear = wearOf(x.e, sprint ? 'SPRINT' : 'RACE', o.laps / N, g);
    for (const st of o.stints) { const t = takeSet(o.tyreSets, [st.kind]); use(t, st.to - st.from + 1, clamp01((st.to - st.from + 1) / 35)); }
    const e = exp.indexOf(x) + 1; o.rating = round(clamp(x.alive ? 6.4 + (e - o.pos) * 0.28 + (o.pos === 1 ? 1.3 : o.pos <= 3 ? 0.6 : 0) + (x.e.gridPos ? (x.e.gridPos - o.pos) * 0.06 : 0) - o.incidents * 0.3 - (o.penaltyS ? 0.4 : 0) : o.dnfKind === 'mechanical' ? 6 : 3.8, 1, 10), 1); return o;
  });
  ev.add('finish', win, laps, 5, order[0]?.e.idx);
  return result(cfg, cls, ev, wx, { sc: nSc, vsc: nVsc, red: nRed, leaders, duration: round(win), rubberEnd: 1 });
}
const stintOf = (cfg: SessionConfig, kind: TyreSet, from: number, to: number): SessionCarResult['stints'][number] => {
  const comp: Compound | undefined = kind === 'H' ? cfg.compounds[0] : kind === 'M' ? cfg.compounds[1] : kind === 'S' ? cfg.compounds[2] : undefined; return { kind, ...(comp ? { compound: comp } : {}), from, to };
};

/** Corre cualquier sesión con el modelo rápido. No usa `geom`. */
export function quickSession(cfg: SessionConfig): SessionResult {
  return cfg.kind === 'RACE' || cfg.kind === 'SPRINT' ? race(cfg) : cfg.kind === 'Q' || cfg.kind === 'SQ' ? qualifying(cfg) : practice(cfg);
}
