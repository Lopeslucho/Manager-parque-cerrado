/** Respuestas del jugador a correos de gente, charlas y las listas del mercado. */
import type { ActionResult, Driver, DriverId, GameState, InboxItem, Staff, StaffRole } from '../../types';
import { addDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { chance } from '../../util/rng';
import { addInbox, addMoment, fail, flag, logDecision, moraleEvent, numFlag, ok, player, unflag } from '../common';
import { ageOf, has, hasSeat, interestIn, isRaceRole, teamOutlook } from './model';
import { academyInterest, autoPlace } from './academy';
import { renegotiateCommitment } from './commitments';
import { backCrew, ownCrew, ruleVerdict } from './dynamics';
import { duelHeat, relMateBoth } from './drivers';
import { lend, refuseSale, sellNow } from './market';
import { askSalary, openNegotiation } from './negotiation';
import { pitSub } from './pit';
import { fullName } from './seats';
import { seenOverall } from './scouting';
import { ROLE_ES, hireStaff, matchOffer, promoteInternal, roleStaff, staffAsk, staffBuyout, staffInterest } from './staff';

/** Correos con choices `people:<acción>:<args>`. La llama mundo (chooseInbox), también con la opción por defecto. */
export function peopleAction(s: GameState, action: string, item?: InboxItem): ActionResult {
  const [, act = '', a = '', b = '', c = ''] = action.split(':'), d = s.drivers[a]; void item;
  switch (act) {
    case 'renegotiate': return renegotiateCommitment(s, a);
    case 'promoteInternal': { const role = a as StaffRole; if (!(role in ROLE_ES)) return fail('Ese puesto no existe'); if (roleStaff(s, s.playerTeam, role).length >= (role === 'raceEngineer' || role === 'scout' ? 2 : 1)) return fail('Ese puesto ya está cubierto'); const p = promoteInternal(s, s.playerTeam, role); addInbox(s, { kind: 'staff', from: 'Recursos humanos', fromRole: 'Personal', subject: `${p.name} asume la ${ROLE_ES[role]}`, body: `Viene de adentro, conoce a todos y arranca hoy. Le va a faltar experiencia en algunas cosas, pero el resto del área lo tomó bien.`, link: { screen: 'staff', id: p.id } }); return ok(); }
    case 'matchStaff': { const p = s.staff[a]; if (!p || p.team !== s.playerTeam) return ok(); const stay = matchOffer(s, a, b, Number(c)); return ok(undefined, stay ? 'people.staffStays' : 'people.staffLeaves'); }
    case 'letStaff': { const p = s.staff[a]; if (!p || p.team !== s.playerTeam || p.next) return ok(); hireStaff(s, p, b, { salaryM: Number(c), years: 3, role: p.role, buyoutM: staffBuyout(s, p) }); return ok(); }
    case 'pitSub': pitSub(s, a); return ok();
    case 'sell': return sellNow(s, a) ? ok() : fail('La oferta ya no está sobre la mesa');
    case 'refuse': refuseSale(s, a); return ok();
    case 'renew': { if (!d) return ok(); const r = openNegotiation(s, 'driver', a, s.year + 1, d.contract && isRaceRole(d.contract.role) ? d.contract.role === 'loan' ? 'equal' : d.contract.role : 'equal'); return r.ok ? ok() : r; }
    case 'letGo': if (d) moraleEvent(s, a, -4, 'mor.contractStalled'); return ok();
    case 'lend': return lend(s, a, b) ? ok() : fail('Ya no tienen lugar para él');
    case 'noLend': if (d && !hasSeat(s, a)) moraleEvent(s, a, has(d, 'loyal') ? -3 : -8, 'mor.contractRejected'); return ok();
    case 'farewell': if (d) { d.relTeam = clamp(d.relTeam + 15, -100, 100); moraleEvent(s, a, 8, 'mor.bossBacked'); addMoment(s, 7, 'mom.retirement', { piloto: d.last }); for (const m of player(s).drivers) if (m && m !== a && has(d, 'mentor')) { const x = s.drivers[m]!; x.confidence = clamp(x.confidence + 3, 0, 100); } } return ok();
    case 'oneMore': return oneMore(s, d);
    case 'academyPlan': autoPlace(s); return ok();
    case 'rule': ruleVerdict(s, a, b, c); return ok();
    case 'backCrew': backCrew(s, a); return ok();
    case 'ownCrew': ownCrew(s, a); return ok();
    default: return fail(`Acción desconocida: ${act}`);
  }
}
function oneMore(s: GameState, d: Driver | undefined): ActionResult {
  if (!d) return ok(); const p = clamp(0.12 + d.relTeam / 260 + (teamOutlook(s, s.playerTeam) - 60) / 160 + (d.morale - 60) / 200 - Math.max(0, ageOf(s, d) - 39) * 0.08, 0.02, 0.7);
  if (chance(s, p)) { unflag(s, `people:retire:${d.id}`); unflag(s, `people:retiring:${d.id}`); d.retireIntent = clamp(d.retireIntent - 30, 0, 100); addInbox(s, { kind: 'driver', from: fullName(d), fromRole: 'Piloto', subject: 'Un año más', body: 'Lo volví a pensar después de nuestra charla. Todavía me levanto con ganas de subirme al auto, y eso dice algo. Un año más. Sentate con mi representante y arreglemos los papeles.', link: { screen: 'drivers', id: d.id } }); return ok(undefined, 'people.oneMoreYes'); }
  moraleEvent(s, d.id, -2, 'mor.talkBad'); addInbox(s, { kind: 'driver', from: fullName(d), fromRole: 'Piloto', subject: 'La decisión está tomada', body: 'Te agradezco que lo intentes, de verdad. Pero prefiero irme cuando todavía me duele irme. Disfrutemos lo que queda.', link: { screen: 'drivers', id: d.id } }); return ok(undefined, 'people.oneMoreNo');
}

// ───────────── Charlas de la agenda ─────────────
/** Charla a solas con un piloto. quality 0-1 = qué tan bien la llevó el jefe. Hablar mucho sin novedades cansa. */
export function oneOnOne(s: GameState, id: DriverId, quality: number): { delta: number } {
  const d = s.drivers[id]; if (!d) return { delta: 0 }; const k = `people:talk:${id}`, last = s.flags[k], often = typeof last === 'string' && last > s.date.slice(0, 7) ? 0.4 : 1, q = quality - 0.32, low = d.morale < 50 ? 1.4 : 1, delta = Math.round((q > 0 ? q * 14 * low * often : q * 12) * 10) / 10;
  if (Math.abs(delta) >= 0.4) moraleEvent(s, id, delta, delta > 0 ? 'mor.talkGood' : 'mor.talkBad'); d.relTeam = clamp(d.relTeam + (q > 0 ? q * 12 * often : q * 10), -100, 100); if (q > 0) d.confidence = clamp(d.confidence + q * 5, 0, 100); flag(s, k, s.date); return { delta };
}
/** Cena con los dos pilotos: sirve para bajar un duelo, si ya no es una guerra. */
export function dinner(s: GameState, quality = 0.5): { delta: number } {
  const [a, b] = player(s).drivers; if (!a || !b) return { delta: 0 }; const heat = duelHeat(s, s.playerTeam), delta = Math.round((quality * 16 - (heat > 75 ? 8 : 2)) * 10) / 10; relMateBoth(s, a, b, delta); for (const id of [a, b]) moraleEvent(s, id, delta > 0 ? 2 : -2, delta > 0 ? 'mor.talkGood' : 'mor.talkBad'); return { delta };
}

// ───────────── Mercado: lo que ve el jugador ─────────────
export function marketDrivers(s: GameState, f: { series?: string; free?: boolean; maxSalaryM?: number; maxAge?: number } = {}): { driver: Driver; interest: number; askSalaryM: number; reason: string }[] {
  const t = player(s), out: { driver: Driver; interest: number; askSalaryM: number; reason: string }[] = [];
  for (const id in s.drivers) {
    const d = s.drivers[id]!; if (d.series === 'RETIRED' || (f.series && d.series !== f.series) || (f.maxAge !== undefined && ageOf(s, d) > f.maxAge)) continue; if (f.free && (d.nextContract || (d.contract && d.contract.until > s.year))) continue;
    const kid = (d.series === 'F2' || d.series === 'F3') && !d.career.starts && ageOf(s, d) <= 22, it = interestIn(s, d, t), v = kid && !d.contract ? academyInterest(s, d, t) : it.value, ask = askSalary(s, d, 'equal', it.value); if (f.maxSalaryM !== undefined && ask > f.maxSalaryM) continue;
    out.push({ driver: d, interest: Math.round(v), askSalaryM: ask, reason: it.reason });
  }
  return out.map(x => ({ x, k: seenOverall(s, x.driver) })).sort((a, b) => b.k - a.k).map(e => e.x);
}
export function marketStaff(s: GameState, role?: StaffRole): { staff: Staff; interest: number; askSalaryM: number }[] {
  return Object.values(s.staff).filter(p => (!role || p.role === role) && !(p.role === 'teamPrincipal')).map(p => { const interest = Math.round(staffInterest(s, p, s.playerTeam)); return { staff: p, interest, askSalaryM: staffAsk(s, p, s.playerTeam, interest) }; }).sort((a, b) => b.interest - a.interest);
}

// ───────────── Cuaderno del jefe: qué pasó con cada decisión de gente ─────────────
export function reviewDecisions(s: GameState, seen: (id: DriverId) => number | null, staff: (id: string) => number | null): void {
  for (const r of s.decisions) {
    if (r.actual !== undefined || !r.expected.metric.startsWith('people:') || r.reviewOn > addDays(s.date, 7)) continue; const [, m, id = ''] = r.expected.metric.split(':');
    const v = m === 'driver' || m === 'potential' ? seen(id) : m === 'staff' ? staff(id) : m === 'rulesKept' ? Math.max(0, 100 - 25 * (player(s).houseRules?.broken.length ?? 0)) : m === 'release' ? numFlag(s, `people:eval:${id}`) : null; if (v === null) { if (m !== 'commit') { r.actual = r.expected.value; r.causeKey = 'dec.gone'; } continue; }
    r.actual = Math.round(v); const lo = r.expected.lo ?? r.expected.value - 2, hi = r.expected.hi ?? r.expected.value + 2; r.causeKey = m === 'rulesKept' ? (v < lo ? 'dec.rulesBroken' : 'dec.rulesHeld') : v < lo ? 'dec.scoutHigh' : v > hi ? 'dec.scoutLow' : 'dec.asExpected';
  }
}
export { logDecision };
