/** Staff técnico y deportivo: efecto por puesto, contratos, recesos obligatorios, química con el piloto, robo de talento y formación interna. */
import type { ActionResult, DriverId, GameState, Staff, StaffId, StaffRole, Team, TeamId } from '../../types';
import { addDays, ageAt, diffDays, fechaLarga, monthOf } from '../../util/dates';
import { dinero } from '../../util/format';
import { avg, clamp } from '../../util/math';
import { chance, hashSeed, normal, pick, rndInt, rndRange } from '../../util/rng';
import * as business from '../business';
import { addInbox, addLedger, allTeams, delegated, fail, flag, log, moraleEvent, numFlag, ok, player, relTeamsDelta, reportDelegated, staffOf, unflag } from '../common';
import { keepPromise, voidPromises } from './commitments';
import { createStaff, roleRating, staffSalary } from './gen';
import { deserves, priceIndex, teamOutlook } from './model';
import { addRumor } from './market';
import { logMove } from './seats';

export const ROLE_ES: Record<StaffRole, string> = {
  teamPrincipal: 'jefe de equipo', technicalDirector: 'dirección técnica', headAero: 'jefatura de aerodinámica', chiefDesigner: 'jefatura de diseño', headPerformance: 'ingeniería de rendimiento', headStrategy: 'jefatura de estrategia',
  sportingDirector: 'dirección deportiva', raceEngineer: 'ingeniería de pista', pitCrewChief: 'jefatura de boxes', commercialDirector: 'dirección comercial', academyDirector: 'dirección de la academia', scout: 'ojeo', headPU: 'jefatura de motores',
};
/** Puestos que todo equipo necesita y cuántos. */
export const PLANT: [StaffRole, number][] = [['teamPrincipal', 1], ['technicalDirector', 1], ['headAero', 1], ['chiefDesigner', 1], ['headPerformance', 1], ['headStrategy', 1], ['sportingDirector', 1], ['raceEngineer', 2], ['pitCrewChief', 1], ['commercialDirector', 1], ['academyDirector', 1], ['scout', 2]];
/** Receso obligatorio en meses según el puesto: seis es lo normal, los técnicos de primera línea llegan al año. */
const LEAVE: Record<StaffRole, [number, number]> = { teamPrincipal: [6, 12], technicalDirector: [9, 12], headAero: [8, 12], chiefDesigner: [6, 12], headPerformance: [6, 9], headStrategy: [6, 9], sportingDirector: [6, 9], raceEngineer: [6, 6], pitCrewChief: [6, 6], commercialDirector: [6, 6], academyDirector: [6, 6], scout: [6, 6], headPU: [6, 12] };
const TOP: ReadonlySet<StaffRole> = new Set<StaffRole>(['teamPrincipal', 'technicalDirector', 'headAero', 'chiefDesigner', 'headPU', 'headPerformance']);

export const roleStaff = (s: GameState, team: TeamId, role: StaffRole): Staff[] => s.teams[team]!.staff.map(id => s.staff[id]).filter((p): p is Staff => !!p && p.role === role);
export const homegrown = (t: Team): number => 50 + t.reputation * 0.28 + t.facilities.hq.level * 0.9;

// ───────────── Efecto ─────────────
/** Rendimiento de una persona hoy: capacidad del puesto, ánimo y adaptación de los primeros meses. */
export function personEffect(s: GameState, p: Staff, role: StaffRole = p.role): number {
  const since = s.flags[`people:since:${p.id}`], days = typeof since === 'string' ? diffDays(since, s.date) : 999, ramp = days < 120 ? 0.86 + 0.14 * clamp(days / 120, 0, 1) : 1;
  return clamp(roleRating(p, role) * (0.9 + clamp(p.morale, 0, 100) * 0.0016) * ramp, 0, 100);
}
/** Qué tan bien está cubierta un área, 0-100. Vacante = interino mediocre. Todos los subsistemas usan esto. */
export function staffEffect(s: GameState, team: TeamId, role: StaffRole): number {
  const t = s.teams[team]; if (!t) return 45;
  if (role === 'teamPrincipal' && t.isPlayer) { const k = s.manager.skills; return clamp(avg([k.negotiation, k.motivation, k.strategy, k.media, k.politics]), 0, 100); }
  const l = roleStaff(s, team, role); if (!l.length) return role === 'headPU' ? 55 : clamp(homegrown(t) - 24, 25, 60);
  const v = l.map(p => personEffect(s, p)); return role === 'scout' ? Math.max(...v) : avg(v);
}

