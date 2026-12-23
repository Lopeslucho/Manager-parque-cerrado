/** Lectura de la situación de la partida: todo lo que el «mundo» necesita saber para no hablar de lo que no pasa. No muta nada. */
import type { DriverId, GameState, ISODate, RoundState, Team, TeamId } from '../../types';
import { avg, clamp } from '../../util/math';
import { addDays, diffDays, mondayOf, monthOf } from '../../util/dates';
import { allTeams, isShutdown, lastDoneRound, player, teamStanding, upcomingRound } from '../common';

export type WeekKind = 'race' | 'tour' | 'normal' | 'quiet' | 'shutdown';

export const doneRounds = (s: GameState): number => s.season.rounds.filter(r => r.status === 'done').length;
export const totalRounds = (s: GameState): number => s.season.rounds.filter(r => r.status !== 'cancelled').length;
export const roundsLeft = (s: GameState): number => totalRounds(s) - doneRounds(s);
/** Avance de la temporada, 0-1. */
export const seasonProgress = (s: GameState): number => { const t = totalRounds(s); return t ? doneRounds(s) / t : 0; };

/** Carrera que cae en la semana que empieza ese lunes. */
export const raceInWeek = (s: GameState, monday: ISODate): RoundState | null => {
  const end = addDays(monday, 6);
  return s.season.rounds.find(r => r.status !== 'cancelled' && r.dates[1] >= monday && r.dates[1] <= end) ?? null;
};
/** Gira = semana de carrera pegada a otra (doblete o triplete). */
export function weekKind(s: GameState, monday = mondayOf(s.date)): WeekKind {
  if (raceInWeek(s, monday)) return raceInWeek(s, addDays(monday, 7)) || raceInWeek(s, addDays(monday, -7)) ? 'tour' : 'race';
  if (isShutdown(s)) return 'shutdown';
  const up = upcomingRound(s), away = up ? diffDays(monday, up.dates[1]) : 999;
  return away > 40 ? 'quiet' : 'normal';
}

/** Posición de constructores; antes de la primera carrera, por reputación. */
export function teamPos(s: GameState, id: TeamId): number {
  if (doneRounds(s) > 0) { const r = teamStanding(s, id); if (r && r.pos > 0) return r.pos; }
  const o = allTeams(s).slice().sort((a, b) => b.reputation - a.reputation); return Math.max(1, o.findIndex(t => t.id === id) + 1);
}
export const teamPoints = (s: GameState, id: TeamId): number => teamStanding(s, id)?.points ?? 0;
/** Positivo = mejor de lo que pide el directorio. Se atenúa al principio del año. */
export function versusTarget(s: GameState, t: Team): number {
  const n = doneRounds(s); if (!n) return 0;
  return (t.board.targetPos - teamPos(s, t.id)) * clamp(n / 5, 0.25, 1);
}
/** Puntos de las últimas `n` fechas. */
export function recentPoints(s: GameState, id: TeamId, n = 3): number[] {
  const row = teamStanding(s, id); if (!row) return [];
  return row.perRound.filter((v): v is number => v !== null).slice(-n);
}
/** Forma reciente contra el promedio propio del año: >1 mejora, <1 cae. */
export function formRatio(s: GameState, id: TeamId): number {
  const row = teamStanding(s, id); if (!row) return 1;
  const all = row.perRound.filter((v): v is number => v !== null); if (all.length < 4) return 1;
  return clamp((avg(all.slice(-3)) + 1) / (avg(all) + 1), 0.2, 3);
}
/** Carreras seguidas sin puntuar. */
export function scorelessRun(s: GameState, id: TeamId): number {
  const row = teamStanding(s, id); if (!row) return 0;
  let n = 0; for (const p of row.perRound.filter((v): v is number => v !== null).reverse()) { if (p > 0) break; n++; } return n;
}
/** Crisis real: no alcanza con un mal domingo. */
export function inCrisis(s: GameState, t = player(s)): boolean {
  if (teamPos(s, t.id) <= 2 && t.board.confidence > 30) return false;
  return t.board.confidence < 32 || (doneRounds(s) >= 4 && versusTarget(s, t) <= -2) || (scorelessRun(s, t.id) >= 5 && t.board.targetPos <= 7);
}
export const flying = (s: GameState, t = player(s)): boolean => doneRounds(s) >= 3 && (versusTarget(s, t) >= 2 || teamPos(s, t.id) === 1);

/** Rival deportivo más cercano en la tabla (o en reputación si no se corrió). */
export function closestRival(s: GameState, id = s.playerTeam): Team {
  const me = doneRounds(s) ? teamPoints(s, id) : s.teams[id]!.reputation, val = (t: Team): number => (doneRounds(s) ? teamPoints(s, t.id) : t.reputation);
  return allTeams(s).filter(t => t.id !== id).sort((a, b) => Math.abs(val(a) - me) - Math.abs(val(b) - me) || (a.id < b.id ? -1 : 1))[0]!;
}
/** ¿El piloto todavía puede ser campeón? */
export function titleAlive(s: GameState, driver?: DriverId): boolean {
  const top = s.season.drivers[0]; if (!top || !doneRounds(s)) return false;
  const left = s.season.rounds.filter(r => r.status === 'future' || r.status === 'live');
  const max = left.reduce((a, r) => a + (s.regs.points[0] ?? 25) + (r.sprint ? s.regs.sprintPoints[0] ?? 8 : 0), 0);
  if (driver) { const r = s.season.drivers.find(x => x.id === driver); return !!r && top.points - r.points <= max; }
  const second = s.season.drivers[1]; return !!second && top.points - second.points <= max;
}
/** Nº de fecha dentro del año, para textos («ronda 7 de 24»). */
export const roundLabel = (s: GameState): string => { const r = lastDoneRound(s); return r ? `${r.round} de ${s.season.rounds.length}` : `0 de ${s.season.rounds.length}`; };
/** Silly season real: de mayo a octubre. */
export const sillySeason = (s: GameState): boolean => { const m = monthOf(s.date); return m >= 5 && m <= 10; };
export const daysSince = (s: GameState, d: unknown): number => (typeof d === 'string' ? diffDays(d, s.date) : 9999);
export const managerSkill = (s: GameState, k: keyof GameState['manager']['skills']): number => clamp(s.manager.skills?.[k] ?? 45, 0, 100);
export const hasPerk = (s: GameState, id: string): boolean => s.manager.perks.includes(id);
