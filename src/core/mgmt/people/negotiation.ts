/** Mesa de negociación del jugador: rondas con paciencia, representante, ofertas rivales, filtraciones y mentiras. */
import type { ActionResult, Contract, Driver, GameState, Id, Negotiation, Staff, StaffRole } from '../../types';
import { addDays, ageAt, diffDays, monthOf } from '../../util/dates';
import { dinero } from '../../util/format';
import { clamp } from '../../util/math';
import { chance, hashSeed, normal, pick, rndInt } from '../../util/rng';
import { addInbox, allTeams, fail, flag, logDecision, moraleEvent, newId, numFlag, ok, player, requestStop, unflag } from '../common';
import { ageOf, buyoutPrice, contractIn, freeToLeave, grudgeKey, has, hasSeat, interestIn, isRaceRole, marketSalary, overall, priceIndex, roundSalary, superLicenceOk, teamOutlook, teamRank } from './model';
import { isRetiring } from './drivers';
import { addRumor, bidOn, driverBudget } from './market';
import { roleRating } from './gen';
import { makePromise } from './commitments';
import { fullName, signDriver, type DealTerms } from './seats';
import { signedFor } from './model';
import { visibleOverall } from './scouting';
import { ROLE_ES, hireStaff, staffAsk, staffBuyout, staffInterest } from './staff';

type Terms = Record<string, number | string | boolean>;
const MAX_OPEN = 4;
const num = (t: Terms | undefined, k: string, d = 0): number => { const v = t?.[k]; return typeof v === 'number' && Number.isFinite(v) ? v : d; };
const cool = (id: string): string => `people:cool:${id}`;
const say = (n: Negotiation, s: GameState, who: 'us' | 'them', textKey: string, vars?: Record<string, string | number>): void => { n.log.push({ date: s.date, who, textKey, ...(vars ? { vars } : {}) }); };
const skill = (s: GameState): number => clamp(s.manager.skills?.negotiation ?? 45, 0, 100);
const live = (n: Negotiation): boolean => n.status === 'open' || n.status === 'agreed';
export const activeNeg = (s: GameState, target: string): Negotiation | undefined => s.market.negotiations.find(n => n.target === target && live(n));

// ───────────── Lo que pide un piloto ─────────────
const DRIVER_ROLES = ['first', 'equal', 'second', 'reserve', 'academy', 'loan'] as const;
/** Salario que pediría hoy por ese lugar en el equipo del jugador. */
export function askSalary(s: GameState, d: Driver, role: string, interest: number): number {
  const k = role === 'reserve' ? 0.3 : role === 'academy' ? 0.12 : role === 'loan' ? 0.75 : 1, idx = priceIndex(s.year), race = k >= 0.75;
  const want = 1 + clamp(55 - interest, -20, 45) / 130 + (has(d, 'moneyDriven') ? 0.12 : 0) - (has(d, 'loyal') && d.contract?.team === s.playerTeam ? 0.08 : 0) + (bidOn(s, d.id) ? 0.06 : 0) - (skill(s) - 45) * 0.0016;
  return roundSalary(clamp(marketSalary(s, d) * k * want, role === 'academy' ? 0.05 : race ? 0.5 * idx : 0.2, 95 * idx));
}
function driverAsk(s: GameState, d: Driver, role: Contract['role'], forYear: number, interest: number): Terms {
  const o = overall(d), age = ageAt(d.birth, `${forYear}-07-01`), out = teamOutlook(s, s.playerTeam), salaryM = askSalary(s, d, role, interest), race = isRaceRole(role), t: Terms = { salaryM, role };
  t.years = role === 'loan' || role === 'reserve' ? 1 : role === 'academy' ? 3 : age < 24 ? 2 : age >= 37 ? 1 : o > 88 && out < 65 ? 2 : o > 86 ? 3 : 2;
  if (race) {
    if (d.wants.roleFirst && o > 84 && role !== 'loan') t.role = 'first';
    t.bonusWinM = roundSalary(clamp(salaryM * 0.025, 0.05, 1.5)); t.bonusPodiumM = roundSalary(clamp(salaryM * 0.01, 0.05, 0.5)); t.bonusPointM = salaryM < 6 ? 0.02 : 0.01; if (o > 86) t.bonusTitleM = roundSalary(salaryM * 0.15);
    if (salaryM > 10 && d.contract?.team !== s.playerTeam) t.signOnM = roundSalary(salaryM * 0.1);
    if (o > 87 && out < 80) t.exitBelowPos = clamp(teamRank(s, s.playerTeam) + 1, 3, 9);
    if (age < 24 && d.potential - o > 5 && chance(s, 0.5)) t.releaseClauseM = roundSalary(clamp(o * 0.35 + (d.potential - o) * 3, 8, 90));
  }
  if (role === 'academy') { t.promiseFp1 = true; if (d.potential > 86) t.promiseSeatYear = forYear + (d.series === 'F2' ? 2 : 3); }
  const buy = d.contract && d.contract.team !== s.playerTeam && contractIn(d, forYear) && !freeToLeave(s, d) ? buyoutPrice(s, d, forYear) : 0; if (buy) t.buyoutM = role === 'loan' ? roundSalary(buy * 0.12) : buy;
  const back = numFlag(s, `people:backing:${d.id}`); if (back && race) t.sponsorM = back; return t;
}