// ───────────── Ingeniero y piloto ─────────────
const CHEM = (d: DriverId, p: StaffId): string => `people:chem:${d}:${p}`;
/** Química ingeniero-piloto, 0-100. Empieza baja y se construye fin de semana a fin de semana. */
export const chemistry = (s: GameState, d: DriverId, p: StaffId): number => numFlag(s, CHEM(d, p)) || 28;
const affinity = (s: GameState, d: DriverId, p: StaffId): number => ((hashSeed(s.seed, d, p) >>> 0) % 1000) / 1000;
export const engineerFor = (s: GameState, team: TeamId, d: DriverId): Staff | null => roleStaff(s, team, 'raceEngineer').find(p => p.engineerOf === d) ?? null;
/** Calidad de la comunicación con ese auto: ingeniero, química y feedback. */
export function engineerRating(s: GameState, team: TeamId, car: 0 | 1): number {
  const id = s.teams[team]!.cars[car].driverId, own = s.teams[team]!.drivers[car], p = (id ? engineerFor(s, team, id) : null) ?? (own ? engineerFor(s, team, own) : null); if (!p) return clamp(staffEffect(s, team, 'raceEngineer') * 0.8, 0, 100);
  return clamp(personEffect(s, p) * 0.78 + chemistry(s, id ?? '', p.id) * 0.24, 0, 100);
}
/** Cada titular con su ingeniero. El que queda libre sigue con el auto. */
export function pairEngineers(s: GameState, team: TeamId): void {
  const t = s.teams[team]!, l = roleStaff(s, team, 'raceEngineer'); for (const p of l) if (p.engineerOf && !t.drivers.includes(p.engineerOf)) delete p.engineerOf;
  for (const d of t.drivers) if (d && !l.some(p => p.engineerOf === d)) { const free = l.filter(p => !p.engineerOf).sort((a, b) => roleRating(b, 'raceEngineer') - roleRating(a, 'raceEngineer'))[0]; if (free) free.engineerOf = d; }
}
export function chemistryRound(s: GameState): void {
  for (const t of allTeams(s)) for (const c of [0, 1] as const) {
    const d = t.cars[c].driverId, p = d ? engineerFor(s, t.id, d) : null; if (!d || !p) continue; const cap = 58 + affinity(s, d, p.id) * 40, now = chemistry(s, d, p.id), dr = s.drivers[d]!;
    flag(s, CHEM(d, p.id), Math.round(clamp(now + (cap - now) * 0.085 + (dr.morale - 55) * 0.012, 10, 100) * 10) / 10);
  }
}

// ───────────── Interés, precio y contratación ─────────────
export function staffInterest(s: GameState, p: Staff, team: TeamId): number {
  const mine = p.team === team, r = roleRating(p, p.role), out = teamOutlook(s, team), from = p.team ? teamOutlook(s, p.team) : 35, loyal = (p.traits.includes('loyal') ? 14 : 0) + (p.team === s.playerTeam ? Math.min(numFlag(s, `people:podium:${p.id}`), 2) * 5 : 0);
  if (mine) return clamp(58 + (p.morale - 58) * 0.7 + loyal - numFlag(s, `biz.unpaid.${team}`) * 12, 0, 100);
  return clamp(48 + (out - from) * 0.42 - (p.morale - 55) * 0.45 - loyal * (p.team ? 1 : 0) + (p.team ? 0 : 20) - Math.max(0, deserves(r + 2) - out) * 0.2 + (s.teams[team]!.isPlayer ? (s.manager.reputation - 50) * 0.14 : 0) - numFlag(s, `biz.unpaid.${team}`) * 12, 0, 100);
}
export const staffAsk = (s: GameState, p: Staff, team: TeamId, interest = staffInterest(s, p, team)): number => Math.max(0.06, Math.round(Math.max(staffSalary(p.role, roleRating(p, p.role), priceIndex(s.year)) * (1.08 + clamp(55 - interest, -20, 40) / 110), (p.contract?.salaryM ?? 0) * (p.team === team ? 1.03 : 1.15)) * 100) / 100);
/** Compensación al equipo de origen por liberar a alguien con contrato. */
export const staffBuyout = (s: GameState, p: Staff): number => (!p.contract || p.contract.until < s.year ? 0 : Math.round(p.contract.salaryM * (0.35 + 0.3 * (p.contract.until - s.year)) * 100) / 100);

