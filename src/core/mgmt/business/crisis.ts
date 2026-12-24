/**
 * Crisis de caja: ajustada → pagos atrasados → administración judicial. En cada escalón hay salidas con costo.
 * La administración siempre termina en venta: una licencia de F1 es escasa y vale más que las deudas.
 */
import type { Choice, FacilityKey, GameState, TeamId } from '../../types';
import { addDays, diffDays, mesLargo } from '../../util/dates';
import { clamp, round, sum } from '../../util/math';
import { rndInt } from '../../util/rng';
import { dinero } from '../../util/format';
import { addLedger, addMoment, aiQuality, allTeams, boardEvent, logDecision, teamDrivers, moraleEvent, unflag } from '../common';
import { infl } from './config';
import { biz, type CrisisState } from './state';
import { T, annualCostsM, fixedCostsM, overdraftM, planM, techSpentM } from './flows';
import { forecastFor, lowPointM } from './forecast';
import { advancePrize, prizeLeftM } from './prizes';
import { loanCapacityM, takeLoan } from './loans';
import { askOwner, isBoss } from './board';
import { addReputation } from './fans';
import { sponsorSat } from './sponsors';
import { startSale, saleOf } from './sale';
import { bizNews, mail } from './texts';
import { cutEngineers } from './neighbors';

export type PlanKey = 'advance' | 'loan' | 'owner' | 'trim' | 'facility' | 'staff' | 'fp1' | 'buyer';
const FAC_ORDER: FacilityKey[] = ['hq', 'academy', 'pitTraining', 'simulator', 'factory', 'cfd', 'designOffice', 'windTunnel'];
const FAC_NAME: Record<FacilityKey, string> = { windTunnel: 'el túnel de viento', cfd: 'el centro de cálculo', simulator: 'el simulador', factory: 'parte de la fábrica', designOffice: 'la oficina de diseño', pitTraining: 'el centro de entrenamiento de boxes', academy: 'la academia', hq: 'un ala de la sede' };
/** Instalación que menos duele vender y lo que pagan: cerca de un tercio de lo que costó. */
function sellable(s: GameState, team: TeamId): { key: FacilityKey; m: number } | null { const f = T(s, team).facilities, key = FAC_ORDER.find(k => (f[k]?.level ?? 0) >= 4 && !f[k]?.upgrading); return key ? { key, m: round((2 + f[key].level * 1.5) * infl(s.year), 1) } : null; }
const layoff = (s: GameState, team: TeamId): number => Math.round(T(s, team).engineers * 0.08);
/** Déficit a cubrir: lo adeudado más el pozo previsto en cuatro meses. */
export const holeM = (s: GameState, team: TeamId): number => Math.max(0, (biz(s).crisis[team]?.owedM ?? 0) - lowPointM(s, team, 4) + overdraftM(s, team) * 0.3);

