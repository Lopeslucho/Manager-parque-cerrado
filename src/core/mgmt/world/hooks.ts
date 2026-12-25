/**
 * Acciones de código que pueden invocar los textos (`action` de una opción o de un mensaje). Admiten argumentos tras ':' («spendHours:2»).
 * Cada una devuelve una frase con lo que pasó, o '' si no hace falta decir nada. Si no se puede hacer, lo cuenta y no rompe nada.
 */
import type { Actors } from '../../../content/types';
import type { Contract, Driver, FacilityKey, GameState, IntelOp, Investigation, Staff, StaffRole, TeamId } from '../../types';
import { clamp } from '../../util/math';
import { addDays } from '../../util/dates';
import { pick, rnd, rndRange } from '../../util/rng';
import { NAMES } from '../../data';
import { addLedger, addMoment, aiTeams, boardEvent, moraleEvent, newId, player, schedule, staffOf } from '../common';
import { startIntel } from './intel';
import { issueDirective, makeLegal, openInvestigation, protest, riskiest, selfReport } from './legal';
import { biz, ppl, reasonOf, succeeded } from './neighbors';
import { late } from './late';
import { addRumor, teamVars } from './news';
import { driverVars, ROLE } from './vars';

export interface HookCtx { actors: Actors; arg: string; /** la historia o suceso que la llama */ source?: string }
type Hook = (s: GameState, c: HookCtx) => string;

const drv = (s: GameState, c: HookCtx): Driver | null => (c.actors.driver ? s.drivers[c.actors.driver] ?? null : null);
const stf = (s: GameState, c: HookCtx): Staff | null => (c.actors.staff ? s.staff[c.actors.staff] ?? null : null);
const via = (r: unknown, good: string): string => (succeeded(r) ? good : reasonOf(r) || 'No se pudo hacer.');
const num = (c: HookCtx, def: number): number => { const n = Number(c.arg); return Number.isFinite(n) && c.arg !== '' ? n : def; };
const inTeam = (s: GameState, d: Driver): boolean => player(s).drivers.includes(d.id);
function leaveTeam(s: GameState, p: Staff, to?: TeamId): void {
  const t = p.team ? s.teams[p.team] : undefined; if (t) t.staff = t.staff.filter(x => x !== p.id);
  delete p.team; delete p.engineerOf; if (to) { const from = addDays(s.date, Math.round(rndRange(s, 180, 365))); p.next = { team: to, from }; p.gardeningUntil = from; }
  s.market.transferLog.unshift({ date: s.date, who: p.id, ...(t ? { from: t.id } : {}), ...(to ? { to } : {}), kind: to ? 'staffLeave' : 'staffRelease' });
}
const bank = (s: GameState, nat: string): (typeof NAMES)[number] | undefined => NAMES.find(n => n.nat === nat) ?? NAMES[Math.floor(rnd(s) * NAMES.length)];
/** Persona ficticia para el plantel del jugador. */
export function makeStaff(s: GameState, role: StaffRole, level: number): Staff {
  const t = player(s), b = bank(s, t.nat), v = (): number => Math.round(clamp(level + rndRange(s, -9, 9), 25, 92)), woman = rnd(s) < 0.3;
  const p: Staff = {
    id: newId(s, 'st'), name: `${b ? pick(s, woman ? b.firstF : b.firstM) : 'Alex'} ${b ? pick(s, b.last) : 'Moore'}`, nat: b?.nat ?? t.nat, birth: `${s.year - 34 - Math.floor(rnd(s) * 14)}-0${1 + Math.floor(rnd(s) * 9)}-1${Math.floor(rnd(s) * 9)}`, role,
    attrs: { aero: v(), mech: v(), innovation: v(), leadership: v(), strategy: v(), communication: v(), negotiation: v(), scouting: v(), reliability: v() }, team: t.id, contract: { salaryM: role === 'technicalDirector' ? 1.8 : 0.45, until: s.year + 2, from: s.year }, morale: 74, traits: [], fictional: true, scouted: 0.7,
  };
  s.staff[p.id] = p; t.staff.push(p.id); return p;
}

