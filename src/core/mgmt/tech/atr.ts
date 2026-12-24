/**
 * Restricción de ensayos aerodinámicos (ATR). Base 100 %: 320 corridas de túnel y 2000 cálculos de CFD por período; seis períodos al año.
 * El coeficiente sale de la posición en constructores: 70 % para el campeón, +5 puntos por puesto. En los tres primeros períodos vale la
 * tabla del año anterior; en los tres últimos, la del cierre del tercero.
 */
import type { TeamId } from '../../types/data';
import type { GameState, ISODate } from '../../types/game';
import { addDays, diffDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { teamStanding } from '../common';
import { biz } from './finance';
import { mail } from './mails';

export const RUNS_100 = 320, CFD_100 = 2000;
const ENDS = ['03-01', '04-26', '06-30', '09-06', '10-31', '12-31'];
export const periodIndex = (d: ISODate): number => { const i = ENDS.findIndex(e => d.slice(5) <= e); return i < 0 ? 5 : i; };
export const periodEnd = (d: ISODate): ISODate => `${d.slice(0, 4)}-${ENDS[periodIndex(d)]!}`;

export const periodSpan = (year: number, i: number): { from: ISODate; to: ISODate } => ({ from: i ? addDays(`${year}-${ENDS[i - 1]!}`, 1) : `${year}-01-01`, to: `${year}-${ENDS[i]!}` });

/** Posición que define el cupo de hoy. */
export function atrPosition(s: GameState, team: TeamId): number {
  const half = s.flags[`tech:atrPos.${team}`], seed = s.flags[`tech:atrSeed.${team}`];
  if (periodIndex(s.date) >= 3 && typeof half === 'number') return half;
  const last = s.teams[team]?.history.find(h => h.year === s.year - 1)?.pos;
  if (last) return last;
  return typeof seed === 'number' ? seed : s.teamOrder.length; // equipo nuevo: como el último
}
export function atrPct(s: GameState, team: TeamId): number {
  const tb = s.regs.atrTable?.length ? s.regs.atrTable : [70, 75, 80, 85, 90, 95, 100, 105, 110, 115];
  return clamp(tb[clamp(atrPosition(s, team), 1, tb.length) - 1]! - biz.atrCut(s, team), 30, 130);
}
export function openPeriod(s: GameState, team: TeamId): void {
  const t = s.teams[team]!, pct = atrPct(s, team);
  t.atr = { pct, runsLeft: Math.round((RUNS_100 * pct) / 100), cfdLeft: Math.round((CFD_100 * pct) / 100), periodEnds: periodEnd(s.date) };
}
/** Ritmo parejo por semana para no quedarse sin cupo antes del cierre del período. */
export function atrWeekly(s: GameState, team: TeamId): { runs: number; cfd: number; weeks: number } {
  const a = s.teams[team]!.atr, weeks = Math.max(0.6, (diffDays(s.date, a.periodEnds) + 1) / 7);
  return { runs: a.runsLeft / weeks, cfd: a.cfdLeft / weeks, weeks };
}
export function atrDay(s: GameState): void {
  const prev = addDays(s.date, -1);
  if (periodIndex(prev) === periodIndex(s.date) && prev.slice(0, 4) === s.date.slice(0, 4)) return;
  // cierre del tercer período: la tabla de hoy rige la segunda mitad del año
  if (periodIndex(s.date) === 3) for (const id of s.teamOrder) s.flags[`tech:atrPos.${id}`] = teamStanding(s, id)?.pos || atrPosition(s, id);
  if (periodIndex(s.date) === 0) for (const id of s.teamOrder) delete s.flags[`tech:atrPos.${id}`];
  for (const id of s.teamOrder) {
    const before = s.teams[id]!.atr.pct; openPeriod(s, id);
    const a = s.teams[id]!.atr;
    if (id === s.playerTeam && (a.pct !== before || periodIndex(s.date) === 3)) mail.atr(s, a.pct, a.runsLeft, a.cfdLeft, atrPosition(s, id));
  }
}