/** Primeras prácticas que se venden de una vez. */
const FP1_SOLD = 4;
export interface PlanOption { key: PlanKey; label: string; hint: string; gainM: number }
export function planOptions(s: GameState, team: TeamId): PlanOption[] {
  const out: PlanOption[] = [], t = T(s, team), hole = Math.max(4, holeM(s, team)), b = biz(s), mem = (k: PlanKey): boolean => { const v = s.flags[`biz.plan.${team}.${k}`]; return typeof v === 'string' && diffDays(v, s.date) < 150; };
  const adv = round(Math.min(hole, prizeLeftM(s, team) * 0.4), 1); if (adv >= 1.5 && !mem('advance')) out.push({ key: 'advance', gainM: adv, label: 'Adelantar premios', hint: `Entran ${dinero(adv)} hoy. Se descuentan de las cuotas que faltan, con 6 % de costo` });
  const ln = round(Math.min(hole * 1.2, loanCapacityM(s, team)), 1); if (ln >= 2) out.push({ key: 'loan', gainM: ln, label: 'Pedir un préstamo puente', hint: `Entran ${dinero(ln)}. Se devuelve en tres años, con intereses altos` });
  const tech = round((planM(s, team, 'development') + planM(s, team, 'manufacture') - techSpentM(s, team)) * 0.4, 1); if (tech >= 2 && !mem('trim')) out.push({ key: 'trim', gainM: tech, label: 'Frenar el desarrollo', hint: `Ahorra ${dinero(tech)} hasta fin de año. El auto deja de mejorar al mismo ritmo` });
  if ((b.owners[team]?.askedYear !== s.year || (b.owners[team]?.askedM ?? 0) === 0) && !mem('owner')) out.push({ key: 'owner', gainM: round(Math.min(hole, (b.owners[team]?.commitM ?? 20) * 0.3), 1), label: 'Pedirles plata a los dueños', hint: 'Pueden decir que no. Si aceptan, baja la confianza' });
  const fac = sellable(s, team); if (fac && !mem('facility')) out.push({ key: 'facility', gainM: fac.m, label: `Vender ${FAC_NAME[fac.key]}`, hint: `Entran ${dinero(fac.m)}. La instalación baja a nivel ${T(s, team).facilities[fac.key].level - 1}` });
  const n = layoff(s, team); if (t.engineers - n > 90 && !mem('staff')) out.push({ key: 'staff', gainM: round(n * 0.12 * infl(s.year), 1), label: `Reducir el plantel en ${n} personas`, hint: `Ahorra ${dinero(n * 0.12 * infl(s.year))} por año después de pagar indemnizaciones. Golpea la moral de la fábrica` });
  if (s.season.rounds.filter(r => r.status === 'future').length >= 4 && !mem('fp1')) out.push({ key: 'fp1', gainM: round(3.5 * infl(s.year), 1), label: 'Vender primeras prácticas a un piloto con respaldo', hint: `Entran ${dinero(3.5 * infl(s.year))}. A tus titulares no les gusta ceder el auto` });
  if (!saleOf(s, team)) out.push({ key: 'buyer', gainM: 0, label: 'Buscar un comprador', hint: 'Puede salvar al equipo. Los nuevos dueños fijan sus propias metas' });
  return out;
}
export function applyPlan(s: GameState, team: TeamId, key: PlanKey): string {
  const o = planOptions(s, team).find(x => x.key === key), t = T(s, team), mine = isBoss(s, team); if (!o) return 'Esa salida ya no está disponible.'; s.flags[`biz.plan.${team}.${key}`] = s.date; const c = biz(s).crisis[team]; if (c) c.lastPlan = s.date; let text = '';
  if (key === 'advance') { const a = advancePrize(s, team, o.gainM); text = `La F1 adelantó ${dinero(a)} de los premios.`; }
  else if (key === 'loan') { const r = takeLoan(s, team, o.gainM, 3); text = r.ok ? `El banco acreditó ${dinero(o.gainM)}.` : r.reason; }
  else if (key === 'owner') { const r = askOwner(s, team, Math.max(1, o.gainM)); text = r.ok ? `Los dueños pusieron ${dinero(o.gainM)}.` : r.reason; }
  else if (key === 'trim') { for (const k of ['development', 'manufacture'] as const) t.finance.budgetPlan[k] = round(Math.max(0, planM(s, team, k) - o.gainM / 2), 2); text = `El desarrollo se frena. Son ${dinero(o.gainM)} que no se gastan.`; }
  else if (key === 'facility') { const f = sellable(s, team)!; t.facilities[f.key].level -= 1; addLedger(s, team, 'other_in', f.m, { inCap: false, noteKey: 'led.assetSale' }); if (mine) s.climate.factoryMorale = clamp(s.climate.factoryMorale - 4, 0, 100); text = `Vendimos ${FAC_NAME[f.key]} por ${dinero(f.m)}.`; }
  else if (key === 'staff') { const n = layoff(s, team); addLedger(s, team, 'salEngineers', -round(n * 0.12 * infl(s.year) * 0.22, 2), { inCap: false, noteKey: 'led.severance' }); cutEngineers(s, team, n); if (mine) { s.climate.factoryMorale = clamp(s.climate.factoryMorale - 14, 0, 100); s.climate.leaks = clamp(s.climate.leaks + 8, 0, 100); } bizNews(s, 'layoffs', team, { n }, -0.6); text = `Se van ${n} personas. El ahorro empieza a verse en dos meses.`; }
  else if (key === 'fp1') { addLedger(s, team, 'sponsor', o.gainM, { inCap: false, noteKey: 'led.payDriver' }); for (const d of teamDrivers(s, t)) moraleEvent(s, d.id, -4, 'mor.lostFp1'); s.flags[`biz.fp1Sold.${team}`] = FP1_SOLD; /* las que faltan entregar: las cumple weekend.ts */ text = `Cobramos ${dinero(o.gainM)} por ${FP1_SOLD} primeras prácticas: en las próximas fechas un juvenil con respaldo ocupa uno de tus autos el viernes.`; }
  else { startSale(s, team, !!c && c.stage !== 'tight'); text = 'Ya hay asesores buscando compradores. En unas semanas vamos a saber quién se interesa.'; }
  if (mine) logDecision(s, { kind: 'other', summaryKey: `dec.plan.${key}`, vars: { monto: dinero(o.gainM) }, expected: { metric: 'biz:cash', value: round(Math.max(1, t.finance.cashM + 5), 1), lo: 0, hi: round(t.finance.cashM + 40, 1) }, reviewOn: addDays(s.date, 90), alternatives: planOptions(s, team).map(x => x.label) }); return text;
}
const choices = (s: GameState, team: TeamId): Choice[] => {
  // se ofrecen las cuatro que más tapan el pozo, y siempre alguna que no endeuda
  const all = planOptions(s, team), top = [...all].sort((a, b) => b.gainM - a.gainM).slice(0, 4), sale = all.find(x => x.key === 'buyer'), list = biz(s).crisis[team] && sale && !top.includes(sale) ? [...top.slice(0, 4), sale] : top;
  return [...list.map(x => ({ id: x.key, label: x.label, hint: x.hint, action: `biz:plan:${x.key}` })), { id: 'wait', label: 'Esperar', hint: 'No se toma ninguna medida por ahora', action: 'biz:plan:wait' }];
};
/** Lunes, para todos: detecta problemas, avisa y mueve las etapas. */
export function crisisWeek(s: GameState): void {
  const b = biz(s);
  for (const t of allTeams(s)) {
    const id = t.id, c = b.crisis[id], mine = isBoss(s, id), low = lowPointM(s, id, 3), od = overdraftM(s, id); t.bankruptRisk = round(clamp(c?.stage === 'admin' ? 1 : (c ? 0.35 + 0.15 * c.monthsUnpaid : 0) + clamp(-low / Math.max(5, annualCostsM(s, id) * 0.12), 0, 0.5), 0, 1), 2);
    if (c?.stage === 'admin') { adminWeek(s, id, c); continue; } const last = c?.lastPlan ?? (s.flags[`biz.tightOn.${id}`] as string | undefined), calm = !last || diffDays(last, s.date) >= 30;
    if (c?.stage === 'arrears') {
      if (c.monthsUnpaid >= 3 || c.owedM > annualCostsM(s, id) * 0.22) { enterAdmin(s, id, c); continue; } if (!c.lastPlan) { bizNews(s, 'trouble', id, {}, -0.7); sponsorSat(s, id, -4, undefined, 'spo.scandal'); addReputation(s, id, -1); }
      if (!calm) continue; c.lastPlan = s.date; if (mine) mail(s, 'crisis', { deuda: dinero(c.owedM) }, { kind: 'decision', urgent: true, expires: addDays(s.date, 7), defaultChoice: 'wait', choices: choices(s, id), link: { screen: 'finance' } }); else autoPlan(s, id); continue;
    }
    if (c?.stage === 'tight' && low > od * 0.5) { delete b.crisis[id]; continue; }
    if (low < -od * 0.6 && calm) {
      s.flags[`biz.tightOn.${id}`] = s.date; if (!c) b.crisis[id] = { stage: 'tight', since: s.date, monthsUnpaid: 0, owedM: 0, buyerTries: 0, lastPlan: s.date }; else c.lastPlan = s.date;
      if (mine) { const f = forecastFor(s, id, 4), bad = f.find(x => x.cashM < 0) ?? f[f.length - 1]!; mail(s, 'tight', { caja: dinero(t.finance.cashM), gasto: dinero(fixedCostsM(s, id) / 12), mes: mesLargo(Number(bad.month.slice(5))) }, { kind: 'decision', urgent: true, expires: addDays(s.date, 14), defaultChoice: 'wait', choices: choices(s, id), link: { screen: 'finance' } }); } else autoPlan(s, id);
    }
  }
}
/** La IA elige lo que menos daño hace mientras alcance; las flojas reaccionan tarde o endeudan de más. */
export function autoPlan(s: GameState, team: TeamId): void {
  let hole = holeM(s, team); const good: PlanKey[] = ['trim', 'owner', 'advance', 'loan', 'fp1', 'facility', 'staff', 'buyer'], lazy: PlanKey[] = ['loan', 'advance', 'owner', 'facility', 'fp1', 'trim', 'staff', 'buyer'], order = aiQuality(s) > 0.7 || T(s, team).isPlayer ? good : lazy;
  for (const k of order) { if (hole < 1) return; if (k === 'buyer' && !biz(s).crisis[team]?.owedM) return; if (!planOptions(s, team).some(x => x.key === k)) continue; const before = holeM(s, team); applyPlan(s, team, k); hole = Math.min(hole - 0.5, hole - (before - holeM(s, team))); }
}
function enterAdmin(s: GameState, team: TeamId, c: CrisisState): void {
  const n = rndInt(s, 2, 4), days = rndInt(s, 60, 90); c.stage = 'admin'; c.adminUntil = addDays(s.date, days); c.buyerTries = n; s.flags[`biz.freeze.${team}`] = true; s.flags[`biz.admin.${team}`] = s.date; delete biz(s).ultimatums[team]; delete biz(s).warnings[team]; delete T(s, team).board.ultimatum;
  addReputation(s, team, -8); sponsorSat(s, team, -10, undefined, 'spo.scandal'); bizNews(s, 'admin', team, {}, -0.9); if (isBoss(s, team)) { unflag(s, 'board.ultimatum'); addMoment(s, 9, 'mom.admin'); boardEvent(s, team, -10, 'board.loss'); mail(s, 'admin', { equipo: T(s, team).name, n }, { kind: 'decision', urgent: true, link: { screen: 'finance' } }); }
}
/** Con administrador: sin proyectos ni obras; los sueldos se pagan con lo que entra y el comprador llega antes del plazo. */
function adminWeek(s: GameState, team: TeamId, c: CrisisState): void {
  const f = T(s, team).finance; f.budgetPlan.development = round(techSpentM(s, team) / 2, 2); f.budgetPlan.manufacture = round(techSpentM(s, team) / 2, 2); if (!saleOf(s, team) && diffDays(s.date, c.adminUntil ?? s.date) <= 48) { const x = startSale(s, team, true); if (!x) return; }
}
export const inTrouble = (s: GameState): number => sum(Object.values(biz(s).crisis).map(() => 1));
