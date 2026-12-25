/** Personas: pilotos, contratos, mercado, staff, boxes, academia y categorías menores. */
import type { DriverId, GameState, PeopleApi, SessionResult, TeamId } from '../../types';
import { monthOf } from '../../util/dates';
import { avg, clamp } from '../../util/math';
import { chance, normal, rndRange } from '../../util/rng';
import type { InitContext, Subsystem } from '../hooks';
import { allTeams, fail, flag, log, numFlag, player, unflag, upcomingRound } from '../common';
import { ageOf, contractIn, hasSeat, overall, superLicenceOk, superPoints } from './model';
import { createDriver, personalise, roleRating } from './gen';
import { afterSession, checkExitClauses, comebacks, duelHeat, evalOf, expectedPos, driversDay, driversMonth, driversRound, driversSeasonEnd, driversSeasonStart, driversWeek, settleRetirements } from './drivers';
import { closeMarket, marketWeek, reserveFor, resolveBid } from './market';
import { closeNegotiation, negotiationsDay, offer, offerReading, openNegotiation } from './negotiation';
import { chemistry, chemistryRound, engineerRating, pairEngineers, personEffect, promoteStaff, releaseStaff, replaceTeamPrincipal, staffBuyout, staffDay, staffEffect, staffInit, staffInterest, staffMonth, staffReleaseCost, staffWeek, staffYearEnd } from './staff';
import { crewFor, pitForecast, pitInit, pitRound, pitSeason, pitSession, pitWeek, setPitTraining } from './pit';
import { juniorTeamLevel, juniorTeamName, juniorsDay, juniorsInit, juniorsSeasonEnd, juniorsSeasonStart } from './juniors';
import { pitCrews } from './crews';
import { academiesMonth, academyCost, academyInit, academySeasonStart, academySeatFees, academySession, academySlots, placeJunior, readyMail, realArrivals, releaseAcademy, rookieEligible, rookieFP1Pending, seatPrice, signAcademy, tpcTest } from './academy';
import { assignScout, scoutingWeek, scoutTrips, visibleAttrs } from './scouting';
import { podiumSession, rulesMail, rulesPreseason, rulesSession, seatBoard, setHouseRules, wallSession, wallWeek } from './dynamics';
import { commitmentsWeek, promiseText } from './commitments';
import { releaseCost, releaseDriver, rollContracts, setDriverStatus, setSeat as setSeatCore, swapDrivers } from './seats';
import { marketDrivers, marketStaff, reviewDecisions } from './actions';

