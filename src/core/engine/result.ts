/** Resultado de la sesión: clasificación, puntos, desgaste, causas y nota. */
import type { SessionCarResult, SessionResult } from '../types/session';
import type { Car } from './car';
import type { Sim } from './sim';

const r2 = (x: number, f = 1000): number => Math.round(x * f) / f;

export function buildResult(S: Sim): SessionResult {
  const cfg = S.cfg; const C = S.control; const race = S.isRace; const laps = (c: Car): number => c.lapTimes.length;
  const pen = new Map<number, number>(); const dsq = new Map<number, boolean>(); for (const c of S.cars) { pen.set(c.idx, race ? C.finalTimePenalty(c.idx) : 0); dsq.set(c.idx, C.disqualified(c.idx)); }
  const total = (c: Car): number => c.finishT - S.raceStart + pen.get(c.idx)!; const maxLaps = Math.max(0, ...S.cars.map(laps));
  // se clasifica quien cubrió el 90 % de la distancia, aunque no haya visto la bandera
  const rank = race ? [...S.cars].sort((a, b) => {
    const k = (c: Car): number => (dsq.get(c.idx) ? 3 : c.retired ? 2 : 1); if (k(a) !== k(b)) return k(a) - k(b); if (k(a) === 2) return b.dist - a.dist; if (laps(a) !== laps(b)) return laps(b) - laps(a); return total(a) - total(b);
  }) : S.planner.order().map((i) => S.cars[i]!);
  const lead = rank[0]!; const table = cfg.kind === 'RACE' ? cfg.rules.points : cfg.kind === 'SPRINT' ? cfg.rules.sprintPoints : []; const bestLap0 = lead.bestLap; const W = S.weather.summary();
  const bySpeed = [...S.cars].map((c) => c.ghost).sort((a, b) => a - b); const loops = S.totalLaps;
  const classification = rank.map((c, k): SessionCarResult => {
    const n = laps(c); const done = c.finished && !c.retired; const status: SessionCarResult['status'] = dsq.get(c.idx) ? 'dsq' : race && c.retired ? 'dnf' : !race && c.retired && !n ? 'dns' : 'finished'; const counts = race && status !== 'dsq' && (done || n >= maxLaps * 0.9);
    const energy = n * (S.track.L / 1000); const e = c.entry; const w = (base: number): number => r2(base * (energy / 725) * (1 + (e.pu.mode - 3) * 0.12), 1e5); const down = maxLaps - n; const exp = bySpeed.indexOf(c.ghost) / 1 + 1; // puesto que correspondía por ritmo del auto
    const grid = race ? e.gridPos ?? S.cars.length : 0; const gain = race ? (exp - (k + 1)) * 0.17 + (grid - (k + 1)) * 0.09 : (exp - (k + 1)) * 0.2; const rating = Math.max(1, Math.min(10, 6.6 + gain - c.incidents * 0.22 - (c.dnfKind === 'crash' ? 1.8 : 0) + (k === 0 ? 0.9 : k < 3 ? 0.4 : 0)));
    const out: SessionCarResult = {
      idx: c.idx, driverId: e.driverId, teamId: e.teamId, pos: k + 1, status, laps: n, time: race ? r2(done ? total(c) : c.lapTimes.reduce((a, b) => a + b, 0)) : r2(c.bestLap), gap: race ? (done && lead.finished && !down ? r2(total(c) - total(lead)) : 0) : c.bestLap && bestLap0 ? r2(c.bestLap - bestLap0) : 0, lapsDown: race ? down : 0,
      bestLap: r2(c.bestLap), bestLapNo: c.bestLapNo, points: counts ? table[k] ?? 0 : 0, gridPos: grid, stops: c.stops, stints: c.stints.map((s) => ({ ...s })), pitTimes: [...c.pitTimes], lapTimes: c.lapTimes.map((x) => r2(x)), positions: [...c.positions], penaltyS: pen.get(c.idx)!, newPenaltyPoints: C.newPenaltyPoints(c.idx),
      overtakes: c.overtakes, overtaken: c.overtaken, ledLaps: c.ledLaps, incidents: c.incidents,
      wear: { ice: w(0.145), tc: w(0.145), es: w(0.12), ce: w(0.1), mguk: w(0.135), exh: w(0.115), gearbox: w(0.13) }, damageCost: r2(c.damageCost), partsBroken: [...c.broken], tyreSets: c.tyreSets.map((s) => (s.id === c.tyre.set ? { ...s, wear: c.tyre.wear, ageLaps: c.tyre.age } : { ...s })),
      setupKnowledge: c.setupKnowledge, setupFit: r2(c.setupFx.fit), rating: Math.round(rating * 10) / 10,
    };
    const plank = (c.setupFx as { plank?: number }).plank; if (race) { if (plank !== undefined) out.plank = r2(plank * (n / Math.max(1, loops)) + c.plank); out.fuelLeft = r2(c.fuelKg); out.causes = { pace: r2((bySpeed[0]! - c.ghost) * n), traffic: r2(-c.cTraffic), tyres: r2(-c.cTyres), pits: r2(-c.cPit), errors: r2(-c.cErrors), damage: r2(-c.cDamage), sc: r2(-c.cSc), penalties: -pen.get(c.idx)!, startPlaces: c.cStart }; }
    if (c.dnfKind) out.dnfKind = c.dnfKind; if (c.dnfCause) out.dnfCause = c.dnfCause; if (!race && c.segBest.length) out.segmentTimes = c.segBest.map((x) => r2(x)); const pr = S.planner.practice(c.idx); if (pr) out.practice = pr; return out;
  });
  const orders: NonNullable<SessionResult['orders']> = [];
  if (race) for (const e of S.events) {
    if (e.car === undefined || e.other === undefined) continue; const k = String(e.data?.textKey ?? ''); const base = { lap: e.lap, teamId: S.cars[e.car]!.entry.teamId };
    if (e.type === 'teamOrderObeyed') { const o = orders.find((x) => x.order === 'swap' && x.front === e.car && x.back === e.other && x.accepted && !x.done); if (o) o.done = true; }
    else if (e.type === 'teamOrderRefused' || k === 'radio.order.obeyed') orders.push({ ...base, order: 'swap', front: e.car, back: e.other, accepted: e.type !== 'teamOrderRefused', done: false, reason: String(e.data?.reason ?? 'pace') });
    else if (k === 'radio.order.hold' || k === 'radio.order.free') orders.push({ ...base, order: k === 'radio.order.hold' ? 'hold' : 'free', front: e.other, back: e.car, accepted: true, done: true });
  }
  const f = S.fastest;
  return { kind: cfg.kind, circuit: cfg.circuit.id, year: cfg.year, round: cfg.round, classification, fastest: f ? { driverId: S.cars[f.idx]!.entry.driverId, time: r2(f.time), lap: f.lap } : null, weatherSummary: W, sc: C.counts.sc, vsc: C.counts.vsc, red: C.counts.red, events: S.events.filter((e) => e.type !== 'lapDone'), leaders: S.leaders.map((l) => ({ ...l })), rubberEnd: S.weather.rubber, duration: S.t, ...(race ? { orders } : {}) };
}
