/** Presupuesto anual por áreas, fondos disponibles para técnica y para sueldos, y ajustes de la IA. */
import type { ActionResult, GameState, LedgerCat, TeamId } from '../../types';
import { clamp, round } from '../../util/math';
import { addDays, monthOf } from '../../util/dates';
import { chance, rndRange } from '../../util/rng';
import { dinero } from '../../util/format';
import { addLedger, aiQuality, allTeams, fail, ok, unflag } from '../common';
import { infl } from './config';
import { biz } from './state';
import { ytdM } from './books';
import { KINDS } from './owners';
import { PLAN_CATS, T, annualCostsM, committedCapM, crashLeftM, depreciationM, fixedCostsM, funding, needs, ownIncomeM, payDriversM, planM, reserveM, sponsorsM, taxRate, techSpentM, type PlanCat } from './flows';
import { SLOTS } from './config';
import { slotFree, slotValueM } from './sponsors';
import { nextPrizeM, restOfYear } from './forecast';
import { bizNews, mail } from './texts';
import { cutEngineers } from './neighbors';

const TECH_FLOOR = 14;
const LEDGER_CATS: readonly LedgerCat[] = ['prize', 'sponsor', 'merch', 'engineSales', 'driverSales', 'other_in', 'salDrivers', 'salStaff', 'salEngineers', 'development', 'manufacture', 'crash', 'pu', 'facilities', 'logistics', 'hospitality', 'marketing', 'academy', 'scouting', 'politics', 'entryFee', 'interest', 'fines', 'other_out'];
/** Lo que cabe esperar de los lugares sin vender. */
const openSlotsM = (s: GameState, team: TeamId): number => SLOTS.reduce((a, _, i) => a + (slotFree(T(s, team), i, s.year, s.year) ? slotValueM(s, team, i) : 0), 0);
/** Se planifica por debajo del límite: un choque caro en diciembre no puede convertirse en una sanción. */
const CAP_MARGIN = 0.985;
/** Lugar para técnica bajo el tope, con ese margen de prudencia. */
export function capRoomM(s: GameState, team: TeamId): number { const f = T(s, team).finance; return f.capLimitM * CAP_MARGIN - f.capSpentM - committedCapM(s, team) - crashLeftM(s, team); }