/** Lo que queda libre de la masa salarial que el equipo puede sostener (lo fija negocio). */
export function staffRoom(s: GameState, team: TeamId): number { return business.salaryBudget(s, team).staffM - s.teams[team]!.staff.reduce((a, id) => a + (s.staff[id]?.contract?.salaryM ?? 0), 0); }

export interface StaffTerms { salaryM: number; years: number; role: StaffRole; signOnM?: number; buyoutM?: number }
/** Firma: renueva, suma a un libre o le saca gente a un rival. En ese caso cumple el receso antes de entrar. */
export function hireStaff(s: GameState, p: Staff, team: TeamId, x: StaffTerms): void {
  const t = s.teams[team]!; if (x.signOnM) addLedger(s, team, 'salStaff', -x.signOnM, { noteKey: 'led.signOn', vars: { piloto: p.name } });
  if (p.team === team) {
    if (x.salaryM > (p.contract?.salaryM ?? 0) * 1.04) keepPromise(s, p.id, 'raise'); if (x.role !== p.role) { keepPromise(s, p.id, 'promotion'); p.role = x.role; p.morale = clamp(p.morale + 10, 0, 100); if (x.role !== 'raceEngineer') delete p.engineerOf; }
    p.contract = { salaryM: x.salaryM, until: s.year + x.years, from: s.year }; p.morale = clamp(p.morale + 7, 0, 100); return;
  }
  const old = p.team, buy = x.buyoutM ?? 0; if (buy && old) { addLedger(s, team, 'salStaff', -buy, { noteKey: 'led.buyout', vars: { piloto: p.name } }); addLedger(s, old, 'other_in', buy, { noteKey: 'led.buyoutIn', vars: { piloto: p.name } }); }
  const [lo, hi] = LEAVE[p.role], paid = buy > 0 && buy >= staffBuyout(s, p) * 0.95, months = old ? clamp(rndInt(s, lo, hi) - (paid ? 2 : 0), 6, 12) : 0;
  let from = old ? addDays(s.date, months * 30) : addDays(s.date, 10); if (p.gardeningUntil && p.gardeningUntil > from) from = p.gardeningUntil;
  flag(s, `people:stc:${p.id}`, JSON.stringify({ salaryM: x.salaryM, years: x.years, role: x.role })); p.next = { team, from };
  if (old) { leaveTeam(s, p, from); relTeamsDelta(s, team, old, TOP.has(p.role) ? -14 : -6); flag(s, `people:reprisal:${old}:${team}`, s.year); logMove(s, p.id, 'staffLeave', { from: old, to: team, salaryM: x.salaryM }); }
  logMove(s, p.id, 'staffSign', { ...(old ? { from: old } : {}), to: team, salaryM: x.salaryM });
  if (t.isPlayer) { p.scouted = Math.max(p.scouted, 0.7); reportTo(s, `${p.name} se suma el ${fechaLarga(from)}`, old ? `Firmó. ${s.teams[old]!.name} le pidió que se fuera hoy mismo: cumple el preaviso y entra a la fábrica el ${fechaLarga(from)}. Hasta entonces no puede hablar de trabajo con nadie de acá.` : `Firmó y arranca el ${fechaLarga(from)}.`); }
}
const reportTo = (s: GameState, subject: string, body: string): void => { addInbox(s, { kind: 'staff', from: 'Recursos humanos', fromRole: 'Personal', subject, body, link: { screen: 'staff' } }); };
/** Deja su equipo: vacante, y el vestuario lo siente. */
function leaveTeam(s: GameState, p: Staff, gardening: string | null): void {
  const t = p.team ? s.teams[p.team] : undefined; if (t) {
    t.staff = t.staff.filter(x => x !== p.id); const big = TOP.has(p.role); for (const id of t.staff) { const q = s.staff[id]; if (q) q.morale = clamp(q.morale - (big ? 3 : 1), 0, 100); }
    if (p.role === 'raceEngineer' && p.engineerOf) { moraleEvent(s, p.engineerOf, -6, 'mor.engineerChange', { staff: p.name }); delete p.engineerOf; } else if (p.role === 'technicalDirector') for (const d of t.drivers) if (d) moraleEvent(s, d, -3, 'mor.staffLeft', { staff: p.name });
    flag(s, `people:vac:${t.id}:${p.role}`, s.date); if (t.isPlayer) { voidPromises(s, p.id); vacancyMail(s, p); }
  }
  delete p.team; delete p.contract; if (gardening) p.gardeningUntil = gardening;
}
function vacancyMail(s: GameState, p: Staff): void {
  addInbox(s, {
    kind: 'staff', from: 'Recursos humanos', fromRole: 'Personal', urgent: TOP.has(p.role), subject: `Queda vacante la ${ROLE_ES[p.role]}`, link: { screen: 'staff' }, expires: addDays(s.date, 45), defaultChoice: 'intern',
    body: `${p.name} ya no trabaja acá. Mientras no haya reemplazo, el puesto lo cubre un interino y el área rinde bastante menos.\n\nPodés salir al mercado, que lleva meses si la persona tiene contrato, o subir a alguien de la casa hoy mismo.`,
    choices: [{ id: 'market', label: 'Buscar afuera', hint: 'Mejor nivel posible, pero con preavisos de seis meses a un año' }, { id: 'intern', label: 'Ascender a alguien de adentro', hint: 'Arranca ya; menos experiencia, mucho compromiso', action: `people:promoteInternal:${p.role}` }],
  });
}
function joinTeam(s: GameState, p: Staff): void {
  const n = p.next!, t = s.teams[n.team], raw = s.flags[`people:stc:${p.id}`], x = typeof raw === 'string' ? (JSON.parse(raw) as StaffTerms) : { salaryM: staffAsk(s, p, n.team), years: 2, role: p.role }; unflag(s, `people:stc:${p.id}`); delete p.next; delete p.gardeningUntil; if (!t) return;
  const max = PLANT.find(r => r[0] === x.role)?.[1] ?? 1, now = roleStaff(s, t.id, x.role); if (now.length >= max) { const out = [...now].sort((a, b) => roleRating(a, x.role) - roleRating(b, x.role))[0]!; dismissStaff(s, out, true); }
  p.team = t.id; p.role = x.role; p.contract = { salaryM: x.salaryM, until: s.year + x.years, from: s.year }; p.morale = 72; t.staff.push(p.id); flag(s, `people:since:${p.id}`, s.date); unflag(s, `people:vac:${t.id}:${x.role}`); if (x.role === 'raceEngineer') pairEngineers(s, t.id);
  if (t.isPlayer) { p.scouted = 1; reportTo(s, `${p.name} empezó hoy`, `Ya está en la fábrica como responsable de ${ROLE_ES[x.role]}. Los primeros meses son de adaptación: el rendimiento pleno llega de a poco.`); }
}
/** Rescisión: lo que falta del año más la mitad de lo restante. Queda en receso seis meses. */
export const staffReleaseCost = (s: GameState, p: Staff): number => { const c = p.contract; if (!c) return 0; return Math.round((c.salaryM * clamp(diffDays(s.date, `${s.year}-12-31`) / 365, 0, 1) + c.salaryM * 0.5 * Math.max(0, c.until - s.year)) * 100) / 100; };
export function dismissStaff(s: GameState, p: Staff, quiet = false): number {
  const t = p.team; if (!t) return 0; const cost = staffReleaseCost(s, p); if (cost) addLedger(s, t, 'salStaff', -cost, { inCap: false, noteKey: 'led.release', vars: { piloto: p.name } }); logMove(s, p.id, 'staffRelease', { from: t });
  if (quiet) { const T = s.teams[t]!; T.staff = T.staff.filter(x => x !== p.id); delete p.team; delete p.contract; delete p.engineerOf; p.gardeningUntil = addDays(s.date, 180); if (T.isPlayer) voidPromises(s, p.id); } else leaveTeam(s, p, addDays(s.date, 180)); p.morale = 45; return cost;
}
export function releaseStaff(s: GameState, id: StaffId): ActionResult<{ costM: number }> {
  const p = s.staff[id]; if (!p || p.team !== s.playerTeam) return fail('Esa persona no trabaja en tu equipo'); const cost = staffReleaseCost(s, p); if (cost > player(s).finance.cashM + 2) return fail(`La indemnización es de ${dinero(cost)} y no hay caja para pagarla`); dismissStaff(s, p); return ok({ costM: cost });
}
/** Formación interna: siempre hay alguien en la casa listo para subir, con nivel acorde al equipo. */
export function promoteInternal(s: GameState, team: TeamId, role: StaffRole): Staff {
  const t = s.teams[team]!, r = clamp(homegrown(t) - 6 + normal(s, 0, 6), 32, 87), p = createStaff(s, role, r, { team, age: rndRange(s, 32, 47) }); p.contract = { salaryM: Math.round(staffSalary(role, r, priceIndex(s.year)) * 85) / 100 || 0.06, until: s.year + rndInt(s, 2, 3), from: s.year }; p.morale = 78; p.traits = ['loyal']; t.staff.push(p.id);
  flag(s, `people:since:${p.id}`, addDays(s.date, -40)); unflag(s, `people:vac:${team}:${role}`); if (role === 'raceEngineer') pairEngineers(s, team); return p;
}

