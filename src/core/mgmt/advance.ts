/** Paso del tiempo: día a día, con ganchos en orden, eventos programados, tests de pretemporada, recesos y paradas. */
import type { AdvanceStop, DriverId, GameState, ScheduledEvent, TeamId } from '../types';
import { CIRCUIT_BY_ID } from '../data';
import { addDays, diffDays, fechaCorta, isMonday, isMonthStart, yearOf } from '../util/dates';
import { clamp, clamp01, round } from '../util/math';
import { tiempo } from '../util/format';
import { hashSeed, Rng } from '../util/rng';
import { addInbox, addNews, allTeams, driverName, flag, log, numFlag, player, requestStop, schedule, takeStop, unflag, upcomingRound } from './common';
import { carRatings } from './bridge';
import { acceptJob, becomeUnemployed, resign } from './career';
import { reviewDecisions } from './decisions';
import { expectedOrder } from './debrief';
import { expirePenaltyPoints } from './penalties';
import { compact } from './save';
import { checkScenario } from './scenarios';
import { announceCalendar, startNewYear } from './season';
import { dispatchEvent, runHook } from './subsystems';
import { setDayPasser, simulateWeekend } from './weekend';

/** Un día completo de trabajo, sin mirar si hay carrera. */
export function passDay(s: GameState): void {
  s.date = addDays(s.date, 1); if (yearOf(s.date) > s.year) { startNewYear(s); compact(s); }
  const due = s.events.filter(e => e.date <= s.date).sort((a, b) => a.date.localeCompare(b.date)); if (due.length) { const ids = new Set(due.map(e => e.id)); s.events = s.events.filter(e => !ids.has(e.id)); for (const e of due) if (!own(s, e) && !dispatchEvent(s, e)) log(s, 'eventos', `sin dueño: ${e.type}`); }
  runHook(s, 'onDay'); testDay(s);
  if (isMonday(s.date)) { runHook(s, 'onWeek'); weeklyReport(s); }
  if (isMonthStart(s.date)) { runHook(s, 'onMonth'); expirePenaltyPoints(s); }
  if (typeof s.flags['core:seasonEnd'] === 'string' && s.flags['core:seasonEnd'] <= s.date) { unflag(s, 'core:seasonEnd'); runHook(s, 'onSeasonEnd'); }
  if (s.flags['business:fired'] && !s.manager.unemployed) becomeUnemployed(s, 'fired');
  reviewDecisions(s); checkScenario(s);
}
setDayPasser(passDay);

/** Avanza un día. No pasa de largo un gran premio: ese día devuelve `weekend` y espera a que se corra. Sin equipo, las carreras se corren solas. */
export function advanceDay(s: GameState): AdvanceStop | null {
  const r = upcomingRound(s), at = (): AdvanceStop => ({ reason: 'weekend', ref: String(s.weekend?.round ?? r?.round ?? ''), date: s.date });
  if (s.weekend) return at();
  if (r && s.date >= r.dates[0]) { if (!s.manager.unemployed) return at(); simulateWeekend(s); return takeStop(s); }
  passDay(s); const n = upcomingRound(s), stop = takeStop(s); if (stop) return stop;
  return n && s.date >= n.dates[0] && !s.manager.unemployed ? { reason: 'weekend', ref: String(n.round), date: s.date } : null;
}
/** Avanza hasta que algo pida atención o hasta `maxDays`. */
export function advance(s: GameState, maxDays: number): AdvanceStop {
  for (let i = 0; i < maxDays; i++) { const x = advanceDay(s); if (x) return x; } return { reason: 'dayLimit', date: s.date };
}

