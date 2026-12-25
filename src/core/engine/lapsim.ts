/**
 * Simulador liviano vuelta por vuelta: responde «¿y si…?» en vivo (I/whatIf), la llegada esperada y la autopsia del lunes (M5).
 * Usa semillas propias y sólo lo que el muro sabe o pronostica: nunca los sorteos, el clima ni los incidentes reales del motor.
 */
import type { Compound, TyreSet } from '../types/data';
import type { PaceMode, SessionConfig, SessionEntry, SessionResult, TyreSetState } from '../types/session';
import { clamp } from '../util/math';
import { Rng, hashSeed } from '../util/rng';
import type { CarState } from './internal';
import { compoundOf, isSlick, optimise, StratModel, TRUE_BELIEF, tyreOf, type Belief, type Cond, type TyreNow } from './stratmodel';
import type { Wall } from './wall';
import { CROSS } from './weather';

export interface SimStop { lap: number; tyre: TyreNow }
export interface SimCar { idx: number; entry: SessionEntry; /** s detrás del primero */ T: number; /** s/vuelta sin goma ni nafta */ form: number; tyre: TyreNow; stops: SimStop[]; sets: TyreSetState[]; done: number; mode: PaceMode; err: number }
export interface SimIn { m: StratModel; /** próxima vuelta a correr */ lap: number; cars: SimCar[]; cond: Cond; belief: Belief; /** agua en la línea por vuelta desde `lap` */ water: number[]; neutral: boolean }
export interface Spread { /** 8 de cada 10 veces termina acá adentro */ pos: [number, number]; /** la mitad de las veces termina ahí o mejor */ likely: number; /** posición media */ mean: number; all: number[]; /** puesto de la mitad de las veces de cada auto, por idx */ field: number[] }

/** por vuelta y por auto: abandono, y percance que cuesta segundos (trompo, toque, pinchadura) */
const DNF_LAP = 0.0028, SLIP_LAP = 0.004;
/** desvío (s/vuelta en una pista de 85 s) entre el ritmo que el muro le calcula a un auto y el que tiene, según las vueltas ya vistas */
export const formSd = (lap: number): number => 0.16 + 0.16 / Math.sqrt(1 + lap / 5);
/** chance de pasar en una vuelta al de adelante: `g` s de hueco en la meta, `dp` s/vuelta de ventaja (pista de 85 s), `ov` 0-1. Ajustada con 27.000 pares de vueltas del motor completo */
export function passChance(g: number, dp: number, ov: number): number {
  const x = g > 1 ? Math.max(0.9, g - Math.max(0, dp - 0.7)) : g; return 1 / (1 + Math.exp(-(-0.23 + 1.78 * Math.max(-1.5, dp) + 1.5 * ov - 4.64 * x + 3.87 * Math.max(0, x - 1))));
}

