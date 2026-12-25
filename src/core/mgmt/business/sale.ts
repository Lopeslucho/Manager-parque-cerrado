/** Venta de un equipo: rumor → negociación → firma, con cambio de rumbo. También la salida de una administración judicial. */
import type { GameState, TeamId } from '../../types';
import { addDays, diffDays } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { chance, rndInt, rndRange, weighted } from '../../util/rng';
import { dinero } from '../../util/format';
import { addLedger, addMoment, allTeams, boardEvent, logDecision, unflag } from '../common';
import { biz, type OwnerKind, type SaleState } from './state';
import { KINDS, buyerName, makeOwner, spendProfile } from './owners';
import { T, ownIncomeM, reserveM } from './flows';
import { goalText, isBoss, newBoss, setGoals } from './board';
import { addReputation } from './fans';
import { bizNews, mail } from './texts';
import { replaceBoss } from './neighbors';

/** Valuación: varias veces la facturación. Forbes 2025-26: de 1.500 M a 6.500 M, unas 6 veces la media de ingresos. */
export const valuationM = (s: GameState, team: TeamId): number => round(ownIncomeM(s, team) * (4.2 + 3 * T(s, team).reputation / 100) * (biz(s).crisis[team] ? 0.35 : 1));
export const saleOf = (s: GameState, team: TeamId): SaleState | undefined => biz(s).sales.find(x => x.team === team);
const flagSale = (s: GameState, x: SaleState): void => { s.flags[`biz.sale.${x.team}`] = x.stage; };
export function startSale(s: GameState, team: TeamId, forced = false): SaleState | null {
  const b = biz(s); if (saleOf(s, team) || b.sales.length >= 2) return null; const now = b.owners[team]!.kind, kinds = (Object.keys(KINDS) as OwnerKind[]).filter(k => k !== 'energyDrink' && k !== 'founder' && (k !== now || forced));
  const kind = weighted(s, kinds, k => ({ manufacturer: 1, fund: 3, tycoon: 2, corporate: 2, family: 0.7, energyDrink: 0, founder: 0 })[k] * (forced && k === 'manufacturer' ? 0.4 : 1)), taken = new Set([...allTeams(s).map(t => b.owners[t.id]!.name), ...b.sales.map(x => x.name)]); let name = buyerName(s, kind); for (let i = 0; i < 6 && taken.has(name); i++) name = buyerName(s, kind);
  const x: SaleState = { team, stage: 'rumor', kind, name, priceM: valuationM(s, team), next: addDays(s.date, forced ? rndInt(s, 12, 24) : rndInt(s, 30, 70)), forced }; b.sales.push(x); flagSale(s, x);
  if (!forced) { bizNews(s, 'saleRumor', team, {}, 0); if (isBoss(s, team)) mail(s, 'saleRumor', { equipo: T(s, team).name }, { kind: 'board', link: { screen: 'board' } }); } return x;
}
/** Equipo sin fondos: de los últimos tres años, los que gastó menos del 70 % del tope. Desde el segundo, el dueño busca comprador: así se sale del último puesto crónico (Minardi, Jordan, Manor), no con plata regalada. */
const drained = (s: GameState, team: TeamId): number => 0.16 * Math.max(0, (biz(s).books[team] ?? []).slice(-3).filter(k => k.limitM > 0 && k.capM < 0.7 * k.limitM).length - 1);
/**
 * La otra salida del equipo hundido, la más común desde que hay tope: entra un socio con una parte minoritaria y los dueños siguen (Otro Capital, 24 % de Alpine en 2023
 * por 200 M de dólares, con el equipo valuado en unos 900). Buena parte va al equipo: algo de entrada y el resto como aporte anual mayor. Vale igual para el jugador.
 */
