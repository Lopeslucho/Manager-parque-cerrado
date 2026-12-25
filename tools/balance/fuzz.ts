/**
 * Partidas largas jugadas «con clics»: busca trabas, cartas imposibles de contestar, valores fuera de rango y puestos vacíos.
 * El jugador hace lo que deja la pantalla: contesta sólo cuando el calendario lo exige, con opciones al azar, y toca acciones al azar.
 * Uso: npx tsx tools/balance/fuzz.ts [--teams mclaren,haas,nuevo] [--seeds 1-2] [--years 3] [--bot] (con --bot juega el jefe prolijo y las cartas van al azar)
 */
import '../../src/core/mgmt/subsystems';
import type { GameApi, GameState, InboxItem, PartType, FacilityKey, AgendaActivity, StaffRole } from '../../src/core/types';
import { api as api0 } from '../../src/core/mgmt/api';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { quickSession } from '../../src/core/mgmt/quickResult';
import { migrate, packSave, unpackSave } from '../../src/core/mgmt/save';
import { diffDays } from '../../src/core/util/dates';
import { Rng } from '../../src/core/util/rng';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { careerOptions } from './manager-options';
import { boss } from './manager-bot';
import { findNaN } from './season-report';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const teams = arg('teams', 'mclaren,haas,nuevo').split(','), [a = 1, b = a] = arg('seeds', '1').split('-').map(Number), years = Number(arg('years', '3')), useBot = process.argv.includes('--bot');
const api: GameApi = api0;
const PARTS: PartType[] = ['frontWing', 'rearWing', 'floor', 'sidepods', 'suspension', 'brakes', 'gearbox', 'chassis'], FAC: FacilityKey[] = ['windTunnel', 'cfd', 'simulator', 'factory', 'designOffice', 'pitTraining', 'academy', 'hq'];
const problems = new Map<string, { n: number; first: string }>();
let where = '';
const miss = new Map<string, number>(), ROLES: StaffRole[] = ['technicalDirector', 'raceEngineer', 'headStrategy', 'headAero', 'sportingDirector'];
function bug(key: string, detail = ''): void { const p = problems.get(key); if (p) p.n++; else problems.set(key, { n: 1, first: `${where} ${detail}`.slice(0, 420) }); }
const waiting = (m: InboxItem): boolean => !!m.choices?.length && !m.chosen;