/** Enero (o al asumir): arma el presupuesto completo. Mismo cálculo para todos; el jugador lo recibe como propuesta y lo puede cambiar. */
export function planYear(s: GameState, team: TeamId): void {
  const t = T(s, team), f = t.finance, o = biz(s).owners[team]!, k = infl(s.year), n = needs(s, team), p = f.budgetPlan = {} as Partial<Record<LedgerCat, number>>;
  for (const c of ['salStaff', 'facilities', 'logistics', 'hospitality', 'marketing', 'academy'] as const) p[c] = round(n[c], 2);
  p.scouting = round(0.8 * k, 2); p.politics = round(0.4 * k, 2); p.development = 0; p.manufacture = 0;
  const income = ownIncomeM(s, team) + 0.55 * openSlotsM(s, team), room = Math.max(TECH_FLOOR, capRoomM(s, team) + techSpentM(s, team)), spare = (f.cashM - reserveM(s, team)) * (f.cashM > reserveM(s, team) ? 0.75 : 0.5);
  const capex = clamp(4 + (t.aiProfile.spend - 0.5) * 18, 2, 16) * k, fixed = fixedCostsM(s, team) + 3, gap = fixed + room + capex - income - Math.max(0, spare);
  // el dueño cubre el hueco hasta donde se comprometió; los más ambiciosos no dejan plata sin usar
  f.ownerBudgetM = round(clamp(gap, 0, o.commitM * infl(s.year) * (0.8 + o.ambition / 350)), 1);
  let tech = income + f.ownerBudgetM + spare - fixed - Math.min(capex, Math.max(0, capex - (gap - f.ownerBudgetM)));
  if (tech < room) for (const [c, q] of [['marketing', 0.8], ['hospitality', 0.75], ['academy', 0.8], ['salStaff', 0.95]] as [PlanCat, number][]) { if (tech >= Math.min(room, 45)) break; const cut = (p[c] ?? 0) * (1 - q); p[c] = round((p[c] ?? 0) - cut, 2); tech += cut; }
  if (tech < TECH_FLOOR && !t.isPlayer) { const cut = Math.round(t.engineers * 0.06); if (cut > 5) { cutEngineers(s, team, cut); tech += cut * 0.12 * k; } }
  tech = clamp(tech, TECH_FLOOR, room); p.development = round(tech * 0.5, 2); p.manufacture = round(tech * 0.5, 2);
}
export function budgetMail(s: GameState): void {
  const id = s.playerTeam, f = T(s, id).finance, m = f.ownerBudgetM;
  mail(s, 'budget', { anio: s.year, ingresos: dinero(ownIncomeM(s, id) + m), fijos: dinero(fixedCostsM(s, id)), tecnica: dinero(planM(s, id, 'development') + planM(s, id, 'manufacture')), aporte: m >= 1 ? `De los ingresos, ${dinero(m)} los ponen los dueños` : 'Los dueños no ponen plata este año' }, { kind: 'report', link: { screen: 'finance' } });
}
export function setBudget(s: GameState, team: TeamId, plan: Partial<Record<string, number>>): ActionResult {
  const f = T(s, team).finance, next = { ...f.budgetPlan }; if (biz(s).crisis[team]?.stage === 'admin') return fail('El administrador judicial maneja el presupuesto.');
  for (const [c, v] of Object.entries(plan)) { if (!(PLAN_CATS as readonly string[]).includes(c)) return fail('Esa partida sale de contratos firmados: no se cambia desde el presupuesto.'); if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 400) return fail('Monto fuera de rango.'); next[c as LedgerCat] = round(v, 2); }
  const lo = needs(s, team); for (const c of ['salStaff', 'logistics'] as const) if ((next[c] ?? lo[c]) < lo[c] * 0.6) return fail(c === 'logistics' ? 'Con menos del 60 % de la logística prevista no llega la carga a todas las carreras.' : 'Con menos del 60 % del personal de apoyo la fábrica no abre.');
  f.budgetPlan = next; return ok();
}

// ───────────── Consultas para técnica y personas ─────────────
/** Lo que queda este año para desarrollo, piezas y choques, por tope, por caja y por plan. La IA ya descuenta del tope los choques que faltan; al jugador se le muestra entero. */
export function techBudget(s: GameState, team: TeamId): { capRoomM: number; cashRoomM: number; planM: number } {
  const t = T(s, team), y = restOfYear(s, team), cap = t.finance.capLimitM * 0.996 - t.finance.capSpentM - committedCapM(s, team) - (t.isPlayer ? 0 : 1.5 + 1.25 * crashLeftM(s, team)), cash = t.finance.cashM + y.inM - y.outM - reserveM(s, team) * 0.35;
  return { capRoomM: round(cap, 2), cashRoomM: round(cash, 2), planM: round(Math.max(0, planM(s, team, 'development') + planM(s, team, 'manufacture') - techSpentM(s, team) + crashLeftM(s, team)), 2) };
}
/** ¿Se puede gastar hoy? Caja con descubierto razonable y, en la IA, sin comerse el tope ni la reserva. */
export function canSpend(s: GameState, team: TeamId, amountM: number, inCap: boolean): boolean {
  const t = T(s, team), f = t.finance; if (s.flags[`biz.freeze.${team}`]) return false; if (biz(s).crisis[team]?.stage === 'arrears' && amountM > 0.5) return false;
  if (f.cashM - amountM < -annualCostsM(s, team) * 0.02) return false; if (t.isPlayer) return true;
  const b = techBudget(s, team); if (inCap && b.capRoomM < amountM) return false; return b.cashRoomM > amountM * (0.6 + 0.4 * aiQuality(s)) - 2;
}
/** Techo anual de sueldos que el equipo puede sostener, comprometidos incluidos. */
export function salaryBudget(s: GameState, team: TeamId): { driversM: number; staffM: number } {
  const t = T(s, team), o = biz(s).owners[team], inc = Math.max(60, (nextPrizeM(s, team) + (biz(s).prizes[team]?.totalM ?? 0)) / 2 + sponsorsM(s, team) + payDriversM(s, team)) + (o?.commitM ?? 30) * 0.5, amb = 0.8 + (o?.ambition ?? 60) / 300;
  const top = t.reputation / 100; return { driversM: round(Math.max(3 * infl(s.year), inc * (0.05 + 0.1 * top ** 2) * amb), 1), staffM: round(Math.max(4 * infl(s.year), inc * (0.045 + 0.035 * top) * amb), 1) };
}

