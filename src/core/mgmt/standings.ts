/** Tablas de pilotos y constructores: siempre se recalculan desde los resultados guardados. */
import type { DriverId, GameState, RoundState, SessionCarResult, SessionResult, StandingRow } from '../types';
import { racePoints, sprintPoints } from './regs';

const row = (id: string, rounds: number): StandingRow => ({ id, points: 0, wins: 0, podiums: 0, poles: 0, positions: [], perRound: Array<number | null>(rounds).fill(null), pos: 0 });
export const isClassified = (r: SessionResult, c: SessionCarResult): boolean =>
  c.status === 'finished' || (c.status === 'dnf' && c.laps >= Math.floor((r.classification[0]?.laps ?? 0) * 0.9) && c.laps > 0);

/** Reparte los puntos reglamentarios sobre la clasificación (pisa lo que traiga el motor). */
export function awardPoints(s: GameState, r: SessionResult, scheduledLaps: number): void {
  for (const c of r.classification) c.points = 0;
  if (r.kind !== 'RACE' && r.kind !== 'SPRINT') return;
  const laps = r.classification[0]?.laps ?? 0, share = scheduledLaps ? laps / scheduledLaps : 1;
  const table = r.kind === 'RACE' ? racePoints(s.regs, share, laps) : sprintPoints(s.regs, share);
  r.classification.forEach((c, i) => { if (isClassified(r, c)) c.points = table[i] ?? 0; });
}

/** Desempate oficial: más primeros puestos, más segundos, etc.; al final, clasificaciones (A2.1). */
export function compareRows(a: StandingRow, b: StandingRow, quali?: Map<string, number[]>): number {
  if (b.points !== a.points) return b.points - a.points;
  for (let i = 0; i < Math.max(a.positions.length, b.positions.length); i++) { const d = (b.positions[i] ?? 0) - (a.positions[i] ?? 0); if (d) return d; }
  const qa = quali?.get(a.id) ?? [], qb = quali?.get(b.id) ?? [];
  for (let i = 0; i < Math.max(qa.length, qb.length); i++) { const d = (qb[i] ?? 0) - (qa[i] ?? 0); if (d) return d; }
  return 0;
}

export function recomputeStandings(s: GameState): void {
  const n = s.season.rounds.length, D = new Map<string, StandingRow>(), T = new Map<string, StandingRow>(), qd = new Map<string, number[]>(), order = new Map<string, number>();
  const get = (m: Map<string, StandingRow>, id: string): StandingRow => { let r = m.get(id); if (!r) { r = row(id, n); m.set(id, r); } return r; };
  const seen = (id: string): void => { if (!order.has(id)) order.set(id, order.size); };
  for (const t of s.teamOrder) { get(T, t); seen(t); for (const d of s.teams[t]!.drivers) if (d) { get(D, d); seen(d); } }
  const sort = (m: Map<string, StandingRow>, q?: Map<string, number[]>): StandingRow[] =>
    [...m.values()].sort((a, b) => compareRows(a, b, q) || (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)).map((r, i) => { r.pos = i + 1; return r; });
  s.season.rounds.forEach((rd, i) => {
    const q = rd.results.Q; q?.classification.forEach((c, k) => { const l = qd.get(c.driverId) ?? []; l[k] = (l[k] ?? 0) + 1; qd.set(c.driverId, l); });
    const pole = q?.classification[0]; if (pole) { get(D, pole.driverId).poles++; get(T, pole.teamId).poles++; }
    for (const k of ['SPRINT', 'RACE'] as const) {
      const r = rd.results[k]; if (!r) continue;
      for (const c of r.classification) {
        const d = get(D, c.driverId), t = get(T, c.teamId); seen(c.driverId);
        d.points += c.points; t.points += c.points; d.perRound[i] = (d.perRound[i] ?? 0) + c.points; t.perRound[i] = (t.perRound[i] ?? 0) + c.points;
        if (k === 'RACE' && isClassified(r, c)) {
          for (const x of [d, t]) { while (x.positions.length < c.pos) x.positions.push(0); x.positions[c.pos - 1]!++; if (c.pos === 1) x.wins++; if (c.pos <= 3) x.podiums++; }
        }
      }
    }
    if (rd.results.RACE) for (const l of [sort(D, qd), sort(T)]) for (const x of l) (x.posRound ??= Array<number | null>(n).fill(null))[i] = x.pos;
  });
  s.season.drivers = sort(D, qd); s.season.teams = sort(T);
}

/** Puntos máximos que quedan en juego para un piloto. */
export const pointsLeft = (s: GameState): number =>
  s.season.rounds.reduce((a, r) => a + (r.status === 'future' || r.status === 'live' ? (r.results.RACE ? 0 : s.regs.points[0] ?? 25) + (r.sprint && !r.results.SPRINT ? s.regs.sprintPoints[0] ?? 8 : 0) : 0), 0);
/** ¿Ya hay campeón matemático? */
export function clinched(s: GameState, kind: 'drivers' | 'teams'): DriverId | null {
  const t = s.season[kind], a = t[0], b = t[1]; if (!a) return null;
  const left = pointsLeft(s) * (kind === 'teams' ? 1.72 : 1); // un equipo suma 1.º y 2.º: 43 de 25
  if (!b || a.points - b.points > left) return a.id;
  if (left === 0) return a.id;
  return null;
}
export const roundPodium = (r: RoundState): DriverId[] => (r.results.RACE?.classification.slice(0, 3) ?? []).map(c => c.driverId);