/** corre una vez; devuelve la posición final por idx */
export function simulate(q: SimIn, seed: number, focus = -1): Map<number, number> {
  const r = new Rng(seed), { m } = q, ov = m.circuit.overtaking / 100, k = m.circuit.refPole / 85, sdForm = formSd(q.lap) * k;
  type S = SimCar & { t: TyreNow; plan: SimStop[]; out: boolean; /** ritmo propio de la vuelta, sin ruido ni tráfico */ base: number; /** T al empezar la vuelta */ T0: number; day: number };
  let cars: S[] = q.cars.map((c) => ({ ...c, t: { ...c.tyre }, plan: c.stops.map((s) => ({ lap: Math.max(q.lap, s.lap + (c.idx === focus ? 0 : Math.round(r.normal(0, 1.6)))), tyre: s.tyre })), out: false, base: 0, T0: c.T, day: r.normal(0, sdForm) }));
  let sc = 0; const pSc = -Math.log(1 - clamp(m.circuit.scProb, 0, 0.95)) / m.N;
  for (let lap = q.lap; lap <= m.N; lap++) {
    const w = q.water[Math.min(q.water.length - 1, lap - q.lap)] ?? 0, cond: Cond = { ...q.cond, water: w };
    if (!sc && q.neutral && lap > q.lap && lap < m.N - 1 && r.chance(pSc)) sc = 4;
    cars.sort((a, b) => a.T - b.T); const pitting = new Set<S>();
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]!, b = isSlick(c.t.kind) ? q.belief[c.t.kind] : 1; c.T0 = c.T;
      // sin nadie cerca se cuida goma y motor
      const alone = c.mode === 3 && lap > 6 && (i === 0 || c.T0 - cars[i - 1]!.T0 > 5) && (i === cars.length - 1 || cars[i + 1]!.T - c.T0 > 5), md = m.modeDelta(alone ? 2 : c.mode);
      c.base = c.form + c.day + m.pace(c.entry, c.t, cond) + m.fuelSec * m.fuelAt(lap) + md.pace * k;
      if (!sc) { c.T += c.base + r.normal(0, 0.38) * k + (r.chance(SLIP_LAP) ? 3 + 9 * r.float() : 0); c.t.wear = Math.min(1.2, c.t.wear + b * md.wear * m.wear(c.entry, c.t, cond, lap)); } c.t.age++;
      if (c.idx !== focus && r.chance(DNF_LAP)) c.out = true;
      const left = m.N - lap; if (left < 1) continue; const next = c.plan[0], slick = isSlick(c.t.kind);
      // cambio de tiempo: cada uno reacciona con algo de demora
      const want: TyreSet | null = slick && w > CROSS.inter * 1.1 ? 'I' : !slick && w < CROSS.inter * 0.85 ? 'M' : c.t.kind === 'I' && w > CROSS.wet * 1.1 ? 'W' : null;
      if (want && left > 1 && r.chance(0.6)) { const comp = compoundOf(m.cfg, want); c.plan = [{ lap, tyre: { kind: want, ...(comp ? { compound: comp } : {}), wear: 0, age: 0 } }, ...c.plan.filter((x) => x.lap > lap + 8)]; pitting.add(c); }
      else if (next && next.lap <= lap) pitting.add(c);
      else if (sc >= 3 && next && next.lap - lap < m.N * 0.3 && c.t.age > 5 && r.chance(c.idx === focus ? 0.5 : 0.62)) pitting.add(c);
    }
    // en orden de pista: el que llega más rápido pasa o se queda atrás
    if (!sc) {
      const done: S[] = [];
      for (const c of cars) {
        let i = done.length;
        while (i > 0) {
          const a = done[i - 1]!, g = c.T0 - a.T0; if (g > 1.6 && c.T > a.T + 0.4) break;
          if (pitting.has(a) || a.out) { if (c.T < a.T) { i--; continue; } break; }
          if (r.chance(passChance(Math.max(0, g), (a.base - c.base) / k, ov))) { c.T = Math.min(c.T, a.T - 0.3 - 0.4 * r.float()); i--; continue; }
          c.T = Math.max(c.T, a.T + clamp(r.normal(0.9, 0.25), 0.5, 1.5)); break;
        }
        done.splice(i, 0, c);
      }
      cars = done;
    }
    for (const c of pitting) {
      const s = c.plan.shift()!; c.T += (sc ? m.loss.sc * 0.8 : m.loss.green) + Math.abs(r.normal(0, 0.5)) + (r.chance(c.err) ? 5 : 0) + m.warm(c.entry, s.tyre.kind, s.tyre.compound, cond); c.t = { ...s.tyre }; c.done++;
      // el de adelante cubre el undercut
      if (c.idx === focus && !sc) { const i = cars.indexOf(c), a = cars[i - 1]; if (a && a.plan[0] && a.plan[0].lap - lap < 9 && c.T - m.loss.green - a.T < 3 && r.chance(0.6)) a.plan[0].lap = lap + 1; }
    }
    cars = cars.filter((c) => !c.out); cars.sort((a, b) => a.T - b.T);
    if (sc) { const t0 = cars[0]?.T ?? 0; cars.forEach((c, i) => { c.T = Math.min(c.T, t0 + i * 1.1); }); sc--; }
  }
  const out = new Map<number, number>(); cars.sort((a, b) => a.T - b.T).forEach((c, i) => out.set(c.idx, i + 1)); return out;
}

export function spread(q: SimIn, focus: number, seed: number, runs = 24): Spread {
  const all: number[] = [], each = q.cars.map((c) => ({ idx: c.idx, p: [] as number[] })), n = q.cars.length;
  for (let i = 0; i < runs; i++) { const r = simulate(q, hashSeed('y-si', seed, i), focus); all.push(r.get(focus) ?? n); for (const e of each) e.p.push(r.get(e.idx) ?? n); }
  const field: number[] = []; for (const e of each) field[e.idx] = e.p.sort((a, b) => a - b)[runs >> 1]!;
  all.sort((a, b) => a - b); const at = (f: number): number => all[clamp(Math.round(f * (runs - 1)), 0, runs - 1)]!;
  return { pos: [at(0.1), at(0.9)], likely: at(0.5), mean: all.reduce((a, b) => a + b, 0) / runs, all, field };
}

/** paradas que un muro imagina para un auto a partir de lo público */
export function guessStops(m: StratModel, e: SessionEntry, t: TyreNow, sets: readonly TyreSetState[], used: ReadonlySet<Compound>, rainUsed: boolean, lap: number, stopsDone: number, cond: Cond, belief: Belief): SimStop[] {
  if (!isSlick(t.kind) || m.cfg.kind === 'SPRINT') return []; const p = optimise(m, { entry: e, belief, cond, lap, cur: t, sets, usedCompounds: used, rainUsed, stopsDone, maxStops: m.N - lap > m.N * 0.55 ? 3 : 2 })[0]; if (!p) return [];
  return p.sets.slice(1).flatMap((id, i) => { const s = sets.find((x) => x.id === id); return s ? [{ lap: p.ends[i]!, tyre: tyreOf(m.cfg, s) }] : []; });
}