// ───────────── Ajustes durante el año ─────────────
/** Plata que entra en el tope y en la caja y que el presupuesto técnico todavía no usa. */
export function spareTechM(s: GameState, team: TeamId): number { const b = techBudget(s, team); return round(Math.max(0, Math.min(b.capRoomM - (T(s, team).isPlayer ? crashLeftM(s, team) : 0), b.cashRoomM - crashLeftM(s, team)) - b.planM), 1); }
/** Abril, junio y agosto: a la IA la corrige adjustPlan; al jugador se lo avisa Finanzas y decide él. */
export function spareMail(s: GameState): void {
  if (s.manager.unemployed || ![4, 6, 8].includes(monthOf(s.date)) || biz(s).crisis[s.playerTeam]) return; const x = spareTechM(s, s.playerTeam); if (x < 8 * infl(s.year)) return;
  mail(s, 'spareMoney', { monto: dinero(x), prudente: dinero(x * 0.6) }, { kind: 'report', expires: addDays(s.date, 14), defaultChoice: s.settings.rookieHelp ? 'some' : 'keep', link: { screen: 'finance' }, choices: [
    { id: 'some', label: 'Sumar una parte a la técnica', hint: `${dinero(x * 0.6)} más para desarrollo y piezas`, action: 'biz:budget:some' }, { id: 'all', label: 'Poner todo en el auto', hint: 'Más mejoras, sin margen si se rompe algo o se cae un patrocinador', action: 'biz:budget:all' },
    { id: 'keep', label: 'Guardarla en caja', hint: 'Sirve para una obra o para un año malo', action: 'biz:budget:keep' }] });
}
export function answerSpare(s: GameState, act: string): string {
  const x = spareTechM(s, s.playerTeam) * (act === 'all' ? 1 : act === 'some' ? 0.6 : 0); if (x <= 0) return 'Queda en caja. El presupuesto no cambia.';
  const p = T(s, s.playerTeam).finance.budgetPlan; p.development = round((p.development ?? 0) + x * 0.55, 2); p.manufacture = round((p.manufacture ?? 0) + x * 0.45, 2); return `Listo: ${dinero(x)} más para desarrollo y piezas este año.`;
}
/** Día 1 de cada mes: la IA frena o suelta según caja y tope. */
export function adjustPlan(s: GameState, team: TeamId): void {
  const t = T(s, team), f = t.finance, m = monthOf(s.date); if (t.isPlayer && !s.manager.unemployed) return; if (m < 3) return;
  const b = techBudget(s, team), spent = techSpentM(s, team), left = Math.max(0, Math.min(b.capRoomM, b.cashRoomM)) - crashLeftM(s, team), want = spent + Math.max(0, left), plan = planM(s, team, 'development') + planM(s, team, 'manufacture');
  const noise = 1 + (1 - aiQuality(s)) * rndRange(s, -0.05, 0.12), next = clamp(plan + (want * noise - plan) * 0.6, spent, Math.max(spent, plan * 1.25)); f.budgetPlan.development = round(next * 0.5, 2); f.budgetPlan.manufacture = round(next * 0.5, 2);
  if (b.cashRoomM < 0) for (const [c, q] of [['marketing', 0.92], ['hospitality', 0.9]] as [PlanCat, number][]) f.budgetPlan[c] = round(planM(s, team, c) * q, 2);
}
/**
 * Los dueños también tienen malos años: una crisis en su propio negocio recorta el aporte en plena temporada.
 * Antecedentes: Honda, BMW y Toyota se fueron en 2008-2009; Force India quebró en 2018 por los problemas de su dueño.
 */
