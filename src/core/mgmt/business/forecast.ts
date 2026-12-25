/** Movimientos previstos mes a mes. Alimenta el pronóstico del jugador, el presupuesto y las decisiones de la IA. */
import type { GameState, TeamId } from '../../types';
import { clamp, round, sum } from '../../util/math';
import { dayOf, monthOf } from '../../util/dates';
import { teamStanding } from '../common';
import { PRIZE_MONTHS, entryFeeM } from './config';
import { MERCH_MONTH, T, academyPayM, bonusesM, crashLeftM, depreciationM, driversM, engineSalesM, engineersM, liveRounds, logisticsNeedM, merchM, partsBuyM, partsSellM, payDriversM, planM, roundCostM, sponsorsM, staffPay, taxRate, techSpentM } from './flows';
import { ytdM } from './books';
import { prizeFor, prizeLeftM } from './prizes';

export interface MonthPlan { inM: number; outM: number; techM: number }
const ENTRY = (s: GameState, team: TeamId): number => { const r = teamStanding(s, team); return entryFeeM(s.year + 1, r?.points ?? 0, r?.pos === 1); };
/** Totales anuales que se repiten en todos los meses: se calculan una sola vez por consulta. */
interface Year { merch: number; payD: number; bills: number; sales: number; staff: number; hosp: number; other: number; tech: number; rounds: { m: number; d: number; done: boolean; costM: number }[]; bonus: number; entry: number; next: number }
function yearOf(s: GameState, team: TeamId): Year {
  const t = T(s, team), rs = liveRounds(s), need = logisticsNeedM(s, team), lg = planM(s, team, 'logistics'), sp = techSpentM(s, team), plan = planM(s, team, 'development') + planM(s, team, 'manufacture'), left = Math.max(1, 13 - monthOf(s.date));
  return {
    merch: merchM(s, team), payD: payDriversM(s, team), bills: t.pu.costM + planM(s, team, 'facilities') + partsBuyM(s, team) + planM(s, team, 'marketing') + planM(s, team, 'academy'), sales: engineSalesM(s, team) + partsSellM(s, team),
    staff: engineersM(s, team) + planM(s, team, 'salStaff') + staffPay(s, team).totalM + driversM(s, team) + academyPayM(s, team), hosp: rs.length ? planM(s, team, 'hospitality') / rs.length : 0, other: planM(s, team, 'scouting') + planM(s, team, 'politics'),
    tech: (Math.max(0, plan - sp) + crashLeftM(s, team)) / left, rounds: rs.map(r => ({ m: monthOf(r.dates[1]), d: dayOf(r.dates[1]), done: r.status !== 'future', costM: need > 0 ? lg * roundCostM(s, team, r) / need : 0 })), bonus: bonusesM(s, team) * 0.6, entry: ENTRY(s, team), next: nextPrizeM(s, team),
  };
}
const MERCH_SUM = sum(MERCH_MONTH);
/** Mes `m` de `year` desde el día `from`. `techM` es lo previsto para desarrollo, piezas y choques. */
function monthPlan(s: GameState, team: TeamId, Y: Year, year: number, m: number, from = 1): MonthPlan {
  const f = T(s, team).finance, on = (day: number): boolean => day >= from, same = year === s.year; let i = 0, o = 0;
  if (on(3)) i += f.ownerBudgetM / 12;
  if (on(5)) { i += Y.merch * MERCH_MONTH[m - 1]! / MERCH_SUM + Y.payD / 12; if (f.loan) o += Math.min(f.loan.monthlyM, f.loan.principalM * 1.01); const d = s.flags[`biz.dilution.${team}`]; if (typeof d === 'number') i += clamp(d, 0, 6); }
  if (on(10)) { o += Y.bills / 12; i += Y.sales / 12; }
  if (on(15) && [1, 4, 7, 10].includes(m)) i += sponsorsM(s, team, year) / 4;
  const pi = PRIZE_MONTHS.indexOf(m as 3);
  if (on(20) && pi >= 0) { if (same) { const now = PRIZE_MONTHS.findIndex(x => x > monthOf(s.date) || (x === monthOf(s.date) && dayOf(s.date) < 20)), n = now < 0 ? 1 : PRIZE_MONTHS.length - now; i += prizeLeftM(s, team) / n; } else i += Y.next / PRIZE_MONTHS.length; }
  if (on(25)) o += Y.staff / 12;
  for (const r of Y.rounds) if (r.m === m && r.d >= from && (!same || !r.done)) o += r.costM + Y.hosp;
  if (m === 12) { if (on(15)) o += Y.entry; if (on(10)) o += Y.bonus; } o += Y.other / 12 * (from > 15 ? 0.5 : 1);
  return { inM: i, outM: o, techM: same ? Y.tech : (planM(s, team, 'development') + planM(s, team, 'manufacture')) / 12 + 0.5 };
}
/** Premio que se cobraría el año que viene con la tabla actual. */
export function nextPrizeM(s: GameState, team: TeamId): number {
  const n = s.teamOrder.length, done = s.season.rounds.some(r => r.status === 'done'), pos = (done ? teamStanding(s, team)?.pos : undefined) ?? s.biz?.lastPos[team] ?? n; return prizeFor(s, team, pos, n, s.year + 1).totalM;
}
/** Impuesto a las ganancias de este año, si la caja cierra en `endM`: lo que creció la caja sin contar aportes, obras ni retiros, menos la amortización. */
function yearTaxM(s: GameState, team: TeamId, endM: number): number {
  const grew = endM - (s.biz!.openCash[team] ?? endM) - T(s, team).finance.ownerBudgetM - ytdM(s, team, 'facilityBuild') + Number(s.flags[`biz.interim.${team}`] ?? 0); return Math.max(0, taxRate(T(s, team)) * (grew - depreciationM(s, team)));
}
/** Doce meses hacia adelante para un equipo, con la caja al cierre de cada uno. */
export function forecastFor(s: GameState, team: TeamId, months = 12): { month: string; inM: number; outM: number; cashM: number }[] {
  const out: { month: string; inM: number; outM: number; cashM: number }[] = []; let cash = T(s, team).finance.cashM, y = s.year, m = monthOf(s.date); const Y = yearOf(s, team);
  for (let k = 0; k < months; k++) {
    const p = monthPlan(s, team, Y, y, m, k === 0 ? dayOf(s.date) + 1 : 1), o = p.outM + p.techM + (m === 12 ? yearTaxM(s, team, cash + p.inM - p.outM - p.techM) : 0); cash += p.inM - o;
    out.push({ month: `${y}-${String(m).padStart(2, '0')}`, inM: round(p.inM, 2), outM: round(o, 2), cashM: round(cash, 2) }); if (++m > 12) { m = 1; y++; }
  }
  return out;
}
/** Todo lo que cambia el resultado dentro de un mismo día. Con esto la memoria nunca devuelve algo distinto de recalcular. */
function signature(s: GameState, team: TeamId): string {
  const t = T(s, team), f = t.finance, plan = f.budgetPlan; let p = 0; for (const k in plan) p += plan[k as keyof typeof plan] ?? 0; let d = 0; for (const x of f.deals) d += x.annualM * (x.until + x.from * 0.01);
  return `${s.date}|${f.ledger.length}|${p}|${d}|${f.ownerBudgetM}|${f.loan?.monthlyM ?? 0}|${t.engineers}|${t.staff.length}|${t.drivers.join()}|${t.reserve}|${t.pu.costM}|${s.market.transferLog.length}|${s.season.current}|${s.biz?.parts.length}|${s.biz?.prizes[team]?.advancedM ?? 0}|${s.biz?.prizes[team]?.paidM ?? 0}|${t.fanbase}`;
}
const memo = new WeakMap<GameState, Map<TeamId, { sig: string; v: { inM: number; outM: number } }>>();
/** Lo que falta entrar y salir hasta el 31 de diciembre, sin desarrollo ni piezas. Técnica lo consulta muchas veces por día. */
export function restOfYear(s: GameState, team: TeamId): { inM: number; outM: number } {
  let c = memo.get(s); if (!c) memo.set(s, c = new Map()); const sig = signature(s, team), hit = c.get(team); if (hit?.sig === sig) return hit.v;
  const Y = yearOf(s, team); let i = 0, o = 0; for (let m = monthOf(s.date); m <= 12; m++) { const p = monthPlan(s, team, Y, s.year, m, m === monthOf(s.date) ? dayOf(s.date) + 1 : 1); i += p.inM; o += p.outM; }
  const v = { inM: i, outM: o }; c.set(team, { sig, v }); return v;
}
/** Punto más bajo de la caja en los próximos meses. */
export const lowPointM = (s: GameState, team: TeamId, months = 4): number => Math.min(...forecastFor(s, team, months).map(x => x.cashM));
export function prizeEstimate(s: GameState): { pos: number; amountM: number }[] { const n = s.teamOrder.length; return Array.from({ length: n }, (_, i) => ({ pos: i + 1, amountM: round(prizeFor(s, s.playerTeam, i + 1, n, s.year + 1).totalM, 1) })); }
