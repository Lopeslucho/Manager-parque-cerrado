/** Préstamos bancarios: uno vigente por equipo; pedir más refinancia. */
import type { ActionResult, GameState, TeamId } from '../../types';
import { addDays } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { dinero } from '../../util/format';
import { addLedger, fail, logDecision, ok } from '../common';
import { biz } from './state';
import { T, ownIncomeM } from './flows';
import { bizNews, mail } from './texts';

export const loanCapacityM = (s: GameState, team: TeamId): number => Math.max(0, round(ownIncomeM(s, team) * (0.18 + 0.12 * T(s, team).reputation / 100) - (T(s, team).finance.loan?.principalM ?? 0), 1));
export function loanRate(s: GameState, team: TeamId, principalM: number, years: number): number {
  const cap = Math.max(1, ownIncomeM(s, team) * 0.3), c = biz(s).crisis[team]; return round(clamp(5.2 + (100 - T(s, team).reputation) * 0.05 + 4.5 * principalM / cap + years * 0.15 + (c ? 4 : 0), 5, 18), 1);
}
export function takeLoan(s: GameState, team: TeamId, principalM: number, years: number): ActionResult {
  const f = T(s, team).finance, max = loanCapacityM(s, team); if (biz(s).crisis[team]?.stage === 'admin') return fail('En administración nadie te presta.');
  if (!Number.isFinite(principalM) || principalM < 1) return fail('El mínimo es 1 M.'); if (!Number.isInteger(years) || years < 1 || years > 6) return fail('El plazo va de 1 a 6 años.'); if (principalM > max) return fail(max < 1 ? 'Ningún banco te presta más: la deuda ya es alta para tus ingresos.' : `El banco llega hasta ${dinero(max)}.`);
  const total = principalM + (f.loan?.principalM ?? 0), rate = loanRate(s, team, total, years), i = rate / 1200, n = years * 12, monthly = round(total * i / (1 - (1 + i) ** -n), 3);
  f.loan = { principalM: total, ratePct: rate, until: addDays(s.date, Math.round(years * 365.25)), monthlyM: monthly }; addLedger(s, team, 'other_in', principalM, { inCap: false, noteKey: 'led.loanIn' });
  if (T(s, team).isPlayer && !s.manager.unemployed) {
    mail(s, 'loanOk', { monto: dinero(principalM), tasa: String(rate).replace('.', ','), cuota: dinero(monthly), hasta: f.loan.until.slice(0, 4) }, { kind: 'report', link: { screen: 'finance' } });
    logDecision(s, { kind: 'other', summaryKey: 'dec.loan', vars: { monto: dinero(principalM), anios: years }, expected: { metric: 'biz:cash', value: round(f.cashM * 0.7, 1), lo: 0, hi: round(f.cashM * 1.3, 1) }, reviewOn: addDays(s.date, 180) });
  }
  if (principalM >= 15) bizNews(s, 'loan', team, { monto: dinero(principalM) }, -0.2); return ok();
}
/** Cancelación anticipada, sin multa. */
export function repayLoan(s: GameState, team: TeamId, amountM: number): ActionResult {
  const f = T(s, team).finance, l = f.loan; if (!l) return fail('No hay préstamo vigente.'); const v = Math.min(amountM, l.principalM); if (!(v > 0) || v > f.cashM) return fail('No alcanza la caja.');
  addLedger(s, team, 'other_out', -v, { inCap: false, noteKey: 'led.loanPrincipal' }); l.principalM -= v; if (l.principalM < 0.02) delete f.loan; else l.monthlyM = round(l.monthlyM * l.principalM / (l.principalM + v), 3); return ok();
}