/** Una acción cualquiera de las que ofrece la interfaz. Un «no se puede» con motivo es normal; una excepción, no. */
function poke(s: GameState, g: Rng): void {
  const pick = <T>(l: readonly T[]): T | undefined => (l.length ? l[g.int(0, l.length - 1)] : undefined), t = s.teams[s.playerTeam]!, other = pick(s.teamOrder.filter(x => x !== s.playerTeam))!, k = g.int(0, 27);
  const say = (name: string, r: unknown): void => { const x = r as { ok?: boolean; reason?: string } | undefined; if (x && x.ok === false && !x.reason) bug(`rechazo sin motivo: ${name}`, JSON.stringify(x)); };
  switch (k) {
    case 0: { const o = pick(api.sponsorOffers(s)); if (o) say('signSponsor', api.signSponsor(s, o.id)); break; }
    case 1: { const o = pick(api.sponsorOffers(s)); if (o) say('counterSponsor', api.counterSponsor(s, o.id, o.annualM * g.range(0.9, 1.5))); break; }
    case 2: case 3: { const p = { type: pick(PARTS)!, forYear: s.year, focus: pick(['peak', 'balanced', 'reliability', 'weight', 'following', 'tyres'] as const)!, ambition: pick(['minor', 'major', 'concept'] as const)!, atrPerWeek: g.int(5, 60), engineers: g.int(5, 80), rush: g.chance(0.2), legalityRisk: g.range(0, 0.6) }, v = api.previewProject(s, p); findNaN(v, 'preview').forEach(x => bug(`NaN en ${x}`)); say('startProject', api.startProject(s, p)); break; }
    case 4: say('setNextCarFocus', api.setNextCarFocus(s, g.int(0, 100))); break;
    case 5: say('upgradeFacility', api.upgradeFacility(s, pick(FAC)!)); break;
    case 6: { const c = pick(api.conceptOptions(s)); if (c) say('chooseConcept', api.chooseConcept(s, c.id)); break; }
    case 7: { const o = pick(api.puOptions(s).filter(x => x.available)); if (o && g.chance(0.3)) say('signPu', api.signPu(s, o.pu, g.int(1, 4))); break; }
    case 8: say('hireEngineers', api.hireEngineers(s, g.int(-12, 15))); break;
    case 9: case 10: { const c = pick(api.marketDrivers(s).slice(0, 40)); if (c) say('openNegotiation', api.openNegotiation(s, 'driver', c.driver.id, s.year + (g.chance(0.75) ? 1 : 0), pick(['first', 'equal', 'second', 'reserve', 'academy'])!)); break; }
    case 11: { const c = pick(api.marketStaff(s).slice(0, 60)); if (c) say('openNegotiation staff', api.openNegotiation(s, 'staff', c.staff.id, s.year, c.staff.role)); break; }
    case 12: case 13: case 14: { const n = pick(s.market.negotiations.filter(x => x.team === s.playerTeam && (x.status === 'open' || x.status === 'agreed'))); if (!n) break; const terms = { ...n.ask }; if (typeof terms.salaryM === 'number') terms.salaryM = Math.max(0.1, terms.salaryM * g.range(0.7, 1.1)); if (n.status === 'open' && !n.replyOn) { findNaN(api.offerReading(s, n.id, terms), 'offerReading').forEach(x => bug(`NaN en ${x}`)); say('offer', api.offer(s, n.id, terms)); } else say('closeNegotiation', api.closeNegotiation(s, n.id, g.chance(0.75))); break; }
    case 15: { const c = pick([...t.drivers, t.reserve]); if (c && g.chance(0.12)) say('releaseDriver', api.releaseDriver(s, c)); break; }
    case 16: { const c = pick(t.staff); if (c && g.chance(0.2)) say('releaseStaff', api.releaseStaff(s, c)); break; }
    case 17: if (t.reserve && t.drivers[0] && g.chance(0.2)) say('swapDrivers', api.swapDrivers(s, pick(t.drivers.filter((x): x is string => !!x))!, t.reserve)); break;
    case 18: say('setDriverStatus', api.setDriverStatus(s, pick([null, ...t.drivers]) ?? null)); break;
    case 19: { const d = pick(Object.values(s.drivers).filter(x => x.series === 'F2' || x.series === 'F3')); if (d) say('signAcademy', api.signAcademy(s, d.id)); break; }
    case 20: { const o = pick(api.agendaOptions(s).filter(x => x.available)); if (o) say('planAgenda', api.planAgenda(s, o.activity as AgendaActivity, pick(o.targets ?? [])?.id)); break; }
    case 21: if (g.chance(0.3)) say('takeLoan', api.takeLoan(s, g.range(2, 40), g.int(1, 5))); break;
    case 22: say('askOwner', api.askOwner(s, g.range(1, 25))); break;
    case 23: { const p = pick(s.politics.proposals.filter(x => x.status === 'open')); if (p) { say('vote', api.vote(s, p.id, g.chance(0.5) ? 'yes' : 'no')); say('lobby', api.lobby(s, p.id, other, g.int(1, 3))); } break; }
    case 24: if (g.chance(0.4)) say('protest', api.protest(s, other, pick(PARTS)!)); break;
    case 25: say('startIntel', api.startIntel(s, { type: pick(['photos', 'gps', 'poach', 'leak'] as const)!, target: other })); break;
    case 26: { const w = pick(t.units); if (w) { say('repairUnit', api.repairUnit(s, w.id)); say('fitPart', api.fitPart(s, g.int(0, 1) as 0 | 1, w.id)); } break; }
    case 27: { const c = pick(api.commitments(s).filter(x => x.status === 'open')); if (c) say('renegotiate', api.renegotiate(s, c.id)); break; }
  }
  // consultas que la pantalla hace todo el tiempo
  if (g.chance(0.1)) for (const [n, f] of [['forecast', () => api.forecast(s)], ['capProjection', () => api.capProjection(s)], ['boardView', () => api.boardView(s)], ['ranking', () => api.ranking(s)], ['horizon', () => api.horizon(s)], ['gridAudit', () => api.gridAudit(s)], ['seatBoard', () => api.seatBoard(s, s.year + 1)]] as [string, () => unknown][]) findNaN(f(), n).forEach(x => bug(`NaN en ${x.replace(/\d+/g, '#')}`));
}
/** Fin de semana con las teclas: huecos, puesta a punto y sesiones una por una. */
function weekend(s: GameState, g: Rng): void {
  if (g.chance(0.4)) { simulateWeekend(s); return; }
  const r = api.startWeekend(s); if (!r.ok) { bug('startWeekend se niega', JSON.stringify(r)); return; }
  for (let i = 0; i < 5; i++) { const o = api.weekendSlots(s), x = o[g.int(0, Math.max(0, o.length - 1))]; if (x) api.useWeekendSlot(s, x.activity, x.targets?.[0]?.id); }
  let n = 0; while (s.weekend && s.weekend.done.length < s.weekend.sessions.length) { if (++n > 9) { bug('fin de semana sin salida', s.weekend.nextSession); break; } const k = s.weekend.nextSession; if (g.chance(0.3)) api.setSetup(s, g.int(0, 1) as 0 | 1, { frontWing: g.int(20, 80) }); if (k === 'FP1' && g.chance(0.2)) { const t = s.teams[s.playerTeam]!; if (t.reserve) api.setRookieFP1(s, t.reserve, 0); } api.applySession(s, quickSession(api.buildSession(s, k, null as never))); if (s.press && !s.press.done) for (const q of s.press.questions) if (!q.answered) api.answerPress(s, q.id, q.options[g.int(0, q.options.length - 1)]!.id); }
  api.finalizeResult(s); api.finishWeekend(s);
}
const range = (key: string, v: number, lo: number, hi: number, d = ''): void => { if (!(v >= lo && v <= hi)) bug(`fuera de rango: ${key}`, `${v} ${d}`); };
function weekly(s: GameState): void {
  for (const id of s.teamOrder) {
    const t = s.teams[id]!, me = t.isPlayer; range('caja', t.finance.cashM, me ? -400 : -150, 1500, id); range('confianza del directorio', t.board.confidence, 0, 100, id); range('capital político', t.politicalCapital, 0, 100, id); range('destreza de boxes', t.pit.skill, 0, 100, id);
    for (const c of [0, 1] as const) { const r = api.carRatings(s, id, c); for (const [k, v] of Object.entries(r)) range(`auto.${k}`, v as number, -1, 130, id); }
    if (!me || s.manager.unemployed) for (const [i, d] of t.drivers.entries()) if (!d) bug('butaca vacía en un rival', `${id} ${i}`);
    if (new Set(t.drivers).size < 2 && t.drivers[0]) bug('el mismo piloto en las dos butacas', id);
  }
  for (const d of Object.values(s.drivers)) { range('moral', d.morale, 0, 100, d.id); range('confianza', d.confidence, 0, 100, d.id); for (const [k, v] of Object.entries(d.attrs)) range(`piloto.${k}`, v as number, 1, 100, d.id); if (d.contract && d.contract.until < s.year && d.series !== 'RETIRED') bug('contrato de piloto vencido sin cerrar', `${d.id} ${JSON.stringify(d.contract)}`); if (d.contract && (d.contract.salaryM > 110 || d.contract.salaryM < 0)) bug('sueldo imposible', `${d.id} ${d.contract.salaryM}`); }
  const seat = new Map<string, string>(); for (const id of s.teamOrder) for (const d of s.teams[id]!.drivers) if (d) { if (seat.has(d)) bug('piloto en dos equipos', `${d}: ${seat.get(d)} y ${id}`); seat.set(d, id); if (s.drivers[d]!.series === 'RETIRED' && s.season.rounds.some(r => r.status === 'future')) bug('retirado con butaca', `${d} ${id}`); }
  for (const id of s.teamOrder) { const t = s.teams[id]!, roles = new Set(t.staff.map(x => s.staff[x]?.role)); for (const k of ROLES) { const q = `${id}:${k}`; if (roles.has(k)) miss.delete(q); else { const n = (miss.get(q) ?? 0) + 1; miss.set(q, n); if (n === 8 && !(t.isPlayer && !s.manager.unemployed)) bug(`rival dos meses sin ${k}`, id); } } }
  for (const p of Object.values(s.staff)) if (p.contract && p.team && p.contract.until < s.year) bug('contrato de personal vencido sin cerrar', `${p.id} ${p.role} ${JSON.stringify(p.contract)}`);
  range('energía', s.agenda.energy, 0, 100); range('reputación', s.manager.reputation, 0, 100); range('correos', s.inbox.length, 0, 1200);
}
function roundCheck(s: GameState, i: number): void {
  const r = s.season.rounds[i]!, x = r.results.RACE; if (r.status === 'cancelled') return; if (!x) { bug('fecha hecha sin carrera', `${r.round}`); return; } if (x.classification.length !== s.teamOrder.length * 2) bug('faltan autos en la carrera', `${x.classification.length} de ${s.teamOrder.length * 2}`);
  if (new Set(x.classification.map(c => c.driverId)).size !== x.classification.length) bug('un piloto en dos autos');
}
function newYear(s: GameState): void {
  if (s.season.rounds.length < 18 || s.season.rounds.length > 26) bug('calendario raro', `${s.season.rounds.length}`); const d = s.season.rounds.map(r => r.dates[1]); if (d.some((x, i) => i > 0 && x <= d[i - 1]!)) bug('fechas desordenadas', d.join(' '));
  if (s.regs.year !== s.year || s.nextRegs.year !== s.year + 1) bug('reglamento sin renovar', `${s.regs.year}/${s.nextRegs.year}`);
  for (const id of s.teamOrder) { const t = s.teams[id]!; if (t.pu.until < s.year) bug('motor vencido', id); if (!t.drivers[0] || !t.drivers[1]) bug('empieza el año con butaca vacía', `${id}${t.isPlayer ? ' (jugador)' : ''}`); }
  const a = structuredClone(s), y = migrate(unpackSave(packSave(a)) as never) as GameState; if (JSON.stringify(y).length < JSON.stringify(a).length * 0.5) bug('el guardado perdió datos'); findNaN(y).forEach(x => bug(`NaN tras guardar en ${x}`));
}