export function investorSeason(s: GameState): void {
  const b = biz(s); for (const t of allTeams(s)) {
    const o = b.owners[t.id]!; if (saleOf(s, t.id) || b.crisis[t.id] || (o.partner && s.year - o.partner.year < 5)) continue;
    const poor = (b.books[t.id] ?? []).slice(-3).filter(k => k.limitM > 0 && k.capM < 0.75 * k.limitM).length, low = t.history.slice(-2).filter(h => h.pos >= s.teamOrder.length - 1).length;
    if (poor < 2 || !chance(s, 0.35 + 0.15 * low)) continue;
    const sharePct = rndInt(s, 18, 30), priceM = round((valuationM(s, t.id) * sharePct) / 100, 0), freshM = priceM * rndRange(s, 0.6, 0.85), taken = new Set(allTeams(s).flatMap(x => [b.owners[x.id]!.name, b.owners[x.id]!.partner?.name])); let name = buyerName(s, 'fund'); for (let i = 0; i < 6 && taken.has(name); i++) name = buyerName(s, 'fund');
    o.partner = { name, sharePct, year: s.year }; o.commitM += Math.round(clamp(freshM / 3, 15, 60)); o.wealth = clamp(o.wealth + 14, 5, 98); o.frugality = clamp(o.frugality - 14, 5, 98); o.ambition = clamp(o.ambition + 10, 5, 98); o.patience = clamp(o.patience - 6, 5, 98); t.aiProfile.spend = spendProfile(o);
    addLedger(s, t.id, 'owner', round(freshM * 0.25, 1), { inCap: false, noteKey: 'led.owner' }); const vars = { socio: name, parte: sharePct, monto: dinero(priceM), dueno: o.name, equipo: t.name };
    bizNews(s, 'stake', t.id, vars, 0.3); if (isBoss(s, t.id)) mail(s, 'stake', vars, { kind: 'board', link: { screen: 'board' } });
  }
}
/** Una vez al año, por equipo: dueños cansados o tentados venden. */
export function saleSeason(s: GameState): void {
  for (const t of allTeams(s)) { const o = biz(s).owners[t.id]!; if ((diffDays(o.since, s.date) < 900 && s.year > 2028) || (o.partner && s.year - o.partner.year < 3)) continue; const p = KINDS[o.kind].sellP * (1 + 0.6 * o.missedYears) * (biz(s).crisis[t.id] ? 3 : 1) * (s.year < 2028 ? 0.4 : 1) + drained(s, t.id); if (chance(s, clamp(p, 0, 0.45))) startSale(s, t.id); }
}
function drop(s: GameState, x: SaleState): void { biz(s).sales = biz(s).sales.filter(y => y !== x); unflag(s, `biz.sale.${x.team}`); }
/** Lunes: avanza cada operación. */
export function salesWeek(s: GameState): void {
  for (const x of [...biz(s).sales]) {
    if (s.date < x.next) continue; const mine = isBoss(s, x.team);
    if (x.stage === 'rumor') {
      if (!x.forced && chance(s, 0.35)) { if (mine) mail(s, 'saleOff', { comprador: x.name }, { kind: 'board' }); drop(s, x); continue; } x.stage = 'talks'; x.next = addDays(s.date, x.forced ? rndInt(s, 14, 28) : rndInt(s, 35, 75)); flagSale(s, x);
      if (mine) mail(s, 'saleTalks', { comprador: x.name }, { kind: 'board', from: x.name, fromRole: 'Comprador interesado', urgent: true, expires: x.next, defaultChoice: 'calm', link: { screen: 'board' }, choices: [
        { id: 'money', label: 'Pedir inversión', hint: 'Más aporte anual. A cambio van a exigir antes', action: 'biz:sale:money' }, { id: 'time', label: 'Pedir tiempo', hint: 'Un directorio más paciente, con menos plata', action: 'biz:sale:time' },
        { id: 'calm', label: 'Mostrar el proyecto tal como es', hint: 'Sin compromisos. Empezás con mejor confianza', action: 'biz:sale:calm' }, ...(x.forced ? [] : [{ id: 'loyal', label: 'Ponerte del lado de los dueños actuales', hint: 'Complica la venta. Si igual se concreta, arrancás mal con los nuevos', action: 'biz:sale:loyal' }])] }); continue;
    }
    const ask = String(s.flags[`biz.saleAsk.${x.team}`] ?? ''); if (!x.forced && chance(s, ask === 'loyal' ? 0.6 : 0.28)) { if (mine) mail(s, 'saleOff', { comprador: x.name }, { kind: 'board' }); drop(s, x); continue; } closeSale(s, x);
  }
}
export function answerSale(s: GameState, ask: string): string {
  if (!saleOf(s, s.playerTeam)) return 'sale.gone'; s.flags[`biz.saleAsk.${s.playerTeam}`] = ask; logDecision(s, { kind: 'other', summaryKey: 'dec.saleAsk', vars: { pedido: ask }, expected: { metric: 'biz:confidence', value: 60, lo: 45, hi: 80 }, reviewOn: addDays(s.date, 150) }); return 'sale.noted';
}
const COURSE: Record<OwnerKind, string> = {
  manufacturer: 'Es una automotriz: quieren vender autos con esto y miran el largo plazo.', fund: 'Es un fondo: van a mirar cada gasto y esperan que el equipo valga más en cinco años.', tycoon: 'Pone la plata una sola persona y quiere ganar ya.', corporate: 'Es un grupo empresario: buscan vidriera y cuentas prolijas.',
  family: 'Es una empresa familiar: poca plata y mucha paciencia.', energyDrink: 'Es una marca de bebidas: quieren espectáculo y resultados.', founder: 'Los empleados y socios locales se quedan con el equipo.',
};
export function closeSale(s: GameState, x: SaleState): void {
  const b = biz(s), t = T(s, x.team), ask = String(s.flags[`biz.saleAsk.${x.team}`] ?? ''), o = makeOwner(s, x.kind, x.name, s.date), mine = isBoss(s, x.team);
  if (ask === 'money') { o.commitM = Math.round(o.commitM * 1.25); o.patience = clamp(o.patience - 12, 5, 98); } if (ask === 'time') { o.patience = clamp(o.patience + 15, 5, 98); o.commitM = Math.round(o.commitM * 0.88); }
  b.owners[x.team] = o; t.aiProfile.spend = spendProfile(o); const c = b.crisis[x.team], debt = (c?.owedM ?? 0) + (x.forced ? t.finance.loan?.principalM ?? 0 : 0), inject = round(Math.max(0, reserveM(s, x.team) * (o.wealth / 80) - t.finance.cashM) + (x.kind === 'tycoon' || x.kind === 'manufacturer' ? 15 : 5), 1);
  addLedger(s, x.team, 'owner', inject + debt, { inCap: false, noteKey: 'led.newOwner' }); if (debt) addLedger(s, x.team, 'other_out', -debt, { inCap: false, noteKey: 'led.arrears' }); if (x.forced) delete t.finance.loan; if (c) { delete b.crisis[x.team]; }
  for (const k of [`biz.unpaid.${x.team}`, `biz.freeze.${x.team}`, `biz.admin.${x.team}`, `biz.saleAsk.${x.team}`]) unflag(s, k); t.bankruptRisk = 0; t.finance.ownerBudgetM = Math.max(t.finance.ownerBudgetM, round(o.commitM * 0.6, 1)); s.flags[`biz.owner.${x.team}`] = x.name; addReputation(s, x.team, x.forced ? -2 : 1);
  // dueños nuevos suelen traer a su gente; al jugador le dan su propia evaluación
  if (!mine && chance(s, 0.45)) replaceBoss(s, x.team); newBoss(s, x.team); setGoals(s, x.team, { fresh: true }); if (ask === 'calm') t.board.confidence = 66; if (ask === 'loyal') t.board.confidence = 48;
  bizNews(s, 'sale', x.team, { comprador: x.name, monto: dinero(x.priceM) }, 0.3); drop(s, x);
  if (mine) { addMoment(s, 8, 'mom.newOwner', { comprador: x.name }); mail(s, x.forced ? 'adminOver' : 'saleClosed', { comprador: x.name, dueno: x.name, equipo: t.name, precio: dinero(x.priceM), rumbo: COURSE[x.kind], objetivo: goalText(s, x.team) }, { kind: 'board', from: KINDS[x.kind].from, urgent: true, link: { screen: 'board' } }); boardEvent(s, x.team, rndRange(s, 0.5, 2), 'board.meeting'); }
}
