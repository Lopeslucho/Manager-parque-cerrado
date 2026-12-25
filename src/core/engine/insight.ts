/**
 * Predicciones del muro para el jugador, con el margen de error de un muro de verdad: dependen del estratega, del ingeniero y de la confianza (I3).
 * Todo sale de Wall (lo observable) y del simulador liviano con semillas propias.
 */
import type { PaceMode, SessionSim } from '../types/session';
import { clamp } from '../util/math';
import { Rng, hashSeed } from '../util/rng';
import type { CarState, StrategyBrain } from './internal';
import { snapshot, spread, type SimIn, type SimStop, type Spread } from './lapsim';
import { compoundOf, isSlick, lapsToCliff, optimise, stintTable, tyreOf } from './stratmodel';
import type { Brain } from './strategy';

export type Insight = ReturnType<StrategyBrain['insight']>;
export type WhatIf = ReturnType<SessionSim['whatIf']>;
export type WhatIfQ = Parameters<SessionSim['whatIf']>[1];

/** error típico del muro: 0 perfecto – 1 a ciegas */
export const wallError = (b: Brain, c: CarState): number => clamp(0.75 * (1 - b.q(c)) + 0.6 * clamp(b.ctx.cfg.wallDistrust ?? 0, 0, 1), 0.05, 1);
/** error estable durante unas vueltas: el muro se equivoca parejo, no titila */
const err = (b: Brain, c: CarState, what: string): number => new Rng(hashSeed('muro', b.ctx.cfg.seed, c.idx, what, c.lap >> 2)).normal(0, 1) * wallError(b, c);

interface Slot { lap: number; stops: number; t: number; v: Insight }
const memo = new WeakMap<Brain, Map<number, Slot>>();

export function insightOf(b: Brain, c: CarState): Insight {
  const w = b.wall, N = w.m.N; if (!b.ctx.isRace || c.retired || c.finished || !c.plan) return { pitWindow: null, undercut: null, rejoinPos: 0, rejoinGapAhead: 0, rejoinGapBehind: 0, tyreCliffLap: 0, expectedFinish: c.pos };
  let map = memo.get(b); if (!map) memo.set(b, (map = new Map())); const old = map.get(c.idx), same = old && old.lap === c.lap && old.stops === c.stops; if (same && b.ctx.t - old.t < 2 && b.ctx.t >= old.t) return old.v;
  const loss = w.lossNow() + 0.6 * err(b, c, 'caja'), rj = w.rejoin(c, loss), u = target(b, c);
  // el pronóstico se rehace una vez por vuelta: antes de largar no hay nada que contar
  const ex = same || c.lap < 1 ? null : expected(b, c), sesgo = Math.round(0.7 * err(b, c, 'final')), ran = ex && widen(b, c, ex), n = w.racing().length;
  const v: Insight = {
    pitWindow: same ? old.v.pitWindow : pitWindow(b, c), undercut: u, rejoinPos: rj.pos, rejoinGapAhead: Number.isFinite(rj.ahead) ? rj.ahead : 0, rejoinGapBehind: Number.isFinite(rj.behind) ? rj.behind : 0,
    tyreCliffLap: Math.round(clamp(b.cliffLap(c) + 2.2 * err(b, c, 'goma'), c.lap, N + 1)), expectedFinish: same ? old.v.expectedFinish : !ex ? c.pos : clamp(ex.likely + sesgo, 1, n),
    ...(same ? { ...(old.v.finishRange ? { finishRange: old.v.finishRange } : {}), ...(old.v.field ? { field: old.v.field } : {}) } : ex && ran ? { finishRange: [Math.min(ran[0], clamp(ex.likely + sesgo, 1, n)), Math.max(ran[1], clamp(ex.likely + sesgo, 1, n))] as [number, number], field: ex.field } : {}),
  };
  map.set(c.idx, { lap: c.lap, stops: c.stops, t: b.ctx.t, v }); return v;
}
/** rival de adelante al que se le puede ganar el puesto parando antes; gain = s de margen (negativo: no alcanza); chance = de ganarle el puesto si contesta 1 a 4 vueltas después */
function target(b: Brain, c: CarState): Insight['undercut'] {
  const o = b.ctx.cars[b.ctx.order[c.pos - 2] ?? -1]; if (!o || o.retired || o.pitS >= 0 || o.team === c.team || !isSlick(c.tyre.kind)) return null;
  const g = b.wall.gap(o, c); if (g > 6 || g < 0) return null; const nx = c.plan?.stints[c.stops + 1]?.kind, u = b.wall.undercut(c, o, c.team, Math.max(0, g + 0.5 * err(b, c, 'undercut')), nx && isSlick(nx) ? nx : undefined); return { target: o.idx, gain: u.margin, chance: u.chance };
}
/** vueltas en las que parar cuesta casi lo mismo que en la óptima */
export function pitWindow(b: Brain, c: CarState): [number, number] | null {
  const w = b.wall, m = w.m, q = b.inputFor(c); if (!isSlick(c.tyre.kind)) { const v = w.rainView(c.team); return v.toSlick < 90 ? [Math.max(c.lap, c.lap + v.toSlick - 1), Math.min(m.N, c.lap + v.toSlick + 2)] : null; }
  const p = optimise(m, q, b.cacheOf(c)).find((x) => x.stops > 0); const best = optimise(m, q, b.cacheOf(c))[0]; if (!p || !best || (best.stops === 0 && p.margin > 4)) return null;
  const R = p.ends[1]! - q.lap + 1, s = c.tyreSets.find((x) => x.id === p.sets[1]); if (!s) return null;
  const A = stintTable(m, c.entry, q.cur!, q.cond, q.lap, R, q.belief), B = stintTable(m, c.entry, tyreOf(b.ctx.cfg, s), q.cond, q.lap + (R >> 1), R, q.belief), tol = 1.3 + 1.5 * wallError(b, c); let min = Infinity; const cost: number[] = [];
  for (let l = 1; l < R; l++) { const x = A[l]! + B[R - l]!; cost.push(x); if (x < min) min = x; }
  const ok = cost.map((x, i) => (x <= min + tol ? i : -1)).filter((i) => i >= 0), sh = Math.round(1.4 * err(b, c, 'ventana')); if (!ok.length) return null;
  const lo = clamp(q.lap + ok[0]! + sh, c.lap, m.N - 1); return [lo, clamp(q.lap + ok[ok.length - 1]! + sh, lo, m.N - 1)];
}
function photo(b: Brain, c: CarState): SimIn { return snapshot(b.wall, c.team, (o) => (o.team === c.team ? b.ownStops(o) : null)); }
const seedOf = (b: Brain, c: CarState): number => hashSeed('foto', b.ctx.cfg.seed, c.idx, Math.floor(b.ctx.t / 20));
export function expected(b: Brain, c: CarState, runs = 24, edit?: (s: SimIn) => void): Spread { const s = photo(b, c); edit?.(s); return spread(s, c.idx, seedOf(b, c), runs); }

