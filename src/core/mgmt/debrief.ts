/** Por qué salió así: explicación de cada carrera calculada con los datos de la sesión, en puestos y segundos ganados o perdidos. */
import type { DriverId, Explanation, GameState, RoundState, SessionCarResult, SessionResult, TeamId } from '../types';
import { CIRCUIT_BY_ID } from '../data';
import { avg, clamp, round } from '../util/math';
import { allTeams, driverName } from './common';
import { carRatings, puRatings } from './bridge';
import { carScore, PCT_PER_POINT, puPower, raceSkill } from './quickResult';

/** Orden esperado por ritmo puro (auto + motor + piloto) en ese circuito. */
export function expectedOrder(s: GameState, circuitId: string): { driver: DriverId; team: TeamId; pct: number; pos: number }[] {
  const c = CIRCUIT_BY_ID[circuitId]!, l: { driver: DriverId; team: TeamId; pct: number; pos: number }[] = [];
  for (const t of allTeams(s)) for (const k of [0, 1] as const) { const id = t.cars[k].driverId; if (id && s.drivers[id]) l.push({ driver: id, team: t.id, pct: -carScore(carRatings(s, t.id, k), puRatings(s, t.id, k), c) * PCT_PER_POINT - raceSkill(s.drivers[id]!.attrs) * 0.0215, pos: 0 }); }
  l.sort((a, b) => a.pct - b.pct); l.forEach((x, i) => { x.pos = i + 1; }); return l;
}
const median = (a: number[]): number => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]!; };
/** Vueltas limpias: sin la primera, sin paradas ni neutralizaciones. */
function cleanLaps(c: SessionCarResult): number[] {
  const all = c.lapTimes.filter((t, i) => i > 0 && t > 0), m = median(all); return all.filter(t => t < m * 1.035);
}
function neutralLaps(r: SessionResult): Set<number> {
  const out = new Set<number>(); let from = -1;
  for (const e of r.events) {
    if (e.type === 'scStart' || e.type === 'vscStart') from = e.lap;
    if (e.type === 'vscStart') { out.add(e.lap); out.add(e.lap + 1); }
    if ((e.type === 'scIn' || e.type === 'vscEnd') && from >= 0) { for (let l = from; l <= e.lap; l++) out.add(l); from = -1; }
  }
  return out;
}

/** Pantalla donde se arregla cada causa. */
const LINK: [string, string][] = [
  ['res.pace', 'auto'], ['res.quali', 'finde'], ['res.gridPenalty', 'motor'], ['res.start', 'pilotos'], ['res.crash', 'pilotos'], ['res.collision', 'pilotos'], ['res.mechanical', 'auto'], ['res.reliability', 'auto'], ['res.pit', 'boxes'],
  ['res.strategy', 'personal'], ['res.sc', 'personal'], ['res.tyres', 'auto'], ['res.traffic', 'finde'], ['res.errors', 'pilotos'], ['res.penalty', 'pilotos'], ['res.overtakes', 'pilotos'], ['res.setup', 'finde'], ['res.rain', 'pilotos'], ['res.power', 'motor'], ['res.heat', 'auto'], ['res.driver', 'pilotos'],
];
const linkOf = (key: string, id?: string): Explanation['link'] => { const l = LINK.find(x => key.startsWith(x[0])); return l ? { screen: l[1], ...(l[1] === 'pilotos' && id ? { id } : {}) } : undefined; };

