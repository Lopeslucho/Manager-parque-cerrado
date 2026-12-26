/** Mercado de pilotos de la IA («silly season»): evaluar, tantear, firmar, despedir. Mismas reglas, precios y plazos que el jugador. */
import type { Driver, DriverId, GameState, Rumor, Team, TeamId } from '../../types';
import { addDays, ageAt, monthOf } from '../../util/dates';
import { dinero } from '../../util/format';
import { clamp } from '../../util/math';
import { chance, gauss, hashSeed, pick, Rng, rnd, rndInt, rndRange } from '../../util/rng';
import * as business from '../business';
import { addInbox, addLedger, aiQuality, allTeams, flag, isShutdown, log, moraleEvent, newId, numFlag, requestStop, schedule, unflag } from '../common';
import {
  JUNIOR, ageOf, buyoutPrice, contractIn, deserves, freeToLeave, grudgeKey, has, hasSeat, interestIn, isRaceRole, lastF1Year, marketSalary, overall, priceIndex, roundSalary, slTable, superLicenceOk, superPoints, teamOutlook, teamRank,
} from './model';
import { evalOf, isRetiring } from './drivers';
import { createDriver } from './gen';
import { fullName, logMove, releaseCost, releaseDriverCore, setSeat, signDriver, signedCount } from './seats';

export function addRumor(s: GameState, key: string, vars: Rumor['vars'], truth: number, about: string[]): void { s.market.rumors.unshift({ id: newId(s, 'r'), date: s.date, key, vars, truth, about }); if (s.market.rumors.length > 120) s.market.rumors.length = 120; }

// ───────────── Presupuesto ─────────────
/** Cuánto puede gastar por año en pilotos. Lo decide negocio según los ingresos que sostienen al equipo. */
export const driverBudget = (s: GameState, team: TeamId): number => Math.max(2, business.salaryBudget(s, team).driversM);
/** Lo que le queda a un equipo para firmar pilotos de `year`, descontado lo ya firmado. */
export const room = (s: GameState, t: Team, year: number, except?: DriverId): number => driverBudget(s, t.id) - t.drivers.concat(Object.values(s.drivers).filter(d => d.nextContract?.team === t.id).map(d => d.id)).filter((x, i, a): x is DriverId => !!x && x !== except && a.indexOf(x) === i)
  .reduce((a, id) => { const c = contractIn(s.drivers[id]!, year); return a + (c?.team === t.id && isRaceRole(c.role) ? c.salaryM : 0); }, 0);