// ───────────── Eventos del núcleo ─────────────
function own(s: GameState, e: ScheduledEvent): boolean {
  switch (e.type) {
    case 'core:launch': launch(s, String(e.data?.team)); return true;
    case 'core:shutdownStart': shutdown(s, String(e.data?.kind), String(e.data?.until ?? addDays(s.date, 13))); return true;
    case 'core:shutdownEnd': unflag(s, 'core:shutdown'); if (s.season.phase === 'summerBreak') s.season.phase = 'season'; if (e.data?.kind === 'summer' && !s.manager.unemployed) addInbox(s, { kind: 'info', from: 'Director de operaciones', fromRole: 'Fábrica', subject: 'La fábrica volvió a abrir', body: 'Terminó el receso obligatorio. Los proyectos siguen desde donde quedaron.', link: { screen: 'desarrollo' } }); return true;
    case 'core:calendar': announceCalendar(s); return true;
    case 'core:resign': if (s.weekend) schedule(s, 1, 'core:resign'); else resign(s); return true;
    case 'core:acceptJob': if (s.weekend) schedule(s, 1, 'core:acceptJob', e.data); else acceptJob(s, String(e.data?.team), true); return true;
    default: return false;
  }
}
function launch(s: GameState, id: TeamId): void {
  const t = s.teams[id]; if (!t) return; flag(s, `core:launched:${id}`, true); const [a, b] = t.drivers.map(d => driverName(s, d));
  addNews(s, { outlet: 'Paddock Express', headline: `${t.name} presentó el ${t.chassis}`, body: `${a} y ${b} descubrieron el auto con el que ${t.fullName} correrá en ${s.year}. Las fotos muestran poco: las soluciones que importan suelen aparecer recién en los tests.`, tone: 1, about: [id, ...t.drivers.filter((d): d is DriverId => !!d)] });
  if (t.isPlayer && !s.manager.unemployed) addInbox(s, { kind: 'info', from: 'Directora de comunicación', fromRole: 'Equipo', subject: `Presentamos el ${t.chassis}`, body: `Salió bien. ${a} y ${b} hicieron las notas y los patrocinadores se llevaron sus fotos. Ahora queda saber si anda: el primer test empieza el ${fechaCorta(s.season.testing.days.find(d => !d.done)?.date ?? s.date)}.`, link: { screen: 'auto' } });
}
function shutdown(s: GameState, kind: string, until: string): void {
  flag(s, 'core:shutdown', true); if (kind === 'summer') s.season.phase = 'summerBreak'; else schedule(s, addDays(until, 1), 'core:shutdownEnd', { kind }); if (s.manager.unemployed) return;
  addInbox(s, { kind: 'info', from: 'Director de operaciones', fromRole: 'Fábrica', subject: kind === 'summer' ? 'Empieza el receso obligatorio' : 'La fábrica cierra por las fiestas', body: `Hasta el ${fechaCorta(until)} el reglamento prohíbe diseñar, simular y fabricar. ${kind === 'summer' ? 'El túnel queda apagado y nadie puede mandar correos de trabajo. Es buen momento para hablar con pilotos y mirar el mercado.' : 'Descansá vos también: enero viene cargado.'}`, link: { screen: 'desarrollo' } });
}

const AREA: Record<string, string> = { setup: 'Puesta a punto', strategy: 'Estrategia', parts: 'Piezas', pu: 'Unidad de potencia', sponsors: 'Patrocinadores', press: 'Prensa', scouting: 'Ojeo', pitTraining: 'Boxes', manufacture: 'Fabricación', staff: 'Personal' };
/** Parte único de los lunes con todo lo que resolvieron por delegación (I4). */
function weeklyReport(s: GameState): void {
  const p = s.flags['core:parte']; unflag(s, 'core:parte'); if (typeof p !== 'string' || !p || s.manager.unemployed) return;
  const by = new Map<string, string[]>(); for (const l of p.split('\n')) { const i = l.indexOf('|'), a = l.slice(0, i); by.set(a, [...(by.get(a) ?? []), l.slice(i + 1)]); }
  const n = [...by.values()].reduce((a, l) => a + l.length, 0);
  addInbox(s, { kind: 'report', from: 'Tu equipo de dirección', fromRole: 'Parte semanal', subject: n === 1 ? 'Parte semanal: una cosa resuelta' : `Parte semanal: ${n} cosas resueltas`, body: [...by].map(([a, l]) => `${AREA[a] ?? a}\n${l.map(x => `- ${x}`).join('\n')}`).join('\n\n'), link: { screen: 'opciones', id: 'delegate' } });
}

