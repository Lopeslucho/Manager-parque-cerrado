/** Cuánto entra y cuánto sale por concepto. Lo usan por igual los pagos, el pronóstico, el tope y la IA: así el pronóstico coincide con la realidad. */
import type { CircuitId, Driver, GameState, LedgerCat, RoundState, Staff, Team, TeamId } from '../../types';
import { CIRCUIT_BY_ID } from '../../data';
import { clamp, sum } from '../../util/math';
import { diffDays, monthOf } from '../../util/dates';
import { ACTIVATION, CAP, CAP_SHARE, ENGINE_MARGIN, LOGISTICS, OVERDRAFT_SHARE, PARTS_MARGIN, RESERVE_SHARE, SUPPORT_WAGE, TAX, TAX_DEFAULT, engineerCostM, infl, supportPerEngineer } from './config';
import { biz } from './state';
import { equipmentM, upkeepM } from './neighbors';
import { ytdM } from './books';

export const T = (s: GameState, id: TeamId): Team => s.teams[id]!;
export const wageFactor = (t: Team): number => CAP.wageFactor[t.base.country.toLowerCase()] ?? 1;

export const taxRate = (t: Team): number => TAX[t.base.country.toLowerCase()] ?? TAX_DEFAULT;

// ───────────── Personas ─────────────
export const paidDrivers = (s: GameState, team: TeamId): Driver[] =>
  Object.values(s.drivers).filter(d => d.contract?.team === team && d.contract.from <= s.year && d.contract.until >= s.year && d.series !== 'RETIRED');
export const driversM = (s: GameState, team: TeamId): number => sum(paidDrivers(s, team).filter(d => d.contract!.role !== 'academy').map(d => Math.max(0, d.contract!.salaryM)));
export const academyPayM = (s: GameState, team: TeamId): number => sum(paidDrivers(s, team).filter(d => d.contract!.role === 'academy').map(d => Math.max(0, d.contract!.salaryM)));
export const payDriversM = (s: GameState, team: TeamId): number => sum(paidDrivers(s, team).map(d => { const v = s.flags[`biz.payDriver.${d.id}`]; return typeof v === 'number' ? v : 0; }));
export const namedStaff = (s: GameState, team: TeamId): Staff[] => T(s, team).staff.map(id => s.staff[id]).filter((p): p is Staff => !!p && p.team === team);
export const managerPayM = (s: GameState, team: TeamId): number => T(s, team).isPlayer && !s.manager.unemployed ? s.manager.salaryM : 0;
/** Sueldos con nombre y apellido: los tres más altos quedan fuera del tope (D5.1.1.d). */
export function staffPay(s: GameState, team: TeamId): { totalM: number; inCapM: number; top3M: number } {
  const a = [...namedStaff(s, team).map(p => p.contract?.salaryM ?? 0), managerPayM(s, team)].sort((x, y) => y - x), totalM = sum(a), top3M = sum(a.slice(0, 3));
  return { totalM, top3M, inCapM: totalM - top3M };
}
export const engineersM = (s: GameState, team: TeamId): number => { const t = T(s, team); return t.engineers * engineerCostM(s.year, t.reputation) * wageFactor(t); };

/** Personas que no son ingenieros: producción, control de calidad, logística, administración. */
export const supportHeads = (t: Team): number => Math.round(t.engineers * supportPerEngineer(((t.facilities.factory?.level ?? 5) + (t.facilities.hq?.level ?? 5) + (t.facilities.designOffice?.level ?? 5)) / 3));
export const headcount = (s: GameState, team: TeamId): number => T(s, team).engineers + supportHeads(T(s, team)) + namedStaff(s, team).length;

// ───────────── Patrocinio, tienda, motores ─────────────
export const activeDeals = (s: GameState, team: TeamId, year = s.year) => T(s, team).finance.deals.filter(d => d.from <= year && d.until >= year);
export const sponsorsM = (s: GameState, team: TeamId, year = s.year): number => sum(activeDeals(s, team, year).map(d => d.annualM));
/** Tienda oficial y licencias. Escala muy desigual: la más popular vende varias veces más que la media. */
export const merchM = (s: GameState, team: TeamId): number => { const t = T(s, team); return (1 + 42 * (t.fanbase / 100) ** 2.6) * infl(s.year, 0.03); };
/** Peso de cada mes en las ventas: más en temporada y en las fiestas. */
export const MERCH_MONTH = [0.5, 0.7, 1.2, 1.1, 1.2, 1.2, 1.2, 0.8, 1.1, 1.1, 1.1, 0.8] as const;
export const customersOf = (s: GameState, team: TeamId): Team[] => {
  const mine = T(s, team).pu; if (!mine.works) return [];
  return s.teamOrder.map(id => T(s, id)).filter(t => t.id !== team && t.pu.pu === mine.pu && !t.pu.works);
};
export const engineSalesM = (s: GameState, team: TeamId): number => sum(customersOf(s, team).map(t => t.pu.costM)) * ENGINE_MARGIN;
export const partsBuyM = (s: GameState, team: TeamId): number => sum(biz(s).parts.filter(p => p.buyer === team && p.until >= s.year).map(p => p.annualM));
export const partsSellM = (s: GameState, team: TeamId): number => sum(biz(s).parts.filter(p => p.seller === team && p.until >= s.year).map(p => p.annualM)) * PARTS_MARGIN;