// ───────────── Evaluación ─────────────
/** Ojo de cada equipo para cada piloto: estable durante el año, peor cuanto menor es la calidad de la IA. */
const eye = (s: GameState, team: TeamId, id: DriverId): number => gauss(new Rng(hashSeed(s.seed, team, id, s.year))) * (2.3 - 1.4 * aiQuality(s)) * (1.25 - s.drivers[id]!.career.starts / 400);
/** Qué tanto quiere un equipo a un piloto para `year`, en puntos de media. */
export function teamScore(s: GameState, t: Team, d: Driver, year: number): number {
  const o = overall(d), age = ageAt(d.birth, `${year}-07-01`), p = t.aiProfile, mine = d.contract?.team === t.id && hasSeat(s, d.id), gap = Math.max(0, d.potential - o);
  const next = o + clamp(gap * (age < 22 ? 0.34 : age < 25 ? 0.24 : age < 29 ? 0.1 : 0), 0, 6);
  let v = next + gap * 0.1 * (0.4 + p.youth) * (age < 25 ? 1 : 0) - Math.max(0, age - 35) * 0.7 * (1.3 - (o > 88 ? 0.6 : 0)) + (d.marketability - 45) * 0.012 + eye(s, t.id, d.id);
  if (mine) v += 1.1 + evalOf(s, d.id) * 0.05; else v += evalOf(s, d.id) * 0.018;
  if (d.academy === t.id) v += 1.8 + p.youth * 2; if (d.career.starts < 5 && deserves(o) < 40) v -= (1 - p.youth) * 2.2 * (teamRank(s, t.id) <= 4 ? 1.5 : 0.7);
  v -= clamp(marketSalary(s, d) / Math.max(4, driverBudget(s, t.id)), 0, 1.5) * 3.2; if (!hasSeat(s, d.id) && d.career.starts > 20) v -= 1.5;
  const sp = numFlag(s, `people:backing:${d.id}`); if (sp) v += clamp(sp / Math.max(6, driverBudget(s, t.id)) * 6, 0, 3.5);
  // brillar en Fórmula E, IndyCar o resistencia no alcanza: la F1 casi nunca toma a un debutante grande, ni a quien lleva años afuera
  if (!d.career.starts && age >= 25 && d.series !== 'F2') v -= clamp(3 + (age - 25) * 0.9, 3, 9);
  const last = lastF1Year(d); if (d.career.starts && !hasSeat(s, d.id) && last && year - last > 2) v -= clamp((year - last - 2) * 1.8, 0, 7);
  if (has(d, 'crasher')) v -= 0.8; return v;
}
/** Superlicencia proyectada: durante el año se cuenta lo que daría la posición actual en F2/F3. */
export function licenceLikely(s: GameState, d: Driver, year: number): boolean {
  if (superLicenceOk(d, year).ok) return true; if (year <= s.year || (d.series !== 'F2' && d.series !== 'F3')) return false;
  const js = d.series === 'F2' ? s.juniors.f2 : s.juniors.f3, done = js.rounds.filter(r => r.done).length / Math.max(1, js.rounds.length); if (done < 0.55 || js.standings.length === 0) return false;
  const pos = js.standings.findIndex(x => x.id === d.id); if (pos < 0 || ageAt(d.birth, `${year}-03-01`) < JUNIOR.superLicence.minAge) return false;
  return superPoints(d, year) + (slTable(d.series)[pos + (done < 0.8 ? 1 : 0)] ?? 0) >= JUNIOR.superLicence.minPoints;
}
/** Pilotos que podrían ocupar una butaca libre en `year`. */
export function pool(s: GameState, year: number): Driver[] {
  return Object.values(s.drivers).filter(d => {
    if (d.series === 'RETIRED' || isRetiring(s, d.id) || (d.injury && d.injury.until > `${year}-03-01`)) return false;
    const c = contractIn(d, year); if (c && isRaceRole(c.role) && !freeToLeave(s, d)) return false; if (d.nextContract) return false;
    return overall(d) >= 60 && licenceLikely(s, d, year);
  });
}
/** ¿Lo ata a otro equipo un contrato de reserva o academia? Entonces sólo sale con acuerdo de ese equipo. */
const tiedTo = (s: GameState, d: Driver, t: TeamId, year: number): TeamId | null => { const c = contractIn(d, year); return c && c.team !== t && !freeToLeave(s, d) ? c.team : null; };

/** Lo mínimo que acepta un piloto sin butaca cuando ya no quedan más puertas: dos tercios de lo que vale. */
export const floorPrice = (s: GameState, d: Driver): number => Math.max(0.5 * priceIndex(s.year), marketSalary(s, d) * 0.66);
/** El mejor piloto sin butaca que el equipo puede pagar con `maxM`. Si no alcanza para ninguno, el más barato entre los que dan el nivel. */
export function bestAvailable(s: GameState, team: TeamId, year: number, maxM = Infinity): Driver | null {
  const t = s.teams[team]!, val = (d: Driver): number => teamScore(s, t, d, year) + interestIn(s, d, t).value * 0.03 - (tiedTo(s, d, team, year) ? 6 : 0);
  let list = pool(s, year).filter(d => !hasSeat(s, d.id)); if (!list.length) list = Object.values(s.drivers).filter(d => d.series !== 'RETIRED' && !hasSeat(s, d.id) && ageOf(s, d) >= 18 && !contractIn(d, year)?.role.match(/first|second|equal/));
  if (!list.length) return createDriver(s, { series: 'FREE', age: 22, overall: 74, potential: 80 });
  const pay = list.filter(d => floorPrice(s, d) <= maxM); if (pay.length) return pay.reduce((a, b) => (val(b) > val(a) ? b : a));
  return [...list].sort((a, b) => floorPrice(s, a) - floorPrice(s, b)).slice(0, 4).reduce((a, b) => (val(b) > val(a) ? b : a));
}