for (const team of teams) for (let seed = a; seed <= b; seed++) {
  miss.clear(); const o = careerOptions(seed, team === 'nuevo' ? 'haas' : team, team === 'nuevo' ? 'solid' : ''); if (!useBot) o.settings = { ...defaultSettings() };
  const s = api.newGame(o), g = new Rng(seed * 7919), t0 = performance.now(), end = s.year + years; let guard = 0, last = '', still = 0, seen = 0, y = s.year; const no = new Set<string>(); let fired = 0;
  try {
    while (s.year < end) {
      where = `[${team} s${seed} ${s.date}]`; if (++guard > 9000) { bug('no llega al final'); break; }
      if (s.date === last) { if (++still > 12) { bug('calendario trabado', JSON.stringify({ w: s.weekend?.nextSession, m: s.inbox.filter(waiting).slice(0, 3).map(m => m.subject) })); break; } } else still = 0; last = s.date;
      // lo que exige la interfaz antes de pasar el día
      for (const m of s.inbox.filter(m => waiting(m) && !no.has(m.id) && (m.urgent || (m.expires !== undefined && diffDays(s.date, m.expires) <= 0) || (useBot && g.chance(0.2))))) {
        const l = [...m.choices!].sort(() => g.range(-1, 1)); let ok = false, why = ''; for (const c of l) { const job = c.action?.startsWith('biz:job:accept') && !s.manager.unemployed; if (job) continue; const r = api.chooseInbox(s, m.id, c.id); if (r.ok) { ok = true; if (/undefined|NaN|\[object|\{[a-zA-Z]+\}/.test(r.messageKey ?? '')) bug('respuesta con texto roto', r.messageKey); break; } why += `${c.id}: ${r.reason}; `; }
        if (!ok) { no.add(m.id); bug(`carta sin salida: ${m.subject.replace(/[0-9]+/g, '#').slice(0, 50)}`, `${m.from} · ${why} · vence ${m.expires} · ${m.choices!.map(c => c.action).join(' | ')}`); }
      }
      if (useBot) { if (!s.manager.unemployed) boss(s, 'prolijo'); } else for (let i = 0, n = g.int(0, 3); i < n && !s.manager.unemployed; i++) poke(s, g);
      if (s.manager.unemployed) { fired++; if (s.manager.jobOffers.length && g.chance(0.3)) api.acceptJob(s, s.manager.jobOffers[0]!.team); }
      const x = api.advanceDay(s); if (x?.reason === 'weekend') weekend(s, g);
      if (s.press && !s.press.done && g.chance(0.5)) for (const q of [...s.press.questions]) if (!q.answered) api.answerPress(s, q.id, q.options[g.int(0, q.options.length - 1)]!.id);
      if (s.year !== y) { y = s.year; seen = 0; newYear(s); } while (seen < s.season.current) roundCheck(s, seen++);
      for (const m of s.inbox) { if (m.date < s.date) break; const txt = `${m.subject} ${m.body} ${(m.choices ?? []).map(c => `${c.label} ${c.hint ?? ''}`).join(' ')}`; const e = /undefined|NaN|\[object|\{[a-zA-Z]+\}|us\$|null/.exec(txt); if (e) bug(`texto roto (${e[0]}): ${m.subject.slice(0, 40)}`, txt.slice(Math.max(0, e.index - 60), e.index + 60)); if (waiting(m) && !m.expires && !m.urgent) bug(`carta con opciones y sin fecha: ${m.subject.slice(0, 50)}`); }
      for (const n of s.news) { if (n.date < s.date) break; const e = /undefined|NaN|\[object|\{[a-zA-Z]+\}/.exec(`${n.headline} ${n.body}`); if (e) bug(`noticia rota (${e[0]})`, n.headline); }
      if (guard % 7 === 0) weekly(s); if (guard % 30 === 0) findNaN(s).forEach(p => bug(`NaN en ${p.replace(/\d+/g, '#')}`, p));
    }
  } catch (e) { bug(`EXCEPCIÓN ${(e as Error).message}`, String((e as Error).stack).split('\n').slice(1, 5).join(' ')); }
  const t = s.teams[s.playerTeam]!; console.log(`${team} s${seed}: hasta ${s.date} en ${((performance.now() - t0) / 1000).toFixed(0)} s · equipo ${s.playerTeam} · puestos ${s.archive.map(x => x.teams.findIndex(q => q.id === s.playerTeam) + 1).join('-')} · caja ${t.finance.cashM.toFixed(0)} · días sin equipo ${fired} · correos ${s.inbox.length} · pendientes ${s.inbox.filter(waiting).length} · guardado ${(JSON.stringify(s).length / 1e6).toFixed(1)} MB`);
}
console.log(`\n${problems.size} problemas distintos`); for (const [k, v] of [...problems].sort((p, q) => q[1].n - p[1].n)) console.log(`${String(v.n).padStart(5)} × ${k}\n        ${v.first}`);