// ───────────── Logística ─────────────
const rad = (d: number): number => d * Math.PI / 180;
export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLon - aLon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
const kmTo = (t: Team, c: CircuitId): number => { const x = CIRCUIT_BY_ID[c]; return x ? distanceKm(t.base.lat, t.base.lon, x.lat, x.lon) : 5000; };
export const liveRounds = (s: GameState): RoundState[] => s.season.rounds.filter(r => r.status !== 'cancelled');
/** Costo de referencia de una fecha: base + distancia, con rebaja si la carga sigue de gira (dos carreras en ocho días). */
export function roundCostM(s: GameState, team: TeamId, r: RoundState): number {
  const t = T(s, team), rs = liveRounds(s), i = rs.indexOf(r), prev = i > 0 ? rs[i - 1]! : null;
  const chain = prev && diffDays(prev.dates[1], r.dates[1]) <= 8 ? LOGISTICS.backToBack : 1;
  return (LOGISTICS.baseM + LOGISTICS.perThousandKm * kmTo(t, r.circuit) / 1000) * chain * (0.85 + 0.3 * t.reputation / 100) * infl(s.year);
}
export const logisticsNeedM = (s: GameState, team: TeamId): number => sum(liveRounds(s).map(r => roundCostM(s, team, r)));

// ───────────── Presupuesto por áreas ─────────────
/** Partidas que fija el jefe de equipo; el resto sale de contratos. */
export const PLAN_CATS = ['salStaff', 'development', 'manufacture', 'facilities', 'logistics', 'hospitality', 'marketing', 'academy', 'scouting', 'politics', 'facilityBuild'] as const satisfies readonly LedgerCat[];
export type PlanCat = (typeof PLAN_CATS)[number];
/** Lo que pide cada área para funcionar normal. */
export function needs(s: GameState, team: TeamId): Record<'salStaff' | 'facilities' | 'logistics' | 'hospitality' | 'marketing' | 'academy', number> {
  // un socio grande compra actos, contenido, autos de exhibición y gente propia: cuanto más se factura, más se va en cumplir
  const t = T(s, team), sp = sponsorsM(s, team), k = infl(s.year), big = ACTIVATION.share * Math.max(0, sp - ACTIVATION.fromM * k);
  return {
    salStaff: supportHeads(t) * engineerCostM(s.year, t.reputation) * SUPPORT_WAGE * wageFactor(t), facilities: upkeepM(s, team), logistics: logisticsNeedM(s, team),
    hospitality: 4 * k + 0.05 * sp + big * 0.45, marketing: 2.5 * k + 0.055 * sp + big * 0.55, academy: (0.8 + 0.25 * t.academy.length) * k,
  };
}
export const planM = (s: GameState, team: TeamId, c: PlanCat): number => {
  const v = T(s, team).finance.budgetPlan[c]; if (typeof v === 'number') return v;
  return c in NEED0 ? needs(s, team)[c as keyof ReturnType<typeof needs>] : 0;
};
const NEED0 = { salStaff: 0, facilities: 0, logistics: 0, hospitality: 0, marketing: 0, academy: 0 };
/** Fondos asignados contra necesidad: 1 = normal. */
export const funding = (s: GameState, team: TeamId, c: keyof typeof NEED0): number => { const n = needs(s, team)[c]; return n > 0 ? clamp(planM(s, team, c) / n, 0, 2) : 1; };

