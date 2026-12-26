/** Récords: histórico real hasta 2025 (history.json) más lo que pasa en la partida. Rankings vivos. */
import type { CareerStats, CircuitId, DriverId, GameState, RoundState, SessionResult, TeamId } from '../types';
import { CIRCUIT_BY_ID, HISTORY, type RecordKey } from '../data';
import { ageAt, diffDays } from '../util/dates';
import { addInbox, driverName, log } from './common';
import { isClassified } from './standings';

export interface RankRow { name: string; nat: string; value: number; id?: string; active: boolean; pos: number }
const norm = (x: string): string => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Ranking histórico de pilotos: los de la partida pisan su fila con la cifra actual. */
export function driverRanking(s: GameState, key: RecordKey, limit = 50): RankRow[] {
  const rows = new Map<string, Omit<RankRow, 'pos'>>(); for (const r of HISTORY.driverRecords[key] ?? []) rows.set(r.id ?? norm(r.name), { name: r.name, nat: r.nat, value: r.value, ...(r.id ? { id: r.id } : {}), active: false });
  for (const d of Object.values(s.drivers)) {
    const v = d.career[key as keyof CareerStats] ?? 0; if (!v) { rows.delete(d.id); continue; } const name = `${d.first} ${d.last}`; rows.delete(norm(name));
    rows.set(d.id, { name, nat: d.nat, value: Math.round(v * 10) / 10, id: d.id, active: d.series === 'F1' });
  }
  return [...rows.values()].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name)).slice(0, limit).map((r, i) => ({ ...r, pos: i + 1 }));
}
/** Ranking histórico de equipos: total real hasta 2025 más lo sumado en la partida. */
export function teamRanking(s: GameState, key: RecordKey, limit = 30): RankRow[] {
  const plus = new Map<TeamId, number>();
  const years = [...s.archive.map(a => ({ y: a.year, teams: a.teams, n: a.rounds.length })), ...(s.archive.some(a => a.year === s.year) ? [] : [{ y: s.year, teams: s.season.teams, n: s.season.rounds.filter(r => r.results.RACE).length }])];
  for (const a of years) for (const t of a.teams) { const v = key === 'titles' ? (s.archive.some(x => x.year === a.y) && t.pos === 1 ? 1 : 0) : key === 'starts' ? a.n : key === 'fastestLaps' ? 0 : t[key]; plus.set(t.id, (plus.get(t.id) ?? 0) + v); }
  if (key === 'fastestLaps') { const add = (d: DriverId, y: number): void => { const h = Object.values(s.teams).find(t => t.history.some(x => x.year === y && x.drivers.includes(d))); if (h) plus.set(h.id, (plus.get(h.id) ?? 0) + 1); }; for (const a of s.archive) for (const r of a.rounds) add(r.fastest, a.year); }
  const rows: Omit<RankRow, 'pos'>[] = (HISTORY.constructorRecords[key] ?? []).map(r => ({ name: r.name, nat: r.nat, value: r.value + (r.teamId ? plus.get(r.teamId) ?? 0 : 0), ...(r.teamId ? { id: r.teamId } : {}), active: !!r.teamId && s.teamOrder.includes(r.teamId) }));
  for (const [id, v] of plus) if (v && !rows.some(r => r.id === id)) rows.push({ name: s.teams[id]!.name, nat: s.teams[id]!.nat, value: v + (HISTORY.teamTotals[id]?.[key] ?? 0), id, active: true });
  return rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name)).slice(0, limit).map((r, i) => ({ ...r, pos: i + 1 }));
}
/** Ganadores del circuito: partida primero, después historia real. */
export function circuitWinners(s: GameState, id: CircuitId): { year: number; driver: string; constructor: string; pole: string }[] {
  const mine = s.archive.flatMap(a => a.rounds.filter(r => r.circuit === id).map(r => ({ year: a.year, driver: driverName(s, r.winner), constructor: teamInYear(s, r.winner, a.year), pole: driverName(s, r.pole) })));
  const now = s.season.rounds.find(r => r.circuit === id && r.results.RACE); if (now && !s.archive.some(a => a.year === s.year)) { const w = now.results.RACE!.classification[0]!; mine.push({ year: s.year, driver: driverName(s, w.driverId), constructor: s.teams[w.teamId]?.name ?? '', pole: driverName(s, now.results.Q?.classification[0]?.driverId) }); }
  return [...mine.sort((a, b) => b.year - a.year), ...(HISTORY.gpWinners[id] ?? [])];
}
const teamInYear = (s: GameState, d: DriverId, y: number): string => { const x = s.drivers[d]?.seasons.find(q => q.year === y && q.series === 'F1')?.team; return x ? s.teams[x]?.name ?? '' : ''; };