/** Promoción interna pedida por el jugador para un puesto vacante. */
export function promoteStaff(s: GameState, role: StaffRole): ActionResult<{ staffId: StaffId }> {
  if (s.manager.unemployed) return fail('Hoy no dirigís ningún equipo'); if (!(role in ROLE_ES) || role === 'teamPrincipal') return fail('Ese puesto no se cubre desde adentro'); if (role === 'headPU' && !player(s).pu.works) return fail('Sólo un equipo con motor propio tiene jefatura de motores');
  if (roleStaff(s, s.playerTeam, role).length >= (PLANT.find(r => r[0] === role)?.[1] ?? 1)) return fail('Ese puesto ya está cubierto'); return ok({ staffId: promoteInternal(s, s.playerTeam, role).id });
}

// ───────────── Jefes de equipo de la IA ─────────────
/** El directorio echó al jefe: receso de seis meses para el que sale; entra uno libre o asciende el director deportivo. */
export function replaceTeamPrincipal(s: GameState, team: TeamId): Staff | null {
  const t = s.teams[team]!; if (t.isPlayer) return null; const old = staffOf(s, team, 'teamPrincipal'); if (old) dismissStaff(s, old, true);
  const free = Object.values(s.staff).filter(p => !p.team && !p.next && p.role === 'teamPrincipal' && p.id !== old?.id && (!p.gardeningUntil || p.gardeningUntil <= s.date) && staffInterest(s, p, team) > 40).sort((a, b) => roleRating(b, 'teamPrincipal') - roleRating(a, 'teamPrincipal'))[0], sport = staffOf(s, team, 'sportingDirector');
  if (free && (!sport || roleRating(free, 'teamPrincipal') > roleRating(sport, 'teamPrincipal') + 4)) { free.next = { team, from: s.date }; flag(s, `people:stc:${free.id}`, JSON.stringify({ salaryM: staffAsk(s, free, team), years: 3, role: 'teamPrincipal' })); logMove(s, free.id, 'staffSign', { to: team }); joinTeam(s, free); return free; }
  if (sport) { sport.role = 'teamPrincipal'; sport.contract = { salaryM: staffSalary('teamPrincipal', roleRating(sport, 'teamPrincipal'), priceIndex(s.year)), until: s.year + 2, from: s.year }; sport.morale = 80; logMove(s, sport.id, 'staffSign', { from: team, to: team }); promoteInternal(s, team, 'sportingDirector'); return sport; }
  return promoteInternal(s, team, 'teamPrincipal');
}