export const loanM = (t: Team): number => (t.finance.loan ? t.finance.loan.monthlyM * 12 : 0);
/** Gasto fijo anual sin contar desarrollo, piezas ni obras. */
export function fixedCostsM(s: GameState, team: TeamId): number {
  const t = T(s, team);
  return driversM(s, team) + academyPayM(s, team) + staffPay(s, team).totalM + engineersM(s, team) + t.pu.costM + partsBuyM(s, team) + loanM(t)
    + planM(s, team, 'salStaff') + planM(s, team, 'facilities') + planM(s, team, 'logistics') + planM(s, team, 'hospitality') + planM(s, team, 'marketing') + planM(s, team, 'academy')
    + planM(s, team, 'scouting') + planM(s, team, 'politics') + bonusesM(s, team) + 3;
}
/** Bonos previstos: pilotos según contrato y plantel (3 % de la masa salarial). */
export const bonusesM = (s: GameState, team: TeamId): number => 0.03 * (engineersM(s, team) + planM(s, team, 'salStaff')) + 0.06 * driversM(s, team);
export const annualCostsM = (s: GameState, team: TeamId): number => fixedCostsM(s, team) + planM(s, team, 'development') + planM(s, team, 'manufacture');
/** Ingresos propios previstos de un año completo, sin aporte del dueño. */
export function ownIncomeM(s: GameState, team: TeamId): number {
  return (biz(s).prizes[team]?.totalM ?? 0) + sponsorsM(s, team) + merchM(s, team) + engineSalesM(s, team) + partsSellM(s, team) + payDriversM(s, team);
}
export const reserveM = (s: GameState, team: TeamId): number => annualCostsM(s, team) * RESERVE_SHARE;
export const overdraftM = (s: GameState, team: TeamId): number => annualCostsM(s, team) * OVERDRAFT_SHARE;

// ───────────── Tope ─────────────
/** Amortización de equipamiento que cuenta para el tope. No mueve caja. */
export const depreciationM = (s: GameState, team: TeamId): number => equipmentM(s, team);
/** Meses de sueldos que faltan pagar (se paga el 25) y meses de facturas (el 10). */
export const monthsLeft = (s: GameState, payday: number): number => 12 - monthOf(s.date) + (Number(s.date.slice(8)) < payday ? 1 : 0);
/** Gasto computable ya comprometido hasta fin de año, sin desarrollo, piezas ni choques. */
export function committedCapM(s: GameState, team: TeamId): number {
  const t = T(s, team), pay = monthsLeft(s, 25) / 12, bill = monthsLeft(s, 10) / 12, wf = wageFactor(t);
  const needL = logisticsNeedM(s, team), leftL = sum(liveRounds(s).filter(r => r.status === 'future').map(r => roundCostM(s, team, r)));
  return (engineersM(s, team) / wf + planM(s, team, 'salStaff') * CAP_SHARE.support / wf + staffPay(s, team).inCapM) * pay
    + (planM(s, team, 'facilities') * CAP_SHARE.facilities + partsBuyM(s, team) + depreciationM(s, team)) * bill
    + (needL > 0 ? planM(s, team, 'logistics') * CAP_SHARE.logistics * leftL / needL : 0) + planM(s, team, 'scouting') * bill;
}
/** Gastado en desarrollo y piezas propias. Lo que se compra a otro equipo es un gasto fijo aparte: contarlo acá le sacaba 9 a 16 M de desarrollo a cada cliente. */
export const techSpentM = (s: GameState, team: TeamId): number => Math.max(0, -(ytdM(s, team, 'development') + ytdM(s, team, 'manufacture')) - (biz(s).partsPaid?.[team] ?? 0));
export const crashSpentM = (s: GameState, team: TeamId): number => -ytdM(s, team, 'crash');
/** Choques que todavía cabe esperar: un equipo rompe 4-10 M por año. */
export function crashLeftM(s: GameState, team: TeamId): number {
  const rs = liveRounds(s), left = rs.filter(r => r.status === 'future').length, done = rs.length - left, per = (done >= 4 ? (crashSpentM(s, team) + 1.2) / (done + 4) : 0.28);
  return left * clamp(per, 0.12, 0.8);
}
/** Gasto computable proyectado al 31 de diciembre. */
export function projectedCapM(s: GameState, team: TeamId): number {
  const t = T(s, team), plan = planM(s, team, 'development') + planM(s, team, 'manufacture'), spent = techSpentM(s, team);
  const yearDone = clamp((diffDays(`${s.year}-01-01`, s.date) + 1) / 365, 0.02, 1), run = spent / yearDone * (1 - yearDone);
  const techLeft = yearDone < 0.15 ? Math.max(0, plan - spent) : 0.5 * Math.max(0, plan - spent) + 0.5 * run;
  return t.finance.capSpentM + committedCapM(s, team) + techLeft + crashLeftM(s, team);
}