// ───────────── Semana de mercado ─────────────
const HAZARD: Record<number, number> = { 3: 0.004, 4: 0.012, 5: 0.03, 6: 0.055, 7: 0.085, 8: 0.11, 9: 0.13, 10: 0.17, 11: 0.3, 12: 0.75 };
export interface Bid { team: TeamId; salaryM: number; years: number; role: 'first' | 'equal' | 'second'; buyoutM: number; ends: string; extended?: boolean }
const BID = (id: DriverId): string => `people:bid:${id}`;
export function bidOn(s: GameState, id: DriverId): Bid | null { const v = s.flags[BID(id)]; return typeof v === 'string' ? (JSON.parse(v) as Bid) : null; }
const setBid = (s: GameState, id: DriverId, b: Bid | null): void => { if (b) flag(s, BID(id), JSON.stringify(b)); else unflag(s, BID(id)); };

export function marketWeek(s: GameState): void {
  const m = monthOf(s.date); if (m < 3) return;
  const year = s.year + 1, teams = allTeams(s).filter(t => !t.isPlayer).sort((a, b) => teamOutlook(s, b.id) - teamOutlook(s, a.id)), quiet = isShutdown(s) ? 0.5 : 1;
  for (const t of teams) {
    keepFamily(s, t, year); if (m >= 9 && chance(s, 0.2)) exerciseOptions(s, t, year);
    for (let g = 0, open = 2 - signedCount(s, t.id, year); open > 0 && g < 2; g++, open--) if (chance(s, (HAZARD[m] ?? 0.1) * quiet * (1.25 - t.aiProfile.patience * 0.5))) approach(s, t, year);
    if (m >= 5 && m <= 11) reconsider(s, t, year);
  }
  noise(s);
}
/** Un equipo sale a buscar piloto: prueba con su lista en orden y cierra con el primero que acepta. */
function approach(s: GameState, t: Team, year: number): void {
  const cash = room(s, t, year), list = pool(s, year).map(d => ({ d, v: teamScore(s, t, d, year) + rndRange(s, -0.7, 0.7) })).sort((a, b) => b.v - a.v).slice(0, 7), last = monthOf(s.date) >= 11;
  // tentar a alguien con contrato vigente: caro y poco frecuente
  const star = chance(s, 0.12) && t.reputation > 55 ? Object.values(s.drivers).filter(d => { const c = d.contract; return c && c.team !== t.id && !d.nextContract && c.until >= year && c.until - year <= 1 && hasSeat(s, d.id) && !isRetiring(s, d.id) && buyoutPrice(s, d, year) < cash * 0.9; }).map(d => ({ d, v: teamScore(s, t, d, year) })).sort((a, b) => b.v - a.v)[0] : undefined;
  if (star && list[0] && star.v > list[0].v + 3.5 && interestIn(s, star.d, t).value > 60) { offerTo(s, t, star.d, year, cash, buyoutPrice(s, star.d, year)); return; }
  for (const { d } of list) {
    const ask = marketSalary(s, d); if (ask * 0.75 > cash && !last) continue;
    if (bidOn(s, d.id)) continue; if (offerTo(s, t, d, year, cash, 0)) return;
  }
}
function offerTo(s: GameState, t: Team, d: Driver, year: number, cash: number, buyoutM: number): boolean {
  const ask = marketSalary(s, d), age = ageAt(d.birth, `${year}-07-01`), out = teamOutlook(s, t.id), mine = d.contract?.team === t.id;
  const role = d.wants.roleFirst && overall(d) > 88 && t.drivers.every(x => !x || x === d.id || overall(s.drivers[x]!) < overall(d) - 3) ? 'first' as const : 'equal' as const;
  let salaryM = ask * rndRange(s, 0.88, 1.1); for (let i = 0; i < 4 && interestIn(s, d, t, { salaryM, role }).value < 52; i++) salaryM *= 1.13;
  salaryM = roundSalary(Math.min(salaryM, Math.max(ask, 86 * priceIndex(s.year)), Math.max(cash - buyoutM * 0.5, 0.5))); // ni la mejor oferta pasa mucho del sueldo más alto que se conoce
  const v = interestIn(s, d, t, { salaryM, role }).value, alt = alternative(s, d, t.id, year); if (v < 46 || v < alt * 0.93) return false;
  // reserva o juvenil atado a otro equipo: el dueño pide compensación o se lo guarda
  const tied = tiedTo(s, d, t.id, year); if (tied && !buyoutM) { if (s.teams[tied]!.isPlayer) { lendRequest(s, t, d, year); return false; } if (overall(d) > 82 || chance(s, 0.6)) return false; }
  const years = age < 23 ? rndInt(s, 1, 3) : age < 33 ? (overall(d) > 88 ? rndInt(s, 2, 4) : rndInt(s, 1, 3)) : age < 37 ? rndInt(s, 1, 2) : 1;
  const b: Bid = { team: t.id, salaryM, years, role, buyoutM, ends: addDays(s.date, 14) };
  const neg = s.market.negotiations.find(n => n.target === d.id && (n.status === 'open' || n.status === 'agreed'));
  if (d.contract?.team === s.playerTeam || neg) { openBid(s, d, b); return true; }
  closeDeal(s, d, b, year, out, mine); return true;
}
/** La mejor otra puerta abierta que ve el piloto, al precio de mercado. */
function alternative(s: GameState, d: Driver, not: TeamId, year: number): number {
  let best = 0; for (const t of allTeams(s)) { if (t.id === not || signedCount(s, t.id, year) >= 2) continue; if (overall(d) < 78 + deserves(overall(d)) * 0 && teamOutlook(s, t.id) > 70) continue; const v = interestIn(s, d, t).value; const real = teamScore(s, t, d, year) > avgSeat(s, t) - 2.5; if (real && v > best) best = v; } return best;
}
const avgSeat = (s: GameState, t: Team): number => { const o = t.drivers.filter((x): x is DriverId => !!x).map(x => overall(s.drivers[x]!)); return o.length ? o.reduce((a, b) => a + b, 0) / o.length : 80; };
export function closeDeal(s: GameState, d: Driver, b: Bid, year: number, out = teamOutlook(s, b.team), mine = d.contract?.team === b.team): void {
  const o = overall(d);
  signDriver(s, b.team, d.id, {
    salaryM: b.salaryM, years: b.years, role: b.role, forYear: year, buyoutM: b.buyoutM, signOnM: b.salaryM > 12 && !mine ? roundSalary(b.salaryM * 0.08) : 0,
    bonusWinM: roundSalary(clamp(b.salaryM * 0.02, 0.05, 1)), bonusPodiumM: roundSalary(clamp(b.salaryM * 0.008, 0.05, 0.4)), bonusPointM: b.salaryM < 6 ? 0.02 : 0.01, ...(o > 86 ? { bonusTitleM: roundSalary(b.salaryM * 0.15) } : {}),
    ...(o > 87 && out < 78 && b.years > 1 ? { exitBelowPos: clamp(teamRank(s, b.team) + 1, 3, 9) } : {}), ...(b.years === 1 && ageOf(s, d) < 25 ? { optionYear: true } : {}),
    ...(numFlag(s, `people:backing:${d.id}`) && b.salaryM < 3 ? { sponsorM: numFlag(s, `people:backing:${d.id}`) } : {}),
  });
  if (!mine && chance(s, 0.75)) addRumor(s, 'rum.driverTo', { piloto: fullName(d), equipo: s.teams[b.team]!.name }, 1, [d.id, b.team]);
}