// ───────────── Robo de talento ─────────────
/** Un equipo de la IA va por alguien. Si es gente del jugador, primero le llega el aviso y puede igualar. Con un pacto vigente (`world:pact.<equipo>`) no lo llama. */
export function poachStaff(s: GameState, id: StaffId, by: TeamId): boolean {
  const p = s.staff[id], t = s.teams[by]; if (!p || !p.team || p.next || !t || p.team === by || (p.team === s.playerTeam && s.date <= String(s.flags[`world:pact.${by}`] ?? ''))) return false; const ask = staffAsk(s, p, by), from = p.team;
  if (from !== s.playerTeam) { hireStaff(s, p, by, { salaryM: ask, years: rndInt(s, 2, 4), role: p.role, buyoutM: staffBuyout(s, p) }); return true; }
  const match = Math.round(Math.max(ask * 1.02, (p.contract?.salaryM ?? 0.1) * 1.12) * 100) / 100;
  // Recursos humanos iguala si la persona lo vale y la masa salarial lo aguanta; si no, la deja ir y cobra
  if (delegated(s, 'staff', { costM: match, touches: ['armonia'] })) { if (staffInterest(s, p, from) > 35 && match <= staffSalary(p.role, roleRating(p, p.role), priceIndex(s.year)) * 1.45 && match - (p.contract?.salaryM ?? 0) <= Math.max(0.15, staffRoom(s, from))) { hireStaff(s, p, from, { salaryM: match, years: 3, role: p.role }); reportDelegated(s, 'staff', `${t.name} quiso llevarse a ${p.name}. Se igualó la oferta: ${dinero(match)} por año.`); } else hireStaff(s, p, by, { salaryM: ask, years: 3, role: p.role, buyoutM: staffBuyout(s, p) }); return true; }
  addInbox(s, {
    kind: 'staff', from: p.name, fromRole: ROLE_ES[p.role], urgent: TOP.has(p.role), subject: `Me llamaron de ${t.name}`, link: { screen: 'staff', id }, expires: addDays(s.date, 9), defaultChoice: 'let',
    body: `Prefiero decírtelo yo: ${t.name} me ofreció la ${ROLE_ES[p.role]} por ${dinero(ask)} al año${ask > (p.contract?.salaryM ?? 0) * 1.3 ? ', bastante más de lo que gano acá' : ''}. ${p.morale > 60 ? 'Estoy bien en este equipo, pero es una propuesta seria.' : 'La verdad es que hace rato que no la paso bien, y lo estoy pensando.'}\n\nLes contesto en una semana.`,
    choices: [{ id: 'match', label: `Igualar: ${dinero(match)} al año`, hint: 'Se queda si todavía cree en el proyecto; otros van a pedir lo mismo', action: `people:matchStaff:${id}:${by}:${match}` }, { id: 'let', label: 'Aceptar la salida', hint: `Cobrás ${dinero(staffBuyout(s, p))} y cumple el preaviso antes de empezar allá`, action: `people:letStaff:${id}:${by}:${ask}` }],
  }); return true;
}
export function matchOffer(s: GameState, id: StaffId, by: TeamId, salaryM: number): boolean {
  const p = s.staff[id]; if (!p || p.team !== s.playerTeam) return false; const stay = chance(s, clamp((staffInterest(s, p, s.playerTeam) - 18) / 55, 0.05, 0.97));
  if (!stay) { hireStaff(s, p, by, { salaryM: salaryM * 1.05, years: 3, role: p.role, buyoutM: staffBuyout(s, p) }); return false; }
  hireStaff(s, p, s.playerTeam, { salaryM, years: 3, role: p.role }); for (const q of roleStaff(s, s.playerTeam, p.role)) if (q !== p && (q.contract?.salaryM ?? 0) < salaryM * 0.8) q.morale = clamp(q.morale - 5, 0, 100); return true;
}
function poachMonth(s: GameState): void {
  const m = monthOf(s.date), k = m >= 5 && m <= 11 ? 1 : 0.5;
  for (const t of allTeams(s)) {
    if (t.isPlayer || !chance(s, 0.13 * k * (0.6 + t.aiProfile.spend))) continue;
    const role = pick(s, (['technicalDirector', 'headAero', 'headAero', 'chiefDesigner', 'headPerformance', 'headStrategy', 'raceEngineer', 'sportingDirector', 'pitCrewChief', 'commercialDirector'] as StaffRole[])), own = Math.min(...roleStaff(s, t.id, role).map(p => roleRating(p, role)), 90);
    const revenge = allTeams(s).find(x => numFlag(s, `people:reprisal:${t.id}:${x.id}`) >= s.year - 1 && x.id !== t.id);
    const list = Object.values(s.staff).filter(p => p.role === role && p.team && p.team !== t.id && !(p.team === s.playerTeam && s.date <= String(s.flags[`world:pact.${t.id}`] ?? '')) && !p.next && (p.contract ? s.year - p.contract.from >= 1 || p.contract.until <= s.year : true)).map(p => ({ p, v: roleRating(p, role) + (staffInterest(s, p, t.id) - 50) * 0.25 + (revenge?.id === p.team ? 5 : 0) })).filter(x => roleRating(x.p, role) > own + 5 && staffInterest(s, x.p, t.id) > 52).sort((a, b) => b.v - a.v);
    const c = list[0]?.p; if (!c) continue; if (chance(s, 0.4)) addRumor(s, 'rum.staffTo', { staff: c.name, rol: ROLE_ES[role], equipo: s.teams[c.team!]!.name, rival: t.name }, 0.8, [c.id, t.id]); poachStaff(s, c.id, t.id); log(s, 'people', `${t.id} va por ${c.name} (${role})`);
  }
}