/** foto de la carrera en vivo desde un muro */
export function snapshot(w: Wall, viewer: number, own?: (c: CarState) => SimStop[] | null): SimIn {
  const cs = w.racing(), lead = cs.reduce((a, b) => (w.T(a) > w.T(b) ? a : b), cs[0]!), t0 = w.T(lead), k = w.lapS / w.ctx.track.lapRef, cond = w.cond(), b = w.bel[viewer] ?? TRUE_BELIEF, sc = w.ctx.control.flag === 'sc';
  const lap = Math.max(1, lead.lap);
  return {
    m: w.m, lap, cond, belief: b, water: w.rainView(viewer).water, neutral: true,
    cars: cs.map((c) => {
      const tyre = w.tyre(c, viewer), mine = own?.(c) ?? null, used = new Set(c.usedCompounds); if (tyre.compound) used.add(tyre.compound);
      return { idx: c.idx, entry: c.entry, T: (t0 - w.T(c)) * (sc ? 0.7 : k) + c.penaltyS, form: w.form[c.idx]!, tyre, sets: c.tyreSets, done: c.stops, mode: 3 as PaceMode, err: c.team === viewer ? c.entry.crew.errorProb : 0.03,
        stops: mine ?? guessStops(w.m, c.entry, tyre, c.tyreSets, used, c.usedKinds.has('I') || c.usedKinds.has('W'), lap, c.stops, cond, b) };
    }),
  };
}

/** M5. Autopsia del lunes: rehace la carrera desde `lap` con otra decisión, 12 semillas y rivales que reaccionan. Pura: puede ir en un Worker. */
export function autopsy(cfg: SessionConfig, res: SessionResult, idx: number, change: { lap: number; kind: TyreSet } | { skipStop: number }, runs = 12): Spread & { base: Spread; real: number } {
  const m = new StratModel(cfg, res.classification[0]?.laps ?? cfg.laps), cond: Cond = { track: res.weatherSummary.trackAvg, air: res.weatherSummary.airAvg, water: 0 }, cl = res.classification;
  const mine = cl.find((c) => c.idx === idx)!, from = Math.max(1, 'lap' in change ? change.lap : (mine.stints[change.skipStop]?.to ?? 1)), tOf = (n: number[], k: number): number => { let s = 0; for (let i = 0; i < k && i < n.length; i++) s += n[i]!; return s; };
  const alive = cl.filter((c) => c.lapTimes.length >= from - 1), t0 = Math.min(...alive.map((c) => tOf(c.lapTimes, from - 1)));
  const tyreAt = (kind: TyreSet, compound: Compound | undefined, age: number, e: SessionEntry): TyreNow => ({ kind, ...(compound ? { compound } : {}), age, wear: clamp(age * m.wear(e, { kind, ...(compound ? { compound } : {}), wear: 0, age: 0 }, cond, from), 0, 1.1) });
  const build = (alt: boolean): SimIn => ({
    m, lap: from, cond, belief: TRUE_BELIEF, water: [0], neutral: true,
    cars: alive.map((c) => {
      const e = cfg.entries.find((x) => x.idx === c.idx)!, st = c.stints.find((s) => s.to >= from) ?? c.stints[c.stints.length - 1]!, i = c.stints.indexOf(st), clean = c.lapTimes.map((t, k) => ({ t, k })).filter((x) => x.k > 1).map((x) => { const s = c.stints.find((y) => x.k + 1 >= y.from && x.k + 1 <= y.to) ?? st; return x.t - m.pace(e, tyreAt(s.kind, s.compound, x.k + 1 - s.from, e), cond) - m.fuelSec * m.fuelAt(x.k + 1); }).sort((a, b) => a - b);
      let stops: SimStop[] = c.stints.slice(i + 1).map((s, j) => ({ lap: c.stints[i + j]!.to, tyre: tyreAt(s.kind, s.compound, 0, e) }));
      if (alt && c.idx === idx) { if ('lap' in change) { const comp = compoundOf(cfg, change.kind); stops = [{ lap: from, tyre: tyreAt(change.kind, comp, 0, e) }, ...stops.filter((s) => s.lap > from + Math.round(m.N * 0.2)).slice(stops.length > 1 ? 0 : 1)]; } else stops = stops.slice(1); }
      return { idx: c.idx, entry: e, T: tOf(c.lapTimes, from - 1) - t0, form: clean[Math.floor(clean.length * 0.35)] ?? m.clean(e, cond), tyre: tyreAt(st.kind, st.compound, Math.max(0, from - st.from), e), stops, sets: c.tyreSets, done: i, mode: 3, err: e.crew.errorProb };
    }),
  });
  const seed = hashSeed('lunes', cfg.seed, idx, from); return { ...spread(build(true), idx, seed, runs), base: spread(build(false), idx, seed, runs), real: mine.pos };
}