// ───────────── Ofertas que el jugador puede disputar ─────────────
function openBid(s: GameState, d: Driver, b: Bid): void {
  if (bidOn(s, d.id)) return; setBid(s, d.id, b); schedule(s, 14, 'people:bid', { driver: d.id });
  const t = s.teams[b.team]!, neg = s.market.negotiations.find(n => n.target === d.id && (n.status === 'open' || n.status === 'agreed'));
  if (neg) { if (!neg.rivals.includes(b.team)) neg.rivals.push(b.team); neg.log.push({ date: s.date, who: 'them', textKey: 'neg.rivalOffer', vars: { equipo: t.name } }); requestStop(s, 'negotiation', neg.id); }
  if (d.contract?.team !== s.playerTeam) return;
  const race = hasSeat(s, d.id);
  addInbox(s, {
    kind: 'driver', from: `Representante de ${d.last}`, fromRole: 'Representación', urgent: true, subject: `${t.name} quiere a ${d.last}`, link: { screen: 'drivers', id: d.id }, expires: addDays(s.date, 12), defaultChoice: 'let',
    body: `Prefiero que lo sepas por mí: ${t.name} le puso una oferta concreta a ${fullName(d)} para ${s.year + 1}. Son ${b.years === 1 ? 'un año' : `${b.years} años`}${chance(s, 0.6) ? ` y la cifra ronda los ${dinero(b.salaryM)} por temporada` : ' y la cifra es buena'}.${b.buyoutM ? ` Además pagarían ${dinero(b.buyoutM)} por el contrato vigente.` : ''}\n\nNos dieron dos semanas para contestar. ${race ? 'Él escucha a todos, pero hoy corre para vos.' : 'Es una butaca de titular, y eso pesa.'}`,
    choices: b.buyoutM ? [{ id: 'sell', label: `Aceptar los ${dinero(b.buyoutM)} y dejarlo ir`, hint: 'Entra plata y queda una butaca libre', action: `people:sell:${d.id}` }, { id: 'let', label: 'Rechazar la compra', hint: 'Tiene contrato: se queda, aunque quizá no le guste', action: `people:refuse:${d.id}` }]
      : [{ id: 'renew', label: 'Abrir la negociación para renovarlo', hint: 'Vas a competir contra esa oferta', action: `people:renew:${d.id}` }, { id: 'let', label: 'No igualar', hint: 'Si nada cambia, firma con ellos', action: `people:letGo:${d.id}` }],
  });
}
/** Vence el plazo de la oferta rival: el piloto elige con lo que hay sobre la mesa. */
export function resolveBid(s: GameState, id: DriverId): void {
  const b = bidOn(s, id), d = s.drivers[id]; if (!b || !d) return; const year = s.year + 1, t = s.teams[b.team]!;
  if (d.nextContract || d.series === 'RETIRED' || isRetiring(s, id) || signedCount(s, t.id, year) >= 2) { setBid(s, id, null); return; }
  const neg = s.market.negotiations.find(n => n.target === id && (n.status === 'open' || n.status === 'agreed'));
  if (neg && !b.extended) {
    const off = neg.lastOffer, us = interestIn(s, d, s.teams[s.playerTeam]!, { salaryM: Number(off?.salaryM ?? neg.ask.salaryM ?? marketSalary(s, d)) * (off ? 1 : 0.9), role: String(off?.role ?? 'equal') }).value + (neg.mood - 50) * 0.15;
    if (neg.status === 'agreed' || us > interestIn(s, d, t, { salaryM: b.salaryM, role: b.role }).value - 4) { b.extended = true; b.ends = addDays(s.date, 8); setBid(s, id, b); schedule(s, 8, 'people:bid', { driver: id }); neg.log.push({ date: s.date, who: 'them', textKey: 'neg.lastDays', vars: { equipo: t.name } }); requestStop(s, 'negotiation', neg.id); return; }
  }
  setBid(s, id, null); const held = contractIn(d, year); if (held && !b.buyoutM && !freeToLeave(s, d) && isRaceRole(held.role)) return; if (b.buyoutM && held?.team === s.playerTeam) return;
  if (neg) { neg.status = 'broken'; neg.log.push({ date: s.date, who: 'them', textKey: 'neg.signedElsewhere', vars: { equipo: t.name } }); requestStop(s, 'negotiation', neg.id); }
  const was = d.contract?.team === s.playerTeam; closeDeal(s, d, b, year);
  if (was) addInbox(s, { kind: 'driver', from: fullName(d), fromRole: 'Piloto', urgent: true, subject: `Firmé con ${t.name}`, link: { screen: 'market' }, body: `Jefe, quería avisarte antes de que salga en todos lados: el año que viene corro para ${t.name}. Hasta la última carrera voy a dar todo por este equipo.\n\nGracias por la oportunidad.` });
}
export function sellNow(s: GameState, id: DriverId): boolean { const b = bidOn(s, id), d = s.drivers[id]; if (!b || !d) return false; setBid(s, id, null); closeDeal(s, d, b, s.year + 1); return true; }
export function refuseSale(s: GameState, id: DriverId): void {
  const b = bidOn(s, id), d = s.drivers[id]; if (!b || !d) return; setBid(s, id, null); const want = interestIn(s, d, s.teams[b.team]!, { salaryM: b.salaryM, role: b.role }).value - interestIn(s, d, s.teams[s.playerTeam]!, { salaryM: d.contract?.salaryM ?? 1 }).value;
  if (want > 5) { moraleEvent(s, id, -clamp(want * 0.5, 4, 16), 'mor.contractRejected', { equipo: s.teams[b.team]!.name }); d.relTeam = clamp(d.relTeam - want * 0.4, -100, 100); } else moraleEvent(s, id, 3, 'mor.publicPraise');
}
/** Otro equipo pide a cedido a un reserva o juvenil del jugador. */
function lendRequest(s: GameState, t: Team, d: Driver, year: number): void {
  if (numFlag(s, `people:lendAsk:${d.id}`) === s.year) return; flag(s, `people:lendAsk:${d.id}`, s.year);
  addInbox(s, {
    kind: 'offer', from: s.staff[t.staff.find(x => s.staff[x]?.role === 'teamPrincipal') ?? '']?.name ?? t.name, fromRole: `Jefe de equipo de ${t.name}`, subject: `Queremos a ${d.last} para ${year}`, link: { screen: 'academy', id: d.id }, expires: addDays(s.date, 14), defaultChoice: 'no',
    body: `Tenemos una butaca libre para ${year} y nos gusta ${fullName(d)}. Te proponemos un préstamo por un año: corre con nosotros, nosotros pagamos el sueldo y vuelve con una temporada de Fórmula 1 encima.\n\nSi te lo quedás de reserva, no corre. Pensalo.`,
    choices: [{ id: 'yes', label: 'Cederlo por un año', hint: 'Suma kilometraje de verdad; le das un piloto a un rival', action: `people:lend:${d.id}:${t.id}` }, { id: 'no', label: 'Se queda con nosotros', hint: 'Puede caerle mal si no tiene dónde correr', action: `people:noLend:${d.id}:${t.id}` }],
  });
}
export function lend(s: GameState, id: DriverId, to: TeamId): boolean {
  const d = s.drivers[id], year = s.year + 1; if (!d || d.nextContract || signedCount(s, to, year) >= 2) return false; const from = d.contract?.team ?? s.playerTeam, until = Math.max(d.contract?.until ?? year, year + 1);
  signDriver(s, to, id, { salaryM: roundSalary(Math.max(0.5, marketSalary(s, d) * 0.9)), years: 1, role: 'loan', forYear: year, loanFrom: from }); flag(s, `people:loanUntil:${id}`, until); d.relTeam = clamp(d.relTeam + 15, -100, 100); return true;
}