function init(s: GameState, ctx: InitContext): void {
  const seats = allTeams(s).flatMap(t => t.drivers).filter((x): x is DriverId => !!x); flag(s, 'people:refLevel', avg(seats.map(x => overall(s.drivers[x]!))));
  for (const id in s.drivers) {
    const d = s.drivers[id]!; personalise(s, d); const seat = hasSeat(s, id), t = d.contract ? s.teams[d.contract.team] : undefined;
    d.morale = clamp(normal(s, 66, 5), 45, 85); d.confidence = clamp(normal(s, 60, 5), 40, 80); d.form = clamp(normal(s, 50, 4), 38, 62); d.fatigue = 8; d.relTeam = t ? clamp(normal(s, 22 + Math.max(0, s.year - (d.contract?.from ?? s.year)) * 6, 8), -10, 70) : 0; d.relMate = clamp(normal(s, 12, 14), -35, 55);
    d.scouted = t?.isPlayer ? 0.95 : seat ? 0.45 : d.series === 'F2' ? 0.25 : d.series === 'F3' ? 0.12 : 0.3; if (seat && !superLicenceOk(d, s.year).ok) d.superLicence.push({ year: s.year - 1, points: 40 });
  }
  staffInit(s); juniorsInit(s); academyInit(s); pitInit(s, id => ctx.raw[id]?.pitStopAvg); rulesPreseason(s);
  for (const t of allTeams(s)) if (!t.isPlayer && !t.reserve) reserveFor(s, t, s.year); fillFree(s);
}
/** Siempre hay algunos pilotos con nivel de F1 sin butaca: el suplente de urgencia existe. */
function fillFree(s: GameState): void {
  const l = Object.values(s.drivers).filter(d => (d.series === 'FREE' || d.series === 'OTHER') && !d.contract && overall(d) > 74 && superLicenceOk(d, s.year).ok && ageOf(s, d) < 40); for (let i = l.length; i < 5; i++) { const d = createDriver(s, { series: 'OTHER', age: rndRange(s, 23, 31), overall: clamp(normal(s, 76.5, 1.2), 74.5, 79), potential: 79 }); d.superLicence.push({ year: s.year - 1, points: 40 }); }
}
/** Cierre deportivo del año. Si el calendario termina muy tarde, el 31 de diciembre lo asegura. */
function seasonEnd(s: GameState): void { driversSeasonEnd(s); juniorsSeasonEnd(s); }
function onDay(s: GameState): void {
  driversDay(s); staffDay(s); negotiationsDay(s); juniorsDay(s);
  if (!s.manager.unemployed && s.commitments.some(c => c.status === 'open' && c.due <= s.date && c.metric.startsWith('people:'))) commitmentsWeek(s);
  if (s.date.endsWith('-12-20')) closeMarket(s); if (s.date.endsWith('-12-31')) { if (!s.flags[`people:champ:F2:${s.year}`]) seasonEnd(s); settleRetirements(s); staffYearEnd(s); }
}
function onWeek(s: GameState): void {
  driversWeek(s); marketWeek(s); staffWeek(s); pitWeek(s); scoutingWeek(s); wallWeek(s);
  if (!s.manager.unemployed) { commitmentsWeek(s); rulesMail(s); reviewDecisions(s, id => { const d = s.drivers[id]; return d ? overall(d) : null; }, id => { const p = s.staff[id]; return p ? roleRating(p, p.role) : null; }); }
}
function onSessionDone(s: GameState, r: SessionResult): void { afterSession(s, r); pitSession(s, r); academySession(s, r); rulesSession(s, r); wallSession(s, r); podiumSession(s, r); }
function onSeasonStart(s: GameState): void {
  const asked = new Map<DriverId, string>(); for (const k in s.flags) if (k.startsWith('people:place:')) asked.set(k.slice(13), String(s.flags[k]));
  rollContracts(s); driversSeasonStart(s); academySeasonStart(s); realArrivals(s); juniorsSeasonStart(s); academySeatFees(s, asked); fillFree(s); pitSeason(s); rulesPreseason(s);
  for (const t of allTeams(s)) { pairEngineers(s, t.id); if (!t.isPlayer && !t.reserve) reserveFor(s, t, s.year); }
  s.market.rumors = s.market.rumors.filter(r => r.date >= `${s.year - 1}-10-01`); cleanFlags(s);
}
/** Marcas viejas de gente que ya no está o de años pasados. */
function cleanFlags(s: GameState): void {
  for (const k in s.flags) {
    if (!k.startsWith('people:')) continue; const p = k.split(':'), a = p[1]!, v = s.flags[k];
    if (['cool', 'rum', 'lendAsk', 'ready', 'retire', 'retiring', 'mc', 'talk', 'stc', 'agr', 'bluff'].includes(a)) { if (typeof v === 'number' ? v < s.year - 1 : typeof v === 'string' && /^\d{4}-/.test(v) && v < s.date) unflag(s, k); }
    else if (a === 'chem' && (!s.drivers[p[2]!] || !s.staff[p[3]!] || s.staff[p[3]!]!.engineerOf !== p[2] && chance(s, 0.4))) unflag(s, k); else if (a === 'since' && !s.staff[p[2]!]) unflag(s, k); else if (a === 'grudge') { const n = Number(v) * 0.55; if (Math.abs(n) < 3 || !s.drivers[p[2]!]) unflag(s, k); else flag(s, k, Math.round(n)); }
    else if (a === 'reprisal' && Number(v) < s.year - 2) unflag(s, k); else if (a === 'champ' && Number(p[3]) < s.year - 30) unflag(s, k);
  }
  flag(s, 'people:wordBroken', Math.round(numFlag(s, 'people:wordBroken') * 0.6));
}
function onPlayerTeamChange(s: GameState, from: TeamId | null, to: TeamId): void {
  for (const n of s.market.negotiations) if (n.status === 'open' || n.status === 'agreed') n.status = 'expired'; s.market.scouting = []; for (const c of s.commitments) if (c.status === 'open' && c.metric.startsWith('people:')) c.status = 'void';
  const t = s.teams[to]!; for (const id of [...t.staff]) if (s.staff[id]?.role === 'teamPrincipal') { t.staff = t.staff.filter(x => x !== id); const p = s.staff[id]!; delete p.team; delete p.contract; } for (const id of t.staff) { const p = s.staff[id]; if (p) p.scouted = 1; } for (const id of [...t.drivers, t.reserve, ...t.academy]) if (id && s.drivers[id]) s.drivers[id]!.scouted = Math.max(s.drivers[id]!.scouted, 0.8);
  if (from && s.teams[from] && !s.teams[from]!.isPlayer) replaceTeamPrincipal(s, from); log(s, 'people', `el jugador pasa a ${to}`);
}