// ───────────── Ganchos ─────────────
export function staffDay(s: GameState): void { for (const id in s.staff) { const p = s.staff[id]!; if (p.next && p.next.from <= s.date) joinTeam(s, p); else if (!p.next && !p.team && p.gardeningUntil && p.gardeningUntil <= s.date) delete p.gardeningUntil; } }
export function staffWeek(s: GameState): void {
  for (const t of allTeams(s)) {
    const base = clamp(56 + (teamOutlook(s, t.id) - t.reputation) * 0.25 + (t.isPlayer ? ((s.climate?.factoryMorale ?? 60) - 55) * 0.35 : 6) - numFlag(s, `biz.unpaid.${t.id}`) * 14, 15, 85); for (const id of t.staff) { const p = s.staff[id]; if (p) p.morale = clamp(p.morale + (base + (p.traits.includes('loyal') ? 6 : 0) - p.morale) * 0.04, 0, 100); }
    if (!t.isPlayer) for (const [role] of PLANT) { const v = s.flags[`people:vac:${t.id}:${role}`]; if (typeof v !== 'string' || diffDays(v, s.date) < 25) continue; if (roleStaff(s, t.id, role).length >= (PLANT.find(r => r[0] === role)?.[1] ?? 1)) { unflag(s, `people:vac:${t.id}:${role}`); continue; } if (Object.values(s.staff).some(p => p.next?.team === t.id && p.role === role) && diffDays(v, s.date) < 200) continue; fillVacancy(s, t.id, role); }
  }
}
function fillVacancy(s: GameState, team: TeamId, role: StaffRole): void {
  const t = s.teams[team]!, need = homegrown(t), free = Object.values(s.staff).filter(p => !p.team && !p.next && p.role === role && (!p.gardeningUntil || p.gardeningUntil < addDays(s.date, 60)) && roleRating(p, role) > need - 6 && staffInterest(s, p, team) > 42).sort((a, b) => roleRating(b, role) - roleRating(a, role))[0];
  if (free && chance(s, 0.6)) hireStaff(s, free, team, { salaryM: staffAsk(s, free, team), years: rndInt(s, 2, 3), role }); else promoteInternal(s, team, role);
}
export function staffMonth(s: GameState): void {
  poachMonth(s);
  for (const t of allTeams(s)) for (const id of t.staff) { // formación y oficio
    const p = s.staff[id]; if (!p) continue; const age = ageAt(p.birth, s.date), hq = t.facilities.hq.level, g = age < 40 ? 0.08 : age < 50 ? 0.04 : age < 58 ? 0.005 : -0.05; for (const k in p.attrs) { const a = p.attrs as unknown as Record<string, number>; a[k] = clamp(a[k]! + g * (0.6 + hq * 0.08) + normal(s, 0, 0.03), 10, 98); }
  }
  if (monthOf(s.date) === 9) {
    const l = player(s).staff.map(id => s.staff[id]!).filter(p => p?.contract && p.contract.until <= s.year); if (l.length && !delegated(s, 'staff')) addInbox(s, { kind: 'staff', from: 'Recursos humanos', fromRole: 'Personal', subject: `${l.length === 1 ? 'Vence un contrato' : `Vencen ${l.length} contratos`} a fin de año`, link: { screen: 'staff' }, body: `Si no renovás antes del 31 de diciembre, quedan libres y no hay preaviso que frene a nadie:\n\n${l.map(p => `· ${p.name}, ${ROLE_ES[p.role]}: gana ${dinero(p.contract!.salaryM)}`).join('\n')}` });
  }
}
/** Fin de año: vencen contratos (la IA renueva a quien quiere y puede), jubilaciones y recambio del mercado libre. */
export function staffYearEnd(s: GameState): void {
  const auto = delegated(s, 'staff');
  for (const id in s.staff) {
    const p = s.staff[id]!, age = ageAt(p.birth, s.date), t = p.team ? s.teams[p.team] : undefined;
    if (age >= 62 && !p.next && chance(s, clamp((age - 61) * 0.09, 0, 0.8))) { if (t) { const role = p.role, isP = t.isPlayer; leaveTeam(s, p, null); if (!isP) fillVacancy(s, t.id, role); } delete s.staff[id]; continue; }
    if (!t || !p.contract || p.contract.until > s.year) continue;
    const stay = staffInterest(s, p, t.id) > 34 && (t.isPlayer ? auto : roleRating(p, p.role) > homegrown(t) - 12 || chance(s, 0.4));
    if (stay && (!t.isPlayer || auto)) { p.contract = { salaryM: Math.round(((p.contract.salaryM * 1.02 + staffSalary(p.role, roleRating(p, p.role), priceIndex(s.year))) / 2) * 100) / 100, until: s.year + rndInt(s, 1, 4), from: p.contract.from }; if (t.isPlayer) reportDelegated(s, 'staff', `Se renovó a ${p.name} (${ROLE_ES[p.role]}).`); }
    else { const role = p.role, isP = t.isPlayer; leaveTeam(s, p, null); if (!isP) fillVacancy(s, t.id, role); }
  }
  refreshPool(s);
}
/** El mercado libre siempre tiene algo, no siempre bueno. */
export function refreshPool(s: GameState): void {
  for (const [role] of [...PLANT, ['headPU', 1] as [StaffRole, number]]) {
    const free = Object.values(s.staff).filter(p => !p.team && !p.next && p.role === role); for (const p of free) if (p.fictional && free.length > 5 && roleRating(p, role) < 60) delete s.staff[p.id];
    for (let i = free.length; i < 3; i++) createStaff(s, role, clamp(normal(s, 65, 9), 42, 88), { age: rndRange(s, 34, 56) });
  }
}
/** Partida nueva: puestos sin nombre real, parejas ingeniero-piloto y mercado libre. */
export function staffInit(s: GameState): void {
  for (const t of allTeams(s)) {
    if (t.isPlayer) { const b = staffOf(s, t.id, 'teamPrincipal'); if (b) { t.staff = t.staff.filter(x => x !== b.id); delete b.team; delete b.contract; b.gardeningUntil = addDays(s.date, 180); } }
    for (const [role, n] of PLANT) { if (role === 'teamPrincipal' && t.isPlayer) continue; for (let i = roleStaff(s, t.id, role).length; i < n; i++) { const p = createStaff(s, role, clamp(homegrown(t) + normal(s, -1, 4), 40, 88), { team: t.id }); p.contract = { salaryM: staffSalary(role, roleRating(p, role)), until: s.year + rndInt(s, 0, 3), from: s.year - 1 }; t.staff.push(p.id); } }
    if (t.pu.works && !roleStaff(s, t.id, 'headPU').length) { const p = createStaff(s, 'headPU', clamp(homegrown(t) + normal(s, 0, 4), 45, 90), { team: t.id }); p.contract = { salaryM: staffSalary('headPU', roleRating(p, 'headPU')), until: s.year + rndInt(s, 1, 3), from: s.year - 1 }; t.staff.push(p.id); }
    pairEngineers(s, t.id); for (const d of t.drivers) { const e = d ? engineerFor(s, t.id, d) : null; if (d && e) flag(s, CHEM(d, e.id), Math.round(e.fictional ? 34 + affinity(s, d, e.id) * 14 : 48 + affinity(s, d, e.id) * 40)); }
    for (const id of t.staff) { const p = s.staff[id]!; p.morale = clamp(normal(s, 64, 6), 40, 85); p.scouted = t.isPlayer ? 1 : p.fictional ? 0.4 : 0.7; }
  }
  refreshPool(s);
}