// ───────────── Tests de pretemporada ─────────────
const TEST_TRACK = 'bahrain';
/** Un auto por equipo. Los tiempos engañan: cada uno corre con distinta nafta, motor y goma. Las vueltas dadas dicen más que el reloj. */
function testDay(s: GameState): void {
  const i = s.season.testing.days.findIndex(d => d.date === s.date && !d.done); if (i < 0) return;
  const all = s.season.testing.days, e = Math.round(i * 5 / Math.max(1, all.length - 1)); // avance del ensayo, de 0 a 5
  const day = all[i]!, c = CIRCUIT_BY_ID[TEST_TRACK]!, g = new Rng(hashSeed(s.seed, s.year, 'test', i)), order = expectedOrder(s, TEST_TRACK), best = order[0]?.pct ?? 0, times: NonNullable<typeof day.times> = []; s.season.phase = 'testing';
  let broken: string | null = null;
  for (const t of allTeams(s)) {
    const rel = carRatings(s, t.id, 0).reliability, hide = new Rng(hashSeed(s.seed, s.year, 'hide', t.id)).range(0.1, 1.5), fail = g.chance(clamp((92 - rel) / 130, 0.03, 0.4) * (e < 3 ? 1.25 : 0.8)), total = Math.round(clamp(g.normal(138, 20) * (fail ? g.range(0.25, 0.7) : 1), 12, 190)), split = g.range(0.35, 0.65); if (fail && t.isPlayer) broken = g.pick(['una pérdida de agua', 'un problema en la batería', 'una falla de la caja', 'un cambio de motor preventivo', 'un sensor que cortaba la energía']);
    t.cars.forEach((slot, k) => {
      const d = t.drivers[k as 0 | 1], x = order.find(o => o.driver === (slot.driverId ?? d)); if (!d || !x) return; const laps = Math.max(0, Math.round(total * (k ? 1 - split : split))); if (laps < 4) return;
      const pct = (x.pct - best) * 0.75 + hide * (e >= 4 ? 0.65 : 1) + Math.abs(g.normal(0, 0.45)) + (5 - e) * 0.12 + (laps < 20 ? 1.1 : 0); times.push({ id: d, time: round(c.refPole * (1.008 + pct / 100), 3), laps });
      const dr = s.drivers[d]!, kn = dr.trackKnowledge[TEST_TRACK] ?? 0; dr.trackKnowledge[TEST_TRACK] = round(clamp01(kn + (1 - kn) * Math.min(0.25, laps / 400)), 3);
flag(s, `core:testLaps:${t.id}`, numFlag(s, `core:testLaps:${t.id}`) + laps); // más vueltas, mejor base en las primeras fechas
    });
  }
  times.sort((a, b) => a.time - b.time); day.times = times; day.done = true; const rest = s.season.testing.days.some(d => !d.done); if (!rest) s.season.phase = 'season';
  const top = times[0], last = !all[i + 1] || diffDays(day.date, all[i + 1]!.date) > 1; let ini = i; while (ini > 0 && diffDays(all[ini - 1]!.date, all[ini]!.date) === 1) ini--; const largo = i - ini + 1, primero = ini === 0 && !!all[i + 1]; if (!top) return;
  addNews(s, { outlet: 'Paddock Express', headline: `${driverName(s, top.id)} lideró el día ${i + 1} de los tests`, body: `Marcó ${tiempo(top.time)} en ${c.shortName}. ${byLaps(s, times)} Nadie sabe con cuánta nafta giró cada uno.`, tone: 0, about: [top.id] });
  if (s.manager.unemployed || !last) return; const t = player(s), mine = t.drivers.map(d => times.findIndex(x => x.id === d)).filter(x => x >= 0), laps = all.slice(ini, i + 1).flatMap(d => d.times ?? []).filter(x => t.drivers.includes(x.id)).reduce((a, x) => a + x.laps, 0);
  addInbox(s, { kind: 'report', from: 'Jefe de ingeniería en pista', fromRole: 'Tests', urgent: true, subject: primero ? 'Balance del primer test' : ini > 0 ? 'Balance del segundo test' : 'Balance del test', body: `En los ${largo === 4 ? 'cuatro' : 'tres'} días dimos ${laps} vueltas. ${mine.length ? `Hoy el mejor nuestro quedó ${Math.min(...mine) + 1}.º, a ${round(times[Math.min(...mine)]!.time - top.time, 3).toFixed(3).replace('.', ',')} s.` : 'Hoy no marcamos tiempo.'} ${broken ? `Perdimos horas por ${broken}.` : 'No tuvimos problemas serios.'} ${primero ? 'Es temprano para sacar conclusiones: casi todos esconden ritmo.' : 'La respuesta de verdad llega en la primera clasificación.'}`, link: { screen: 'auto' } });
  requestStop(s, 'testing', String(i));
}
const byLaps = (s: GameState, l: { id: DriverId; laps: number }[]): string => { const m = l.reduce((a, b) => (b.laps > a.laps ? b : a)); return `El que más giró fue ${driverName(s, m.id)}, con ${m.laps} vueltas.`; };