export const subsystem: Subsystem = {
  init, onDay, onWeek, onSessionDone, onSeasonStart, onPlayerTeamChange,
  onMonth(s) { driversMonth(s); staffMonth(s); academiesMonth(s); readyMail(s); checkExitClauses(s); if (monthOf(s.date) >= 6 && monthOf(s.date) <= 11) comebacks(s); },
  onRoundDone(s) { driversRound(s); pitRound(s); chemistryRound(s); },
  onSeasonEnd: seasonEnd,
  onEvent(s, e) { if (e.type === 'people:bid' && typeof e.data?.driver === 'string') resolveBid(s, e.data.driver); },
  onSeatChange(s, team) { pairEngineers(s, team); },
};
export const peopleApi: PeopleApi = {
  visibleAttrs, overall, marketDrivers, marketStaff, openNegotiation, offer, closeNegotiation, releaseDriver, releaseStaff, swapDrivers, setDriverStatus, signAcademy, releaseAcademy, placeJunior, assignScout, scoutTrips, seatBoard, setHouseRules, setPitTraining,
  releaseCost, staffReleaseCost, staffBuyout, staffInterest, expectedPos, evalOf, duelHeat, chemistry, engineerRating, staffEffect, personEffect, crewFor, pitForecast, superLicenceOk, superPoints, academySlots, academyCost, seatPrice, juniorTeamName, juniorTeamLevel,
  rookieEligible, rookieFP1Pending, promiseText, tpcTest: (s, id) => tpcTest(s, id), promoteStaff, offerReading, pitCrews,
};
/** Asiento de carrera. Lo usa el núcleo para suplentes y arranque de partida. */
export const setSeat = setSeatCore;

export { crewFor, replaceTeamPrincipal, contractIn, fail, player, upcomingRound };
export { sampleStop, pitPractice } from './pit';
export { staffEffect, engineerRating, chemistry, poachStaff, hireStaff, promoteInternal, staffInterest, staffAsk, staffReleaseCost } from './staff';
export { sessionDriver, duelHeat, evalOf, expectedPos } from './drivers';
export { substituteFor, setCarDriver, releaseCost, fullName } from './seats';
export { rookieEligible, rookieFP1Pending, tpcTest, academyVisit, simSession, academySlots, academyCost, seatPrice } from './academy';
export { recruitTalk, judge, activeNeg } from './negotiation';
export { makePromise, promiseStaff, keepPromise, breakPromise, renegotiateCommitment, promiseText } from './commitments';
export { peopleAction, oneOnOne, dinner } from './actions';
export { recordOverride, wallDistrust, backCrew, podiumGuest, breakRule, RULE_TEXT } from './dynamics';
export { juniorTeamName, juniorTeamLevel } from './juniors';
export { knowledgeOf, SCOUT_REGIONS } from './scouting';
export { marketSalary, interestIn, superLicenceOk, superPoints } from './model';