export function ownerShock(s: GameState): void {
  const m = monthOf(s.date); if (m < 3 || m > 9) return;
  for (const t of allTeams(s)) {
    const o = biz(s).owners[t.id]!; if (t.finance.ownerBudgetM < 8 || biz(s).crisis[t.id] || !chance(s, (0.005 + (100 - o.wealth) / 9000) * (1 + 0.35 * o.missedYears))) continue;
    const k = rndRange(s, 0.15, 0.6), was = t.finance.ownerBudgetM; t.finance.ownerBudgetM = round(was * k, 1); o.commitM = Math.round(o.commitM * rndRange(s, 0.45, 0.8)); o.wealth = clamp(o.wealth - 12, 10, 98); bizNews(s, 'ownerCut', t.id, { monto: dinero(was * (1 - k)) }, -0.5);
    if (t.isPlayer && !s.manager.unemployed) mail(s, 'ownerCut', { antes: dinero(was), ahora: dinero(was * k), mensual: dinero(was * (1 - k) / 12) }, { kind: 'board', from: KINDS[o.kind].from, urgent: true, link: { screen: 'finance' } });
  }
}
/** Día 1: recortar personal de apoyo o logística se paga en otra parte. Sin esto, bajar esas partidas sería gratis. */
export function underfunding(s: GameState): void {
  for (const t of allTeams(s)) {
    const st = 1 - funding(s, t.id, 'salStaff'), lo = 1 - funding(s, t.id, 'logistics'); if (st > 0.06) { t.engineers = Math.max(60, t.engineers - Math.round(t.engineers * st * 0.025)); if (t.isPlayer && !s.manager.unemployed) s.climate.factoryMorale = clamp(s.climate.factoryMorale - st * 14, 0, 100); }
    const tired = Math.max(0, st - 0.06) * 14 + Math.max(0, lo - 0.06) * 26; if (tired > 0) t.pit.fatigue = clamp(t.pit.fatigue + tired, 0, 100);
  }
}
/** Ganancia del año antes de impuestos: sin lo que ponen los dueños, sin obras (se amortizan) ni utilidades ya retiradas. */
export function yearResultM(s: GameState, team: TeamId): number {
  let v = Number(s.flags[`biz.interim.${team}`] ?? 0) - depreciationM(s, team);
  for (const c of LEDGER_CATS) v += ytdM(s, team, c);
  return v;
}
/** 31 de diciembre: impuesto a las ganancias. Sólo paga el que ganó plata. */
export function profitTax(s: GameState): void {
  for (const t of allTeams(s)) { const v = round(taxRate(t) * yearResultM(s, t.id), 1); if (v >= 0.1 && t.finance.cashM > v) addLedger(s, t.id, 'other_out', -v, { inCap: false, noteKey: 'led.tax' }); }
}
/**
 * Los dueños retiran parte de lo que sobra por encima de la reserva: un adelanto el 30 de junio, si el año viene holgado, y el resto el 31 de diciembre.
 * Mercedes repartió £125 M en 2024 en dos pagos, casi toda su ganancia.
 */
export function dividends(s: GameState, interim = false): void {
  for (const t of allTeams(s)) {
    const o = biz(s).owners[t.id]!, keep = reserveM(s, t.id) * 1.6 + 12; if (biz(s).crisis[t.id]) continue; const part = clamp(KINDS[o.kind].extract + 0.25, 0.45, 0.85);
    let v: number; if (interim) { const y = restOfYear(s, t.id), end = t.finance.cashM + y.inM - y.outM - Math.max(0, planM(s, t.id, 'development') + planM(s, t.id, 'manufacture') - techSpentM(s, t.id)); v = Math.min((end - keep) * 0.75 * part * 0.5, t.finance.cashM - reserveM(s, t.id) * 1.2); if (v < 8 * infl(s.year)) continue; } else { v = (t.finance.cashM - keep) * part; if (v < 4 * part) continue; }
    v = round(v, 1); addLedger(s, t.id, 'other_out', -v, { inCap: false, noteKey: 'led.dividend' }); if (interim) s.flags[`biz.interim.${t.id}`] = v; else unflag(s, `biz.interim.${t.id}`);
    if (t.isPlayer && !s.manager.unemployed) mail(s, interim ? 'dividendInterim' : 'dividend', { monto: dinero(v) }, { kind: 'board', from: KINDS[o.kind].from });
  }
}