export const HOOKS: Record<string, Hook> = {
  // ── plantel
  fireStaff: (s, c) => { const p = stf(s, c); if (!p || p.team !== s.playerTeam) return ''; const f = ppl('releaseStaff'); if (f) return via(f(s, p.id), `${p.name} dejó el equipo.`); addLedger(s, s.playerTeam, 'salStaff', -(p.contract?.salaryM ?? 0.4) * 0.5, { inCap: false, noteKey: 'led.severance' }); leaveTeam(s, p); addMoment(s, 5, 'mom.staffGone', { staff: p.name, rol: ROLE[p.role] }); return `${p.name} dejó el equipo.`; },
  retainStaff: (s, c) => { const p = stf(s, c); if (!p?.contract) return ''; p.contract.salaryM = Math.round(p.contract.salaryM * 1.25 * 100) / 100; p.contract.until = Math.max(p.contract.until, s.year + 2); delete p.next; p.morale = clamp(p.morale + 10, 0, 100); return `${p.name} se queda hasta ${p.contract.until}, con aumento.`; },
  staffLeaves: (s, c) => { const p = stf(s, c), to = c.actors.team ?? pick(s, aiTeams(s)).id; if (!p || p.team !== s.playerTeam) return ''; const f = ppl('poachStaff'); if (f) f(s, p.id, to); else leaveTeam(s, p, to); addMoment(s, 6, 'mom.staffPoached', { staff: p.name, rol: ROLE[p.role], rival: s.teams[to]?.name ?? '' }); return `${p.name} se va a ${s.teams[to]?.name ?? 'otro equipo'} después del receso obligatorio.`; },
  promoteInternal: (s, c) => { const role = c.arg as StaffRole; if (!(role in ROLE)) return ''; if (staffOf(s, s.playerTeam, role)) return `El puesto de ${ROLE[role]} ya está ocupado.`; const f = ppl('promoteInternal'), p = (f ? f(s, s.playerTeam, role) : makeStaff(s, role, 63)) as Staff; return `${p.name}, de la casa, queda como ${ROLE[role]}.`; },
  swapEngineers: s => { const l = player(s).staff.map(i => s.staff[i]).filter((p): p is Staff => p?.role === 'raceEngineer' && !!p.engineerOf); if (l.length < 2) return ''; [l[0]!.engineerOf, l[1]!.engineerOf] = [l[1]!.engineerOf, l[0]!.engineerOf]; return `${l[0]!.name} y ${l[1]!.name} cambiaron de auto.`; },
  // ── pilotos
  openNegotiation: (s, c) => {
    const p = stf(s, c), d = drv(s, c), f = ppl('openNegotiation'); if (!f) return ''; const target = p && !d ? p.id : d?.id; if (!target) return '';
    const mine = d && inTeam(s, d); return via(f(s, d ? 'driver' : 'staff', target, d ? s.year + 1 : s.year, d ? (mine ? d.contract?.role ?? 'equal' : 'equal') : p!.role), `Negociación abierta con ${d ? `${d.first} ${d.last}` : p!.name}.`);
  },
  releaseDriver: (s, c) => { const d = drv(s, c), f = ppl('releaseDriver'); if (!d || !inTeam(s, d) || !f) return ''; const r = f(s, d.id); if (succeeded(r)) addMoment(s, 8, 'mom.driverSacked', { piloto: d.last }); return via(r, `${d.last} queda afuera del equipo.`); },
  swapDrivers: (s, c) => { const d = drv(s, c), t = player(s), f = ppl('swapDrivers'); if (!d || !inTeam(s, d) || !f) return ''; if (!t.reserve) return 'No tenés piloto de reserva.'; const inn = t.reserve, r = f(s, d.id, inn); if (succeeded(r)) addMoment(s, 7, 'mom.driverSwap', { piloto: d.last, reemplazo: s.drivers[inn]?.last ?? '' }); return via(r, `${s.drivers[inn]?.last ?? 'El reserva'} toma el auto de ${d.last}.`); },
  standIn: (s, c) => { const d = drv(s, c), t = player(s), f = ppl('swapDrivers'); if (!d || !inTeam(s, d) || !f || !t.reserve) return ''; const inn = t.reserve, r = f(s, d.id, inn); if (succeeded(r)) s.flags['world:standIn'] = `${d.id}|${inn}`; return via(r, `${s.drivers[inn]?.last ?? 'El reserva'} corre la próxima fecha en lugar de ${d.last}.`); },
  setFirstDriver: (s, c) => { const d = drv(s, c); if (!d || !inTeam(s, d)) return ''; const f = ppl('setDriverStatus'); if (f) f(s, d.id); player(s).teamOrders = 'firstDriver'; return `${d.last} es primer piloto.`; },
  freeRacing: s => { const f = ppl('setDriverStatus'); if (f) f(s, null); player(s).teamOrders = 'none'; return 'Tus pilotos tienen las mismas prioridades.'; },
  raiseDriver: (s, c) => { const d = drv(s, c); if (!d?.contract) return ''; d.contract.salaryM = Math.round(d.contract.salaryM * 1.15 * 10) / 10; moraleEvent(s, d.id, 4, 'mor.contractSigned'); return `${d.last} pasa a cobrar US$ ${String(d.contract.salaryM).replace('.', ',')} M por año.`; },
  retire: (s, c) => { const d = drv(s, c); if (!d) return ''; d.retireIntent = 1; s.flags[`people:retiring:${d.id}`] = s.year; delete d.nextContract; if (inTeam(s, d)) addMoment(s, 7, 'mom.retirement', { piloto: d.last }); return `${d.last} se retira a fin de año.`; },
  rookieFP1: (s, c) => { const d = drv(s, c); if (!d) return ''; s.flags['world:rookieFP1'] = d.id; return `${d.last} hace la próxima FP1.`; },
  signAcademy: (s, c) => { const d = drv(s, c), f = ppl('signAcademy'); return d && f ? via(f(s, d.id), `${d.last} entra a tu academia.`) : ''; },
  juniorLeaves: (s, c) => { const d = drv(s, c), to = c.actors.team, t = player(s); if (!d || !t.academy.includes(d.id)) return ''; t.academy = t.academy.filter(x => x !== d.id); if (to && s.teams[to]) { d.academy = to; s.teams[to]!.academy.push(d.id); } else delete d.academy; s.market.transferLog.push({ date: s.date, who: d.id, from: t.id, ...(to ? { to } : {}), kind: 'academy' }); return `${d.last} deja tu academia${to ? ` y se va a la de ${s.teams[to]?.name}` : ''}.`; },
  payDriver: (s, c) => {
    const [first = 'Pat', ...rest] = (c.arg || 'Pat Hartley').replace(/_/g, ' ').split(' '), last = rest.join(' ') || 'Hartley', t = player(s), v = (): number => Math.round(rndRange(s, 56, 67)), id = `x-${first}-${last}`.toLowerCase().replace(/[^a-z-]/g, '') + (s.nextId++).toString(36);
    const k: Contract = { team: t.id, from: s.year, until: s.year, salaryM: 0, role: 'reserve', signedOn: s.date };
    s.drivers[id] = { id, first, last, code: last.slice(0, 3).toUpperCase(), nat: t.nat, birth: `${s.year - 23}-05-12`, attrs: { pace: v(), racePace: v(), tyreMgmt: v(), wet: v(), overtaking: v(), defending: v(), consistency: v(), starts: v(), energyMgmt: v(), feedback: v(), adaptability: v(), composure: v(), fitness: v() }, potential: 68, aggression: 55, marketability: 38, traits: ['moneyDriven'], helmet: [t.colors.primary, '#ffffff', t.colors.secondary], fictional: true, series: 'OTHER', contract: k, morale: 80, confidence: 60, form: 50, fatigue: 0, superLicence: [{ year: s.year - 1, points: 40 }], penaltyPoints: [], career: { starts: 0, wins: 0, podiums: 0, poles: 0, fastestLaps: 0, points: 0, titles: 0 }, seasons: [], trackKnowledge: {}, relTeam: 40, relMate: 0, wants: { roleFirst: false, winning: 0.3, money: 0.2, loyalty: 0.5, project: 0.3 }, scouted: 0.8, moraleLog: [], growthRate: 0.4, peakAge: 27, retireIntent: 0 };
    const prev = t.reserve ? s.drivers[t.reserve] : undefined; if (prev && !t.drivers.includes(prev.id)) prev.contract = undefined; t.reserve = id; return `${first} ${last} es tu nuevo piloto de reserva.`;
  },
  promise: (s, c) => {
    const [k = '', n = ''] = c.arg.split(':'), d = drv(s, c), p = stf(s, c), f = ppl('makePromise'), g = ppl('promiseStaff');
    if (d && f && ['seat', 'fp1', 'equalParts', 'topCar', 'firstDriver'].includes(k)) return f(s, d.id, k, s.year + (Number(n) || (k === 'seat' ? 2 : 0))) ? `Tu palabra a ${d.last} queda anotada en el cuaderno, con fecha.` : `Eso ya se lo habías prometido a ${d.last}.`;
    if (p && g && ['raise', 'promotion'].includes(k)) return g(s, p.id, k, Number(n) || 180) ? `Tu palabra a ${p.name} queda anotada en el cuaderno, con fecha.` : `Eso ya se lo habías prometido a ${p.name}.`;
    return '';
  },
  // ── auto y fábrica
  selfReport: s => selfReport(s),
  withdrawPart: s => { const d = riskiest(player(s)); if (!d) return ''; makeLegal(d, 0.3); return `${d.name}: volvés a la versión anterior.`; },
  directive: s => { const d = riskiest(player(s)); if (d) issueDirective(s, d.type); return ''; },
  delayProjects: (s, c) => { const n = num(c, 7); for (const p of player(s).projects) if (p.stage !== 'done') { p.eta = addDays(p.eta, n); p.workDone = Math.max(0, p.workDone - p.workTotal * n / 120); } return `Los proyectos se atrasan unos ${n} días.`; },
  atrCut: (s, c) => { const t = player(s); t.atr.pct = clamp(t.atr.pct - num(c, 5), 30, 130); return 'Te recortaron horas de túnel hasta el próximo período.'; },
  facility: (s, c) => { const [k = '', n = '0'] = c.arg.split(':'), f = player(s).facilities[k as FacilityKey]; if (f) f.condition = clamp(f.condition + Number(n), 0, 100); return ''; },
  // ── política
  protest: (s, c) => { const d = c.actors.team && s.teams[c.actors.team] ? riskiest(s.teams[c.actors.team]!) : null; return c.actors.team && d ? via(protest(s, c.actors.team, d.type), `Protesta presentada contra ${s.teams[c.actors.team]!.name}.`) : ''; },
  investigate: (s, c) => { openInvestigation(s, { accused: s.playerTeam, by: 'fia', subject: (c.arg || 'procedure') as Investigation['subject'], evidence: 30 + rnd(s) * 35, days: 10 }); return ''; },
  intel: (s, c) => (c.actors.team ? via(startIntel(s, { type: c.arg as IntelOp['type'], target: c.actors.team }), 'La operación está en marcha.') : ''),
  // ── plata y dueños
  dropSponsor: (s, c) => { const t = player(s), dl = t.finance.deals.find(d => d.id === c.actors.sponsor || d.sponsorId === c.actors.sponsor), f = biz('dropSponsor'); return dl && f ? via(f(s, dl.id), 'El contrato quedó rescindido.') : ''; },
  askOwner: (s, c) => { const f = biz('askOwner'); return f ? via(f(s, num(c, 5)), 'El dueño aceptó poner la plata.') : ''; },
  loan: (s, c) => { const f = biz('takeLoan'); return f ? via(f(s, num(c, 10), 3), 'El banco aprobó el préstamo.') : ''; },
  ownerSale: s => { s.flags[`biz.sale.${s.playerTeam}`] ??= 'talks'; addMoment(s, 7, 'mom.saleTalks', { equipo: player(s).name }); return ''; },
  ultimatum: (s, c) => { player(s).board.ultimatum = addDays(s.date, num(c, 60)); boardEvent(s, s.playerTeam, -3, 'board.ultimatum'); addMoment(s, 6, 'mom.ultimatum', { n: num(c, 60) }); return ''; },
  jobOffer: (s, c) => { const t = c.actors.team ? s.teams[c.actors.team] : undefined; if (!t || t.isPlayer || s.manager.jobOffers.some(o => o.team === t.id)) return ''; s.manager.jobOffers.push({ team: t.id, salaryM: Math.round((1 + t.reputation / 14 + s.manager.reputation / 25) * 10) / 10, until: s.year + 3, expires: addDays(s.date, 14) }); return `La oferta de ${t.name} queda abierta dos semanas.`; },
  resign: s => { schedule(s, 0, 'core:resign'); return 'Presentaste la renuncia.'; },
  // ── tiempo, prensa, historias
  spendHours: (s, c) => { const n = clamp(num(c, 1), 1, 4); s.agenda.slots >= n + s.agenda.planned.length ? s.agenda.slots -= n : s.flags['world:slotDebt'] = Number(s.flags['world:slotDebt'] ?? 0) + n; s.agenda.energy = clamp(s.agenda.energy - n * 3, 0, 100); return `Te consumió ${n === 1 ? 'una ranura' : `${n} ranuras`} de agenda.`; },
  crisisPress: s => (late.openPress?.(s, 'crisis') ? 'La sala de prensa ya está llena.' : ''),
  startStory: (s, c) => { late.startStory?.(s, c.arg, c.actors); return ''; },
  endStory: (s, c) => { late.endStory?.(s, c.arg); return ''; },
  rumor: (s, c) => { const d = drv(s, c), truth = c.arg !== 'false'; if (d) addRumor(s, truth ? 'rumor.driverOut' : 'rumor.driverIn', { ...driverVars(s, d.id), ...teamVars(s, truth ? s.playerTeam : c.actors.team ?? s.playerTeam) }, truth ? 0.9 : 0.1, [d.id, s.playerTeam]); else addRumor(s, 'rumor.boss', teamVars(s, s.playerTeam), truth ? 0.8 : 0.15, [s.playerTeam]); return ''; },
};
/** Ejecuta «nombre:argumento». Varias acciones se separan con coma. */
export function runHook(s: GameState, action: string | undefined, actors: Actors, source?: string): string {
  const out: string[] = [];
  for (const one of (action ?? '').split(',').map(x => x.trim()).filter(Boolean)) { const i = one.indexOf(':'), name = i < 0 ? one : one.slice(0, i), h = HOOKS[name]; if (h) { const r = h(s, { actors, arg: i < 0 ? '' : one.slice(i + 1), ...(source ? { source } : {}) }); if (r) out.push(r); } }
  return out.join(' ');
}
export const knownAction = (a: string): boolean => a.split(',').every(x => (x.trim().split(':')[0] ?? '') in HOOKS);
/** Vuelve el titular que se bajó por una fecha. Se llama al cerrar cada fin de semana. */
export function afterRoundHooks(s: GameState): void {
  const v = s.flags['world:standIn']; if (typeof v !== 'string') return; delete s.flags['world:standIn']; const [out = '', inn = ''] = v.split('|'), f = ppl('swapDrivers');
  if (f && player(s).drivers.includes(inn) && s.drivers[out]?.contract?.team === s.playerTeam) f(s, inn, out);
}
/** Al empezar el fin de semana: el novato que prometiste en la FP1. */
export function weekendHooks(s: GameState): void { const id = s.flags['world:rookieFP1']; if (typeof id === 'string' && s.weekend && !s.weekend.done.length) { s.weekend.rookieFP1 = id; delete s.flags['world:rookieFP1']; } }