// ───────────── Opciones, despidos y rumores ─────────────
/** Hijo del dueño (hoy, Lance Stroll en Aston Martin): sigue mientras la familia tenga el equipo. Si se vende, compite como cualquiera. */
const isFamily = (s: GameState, t: Team, d: Driver): boolean => business.ownerName(s, t.id).split(/[\s()]+/).includes(d.last);
function keepFamily(s: GameState, t: Team, year: number): void {
  for (const id of t.drivers) { const d = id ? s.drivers[id] : undefined, c = d?.contract; if (d && c && c.team === t.id && c.until === s.year && !d.nextContract && !isRetiring(s, d.id) && isFamily(s, t, d)) { c.until = year; logOption(s, d); } }
}
function exerciseOptions(s: GameState, t: Team, year: number): void {
  for (const id of t.drivers) { const d = id ? s.drivers[id] : undefined, c = d?.contract; if (!d || !c?.optionYear || c.until !== s.year || d.nextContract || isRetiring(s, d.id)) continue; const best = pool(s, year).filter(x => x.id !== d.id && !hasSeat(s, x.id)).reduce((a, x) => Math.max(a, teamScore(s, t, x, year)), 0); delete c.optionYear; if (teamScore(s, t, d, year) > best - 1) { c.until = year; logOption(s, d); } }
}
const logOption = (s: GameState, d: Driver): void => log(s, 'people', `opción ejercida ${d.id}`);
/** Dudas sobre un piloto con contrato: despido a mitad de año (raro) o rescisión para el siguiente. */
function reconsider(s: GameState, t: Team, year: number): void {
  const done = s.season.rounds.filter(r => r.status === 'done').length; if (done < 5) return;
  for (const c of [0, 1] as const) {
    const id = t.drivers[c], d = id ? s.drivers[id] : undefined; if (!d || !d.contract || unavailableFor(d) || isFamily(s, t, d)) continue; const ev = evalOf(s, d.id), limit = -(8 + t.aiProfile.patience * 15); // referencia real: De Vries 2023, Sargeant y Ricciardo 2024, Lawson y Doohan 2025: cerca de un cambio por año
    if (ev > limit) continue;
    const cost = releaseCost(s, d); if (cost > driverBudget(s, t.id) * 0.5) continue;
    addRumorOnce(s, 'rum.seatAtRisk', d, t);
    const inn = [t.reserve, ...t.academy].filter((x): x is DriverId => !!x && x !== d.id).map(x => s.drivers[x]!).filter(x => !x.injury && superLicenceOk(x, s.year, s.date).ok).sort((a, b) => teamScore(s, t, b, year) - teamScore(s, t, a, year))[0];
    if (inn && done >= 6 && s.season.rounds.length - done >= 4 && teamScore(s, t, inn, year) > teamScore(s, t, d, year) - 3 && chance(s, 0.11 * (1.4 - t.aiProfile.patience))) { releaseDriverCore(s, d.id, { cost }); return; }
    if (d.contract.until >= year && done > 9 && chance(s, 0.045)) { const alt = pool(s, year).map(x => teamScore(s, t, x, year)).sort((a, b) => b - a)[0] ?? 0; if (alt > teamScore(s, t, d, year) + 2.5) {
      // no sigue: cobra la mitad de lo que le quedaba firmado y termina la temporada sabiendo que se va
      const pay = Math.round(d.contract.salaryM * 50 * (d.contract.until - s.year)) / 100; d.contract.until = s.year; if (pay) addLedger(s, t.id, 'salDrivers', -pay, { inCap: false, noteKey: 'led.release', vars: { piloto: fullName(d) } });
      flag(s, grudgeKey(d.id, t.id), 25); moraleEvent(s, d.id, -10, 'mor.contractRejected'); logMove(s, d.id, 'release', { from: t.id }); return;
    } }
  }
}
const unavailableFor = (d: Driver): boolean => !!d.injury || !!d.nextContract;
function addRumorOnce(s: GameState, key: string, d: Driver, t: Team): void { const k = `people:rum:${key}:${d.id}`; if (numFlag(s, k) === s.year) return; flag(s, k, s.year); addRumor(s, key, { piloto: fullName(d), equipo: t.name }, 0.7, [d.id, t.id]); }
/** Humo del paddock: parte cierto, parte invento de representantes. */
function noise(s: GameState): void {
  const m = monthOf(s.date); if (!chance(s, m >= 5 && m <= 10 ? 0.45 : 0.12)) return;
  const free = pool(s, s.year + 1).filter(d => overall(d) > 78), t = pick(s, allTeams(s)); if (!free.length || signedCount(s, t.id, s.year + 1) >= 2) return;
  const d = pick(s, free), like = clamp((teamScore(s, t, d, s.year + 1) - avgSeat(s, t) + 4) / 8, 0, 1); if (d.contract?.team !== t.id) addRumor(s, 'rum.driverTo', { piloto: fullName(d), equipo: t.name }, Math.round(like * rnd(s) * 100) / 100, [d.id, t.id]);
}

