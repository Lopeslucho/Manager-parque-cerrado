/** Pagos y cobros con calendario real. Cada función corre para todos los equipos por igual. */
import type { GameState, LedgerCat, TeamId } from '../../types';
import { clamp, sum } from '../../util/math';
import { monthOf } from '../../util/dates';
import { addLedger, allTeams, lastDoneRound, teamStanding } from '../common';
import { CAP_SHARE, entryFeeM } from './config';
import { biz } from './state';
import {
  MERCH_MONTH, T, academyPayM, bonusesM, depreciationM, driversM, engineSalesM, engineersM, liveRounds, loanM, logisticsNeedM, merchM, overdraftM, paidDrivers, partsBuyM, partsSellM,
  payDriversM, planM, roundCostM, staffPay, wageFactor,
} from './flows';

/** Plata que se puede usar hoy, con el descubierto que toleran los bancos. */
export const roomM = (s: GameState, team: TeamId): number => T(s, team).finance.cashM + overdraftM(s, team);
/** Suma deuda exigible (sueldos, motorista, mantenimiento). */
export function owe(s: GameState, team: TeamId, m: number): void {
  if (m <= 0.005) return; const b = biz(s);
  const c = (b.crisis[team] ??= { stage: 'arrears', since: s.date, monthsUnpaid: 0, owedM: 0, buyerTries: 0 }); if (c.stage === 'tight') c.stage = 'arrears';
  c.owedM += m;
}
/** Asienta un gasto partiendo lo que cuenta para el tope de lo que no. */
function split(s: GameState, team: TeamId, cat: LedgerCat, m: number, capShare: number, noteKey: string): void {
  if (m <= 0) return;
  if (capShare > 0) addLedger(s, team, cat, -m * capShare, { inCap: true, noteKey });
  if (capShare < 1) addLedger(s, team, cat, -m * (1 - capShare), { inCap: false, noteKey });
}

// ───────────── Día 25: sueldos ─────────────
export function payroll(s: GameState): void {
  const b = biz(s);
  for (const t of allTeams(s)) {
    const id = t.id, wf = wageFactor(t), eng = engineersM(s, id) / 12, sup = planM(s, id, 'salStaff') / 12, st = staffPay(s, id), dr = driversM(s, id) / 12, ac = academyPayM(s, id) / 12;
    const total = eng + sup + st.totalM / 12 + dr + ac, room = Math.max(0, roomM(s, id)), k = total > 0 ? clamp(room / total, 0, 1) : 1;
    // primero la fábrica, después los nombres propios: si no alcanza, cobran tarde los que más ganan
    let left = total * k; const take = (m: number): number => { const v = Math.min(m, left); left -= v; return v; };
    const pe = take(eng), ps = take(sup), pn = take(st.totalM / 12), pd = take(dr), pa = take(ac);
    split(s, id, 'salEngineers', pe, 1 / wf, 'led.salEngineers'); split(s, id, 'salStaff', ps, CAP_SHARE.support / wf, 'led.salSupport');
    const inCap = st.totalM > 0 ? st.inCapM / st.totalM : 0; split(s, id, 'salStaff', pn, inCap, 'led.salStaff');
    if (pd) addLedger(s, id, 'salDrivers', -pd, { inCap: false, noteKey: 'led.salDrivers' });
    if (pa) addLedger(s, id, 'academy', -pa, { inCap: false, noteKey: 'led.salAcademy' });
    if (k < 0.995) {
      owe(s, id, total * (1 - k)); const c = b.crisis[id]!; c.monthsUnpaid = Math.min(12, c.monthsUnpaid + (k < 0.5 ? 1 : 0.5)); s.flags[`biz.unpaid.${id}`] = Math.ceil(c.monthsUnpaid);
    }
  }
}
/** Salda lo adeudado en cuanto hay caja. */
export function clearArrears(s: GameState, team: TeamId): void {
  const b = biz(s), c = b.crisis[team]; if (!c || c.owedM <= 0) return;
  const spare = T(s, team).finance.cashM - overdraftM(s, team) * 0.5; if (spare < 0.5) return;
  const v = Math.min(spare, c.owedM); c.owedM -= v; split(s, team, 'salStaff', v, 0.6, 'led.arrears');
  if (c.owedM < 0.05) { c.owedM = 0; c.monthsUnpaid = 0; delete s.flags[`biz.unpaid.${team}`]; if (c.stage === 'arrears') delete b.crisis[team]; }
}