/** paradas del auto si entra en `lap` con ese juego: después sigue el mejor plan que quede */
export function stopsFrom(b: Brain, c: CarState, lap: number, setId: string): SimStop[] {
  const s = c.tyreSets.find((x) => x.id === setId); if (!s) return []; const cfg = b.ctx.cfg, first: SimStop = { lap, tyre: tyreOf(cfg, s) }; if (!isSlick(s.kind) || lap + 1 > b.wall.m.N) return [first];
  const used = new Set(c.usedCompounds), comp = compoundOf(cfg, s.kind); if (c.tyre.compound) used.add(c.tyre.compound); if (comp) used.add(comp);
  const p = optimise(b.wall.m, b.inputFor(c, { lap: lap + 1, cur: tyreOf(cfg, s), sets: c.tyreSets.filter((x) => x.id !== setId && x.id !== c.tyre.set), usedCompounds: used, stopsDone: c.stops + 1, maxStops: b.wall.m.N - lap > b.wall.m.N * 0.4 ? 2 : 1 }))[0];
  return [first, ...(p ? p.sets.slice(1).flatMap((id, i) => { const x = c.tyreSets.find((y) => y.id === id); return x ? [{ lap: p.ends[i]!, tyre: tyreOf(cfg, x) }] : []; }) : [])];
}
/** el simulador ya trae la incertidumbre de la carrera (8 de cada 10); un muro flojo lee peor la foto y tiene que abrir más el rango para cumplir lo mismo */
export function widen(b: Brain, c: CarState, s: Spread): [number, number] { const e = wallError(b, c), n = b.wall.racing().length; return [clamp(s.pos[0] - (e > 0.6 ? 1 : 0), 1, n), clamp(s.pos[1] + (e > 0.4 ? 1 : 0), 1, n)]; }

export function whatIf(b: Brain, c: CarState, q: WhatIfQ): WhatIf {
  if (!b.ctx.isRace || c.retired || c.finished || c.lap < 1) return { pos: [c.pos, c.pos], likely: c.pos, risk: 0, noteKey: 'whatif.notNow' };
  const w = b.wall, base = expected(b, c); let note: string | undefined, risk = 0;
  const s = expected(b, c, 24, (x) => {
    const me = x.cars.find((y) => y.idx === c.idx)!;
    if (q.type === 'pace') { me.mode = q.mode as PaceMode; const left = (me.stops[0]?.lap ?? w.m.N) - c.lap, life = lapsToCliff(w.m, c.entry, w.tyre(c, c.team), w.cond(), c.lap, isSlick(c.tyre.kind) ? w.bel[c.team] : undefined, q.mode as PaceMode); if (life < left) { note = 'whatif.tyresDie'; risk += 0.35; } }
    else if (q.type === 'letPass') { const o = x.cars.filter((y) => y.T > me.T).sort((a, z) => a.T - z.T)[0]; if (o) { const t = me.T; me.T = Math.max(o.T, t + 0.8) + 0.3; o.T = t; } note = 'whatif.letPass'; }
    else {
      const lap = q.type === 'pitNow' ? c.lap : Math.max(c.lap, q.lap), set = c.tyreSets.find((y) => y.id === q.set); if (!set || lap >= w.m.N) { note = 'whatif.badSet'; return; }
      me.stops = stopsFrom(b, c, lap, q.set); const life = isSlick(set.kind) ? lapsToCliff(w.m, c.entry, tyreOf(b.ctx.cfg, set), { ...w.cond(), water: 0 }, lap, w.bel[c.team]!) : 40, to = me.stops[1]?.lap ?? w.m.N;
      if (life < to - lap - 2) { note = 'whatif.tyresDie'; risk += 0.35; } else if (w.rejoin(c, w.lossNow()).cost > 1.2 && lap === c.lap) { note = 'whatif.traffic'; risk += 0.15; } else if (w.rainView(c.team).toInter < 12 && isSlick(set.kind)) { note = 'whatif.rain'; risk += 0.2; }
    }
  });
  const worse = s.all.filter((p) => p > base.likely + 1).length / s.all.length;
  return { pos: widen(b, c, s), likely: s.likely, risk: clamp(risk + 0.7 * worse, 0, 1), ...(note ? { noteKey: note } : {}) };
}