/** Explicación de un auto. `weight` y `places` en puestos (positivo = ayudó); `seconds` cuando la causa se mide en tiempo. */
export function debriefCar(s: GameState, rd: RoundState, r: SessionResult, c: SessionCarResult): Explanation[] {
  const out: Explanation[] = [], n = r.classification.length, exp = expectedOrder(s, rd.circuit), e = exp.find(x => x.driver === c.driverId)?.pos ?? Math.round(n / 2), d0 = s.drivers[c.driverId], who = d0?.last ?? c.driverId;
  const add = (key: string, weight: number, vars: Record<string, string | number> = {}, seconds?: number): void => {
    if (!Number.isFinite(weight) || Math.abs(weight) < 0.25) return; const link = linkOf(key, c.driverId);
    out.push({ key, weight: round(weight, 1), places: round(weight, 1), ...(seconds !== undefined && Number.isFinite(seconds) ? { seconds: round(seconds, 1) } : {}), vars: { piloto: who, ...vars }, ...(link ? { link } : {}) });
  };
  const others = r.classification.filter(x => x !== c), team = s.teams[c.teamId]!, car = (c.idx % 2) as 0 | 1;
  if (c.status === 'dsq') { add('res.penalty', -Math.max(2, n - e), { n: 1 }); return out; }
  // ritmo: mediana limpia contra el pelotón
  const mine = median(cleanLaps(c)), field = others.filter(x => x.lapTimes.length > 10).map(x => median(cleanLaps(x))).filter(x => x > 0), best = Math.min(...field, mine || 1e9);
  if (mine && field.length) {
    const rank = 1 + field.filter(x => x < mine).length, mid = (n + 1) / 2, delta = rank <= mid ? median(field) - mine : mine - best;
    add(rank <= mid ? 'res.pace.fast' : 'res.pace.slow', (mid - rank) * 0.55, { delta: round(delta, 2) }, (rank <= mid ? 1 : -1) * delta * c.laps);
    const surprise = e - rank; if (Math.abs(surprise) >= 3) add(surprise > 0 ? 'res.driver.good' : 'res.driver.bad', surprise * 0.3);
  }
  // clasificación, sanciones y largada
  const q = rd.results.Q?.classification.findIndex(x => x.driverId === c.driverId) ?? -1, qp = q >= 0 ? q + 1 : c.gridPos;
  if (qp) add(e - qp > 0 ? 'res.quali.good' : 'res.quali.bad', clamp((e - qp) * 0.45, -6, 6), { pos: qp });
  if (c.gridPos && qp && c.gridPos - qp >= 3) add('res.gridPenalty', -(c.gridPos - qp) * 0.5, { n: c.gridPos - qp });
  const p1 = c.positions[0]; if (p1 && c.gridPos) { const d = c.gridPos - p1; if (Math.abs(d) >= 2) add(d > 0 ? 'res.start.good' : 'res.start.bad', d * 0.6, { n: Math.abs(d) }); }
  if (c.status === 'dnf' && !c.points) {
    const k = { crash: 'res.crash', collision: 'res.collision', mechanical: 'res.mechanical', puncture: 'res.puncture', retired: 'res.retired' }[c.dnfKind ?? 'retired']; add(k, -Math.max(3, n - e), { causa: c.dnfCause ?? '', n: c.laps }); return sorted(out);
  }
  // paradas
  const pits = c.pitTimes.filter(x => x > 0), ref = median(others.flatMap(x => x.pitTimes).filter(x => x > 0));
  if (pits.length && ref) { const worst = Math.max(...pits), avgP = avg(pits), sec = (ref - avgP) * pits.length; if (worst > ref + 2.2) add('res.pit.error', -clamp((worst - ref) * 0.35, 0.5, 5), { tiempo: round(worst, 1) }, ref - worst); else if (Math.abs(avgP - ref) > 0.18) add(avgP < ref ? 'res.pit.fast' : 'res.pit.slow', (ref - avgP) * 1.2, { tiempo: round(avgP, 1) }, sec); }
  // estrategia: puestos entre antes de la primera parada y diez vueltas después de la última, sin contar abandonos ajenos
  const stops = c.stints.slice(1).map(x => x.from), neutral = neutralLaps(r);
  if (stops.length) {
    const s0 = stops[0]!, s1 = stops[stops.length - 1]!, a = c.positions[Math.max(0, s0 - 3)] ?? c.pos, b = c.positions[Math.min(c.positions.length - 1, s1 + 9)] ?? c.pos;
    const dead = others.filter(x => x.status === 'dnf' && x.laps >= s0 - 3 && x.laps <= s1 + 9 && (x.positions.at(-1) ?? 99) < a).length, net = a - b - dead, cheap = stops.filter(l => neutral.has(l) || neutral.has(l - 1)).length;
    if (cheap && net > 0) add('res.sc.good', net * 0.8, {}, cheap * CIRCUIT_BY_ID[rd.circuit]!.pitLossGreen * 0.5); else if (!cheap && neutral.size && net < -1) add('res.sc.bad', net * 0.6); else if (Math.abs(net) >= 1) add(net > 0 ? 'res.strategy.good' : 'res.strategy.bad', net * 0.7, { n: Math.abs(net) });
  }
  // goma: pendiente de las tandas contra la media
  const slope = (x: SessionCarResult): number => { const v = x.stints.filter(t => t.to - t.from >= 9).map(t => { const l = x.lapTimes.slice(t.from + 1, t.to - 1); if (l.length < 6) return 0; const h = Math.floor(l.length / 2); return (median(l.slice(h)) - median(l.slice(0, h))) / h; }); return v.length ? avg(v) : 0; };
  const sm = slope(c), sf = median(others.map(slope).filter(x => x !== 0)); if (sm && sf && Math.abs(sm - sf) > 0.015) add(sm < sf ? 'res.tyres.good' : 'res.tyres.bad', clamp((sf - sm) * 40, -3, 3), {}, (sf - sm) * c.laps * 9);
  // tránsito: vueltas claramente peores que el propio ritmo sin parar ni estar neutralizado
  if (mine) {
    const lost = c.lapTimes.reduce((a, t, i) => { const lap = i + 1; if (i < 2 || neutral.has(lap) || stops.some(x => Math.abs(x - lap) <= 1)) return a; const d = t - mine; return d > 0.35 && d < 2.2 ? a + d - 0.35 : a; }, 0);
    if (lost > 6 && c.pos > 1) add('res.traffic', -clamp(lost / 9, 0.3, 3), { tiempo: round(lost, 0) }, -lost);
  }
  const err = r.events.filter(x => x.car === c.idx && (x.type === 'offTrack' || x.type === 'spin' || x.type === 'lockup')).length; if (err) add('res.errors', -err * 0.6, { n: err });
  if (c.penaltyS) add('res.penalty', -clamp(c.penaltyS / 6, 0.4, 4), { n: c.penaltyS }, -c.penaltyS); if (c.overtakes - c.overtaken >= 3) add('res.overtakes', (c.overtakes - c.overtaken) * 0.3, { n: c.overtakes });
  // puesta a punto, lluvia, motor, suerte
  const fits = others.map(x => x.setupFit).filter(x => x > 0), df = c.setupFit - (fits.length ? median(fits) : c.setupFit); if (Math.abs(df) > 0.07) add(df > 0 ? 'res.setup.good' : 'res.setup.bad', clamp(df * 9, -3, 3), {}, df * 0.006 * CIRCUIT_BY_ID[rd.circuit]!.refPole * c.laps);
  if (r.weatherSummary.rainShare > 0.12) { const w = d0?.attrs.wet ?? 75, m = avg(others.map(x => s.drivers[x.driverId]?.attrs.wet ?? 75)), dp = e - c.pos; if (Math.abs(dp) >= 2) add(dp > 0 ? 'res.rain.good' : 'res.rain.bad', clamp(dp * 0.3 + (w - m) * 0.04, -4, 4)); }
  const ps = CIRCUIT_BY_ID[rd.circuit]!.powerSens; if (ps > 58) { const me = puPower(puRatings(s, team.id, car)), m = avg(allTeams(s).map(t => puPower(puRatings(s, t.id, 0)))); if (Math.abs(me - m) > 4) add(me > m ? 'res.power.good' : 'res.power.bad', (me - m) * 0.14 * (ps / 100)); }
  const gone = others.filter(x => x.status === 'dnf' && (exp.find(y => y.driver === x.driverId)?.pos ?? 99) < e).length; if (gone) add('res.rivals.out', gone * 0.8, { n: gone });
  if (r.red && c.gridPos && c.pos < c.gridPos - 2) add('res.redFlag.good', 0.5); if (r.weatherSummary.airAvg > 33) { const cl = carRatings(s, team.id, car).cooling; if (cl < 50) add('res.heat', -(50 - cl) * 0.08); }
  // si el motor midió la causa, sus segundos reemplazan a los deducidos (negativo = perdido); la goma se compara con la media de los demás
  const m = c.causes; if (m) for (const [k, key] of [['traffic', 'res.traffic'], ['errors', 'res.errors'], ['sc', 'res.sc'], ['damage', 'res.damage'], ['tyres', 'res.tyres']] as const) {
    const v = m[k]; if (v === undefined || !Number.isFinite(v)) continue; const sec = k === 'tyres' ? v - median(others.map(x => x.causes?.tyres ?? 0)) : v, x = out.find(y => y.key.startsWith(key)); if (x && Math.sign(sec) === Math.sign(x.weight)) x.seconds = round(sec, 1);
    else if (!x && k === 'damage' && sec < -4) add('res.damage', clamp(sec / 9, -4, -0.3), {}, sec);
  }
  return sorted(out);
}
const sorted = (l: Explanation[]): Explanation[] => l.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, 7);

/** Explicación de la fecha para el equipo del jugador (o de un solo auto). */
export function debriefRound(s: GameState, rd: RoundState, car?: 0 | 1): Explanation[] {
  const r = rd.results.RACE; if (!r) return [];
  const mine = r.classification.filter(c => c.teamId === s.playerTeam && (car === undefined || c.idx % 2 === car)); if (!mine.length) return [];
  const l = mine.flatMap(c => debriefCar(s, rd, r, c)); return car === undefined ? l.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, 10) : l;
}
/** Las tres causas que más pesaron, sin repetir la misma para los dos autos. */
export function topCauses(l: Explanation[], n = 3): Explanation[] { const seen = new Set<string>(); return l.filter(x => { const k = x.key.split('.').slice(0, 2).join('.'); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, n); }