// ───────────── Abrir ─────────────
export function openNegotiation(s: GameState, kind: 'driver' | 'staff', target: string, forYear: number, as: string): ActionResult<Id> {
  if (s.manager.unemployed) return fail('Hoy no dirigís ningún equipo');
  if (activeNeg(s, target)) return fail('Ya tenés una negociación abierta con esa persona');
  if (s.market.negotiations.filter(live).length >= MAX_OPEN) return fail(`Ya tenés ${MAX_OPEN} negociaciones abiertas. Cerrá alguna antes`);
  const c = s.flags[cool(target)]; if (typeof c === 'string' && c > s.date) return fail('La última charla terminó mal. Dale unas semanas antes de volver a llamar');
  if (forYear !== s.year && forYear !== s.year + 1) return fail('Sólo se negocia para este año o el próximo');
  return kind === 'driver' ? openDriver(s, target, forYear, as) : openStaff(s, target, as as StaffRole);
}
function openDriver(s: GameState, id: string, forYear: number, as: string): ActionResult<Id> {
  const d = s.drivers[id], t = player(s); if (!d) return fail('No encuentro a ese piloto'); if (!(DRIVER_ROLES as readonly string[]).includes(as)) return fail('Ese lugar no existe en el equipo');
  const role = as as Contract['role'], race = isRaceRole(role), mine = d.contract?.team === t.id;
  if (d.series === 'RETIRED' && (ageOf(s, d) > 43 || overall(d) < 78)) return fail(`${d.last} está retirado y no piensa volver`); if (isRetiring(s, id)) return fail(`${d.last} ya anunció su retiro`);
  if (d.nextContract) return fail(d.nextContract.team === t.id ? `${d.last} ya firmó con vos para ${d.nextContract.from}` : `${d.last} ya firmó con ${s.teams[d.nextContract.team]!.name} para ${d.nextContract.from}`);
  if (mine && forYear === s.year) return fail('Ya tiene contrato este año. Negociá a partir de la próxima temporada');
  if (race) { const sl = superLicenceOk(d, forYear, forYear === s.year ? s.date : undefined); if (!sl.ok && !(forYear > s.year && (d.series === 'F2' || d.series === 'F3'))) return fail(`${d.last} no puede tener superlicencia. ${sl.reason}`); }
  if (race && signedFor(s, t.id, forYear).filter(x => x.id !== id).length >= 2) return fail(`Ya tenés dos titulares para ${forYear}. Rescindí con uno antes de negociar la butaca`);
  if (forYear === s.year && !mine && hasSeat(s, id)) return fail(`${d.last} está corriendo la temporada con ${s.teams[d.contract?.team ?? t.id]!.name}. Negociá para ${s.year + 1}`);
  if (role === 'loan' && (!d.contract || mine || hasSeat(s, id))) return fail('Sólo se puede pedir a préstamo a un reserva o juvenil de otro equipo');
  if (role === 'academy' && (ageOf(s, d) > 22 || d.career.starts > 0)) return fail('La academia es para pilotos de hasta 22 años que no corrieron en F1');
  const it = interestIn(s, d, t, { role }); if (it.value < (mine ? 12 : 26)) { flag(s, cool(id), addDays(s.date, 30)); return fail(`El representante de ${d.last} te agradeció el llamado, pero hoy no le interesa sentarse a hablar`); }
  const bid = bidOn(s, id), n: Negotiation = {
    id: newId(s, 'g'), kind: 'driver', target: id, team: t.id, startedOn: s.date, round: 0, mood: clamp(35 + it.value * 0.45 + d.relTeam * 0.08, 10, 95), status: 'open', log: [], ask: driverAsk(s, d, role, forYear, it.value),
    patience: clamp(52 + it.value * 0.35 + (skill(s) - 45) * 0.25 + (has(d, 'hothead') ? -10 : 0) + normal(s, 0, 6), 30, 100),
    rivals: bid ? [bid.team] : allTeams(s).filter(x => !x.isPlayer && race && overall(d) > 80 && signedFor(s, x.id, forYear).length < 2 && marketSalary(s, d) < driverBudget(s, x.id) && interestIn(s, d, x).value > it.value).slice(0, 2).map(x => x.id),
  };
  n.ask.forYear = forYear; say(n, s, 'them', mine ? 'neg.openRenew' : it.value > 60 ? 'neg.openKeen' : it.value > 42 ? 'neg.openNeutral' : 'neg.openCold', { monto: dinero(num(n.ask, 'salaryM')), anios: num(n.ask, 'years') });
  if (!mine && race && chance(s, 0.3)) leak(s, d, forYear); s.market.negotiations.push(n); return ok(n.id);
}
function openStaff(s: GameState, id: string, role: StaffRole): ActionResult<Id> {
  const p = s.staff[id], t = player(s); if (!p) return fail('No encuentro a esa persona'); if (p.next) return fail(`${p.name} ya firmó con ${s.teams[p.next.team]!.name}`);
  const it = staffInterest(s, p, t.id); if (it < 25) { flag(s, cool(id), addDays(s.date, 45)); return fail(`${p.name} no quiere dejar lo que tiene hoy`); }
  const as = role || p.role, ask: Terms = { salaryM: staffAsk(s, p, t.id, it), years: rndInt(s, 2, 4), role: as }, buy = p.team && p.team !== t.id ? staffBuyout(s, p) : 0; if (buy) ask.buyoutM = buy;
  if (p.team && p.team !== t.id && it < 55) ask.signOnM = Math.round(num(ask, 'salaryM') * 25) / 100;
  const n: Negotiation = { id: newId(s, 'g'), kind: 'staff', target: id, team: t.id, startedOn: s.date, round: 0, mood: clamp(35 + it * 0.45, 10, 95), status: 'open', log: [], ask, patience: clamp(55 + it * 0.35 + (skill(s) - 45) * 0.25, 30, 100), rivals: [] };
  say(n, s, 'them', p.team === t.id ? 'neg.staffRenew' : 'neg.staffOpen', { monto: dinero(num(ask, 'salaryM')), rol: ROLE_ES[as] }); s.market.negotiations.push(n); return ok(n.id);
}
/** Alguien habla con la prensa: el que hoy ocupa la butaca se entera. */
function leak(s: GameState, d: Driver, forYear: number): void {
  const t = player(s); addRumor(s, 'rum.talks', { piloto: fullName(d), equipo: t.name }, 1, [d.id, t.id]);
  for (const id of t.drivers) if (id && id !== d.id && !contractIn(s.drivers[id]!, forYear)) moraleEvent(s, id, -5, 'mor.rumorReplace', { piloto: d.last });
}

