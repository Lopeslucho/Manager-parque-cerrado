/** Movimientos previstos mes a mes. Alimenta el pronóstico del jugador, el presupuesto y las decisiones de la IA. */
import type { GameState, TeamId } from '../../types';
import { clamp, round, sum } from '../../util/math';
import { dayOf, monthOf } from '../../util/dates';
import { teamStanding } from '../common';
import { PRIZE_MONTHS, entryFeeM } from './config';
import { MERCH_MONTH, T, academyPayM, bonusesM, crashLeftM, driversM, engineSalesM, engineersM, liveRounds, logisticsNeedM, merchM, partsBuyM, partsSellM, payDriversM, planM, roundCostM, sponsorsM, staffPay, techSpentM } from './flows';
import { prizeFor, prizeLeftM } from './prizes';

export interface MonthPlan { inM: number; outM: number; techM: number }
const ENTRY = (s: GameState, team: TeamId): number => { const r = teamStanding(s, team); return entryFeeM(s.year + 1, r?.points ?? 0, r?.pos === 1); };
/** Mes `m` de `year` desde el día `from`. `techM` es lo previsto para desarrollo, piezas y choques. */
export function monthPlan(s: GameState, team: TeamId, year: number, m: number, from = 1): MonthPlan {
  const t = T(s, team), f = t.finance, on = (day: number): boolean => day >= from, same = year === s.year; let i = 0, o = 0;
  if (on(3)) i += f.ownerBudgetM / 12;
  if (on(5)) { i += merchM(s, team) * MERCH_MONTH[m - 1]! / sum(MERCH_MONTH) + payDriversM(s, team) / 12; if (f.loan) o += Math.min(f.loan.monthlyM, f.loan.principalM * 1.01); const d = s.flags[`biz.dilution.${team}`]; if (typeof d === 'number') i += clamp(d, 0, 6); }
  if (on(10)) { o += (t.pu.costM + planM(s, team, 'facilities') + partsBuyM(s, team) + planM(s, team, 'marketing') + planM(s, team, 'academy')) / 12; i += (engineSalesM(s, team) + partsSellM(s, team)) / 12; }
  if (on(15) && [1, 4, 7, 10].includes(m)) i += sponsorsM(s, team, year) / 4;
  const pi = PRIZE_MONTHS.indexOf(m as 3);
  if (on(20) && pi >= 0) { if (same) { const now = PRIZE_MONTHS.findIndex(x => x > monthOf(s.date) || (x === monthOf(s.date) && dayOf(s.date) <= 20)), n = PRIZE_MONTHS.length - Math.max(0, now); i += prizeLeftM(s, team) / Math.max(1, n); } else i += nextPrizeM(s, team) / PRIZE_MONTHS.length; }
  if (on(25)) o += (engineersM(s, team) + planM(s, team, 'salStaff') + staffPay(s, team).totalM + driversM(s, team) + academyPayM(s, team)) / 12;
  const need = logisticsNeedM(s, team), rs = liveRounds(s); for (const r of rs) if (monthOf(r.dates[1]) === m && dayOf(r.dates[1]) >= from && (!same || r.status === 'future')) o += (need > 0 ? planM(s, team, 'logistics') * roundCostM(s, team, r) / need : 0) + planM(s, team, 'hospitality') / rs.length;
  if (m === 12) { if (on(15)) o += ENTRY(s, team); if (on(10)) o += bonusesM(s, team) * 0.6; } o += (planM(s, team, 'scouting') + planM(s, team, 'politics')) / 12 * (from > 15 ? 0.5 : 1);
  const plan = planM(s, team, 'development') + planM(s, team, 'manufacture'), monthsLeft = 13 - monthOf(s.date), tech = same ? Math.max(0, plan - techSpentM(s, team)) / Math.max(1, monthsLeft) + crashLeftM(s, team) / Math.max(1, monthsLeft) : plan / 12 + 0.5;
  return { inM: i, outM: o, techM: tech };
}
/** Premio que se cobraría el año que viene con la tabla actual. */
export function nextPrizeM(s: GameState, team: TeamId): number {
  const n = s.teamOrder.length, done = s.season.rounds.some(r => r.status === 'done'), pos = (done ? teamStanding(s, team)?.pos : undefined) ?? s.biz?.lastPos[team] ?? n; return prizeFor(s, team, pos, n, s.year + 1).totalM;
}
/** Doce meses hacia adelante para un equipo, con la caja al cierre de cada uno. */
export function forecastFor(s: GameState, team: TeamId, months = 12): { month: string; inM: number; outM: number; cashM: number }[] {
  const out: { month: string; inM: number; outM: number; cashM: number }[] = []; let cash = T(s, team).finance.cashM, y = s.year, m = monthOf(s.date);
  for (let k = 0; k < months; k++) {
    const p = monthPlan(s, team, y, m, k === 0 ? dayOf(s.date) + 1 : 1), o = p.outM + p.techM; cash += p.inM - o;
    out.push({ month: `${y}-${String(m).padStart(2, '0')}`, inM: round(p.inM, 2), outM: round(o, 2), cashM: round(cash, 2) }); if (++m > 12) { m = 1; y++; }
  }
  return out;
}
/** Lo que falta entrar y salir hasta el 31 de diciembre, sin desarrollo ni piezas. */
export function restOfYear(s: GameState, team: TeamId): { inM: number; outM: number } {
  let i = 0, o = 0; for (let m = monthOf(s.date); m <= 12; m++) { const p = monthPlan(s, team, s.year, m, m === monthOf(s.date) ? dayOf(s.date) + 1 : 1); i += p.inM; o += p.outM; } return { inM: i, outM: o };
}
/** Punto más bajo de la caja en los próximos meses. */
export const lowPointM = (s: GameState, team: TeamId, months = 4): number => Math.min(...forecastFor(s, team, months).map(x => x.cashM));
export function prizeEstimate(s: GameState): { pos: number; amountM: number }[] { const n = s.teamOrder.length; return Array.from({ length: n }, (_, i) => ({ pos: i + 1, amountM: round(prizeFor(s, s.playerTeam, i + 1, n, s.year + 1).totalM, 1) })); }