/** Récord vigente de una clave propia de la partida, con respaldo histórico. */
export function applyRecords(s: GameState, rd: RoundState, r: SessionResult): void {
  const set = (key: string, value: number, holder: string, better: (a: number, b: number) => boolean, base?: { value: number; holder: string }): boolean => {
    const cur = s.records[key] ?? (base ? { ...base, date: '' } : undefined); if (cur && !better(value, cur.value)) { s.records[key] ??= cur; return false; } s.records[key] = { value, holder, date: s.date }; return true;
  };
  const lower = (a: number, b: number): boolean => a < b, higher = (a: number, b: number): boolean => a > b, c = CIRCUIT_BY_ID[rd.circuit];
  if (r.kind === 'RACE') {
    if (r.fastest) set(`lap:${rd.circuit}`, r.fastest.time, r.fastest.driverId, lower, c?.lapRecord ? { value: c.lapRecord.time, holder: c.lapRecord.driver } : undefined);
    for (const x of r.classification) for (const p of x.pitTimes) if (p > 1.5) set('pitstop', p, x.teamId, lower, { value: 1.8, holder: 'mclaren' }); // McLaren, Catar 2023
    const w = r.classification[0]; if (w && isClassified(r, w)) {
      const d = s.drivers[w.driverId]; if (d) { const days = diffDays(d.birth, s.date), y = HISTORY.ageRecords.youngest?.win?.[0], o = HISTORY.ageRecords.oldest?.win?.[0];
        if (set('youngest:win', days, d.id, lower, y ? { value: y.days, holder: y.id ?? y.name } : undefined)) log(s, 'récord', `${d.id} ganador más joven (${ageAt(d.birth, s.date)})`);
        set('oldest:win', days, d.id, higher, o ? { value: o.days, holder: o.id ?? o.name } : undefined); }
      const from = w.gridPos; if (from > 1) set('winFrom', from, w.driverId, higher, { value: 22, holder: 'John Watson' }); // Long Beach 1983
    }
    for (const row of s.season.drivers) { set('season:wins', row.wins, row.id, higher, { value: 19, holder: 'max-verstappen' }); set('season:points', row.points, row.id, higher, { value: 575, holder: 'max-verstappen' }); }
    for (const x of r.classification.slice(0, 3)) { const d = s.drivers[x.driverId]; if (!d) continue; if (d.career.wins === 1 && x.pos === 1) milestone(s, x.teamId, `Primera victoria de ${driverName(s, d.id)}`, `Ganó el ${rd.gpName} en su carrera número ${d.career.starts}.`); }
  }
  if (r.kind === 'Q' && r.classification[0]?.time) set(`pole:${rd.circuit}`, r.classification[0].time, r.classification[0].driverId, lower);
}
function milestone(s: GameState, team: TeamId, subject: string, body: string): void { if (team === s.playerTeam) addInbox(s, { kind: 'result', from: 'Archivo histórico', fromRole: 'Fábrica', subject, body, link: { screen: 'historia' } }); }
export const recordHolder = (s: GameState, h: string): string => s.drivers[h] ? driverName(s, h) : s.teams[h]?.name ?? h;