// ───────────── Ofertar ─────────────
const LIMITS: Record<string, [number, number]> = { salaryM: [0, 150], years: [1, 5], bonusWinM: [0, 5], bonusPodiumM: [0, 3], bonusPointM: [0, 0.5], bonusTitleM: [0, 40], signOnM: [0, 60], releaseClauseM: [0, 400], exitBelowPos: [0, 11], buyoutM: [0, 400], promiseSeatYear: [0, 2200], promiseTopCarYear: [0, 2200] };
const INTS = new Set(['years', 'exitBelowPos', 'promiseSeatYear', 'promiseTopCarYear']), FLAGS = new Set(['role', 'optionYear', 'promiseFp1', 'promiseEqualParts', 'promiseFirst']);
function clean(raw: Terms, ask: Terms): Terms {
  const o: Terms = {}; for (const k in raw) { const v = raw[k]!, l = LIMITS[k]; if (FLAGS.has(k)) o[k] = v; else if (l) { const n = Number(v); if (Number.isFinite(n)) o[k] = INTS.has(k) ? Math.round(clamp(n, l[0], l[1])) : Math.round(clamp(n, l[0], l[1]) * 1000) / 1000; } }
  o.role = o.role ?? ask.role!; o.years = num(o, 'years', num(ask, 'years', 1)); return o;
}
const lowBuyout = (n: Negotiation, t: Terms): boolean => num(n.ask, 'buyoutM') > 0 && num(t, 'buyoutM') < num(n.ask, 'buyoutM') * 0.92;
export function offer(s: GameState, negId: Id, raw: Terms): ActionResult<Negotiation> {
  const n = s.market.negotiations.find(x => x.id === negId); if (!n) return fail('Esa negociación ya no existe'); if (n.status !== 'open') return fail(n.status === 'agreed' ? 'Ya hay acuerdo: falta firmar' : 'Esa negociación está cerrada');
  if (n.replyOn) { const k = Math.max(1, diffDays(s.date, n.replyOn)); return fail(`Están estudiando tu última oferta. Contestan en ${k === 1 ? 'un día' : `${k} días`}`); }
  const t = clean(raw, n.ask); if (!('salaryM' in t)) return fail('Falta el salario'); const need = num(t, 'signOnM') + num(t, 'buyoutM'); if (need > Math.max(0, player(s).finance.cashM)) return fail(`La prima y la compra suman ${dinero(need)} y no hay caja para eso`);
  n.lastOffer = t; n.round++; n.replyOn = addDays(s.date, n.kind === 'staff' ? rndInt(s, 1, 2) : bidOn(s, n.target) ? 1 : rndInt(s, 1, 3)); say(n, s, 'us', 'neg.weOffer', { monto: dinero(num(t, 'salaryM')), anios: num(t, 'years') }); return ok(n, 'neg.sent');
}
/** Valor anual equivalente de una oferta, en M USD: los bonos valen según lo que ese auto permite ganar. */
function worth(t: Terms, d: Driver | undefined, rank: number): number {
  const years = Math.max(1, num(t, 'years', 1)), front = clamp((6 - rank) / 5, 0, 1), o = d ? clamp((overall(d) - 80) / 14, 0, 1) : 0;
  return num(t, 'salaryM') + num(t, 'signOnM') / years + num(t, 'bonusWinM') * 5 * front * o + num(t, 'bonusPodiumM') * 9 * front + num(t, 'bonusPointM') * clamp(260 - rank * 26, 5, 240) * 0.5 + num(t, 'bonusTitleM') * 0.18 * front * o;
}
const RANKS: Record<string, number> = { first: 3, equal: 2, loan: 2, second: 1 };
/** Relación entre lo ofrecido y lo pedido, con el peso de cada cláusula. 1 = exactamente lo que pide. */
export function judge(s: GameState, n: Negotiation, t: Terms): number {
  const d = n.kind === 'driver' ? s.drivers[n.target] : undefined, rank = teamRank(s, n.team), a = n.ask; let r = worth(t, d, rank) / Math.max(0.05, worth(a, d, rank));
  r = r > 1 ? 1 + (r - 1) * (d ? 0.5 + d.wants.money * 0.6 : 0.8) : 1 - (1 - r) * (d ? 0.7 + d.wants.money * 0.6 : 1); r -= Math.abs(num(t, 'years', 1) - num(a, 'years', 1)) * 0.035;
  const ra = RANKS[String(a.role)] ?? 0, rt = RANKS[String(t.role)] ?? 0; if (n.kind === 'driver') { if (rt < ra) r -= (ra - rt) * (d?.wants.roleFirst ? 0.14 : 0.08); else if (rt > ra) r += 0.05; }
  const word = 1 - numFlag(s, 'people:wordBroken') / 45; // cuánto vale tu palabra en el paddock
  if (a.exitBelowPos) r += !t.exitBelowPos ? -0.07 : clamp(num(a, 'exitBelowPos') - num(t, 'exitBelowPos'), -4, 4) * 0.012; else if (t.exitBelowPos) r += 0.03;
  if (a.releaseClauseM && !t.releaseClauseM) r -= 0.05; if (t.optionYear) r -= 0.03;
  if (a.promiseSeatYear) r += num(t, 'promiseSeatYear') ? 0.02 * word - Math.max(0, num(t, 'promiseSeatYear') - num(a, 'promiseSeatYear')) * 0.03 : -0.14; else if (num(t, 'promiseSeatYear')) r += 0.06 * word;
  if (a.promiseFp1 && !t.promiseFp1) r -= 0.06; if (t.promiseEqualParts) r += 0.035 * word; if (t.promiseFirst && d?.wants.roleFirst) r += 0.06 * word; if (num(t, 'promiseTopCarYear')) r += 0.05 * word * (d ? d.wants.winning : 1);
  return lowBuyout(n, t) ? Math.min(r, 0.9) : r;
}
/** Desde qué relación oferta/pedido dicen que sí: baja con buen clima y cuando el piloto no tiene otra butaca. */
const acceptBar = (s: GameState, n: Negotiation, noSeat: boolean, late: boolean): number => 0.975 - (n.mood - 50) / 520 - (noSeat ? 0.07 : 0) - (noSeat && late ? 0.08 : 0) - (skill(s) - 45) / 1400 + (n.rivals.length ? 0.02 : 0);
export interface OfferReading { band: 'insult' | 'far' | 'close' | 'likely'; sure: number; missing: { key: string; weight: number }[] }
/** Lectura previa de una oferta: cómo caería y qué es lo que más falta. Se equivoca más cuanto menos negocia el jefe, y el error no cambia por volver a mirar. */
export function offerReading(s: GameState, negId: Id, raw: Terms): OfferReading {
  const n = s.market.negotiations.find(x => x.id === negId); if (!n) return { band: 'far', sure: 0, missing: [] }; const t = clean(raw, n.ask), d = n.kind === 'driver' ? s.drivers[n.target] : undefined, noSeat = d ? !hasSeat(s, d.id) && !d.contract : false, r = judge(s, n, t);
  const sure = Math.round(clamp(0.3 + skill(s) * 0.0062 + Math.min(n.round, 4) * 0.05, 0.3, 0.97) * 100) / 100, err = (((hashSeed(s.seed, n.id, n.round) >>> 0) % 2001) / 1000 - 1) * (1 - sure) * 0.2, x = r + err - acceptBar(s, n, noSeat, monthOf(s.date) >= 10);
  const missing = Object.keys(n.ask).filter(k => k !== 'forYear' && k !== 'sponsorM').map(k => ({ key: k, weight: Math.round((judge(s, n, { ...t, [k]: n.ask[k]! }) - r) * 1000) / 1000 })).filter(m => m.weight > 0.008 + (1 - sure) * 0.03).sort((a, b) => b.weight - a.weight); if (lowBuyout(n, t) && !missing.some(m => m.key === 'buyoutM')) missing.unshift({ key: 'buyoutM', weight: 0.1 });
  return { band: r + err < 0.55 ? 'insult' : lowBuyout(n, t) || x < -0.1 ? 'far' : x < 0 ? 'close' : 'likely', sure, missing: missing.slice(0, 5) };
}
function reply(s: GameState, n: Negotiation): void {
  delete n.replyOn; const t = n.lastOffer; if (!t) return; const d = n.kind === 'driver' ? s.drivers[n.target] : undefined, r = judge(s, n, t), noSeat = d ? !hasSeat(s, d.id) && !d.contract : false, late = monthOf(s.date) >= 10, low = lowBuyout(n, t); requestStop(s, 'negotiation', n.id);
  const bar = acceptBar(s, n, noSeat, late);
  if (r >= bar && !low) { n.status = 'agreed'; n.mood = clamp(n.mood + 8, 0, 100); flag(s, `people:agr:${n.id}`, addDays(s.date, 7)); say(n, s, 'them', r > 1.12 ? 'neg.agreeFast' : 'neg.agree', { monto: dinero(num(t, 'salaryM')) }); return; }
  if (low) say(n, s, 'them', 'neg.buyoutLow', { monto: dinero(num(n.ask, 'buyoutM')) });
  const cut = r < 0.55 ? 38 : r < 0.72 ? 24 : r < 0.85 ? 15 : 9; n.patience = clamp(n.patience - cut - Math.max(0, n.round - 3) * 4 + (skill(s) - 45) * 0.08, 0, 100); n.mood = clamp(n.mood + (r - 0.88) * 55, 0, 100); if (r < 0.55) say(n, s, 'them', 'neg.insult');
  if (n.patience <= 0) { n.status = 'broken'; flag(s, cool(n.target), addDays(s.date, 45)); say(n, s, 'them', 'neg.walkAway'); if (d?.contract?.team === s.playerTeam) { moraleEvent(s, d.id, -8, 'mor.contractRejected'); d.relTeam = clamp(d.relTeam - 10, -100, 100); } return; }
  // contraoferta: ceden más cuanto mejor es el clima y más cerca están
  const give = clamp(0.18 + (n.mood - 40) / 200 + (r > 0.85 ? 0.14 : 0) + (noSeat ? 0.15 : 0), 0.08, 0.6);
  for (const k of ['salaryM', 'signOnM', 'bonusWinM', 'bonusPodiumM', 'bonusTitleM', 'releaseClauseM'] as const) if (k in n.ask) { const a = num(n.ask, k), o = num(t, k); if (o < a) n.ask[k] = roundSalary(a - (a - o) * give); }
  if (num(t, 'years') !== num(n.ask, 'years') && chance(s, 0.45)) n.ask.years = num(t, 'years'); if (n.ask.exitBelowPos && !t.exitBelowPos && r > 0.9 && chance(s, 0.3)) delete n.ask.exitBelowPos;
  if (n.ask.role === 'first' && t.role !== 'first' && r > 0.85 && chance(s, 0.35) && !(d && has(d, 'egoist'))) n.ask.role = 'equal';
  say(n, s, 'them', n.patience < 25 ? 'neg.lastWord' : 'neg.counter', { monto: dinero(num(n.ask, 'salaryM')), anios: num(n.ask, 'years') });
  // ofertas rivales: a veces son humo del representante
  if (d && isRaceRole(String(n.ask.role) as Contract['role']) && !n.rivals.length && overall(d) > 78 && chance(s, 0.22)) { const x = pick(s, allTeams(s).filter(q => !q.isPlayer)); n.rivals.push(x.id); flag(s, `people:bluff:${n.id}`, true); say(n, s, 'them', 'neg.claimRival', { equipo: x.name }); }
  else if (s.flags[`people:bluff:${n.id}`] && chance(s, 0.25)) { n.rivals = []; unflag(s, `people:bluff:${n.id}`); say(n, s, 'them', 'neg.bluffFades'); }
  if (d && d.contract?.team !== s.playerTeam && chance(s, 0.14)) leak(s, d, num(n.ask, 'forYear', s.year + 1));
}