// ───────────── Cierre de mercado ─────────────
/** Diciembre: los equipos de la IA cierran lo que falte y arman sus reservas para el año que viene. */
export function closeMarket(s: GameState): void {
  const year = s.year + 1, order = allTeams(s).filter(t => !t.isPlayer).sort((a, b) => teamOutlook(s, b.id) - teamOutlook(s, a.id));
  for (let pass = 0; pass < 3; pass++) for (const t of order) for (let g = signedCount(s, t.id, year); g < 2; g++) approach(s, t, year);
  for (const t of order) reserveFor(s, t, year);
}
export function reserveFor(s: GameState, t: Team, year: number): void {
  if (Object.values(s.drivers).some(d => { const c = contractIn(d, year); return c?.team === t.id && c.role === 'reserve'; })) return;
  const val = (d: Driver): number => overall(d) + (d.academy === t.id ? 4 : 0) + (d.contract?.team === t.id ? 2 : 0) + (d.career.starts > 20 ? 1 : 0) + eye(s, t.id, d.id);
  const list = Object.values(s.drivers).filter(d => d.series !== 'RETIRED' && d.series !== 'F3' && !isRetiring(s, d.id) && !d.nextContract && !contractIn(d, year) && ageOf(s, d) >= 18 && ageOf(s, d) < 42 && superLicenceOk(d, year).ok && !(d.series === 'OTHER' && !d.academy && overall(d) > 82) && interestIn(s, d, t, { role: 'reserve' }).value > 30); // una figura de otra categoría (Palou en IndyCar) no la deja para mirar desde el banco
  const ac = t.academy.map(x => s.drivers[x]!).filter(d => d && !d.nextContract && superLicenceOk(d, year).ok); const best = [...list, ...ac].sort((a, b) => val(b) - val(a))[0]; if (!best) return;
  const sal = roundSalary(clamp(marketSalary(s, best) * 0.3, 0.2, 2.5));
  if (year > s.year) best.nextContract = { team: t.id, from: year, until: year, salaryM: sal, role: 'reserve', signedOn: s.date }; else { best.contract = { team: t.id, from: year, until: year, salaryM: sal, role: 'reserve', signedOn: s.date }; if (best.series === 'F2') { /* corre F2 y viaja como reserva */ } setSeat(s, t.id, 'reserve', best.id); }
}
