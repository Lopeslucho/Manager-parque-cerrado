/** I10 simulacro de muro y M5 autopsia: carreras armadas para probar decisiones sin tocar la partida. */
import type { GameState, SessionConfig, StrategyPlan, TrackGeom, TyreSetState } from '../types';
import { clamp } from '../util/math';
import { hashSeed, Rng } from '../util/rng';
import { player, upcomingRound } from './common';
import { expectedOrder } from './debrief';
import { quickSession } from './quickResult';
import { raceLaps } from './regs';
import { allocateTyres, buildSession, type SessionRunner } from './weekend';

const DRILL_LAPS = 12;
/** Últimas 12 vueltas con goma usada y un Safety Car seguro. Tus autos arrancan donde te toca decidir: cerca de los puntos, con uno adelante del otro. */
export function buildDrill(s: GameState, geom: TrackGeom): SessionConfig {
  const r = upcomingRound(s) ?? s.season.rounds[0]!, cfg = buildSession(s, 'RACE', geom, r.round), n = numDrills(s), g = new Rng(hashSeed(s.seed, 'drill', n, s.date)), full = cfg.laps ?? 50;
  const exp = expectedOrder(s, r.circuit), rank = new Map(exp.map(x => [x.driver, x.pos + g.normal(0, 1.6)])), order = [...cfg.entries].sort((a, b) => (rank.get(a.driverId) ?? 99) - (rank.get(b.driverId) ?? 99));
  order.forEach((e, i) => {
    e.gridPos = i + 1; delete e.pitLaneStart; delete e.plan; const kind = g.chance(0.62) ? 'H' : 'M', age = Math.round(clamp(g.normal(kind === 'H' ? 22 : 17, 5), 8, full - DRILL_LAPS)), wear = clamp(age / (kind === 'H' ? 48 : 34), 0.15, 0.9);
    // un juego usado en el auto y tres para elegir
    e.tyreSets = allocateTyres(r).filter(x => ['S2', 'S3', 'M2', 'H2', 'I1', 'W1'].includes(x.id)).map(x => { const y: TyreSetState = { ...x }; delete y.reservedFor; if (y.id === 'S3' || y.id === 'M2') Object.assign(y, { ageLaps: 4, wear: 0.12, used: true }); return y; });
    const on: TyreSetState = { id: 'EN1', kind, compound: cfg.compounds[kind === 'H' ? 0 : 1], ageLaps: age, wear, used: true }; e.tyreSets.push(on); e.startSet = on.id;
    // tus autos van hasta el final salvo que decidas otra cosa: sin plan, el motor arma uno de carrera entera y para en la primera vuelta
    if (e.isPlayer) e.plan = { id: 'simulacro', label: 'Hasta el final', stints: [{ set: on.id, kind, endLap: full, pace: 3 }] };
  });
  // los dos primeros, en seco: hay que aprender el muro antes que la lluvia
  const circuit = n < 2 ? { ...cfg.circuit, climate: cfg.circuit.climate.map(m => ({ ...m, rainProb: 0 })) } : cfg.circuit;
  return { ...cfg, circuit, laps: DRILL_LAPS, rubber: 0.95, seed: hashSeed(s.seed, 'drill', n, s.date), startWetness: 0, rules: { ...cfg.rules, mandatoryCompounds: 1, minStops: 0 }, drill: { forceScLap: g.int(4, 6), startLap: full - DRILL_LAPS + 1 } };
}
const numDrills = (s: GameState): number => { const v = s.flags['core:drills']; return typeof v === 'number' ? v : 0; };

/** ¿Y si parábamos en otra vuelta? Corre la carrera con y sin el cambio, con las mismas semillas, y aplica la diferencia al resultado real. */
export function autopsy(s: GameState, round: number, car: 0 | 1, ch: { pitLap: number; set: string }, geom: TrackGeom, run: SessionRunner = quickSession, n = 12): { pos: [number, number]; likely: number; samples: number[] } {
  const rd = s.season.rounds.find(x => x.round === round), res = rd?.results.RACE, me = res?.classification.find(c => c.teamId === s.playerTeam && c.idx % 2 === car); if (!rd || !res || !me) return { pos: [0, 0], likely: 0, samples: [] };
  const base = buildSession(s, 'RACE', geom, round), laps = raceLaps(s.regs, base.circuit), sets = allocateTyres(rd), kindOf = (id: string): TyreSetState['kind'] => sets.find(x => x.id === id)?.kind ?? (id[0] as TyreSetState['kind']);
  const take = (() => { const used = new Set<string>(); return (k: TyreSetState['kind']): string => { const x = sets.find(y => y.kind === k && !used.has(y.id)) ?? sets.find(y => y.kind === k)!; used.add(x.id); return x.id; }; })();
  const real: StrategyPlan['stints'] = me.stints.map((x, i) => ({ set: take(x.kind), kind: x.kind, endLap: i === me.stints.length - 1 ? laps : x.to })) as StrategyPlan['stints'];
  // el cambio reemplaza la parada más cercana a la vuelta elegida; si no hubo paradas, agrega una
  const alt = real.map(x => ({ ...x })), at = clamp(Math.round(ch.pitLap), 2, laps - 1); let k = -1, bd = 1e9; for (let i = 0; i < alt.length - 1; i++) { const d = Math.abs(alt[i]!.endLap - at); if (d < bd) { bd = d; k = i; } }
  if (k < 0) alt.push({ ...alt[0]!, set: ch.set, kind: kindOf(ch.set), endLap: laps } as (typeof alt)[number]), (alt[0]!.endLap = at); else { alt[k]!.endLap = at; Object.assign(alt[k + 1]!, { set: ch.set, kind: kindOf(ch.set) }); for (let i = k + 1; i < alt.length - 1; i++) alt[i]!.endLap = Math.max(alt[i]!.endLap, at + 3 * (i - k)); for (let i = 0; i < k; i++) alt[i]!.endLap = Math.min(alt[i]!.endLap, at - 3 * (k - i)); }
  const go = (stints: StrategyPlan['stints'], seed: number): number => {
    const cfg: SessionConfig = { ...base, seed, entries: base.entries.map(e => { const x = { ...e, tyreSets: sets.map(y => ({ ...y })) }; delete x.plan; delete x.startSet; const c = res.classification.find(q => q.idx === e.idx); if (c?.gridPos) x.gridPos = c.gridPos; if (e.idx === me.idx) { x.plan = { id: 'autopsia', label: '', stints }; x.startSet = stints[0]!.set; } return x; }) };
    return run(cfg).classification.find(c => c.idx === me.idx)?.pos ?? base.entries.length;
  };
  const samples: number[] = []; for (let i = 0; i < n; i++) { const seed = hashSeed(s.seed, s.year, round, 'aut', i); samples.push(clamp(me.pos + go(alt, seed) - go(real, seed), 1, base.entries.length)); }
  samples.sort((a, b) => a - b); const mode = [...new Set(samples)].sort((a, b) => samples.filter(x => x === b).length - samples.filter(x => x === a).length || Math.abs(a - me.pos) - Math.abs(b - me.pos))[0] ?? me.pos;
  return { pos: [samples[Math.floor(n * 0.15)]!, samples[Math.ceil(n * 0.85) - 1]!], likely: mode, samples };
}
export const countDrill = (s: GameState): void => { s.flags['core:drills'] = numDrills(s) + 1; if (player(s).wall) player(s).wall.authority = clamp(player(s).wall.authority + (numDrills(s) <= 3 ? 1 : 0), 0, 100); };