// ───────────── Cerrar ─────────────
export function closeNegotiation(s: GameState, negId: Id, accept: boolean): ActionResult {
  const n = s.market.negotiations.find(x => x.id === negId); if (!n) return fail('Esa negociación ya no existe'); if (!live(n)) return fail('Esa negociación ya está cerrada');
  const d = n.kind === 'driver' ? s.drivers[n.target] : undefined, p: Staff | undefined = n.kind === 'staff' ? s.staff[n.target] : undefined;
  if (!accept) {
    if (n.status === 'agreed') { if (d) { flag(s, grudgeKey(d.id, n.team), numFlag(s, grudgeKey(d.id, n.team)) + 12); if (d.contract?.team === n.team) moraleEvent(s, d.id, -10, 'mor.contractRejected'); } flag(s, 'people:wordBroken', Math.min(40, numFlag(s, 'people:wordBroken') + 4)); }
    else if (d?.contract?.team === n.team && n.round > 0) moraleEvent(s, d.id, -4, 'mor.contractStalled');
    n.status = 'broken'; delete n.replyOn; flag(s, cool(n.target), addDays(s.date, 30)); say(n, s, 'us', 'neg.weLeave'); return ok();
  }
  if (n.replyOn) return fail('Esperá la respuesta a tu última oferta');
  const t = n.status === 'agreed' && n.lastOffer ? n.lastOffer : { ...n.ask }, tm = player(s), upfront = num(t, 'signOnM') + num(t, 'buyoutM'); if (upfront > Math.max(0, tm.finance.cashM)) return fail(`Para firmar hacen falta ${dinero(upfront)} ahora y no hay caja`);
  if (n.kind === 'staff') {
    if (!p) return fail('Esa persona ya no está disponible'); if (p.next) return fail(`${p.name} ya arregló en otro lado`); const role = String(t.role ?? p.role) as StaffRole, val = Math.round(roleRating(p, role));
    hireStaff(s, p, tm.id, { salaryM: num(t, 'salaryM'), years: num(t, 'years', 2), role, signOnM: num(t, 'signOnM'), buyoutM: num(t, 'buyoutM') });
    logDecision(s, { kind: 'signing', summaryKey: 'dec.staffSigning', vars: { staff: p.name, rol: ROLE_ES[role], monto: dinero(num(t, 'salaryM')) }, expected: { metric: `people:staff:${p.id}`, value: val }, reviewOn: addDays(s.date, 365) });
  } else {
    const forYear = num(n.ask, 'forYear', s.year + 1), role = String(t.role ?? 'equal') as Contract['role']; if (!d) return fail('No encuentro a ese piloto'); if (d.nextContract) return fail(`${d.last} ya firmó en otro lado`);
    if (isRaceRole(role) && signedFor(s, tm.id, forYear).filter(x => x.id !== d.id).length >= 2) return fail(`Ya tenés dos titulares para ${forYear}`);
    const see = visibleOverall(s, d), others = s.market.negotiations.filter(x => x !== n && x.kind === 'driver' && live(x)).map(x => s.drivers[x.target]).filter((x): x is Driver => !!x).map(fullName);
    const terms: DealTerms = { salaryM: num(t, 'salaryM'), years: num(t, 'years', 1), role, forYear, bonusWinM: num(t, 'bonusWinM'), bonusPodiumM: num(t, 'bonusPodiumM'), bonusPointM: num(t, 'bonusPointM'), bonusTitleM: num(t, 'bonusTitleM'), releaseClauseM: num(t, 'releaseClauseM'), exitBelowPos: num(t, 'exitBelowPos'), optionYear: t.optionYear === true, signOnM: num(t, 'signOnM'), buyoutM: num(t, 'buyoutM'), sponsorM: num(n.ask, 'sponsorM') };
    if (role === 'loan' && d.contract) { terms.loanFrom = d.contract.team; flag(s, `people:loanUntil:${d.id}`, Math.max(d.contract.until, forYear + 1)); }
    signDriver(s, tm.id, d.id, terms); unflag(s, `people:bid:${d.id}`); d.scouted = Math.max(d.scouted, 0.6);
    if (num(t, 'promiseSeatYear')) makePromise(s, d.id, 'seat', num(t, 'promiseSeatYear')); if (t.promiseFp1) makePromise(s, d.id, 'fp1', forYear); if (t.promiseEqualParts) makePromise(s, d.id, 'equalParts', forYear); if (t.promiseFirst || role === 'first') makePromise(s, d.id, 'firstDriver', forYear + terms.years - 1); if (num(t, 'promiseTopCarYear')) makePromise(s, d.id, 'topCar', num(t, 'promiseTopCarYear'));
    logDecision(s, { kind: 'signing', summaryKey: 'dec.signing', vars: { piloto: fullName(d), monto: dinero(terms.salaryM), anios: terms.years }, alternatives: others, expected: { metric: `people:driver:${d.id}`, value: Math.round((see[0] + see[1]) / 2), lo: see[0], hi: see[1] }, reviewOn: addDays(`${forYear}-01-01`, 200) });
  }
  s.market.negotiations = s.market.negotiations.filter(x => x.id !== n.id); unflag(s, `people:agr:${n.id}`); unflag(s, `people:bluff:${n.id}`); return ok(undefined, 'neg.signed');
}
/** Contestan ofertas, vencen acuerdos sin firma y se enfrían las charlas abandonadas. */
export function negotiationsDay(s: GameState): void {
  for (const n of [...s.market.negotiations]) {
    if (n.kind !== 'driver' && n.kind !== 'staff') continue; const d = s.drivers[n.target], who = d ? fullName(d) : s.staff[n.target]?.name ?? '';
    if (live(n) && (d ? !!d.nextContract || d.series === 'RETIRED' && n.round > 0 : !s.staff[n.target] || !!s.staff[n.target]!.next)) { n.status = 'broken'; delete n.replyOn; say(n, s, 'them', 'neg.signedElsewhere', { equipo: s.teams[(d ? d.nextContract?.team : s.staff[n.target]?.next?.team) ?? '']?.name ?? '' }); requestStop(s, 'negotiation', n.id); continue; }
    if (n.status === 'open' && n.replyOn && n.replyOn <= s.date) reply(s, n);
    if (n.status === 'open' && !n.replyOn && lastTalk(n) < addDays(s.date, -28)) { n.status = 'expired'; say(n, s, 'them', 'neg.expired'); if (d?.contract?.team === n.team) moraleEvent(s, n.target, -5, 'mor.contractStalled'); }
    const until = s.flags[`people:agr:${n.id}`]; if (n.status !== 'agreed' || typeof until !== 'string' || until >= s.date) continue;
    n.status = 'expired'; unflag(s, `people:agr:${n.id}`); say(n, s, 'them', 'neg.agreementLapsed'); flag(s, cool(n.target), addDays(s.date, 21));
    addInbox(s, { kind: 'offer', from: 'Asesoría legal', fromRole: 'Contratos', subject: 'Se cayó un acuerdo por falta de firma', body: `Había trato cerrado con ${who}, pero pasó una semana sin tu firma y lo dieron por terminado.`, link: { screen: 'market' } });
  }
  const closed = s.market.negotiations.filter(n => !live(n)); if (closed.length > 12) { const drop = new Set(closed.slice(0, closed.length - 12).map(n => n.id)); s.market.negotiations = s.market.negotiations.filter(n => !drop.has(n.id)); }
}
const lastTalk = (n: Negotiation): string => n.log[n.log.length - 1]?.date ?? n.startedOn;
/** Charla cara a cara (agenda «reclutar»): mejora clima y paciencia, y reabre puertas. quality 0-1 */
export function recruitTalk(s: GameState, target: string, quality: number): void {
  const n = activeNeg(s, target); if (n) { n.mood = clamp(n.mood + 6 + quality * 14, 0, 100); n.patience = clamp(n.patience + 5 + quality * 12, 0, 100); say(n, s, 'us', 'neg.faceToFace'); }
  unflag(s, cool(target)); if (s.drivers[target]) { const k = grudgeKey(target, s.playerTeam); flag(s, k, Math.max(-20, numFlag(s, k) - Math.round(3 + quality * 7))); }
}