// ───────────── Día 10: facturas ─────────────
export function bills(s: GameState): void {
  for (const t of allTeams(s)) {
    const id = t.id, must = (cat: LedgerCat, m: number, share: number, note: string): void => {
      const p = clamp(roomM(s, id), 0, m); split(s, id, cat, p, share, note); owe(s, id, m - p); if (note === 'led.partsBuy') { const pp = (biz(s).partsPaid ??= {}); pp[id] = (pp[id] ?? 0) + p; }
    };
    // D5.1.1.n: el motor queda fuera del tope hasta el precio máximo
    must('pu', t.pu.costM / 12, 0, 'led.puInvoice');
    must('facilities', planM(s, id, 'facilities') / 12, CAP_SHARE.facilities, 'led.facilities');
    if (partsBuyM(s, id)) must('manufacture', partsBuyM(s, id) / 12, 1, 'led.partsBuy');
    const dep = depreciationM(s, id) / 12; if (dep) t.finance.capSpentM += dep; // amortización: cuenta para el tope, no mueve caja
    // lo prescindible se corta si no hay plata
    const opt = (cat: LedgerCat, m: number, note: string): void => { if (m > 0 && roomM(s, id) > m) addLedger(s, id, cat, -m, { inCap: false, noteKey: note }); };
    opt('marketing', planM(s, id, 'marketing') / 12, 'led.marketing'); opt('academy', planM(s, id, 'academy') / 12, 'led.academy');
    const sell = engineSalesM(s, id) / 12, parts = partsSellM(s, id) / 12;
    if (sell) addLedger(s, id, 'engineSales', sell, { inCap: false, noteKey: 'led.engineSales' });
    if (parts) addLedger(s, id, 'engineSales', parts, { inCap: false, noteKey: 'led.partsSale' });
  }
}
// ───────────── Día 5: tienda, préstamo. Día 3: dueño ─────────────
export function shopAndLoans(s: GameState): void {
  const w = MERCH_MONTH[monthOf(s.date) - 1]! / sum(MERCH_MONTH);
  for (const t of allTeams(s)) {
    addLedger(s, t.id, 'merch', merchM(s, t.id) * w, { inCap: false, noteKey: 'led.merch' });
    const pd = payDriversM(s, t.id) / 12; if (pd) addLedger(s, t.id, 'sponsor', pd, { inCap: false, noteKey: 'led.payDriver' });
    const dil = s.flags[`biz.dilution.${t.id}`]; if (typeof dil === 'number' && dil > 0) { const v = Math.min(dil, 6); addLedger(s, t.id, 'other_in', v, { inCap: false, noteKey: 'led.newTeamFee' }); if (dil - v < 0.01) delete s.flags[`biz.dilution.${t.id}`]; else s.flags[`biz.dilution.${t.id}`] = dil - v; }
    const l = t.finance.loan; if (!l) continue;
    const interest = l.principalM * l.ratePct / 1200, due = Math.min(l.monthlyM, l.principalM + interest);
    if (roomM(s, t.id) < due) { l.principalM += interest * 1.5; continue; } // mora: la deuda crece
    addLedger(s, t.id, 'interest', -interest, { inCap: false, noteKey: 'led.interest' }); addLedger(s, t.id, 'other_out', -(due - interest), { inCap: false, noteKey: 'led.loanPrincipal' });
    l.principalM -= due - interest; if (l.principalM < 0.02) delete t.finance.loan;
  }
}
export function ownerInstalment(s: GameState): void {
  for (const t of allTeams(s)) if (t.finance.ownerBudgetM > 0 && biz(s).crisis[t.id]?.stage !== 'admin') addLedger(s, t.id, 'owner', t.finance.ownerBudgetM / 12, { inCap: false, noteKey: 'led.owner' });
}
/** 15 de enero, abril, julio y octubre: patrocinadores, por adelantado. */
export function sponsorQuarter(s: GameState): void {
  for (const t of allTeams(s)) for (const d of t.finance.deals) if (d.from <= s.year && d.until >= s.year) addLedger(s, t.id, 'sponsor', d.annualM / 4, { inCap: false, noteKey: 'led.sponsorQuarter' });
}
/** 15 de diciembre: inscripción del año siguiente según los puntos del que termina. */
export function entryFees(s: GameState): void {
  for (const t of allTeams(s)) {
    const r = teamStanding(s, t.id), m = entryFeeM(s.year + 1, r?.points ?? 0, r?.pos === 1);
    addLedger(s, t.id, 'entryFee', -m, { inCap: false, noteKey: 'led.entryFee' });
  }
}
// ───────────── Por fecha ─────────────
export function roundCosts(s: GameState): void {
  const r = lastDoneRound(s); if (!r) return; const n = liveRounds(s).length;
  for (const t of allTeams(s)) {
    const need = logisticsNeedM(s, t.id), m = need > 0 ? planM(s, t.id, 'logistics') * roundCostM(s, t.id, r) / need : 0;
    split(s, t.id, 'logistics', m, CAP_SHARE.logistics, 'led.logistics');
    const h = planM(s, t.id, 'hospitality') / n; if (roomM(s, t.id) > h) addLedger(s, t.id, 'hospitality', -h, { inCap: false, noteKey: 'led.hospitality' });
  }
}
/** Bonos de contrato tras la carrera. */
export function raceBonuses(s: GameState): void {
  const r = lastDoneRound(s); if (!r) return;
  for (const t of allTeams(s)) {
    let m = 0;
    for (const d of paidDrivers(s, t.id)) {
      const c = d.contract!, res = r.results.RACE?.classification.find(x => x.driverId === d.id && x.teamId === t.id), sp = r.results.SPRINT?.classification.find(x => x.driverId === d.id && x.teamId === t.id);
      m += ((res?.points ?? 0) + (sp?.points ?? 0)) * (c.bonusPointM ?? 0); if (!res || res.status !== 'finished') continue;
      if (res.pos === 1) m += c.bonusWinM ?? 0; if (res.pos <= 3) m += c.bonusPodiumM ?? 0;
    }
    if (m > 0) addLedger(s, t.id, 'salDrivers', -m, { inCap: false, noteKey: 'led.driverBonus' });
  }
}
/** Bonos de fin de temporada: título de pilotos y plantel si se cumplió el objetivo (fuera del tope, D5.1.1.k). */
export function seasonBonuses(s: GameState): void {
  const champ = s.season.drivers.find(d => d.pos === 1)?.id;
  for (const t of allTeams(s)) {
    if (champ) { const c = s.drivers[champ]?.contract; if (c?.team === t.id && c.bonusTitleM) addLedger(s, t.id, 'salDrivers', -c.bonusTitleM, { inCap: false, noteKey: 'led.titleBonus' }); }
    const pos = teamStanding(s, t.id)?.pos ?? 99, hit = clamp(1 + (t.board.targetPos - pos) * 0.35, 0, 1.8), m = bonusesM(s, t.id) * 0.6 * hit;
    if (m > 0 && roomM(s, t.id) > m) addLedger(s, t.id, 'salStaff', -m, { inCap: false, noteKey: 'led.staffBonus' });
  }
}
export { loanM };
