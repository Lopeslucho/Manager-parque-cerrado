/**
 * Agenda del jefe: pocos huecos por semana, energía que se gasta y se recupera. Cada actividad vale según lo que haga falta hoy (ánimo bajo, votación
 * cerca, carrera cerca) y rinde menos si se repite: ninguna es siempre la mejor. El resultado se cuenta en `vars.text`.
 */
import type { Actors } from '../../../content/types';
import { fill, pickVariant } from '../../../content/text';
import { SPONSOR_BY_ID } from '../../data';
import type { ActionResult, AgendaActivity, AgendaSlot, Driver, EffectSpec, GameState, Id, ISODate } from '../../types';
import { clamp } from '../../util/math';
import { addDays, diffDays, mondayOf, weekday } from '../../util/dates';
import { dinero } from '../../util/format';
import { chance, rnd, rndRange } from '../../util/rng';
import { addInbox, addLedger, aiTeams, daysToNextRace, fail, newId, numFlag, ok, player, raceDrivers, relTeamsDelta, staffOf, upcomingRound } from '../common';
import { content } from './content';
import { daysSince, doneRounds, hasPerk, inCrisis, managerSkill, raceInWeek, teamPos, titleAlive, weekKind } from './ctx';
import { applyEffects, summarize, type Applied } from './effects';
import { practice, type Skill } from './manager';
import { emitNews, teamVars } from './news';
import { biz, ppl, tec } from './neighbors';
import { lobby, openProposals, readings } from './politics';
import { addMedia, mediaRel } from './press';
import { ACTIVITY, actorVars, placeOf } from './vars';
import { inPerson, memoryText, meetVoice, voiceEvent } from './voices';

export type Tier = 'bad' | 'ok' | 'good' | 'great';
type Target = { id: string; label: string };
interface Run { fx?: EffectSpec[]; extra?: string; vars?: Record<string, string | number>; actors?: Actors; text?: string; tier?: Tier }
interface Def {
  cost: 1 | 2; energy: number; /** días hasta volver a rendir entero */ period: number; skill: Skill; costM?: number;
  /** motivo por el que no se puede hoy */ no?: (s: GameState) => string | null; targets?: (s: GameState) => Target[];
  /** ventaja o contra de hacerlo ahora, en puntos de calidad */ sit?: (s: GameState, t?: string) => number;
  /** cuánta falta hace hoy, 0-1; la ve el jugador en la ayuda y pesa en el resultado */ need: (s: GameState, t?: string) => number;
  hint: (s: GameState) => string; run: (s: GameState, k: number, tier: Tier, t?: string) => Run;
  texts: Record<'bad' | 'ok' | 'good', string[]>;
}
const fl = (target: string, value: number): EffectSpec => ({ type: 'flag', target, value }), fx = (type: EffectSpec['type'], value: number, target?: string): EffectSpec => ({ type, value, ...(target ? { target } : {}) });
const low = (v: number, ok = 70, floor = 20): number => clamp((ok - v) / (ok - floor), 0, 1);
const mine = (s: GameState): Driver[] => raceDrivers(s).filter(d => player(s).drivers.includes(d.id));
const lab = (d: Driver, extra: string): Target => ({ id: d.id, label: `${d.first} ${d.last} · ${extra}` });
const bump = (s: GameState, k: 'strategy' | 'setup', v: number): void => { s.flags[`world:boost.${k}`] = clamp(numFlag(s, `world:boost.${k}`) + v, 0, 10); };
const titleRace = (s: GameState): boolean => doneRounds(s) > 8 && player(s).drivers.some(d => !!d && titleAlive(s, d) && s.season.drivers.slice(0, 3).some(r => r.id === d));
const near = (s: GameState, d: number): boolean => daysToNextRace(s) <= d;
const noRace = (s: GameState): string | null => (upcomingRound(s) ? null : 'No quedan carreras este año.');
const dealName = (s: GameState, id: string): string => { const d = player(s).finance.deals.find(x => x.id === id); return d ? SPONSOR_BY_ID[d.sponsorId]?.name ?? d.sponsorId : id; };
/** Las de negocio las resuelve negocio; si no está, efecto simple. */
const business = (s: GameState, k: number, activity: AgendaActivity, simple: EffectSpec[], target?: string): Run => {
  const f = biz('onAgenda'), r = f?.(s, { id: 'x', activity, week: s.agenda.week, done: false, ...(target ? { target } : {}) }) as { vars?: { text?: string; tier?: Tier; data?: string } } | null | undefined; if (r?.vars?.data !== undefined) return { extra: r.vars.data, ...(r.vars.tier ? { tier: r.vars.tier } : {}) };
  return r?.vars?.text ? { text: r.vars.text, ...(r.vars.tier ? { tier: r.vars.tier } : {}) } : { fx: simple.map(e => ({ ...e, value: e.value * k })) };
};

export const ACTIVITIES: Record<AgendaActivity, Def> = {
  factoryWalk: {
    cost: 1, energy: 4, period: 14, skill: 'motivation', need: s => 0.12 + low(s.climate.factoryMorale, 82, 30) * 0.88, hint: s => `Ánimo de la fábrica: ${Math.round(s.climate.factoryMorale)} de 100. Te cruzás con la gente que no manda correos.`,
    run: (s, k, tier) => {
      const v = meetVoice(s, ['composites', 'tunnel', 'cook', 'telemetry', 'chiefMechanic'], tier === 'bad' ? 1 : 4 * k + 2, 'tu paso por la fábrica', { t: 'visited' }), said = v && tier !== 'bad' ? inPerson(s, v) : '', last = v?.memory.find(m => !memoryText(m.key).startsWith('tu paso'));
      const p = hasPerk(s, 'olfato') || (tier === 'great' && managerSkill(s, 'technical') > 55) ? player(s).projects.filter(x => x.stage !== 'done').sort((a, b) => a.confidence - b.confidence)[0] : undefined; if (p && p.confidence < 0.6) p.confidence = clamp(p.confidence + 0.06, 0, 1);
      return { fx: [fl('climate.factoryMorale', 5 * k), fl('climate.unity', 1.5 * k), fx('staffMorale', 1.5 * k)], extra: [v && said ? `${v.name}: «${said}»` : v && last ? `${v.name} te habló de ${memoryText(last.key)}.` : '', p && p.confidence < 0.6 ? 'Viste un proyecto que viene flojo de papeles y lo hiciste revisar.' : ''].filter(Boolean).join(' ') };
    },
    texts: { good: ['Dos horas a pie, sin comitiva. Volviste con la mitad de los nombres aprendidos y tres problemas chicos resueltos.'], ok: ['Recorriste la fábrica. Saludos, preguntas de compromiso y un café tibio.'], bad: ['Bajaste con el teléfono en la oreja. La gente lo notó.'] },
  },
  techMeeting: {
    cost: 1, energy: 6, period: 21, skill: 'technical', need: s => { const l = player(s).projects.filter(p => p.stage !== 'done'); return l.length ? clamp(0.22 + l.length * 0.05 + (l.some(p => p.confidence < 0.5) ? 0.22 : 0) + (l.some(p => p.eta <= s.date || (p.rush && p.progress < 0.6)) ? 0.18 : 0), 0, 0.9) : 0.08; }, hint: s => { const n = player(s).projects.filter(p => p.stage !== 'done').length; return n ? `${n} proyectos en marcha. Destrabás prioridades; si vas muy seguido, molestás.` : 'Hoy no hay proyectos en marcha: rinde poco.'; },
    no: s => (staffOf(s, s.playerTeam, 'technicalDirector') ? null : 'No tenés director técnico.'), sit: s => (player(s).projects.some(p => p.stage !== 'done') ? 4 : -20),
    run: (s, k, tier) => { const td = staffOf(s, s.playerTeam, 'technicalDirector'), often = daysSince(s, s.flags['world:ag.techMeeting']) < 9 && !hasPerk(s, 'planos'); return { fx: [fx('devBoost', 2.4 * k * (hasPerk(s, 'planos') ? 1.2 : 1)), ...(td && (often || tier === 'bad') ? [fx('staffMorale', -4, td.id)] : [])], extra: often && td ? `${td.name} preguntó si iba a haber reunión todas las semanas.` : '', ...(td ? { actors: { staff: td.id } } : {}) }; },
    texts: { good: ['Se decidió qué se hace y, sobre todo, qué no. {dt} salió con una lista más corta que la que trajo.'], ok: ['Repaso ordenado de los proyectos. Nada nuevo, nada roto.'], bad: ['Opinaste de más sobre temas que no eran tuyos. {dt} contestó con monosílabos.'] },
  },
  driverOneOnOne: {
    cost: 1, energy: 5, period: 21, skill: 'motivation', targets: s => mine(s).map(d => lab(d, `ánimo ${Math.round(d.morale)}`)), need: (s, t) => { const l = t ? [s.drivers[t]!] : mine(s); return Math.max(0.12, ...l.map(d => Math.max(low(d.morale, 82, 32), low(d.confidence, 74, 28) * 0.8))); },
    hint: s => { const d = mine(s).sort((a, b) => a.morale - b.morale)[0]; return d ? `El que peor está es ${d.last}, con ${Math.round(d.morale)} de ánimo.` : 'No tenés pilotos.'; },
    run: (s, k, tier, t) => { const f = ppl('oneOnOne'), d = s.drivers[t ?? '']; if (f && d) f(s, d.id, clamp(k / 1.5, 0, 1)); return { ...(d ? { actors: { driver: d.id } } : {}), fx: f ? [] : [fx('morale', 6 * k, '$driver'), fx('confidence', 3 * k, '$driver'), { type: 'relDriver', target: '$driver', value: 6 * k }], extra: d && tier !== 'bad' && d.moraleLog[0] && d.moraleLog[0].delta < 0 && daysSince(s, d.moraleLog[0].date) < 30 ? `Ahora sabés qué le molesta: lo tenés en su ficha.` : '' }; },
    texts: { good: ['{piloto} habló cuarenta minutos y vos cinco. Era lo que hacía falta.'], ok: ['Charla correcta con {piloto}. Se guardó algo, pero vino.'], bad: ['{piloto} quería hablar del auto y vos de la actitud. No se encontraron.'] },
  },
  driverDinner: {
    cost: 1, energy: 5, period: 40, skill: 'motivation', no: s => (mine(s).length === 2 ? null : 'Necesitás a los dos titulares.'), need: s => { const l = mine(s); return l.length < 2 ? 0 : low((l[0]!.relMate + l[1]!.relMate) / 2, 50, -50); }, sit: s => { const l = mine(s), r = l.length < 2 ? 0 : (l[0]!.relMate + l[1]!.relMate) / 2; return (r < -45 ? -16 : 4) + (hasPerk(s, 'vestuario') ? 14 : 0); },
    hint: s => { const l = mine(s), r = l.length < 2 ? 0 : (l[0]!.relMate + l[1]!.relMate) / 2; return r < -45 ? 'Se llevan muy mal: puede arreglar algo o terminar peor.' : r < 10 ? 'Entre tus pilotos hay distancia.' : 'Se llevan bien. Suma poco.'; },
    run: (s, k) => { const l = mine(s), f = ppl('dinner'); if (f) f(s, clamp(k / 1.5, 0, 1)); return { ...(l[0] && l[1] ? { actors: { driver: l[0].id, driver2: l[1].id } } : {}), fx: [...(f ? [] : [{ type: 'relDriver' as const, target: 'mates', value: 9 * k }, fx('morale', 2 * k, 'both')]), fl('climate.unity', 4 * k)] }; },
    texts: { good: ['A la hora del postre, {piloto} y {companero} estaban dibujando la primera curva en una servilleta.'], ok: ['Cena tranquila. Se habló de todo menos de lo importante.'], bad: ['{piloto} sacó el tema de la última carrera antes del plato principal. {companero} pidió la cuenta.'] },
  },
  allHands: {
    cost: 2, energy: 10, period: 55, skill: 'motivation', need: s => Math.max(low(s.climate.factoryMorale, 65, 20), low(s.climate.unity, 60, 20), (s.climate.pressure - 55) / 45), sit: s => (inCrisis(s) ? -4 : 4), hint: s => `Todo el mundo en la nave central. Presión: ${Math.round(s.climate.pressure)}. Unidad: ${Math.round(s.climate.unity)}. Funciona pocas veces por año.`,
    run: (s, k, tier) => { voiceEvent(s, 'la reunión general', { cabinet: tier === 'bad' ? -2 : 3, cook: tier === 'bad' ? -1 : 2, composites: tier === 'bad' ? -3 : 4, tunnel: tier === 'bad' ? -1 : 2 }); return { fx: [fl('climate.factoryMorale', 9 * k), fl('climate.unity', 7 * k), fl('climate.pressure', -5 * k), fl('climate.leaks', -4 * k), fx('staffMorale', 3 * k)] }; },
    texts: { good: ['Hablaste diez minutos, sin diapositivas. Contaste dónde está el equipo ({pos}.º) y qué falta. Aplaudieron los del fondo primero.'], ok: ['Reunión general. Se entendió el mensaje, aunque nadie lo va a citar.'], bad: ['Prometiste calma con voz de urgencia. Se fueron más preocupados que antes.'] },
  },
  boardMeeting: { cost: 1, energy: 7, period: 30, skill: 'negotiation', need: s => 0.1 + low(player(s).board.confidence, 78, 28) * 0.9, hint: s => `Confianza del directorio: ${Math.round(player(s).board.confidence)}. Mejor explicar antes que justificarse después.`, run: (s, k) => business(s, k, 'boardMeeting', [fx('board', 3)]), texts: { good: ['Llevaste números y un plan. Preguntaron poco, que es buena señal.'], ok: ['Informe presentado y archivado.'], bad: ['Te pidieron plazos y diste explicaciones.'] } },
  ownerCall: { cost: 1, energy: 4, period: 18, skill: 'negotiation', need: s => 0.08 + low(player(s).board.confidence, 72, 22) * 0.8, hint: () => 'Sin actas y sin intermediarios. Sirve para medir el humor de quien pone la plata.', run: (s, k) => business(s, k, 'ownerCall', [fx('board', 1.8)]), texts: { good: ['Llamado largo. {dueno} escuchó y cortó contento.'], ok: ['{dueno} atendió desde un aeropuerto. Cinco minutos.'], bad: ['{dueno} ya había leído los diarios.'] } },
  sponsorEvent: {
    cost: 1, energy: 6, period: 20, skill: 'media', no: s => (player(s).finance.deals.length ? null : 'No tenés patrocinadores.'), targets: s => player(s).finance.deals.slice().sort((a, b) => a.satisfaction - b.satisfaction).slice(0, 8).map(d => ({ id: d.id, label: `${dealName(s, d.id)} · satisfacción ${Math.round(d.satisfaction)}` })), need: (s, t) => { const l = player(s).finance.deals.filter(d => !t || d.id === t); return Math.max(0, ...l.map(d => low(d.satisfaction, 62, 15) * clamp(d.annualM / 12, 0.4, 1))) * (daysSince(s, s.flags['world:ag.sponsorEvent']) < 12 ? 0.6 : 1); },
    hint: s => { const d = player(s).finance.deals.slice().sort((a, b) => a.satisfaction - b.satisfaction)[0]; return d ? `El menos contento es ${dealName(s, d.id)}, con ${Math.round(d.satisfaction)}.` : 'No tenés patrocinadores.'; },
    run: (s, k, _tier, t) => ({ ...business(s, k, 'sponsorEvent', [fx('sponsorSat', 8, t)], t), vars: { patrocinador: t ? dealName(s, t) : 'el patrocinador' } }), texts: { good: ['Fuiste, diste la mano a todos y no miraste el reloj. {patrocinador} lo agradeció.'], ok: ['Evento de {patrocinador}: foto, brindis y vuelta a casa.'], bad: ['Llegaste tarde al evento de {patrocinador} y te fuiste temprano. Contaron los minutos.'] },
  },
  sponsorHunt: { cost: 2, energy: 9, period: 20, skill: 'negotiation', need: s => clamp(0.2 + low(player(s).finance.cashM, 40, 0) * 0.5 + Math.max(0, 8 - player(s).finance.deals.length) / 10, 0, 1), sit: s => (hasPerk(s, 'cierre') ? 16 : 0), hint: s => `Caja: ${dinero(player(s).finance.cashM)}. ${player(s).finance.deals.length} contratos vigentes. Dos huecos de reuniones y aviones.`, run: (s, k) => business(s, k, 'sponsorHunt', [fx('reputation', 0.4)]), texts: { good: ['Cuatro reuniones, una en serio.'], ok: ['Muchas tarjetas, ninguna firma.'], bad: ['Te hicieron esperar una hora y mandaron a un gerente.'] } },
  mediaDay: {
    cost: 1, energy: 7, period: 18, skill: 'media', need: s => Math.max(low(mediaRel(s), 72, 25), low(player(s).fanbase, 80, 20) * 0.75), hint: s => `Relación con la prensa: ${Math.round(mediaRel(s))} de 100. Los pilotos también ponen horas.`,
    run: (s, k, tier) => { addMedia(s, tier === 'bad' ? -2 : 4 * k); return { fx: [fx('fanbase', 1.3 * k), fl('climate.pressure', -2 * k), fx('fatigue', 2, 'both')], extra: tier === 'great' ? 'Los fotógrafos se fueron con la tapa hecha.' : '' }; }, texts: { good: ['Ocho entrevistas seguidas y ninguna frase para arrepentirse.'], ok: ['Día largo de micrófonos. Salió lo de siempre.'], bad: ['En la sexta entrevista contestaste mal a una pregunta buena. Es la única que van a usar.'] },
  },
  exclusiveInterview: {
    cost: 1, energy: 5, period: 45, skill: 'media', need: s => Math.max(low(s.manager.reputation, 70, 20) * 0.8, (s.climate.pressure - 60) / 40), hint: s => `Una hora con un solo medio. Tu reputación: ${Math.round(s.manager.reputation)}. Si sale mal, sale en tapa.`,
    run: (s, k, tier) => { addMedia(s, tier === 'bad' ? -3 : 2.5 * k); if (tier === 'bad') emitNews(s, 'press.war', { ...teamVars(s, s.playerTeam), rival: aiTeams(s).sort((a, b) => (player(s).relTeams[a.id] ?? 0) - (player(s).relTeams[b.id] ?? 0))[0]!.name }, [s.playerTeam]); return { fx: [fx('reputation', 1.7 * k), fx('fanbase', 0.8 * k), fl('climate.pressure', -3 * k)] }; },
    texts: { good: ['Contaste cómo se maneja un equipo que está {pos}.º. La nota se leyó también en las otras fábricas.'], ok: ['Entrevista correcta. El periodista esperaba más.'], bad: ['Sacaron una frase de contexto. La frase, igual, era tuya.'] },
  },
  fiaMeeting: {
    cost: 1, energy: 6, period: 32, skill: 'politics', need: s => Math.max(low(player(s).relFIA, 40, -50), s.politics.investigations.some(v => v.status === 'open' && v.accused === s.playerTeam) ? 0.8 : 0), hint: s => `Relación con la FIA: ${Math.round(player(s).relFIA)}. ${s.politics.investigations.some(v => v.status === 'open' && v.accused === s.playerTeam) ? 'Tenés un expediente abierto.' : 'Sin expedientes abiertos.'}`,
    run: (_s, k) => ({ fx: [fx('relFIA', 5 * k), fx('politicalCapital', 3 * k)] }), texts: { good: ['Hablaste de reglamento con gente que lo escribe. Te mostraron un borrador que no circuló.'], ok: ['Reunión de protocolo con la FIA. Actas en tres idiomas.'], bad: ['Fuiste a quejarte y te citaron tu propio voto de la última reunión.'] },
  },
  teamPrincipalsLunch: {
    cost: 1, energy: 5, period: 24, skill: 'politics', targets: s => aiTeams(s).map(t => ({ id: t.id, label: `${t.name} · relación ${Math.round(player(s).relTeams[t.id] ?? 0)}` })), need: (s, t) => (t ? low(player(s).relTeams[t] ?? 0, 45, -70) * (openProposals(s).length ? 0.9 : 0.65) : 0.4), sit: (s, t) => ((t ? player(s).relTeams[t] ?? 0 : 0) < -50 ? -12 : 3), hint: s => { const l = aiTeams(s).sort((a, b) => (player(s).relTeams[a.id] ?? 0) - (player(s).relTeams[b.id] ?? 0))[0]; return l ? `Con quien peor estás es ${l.name}. Los votos y los favores se ganan antes de pedirlos.` : ''; },
    run: (s, k, tier, t) => { if (t) relTeamsDelta(s, s.playerTeam, t, Math.round(8 * k)); const up = openProposals(s)[0], side = t && up ? readings(s, up).teams.find(x => x.team === t)?.lean : undefined; return { ...(t ? { actors: { team: t } } : {}), fx: [fx('politicalCapital', 1.5 * k)], extra: tier !== 'bad' && side && up ? `Sobre «${up.title}» ${side === 'yes' ? 'va a votar a favor' : side === 'no' ? 'va a votar en contra' : 'todavía no decidió'}.` : '' }; },
    texts: { good: ['{jefeRival} habló de más y vos de menos. Buen almuerzo.'], ok: ['Almuerzo con {jefeRival}. Pescado, anécdotas viejas y ningún compromiso.'], bad: ['{jefeRival} fue con su abogado. A un almuerzo.'] },
  },
  lobby: {
    cost: 1, energy: 6, period: 2, skill: 'politics', no: s => (!openProposals(s).length ? 'No hay votaciones abiertas en la Comisión.' : lobbyTargets(s).length ? null : 'Primero definí tu voto en alguna propuesta.'), targets: lobbyTargets, need: s => { const p = openProposals(s)[0]; return p ? clamp(1 - diffDays(s.date, p.votesOn) / 45, 0.2, 1) : 0; },
    hint: s => { const p = openProposals(s)[0]; return p ? `«${p.title}» se vota ${diffDays(s.date, p.votesOn) < 1 ? 'hoy' : diffDays(s.date, p.votesOn) === 1 ? 'mañana' : `en ${diffDays(s.date, p.votesOn)} días`}. Gasta capital político: tenés ${Math.floor(player(s).politicalCapital)}.` : 'No hay votaciones abiertas.'; },
    run: (s, _k, tier, t) => { const [pid = '', team = ''] = (t ?? '').split('@'), r = lobby(s, pid, team, { bad: 1, ok: 1, good: 2, great: 3 }[tier]); return { ...(team ? { actors: { team } } : {}), extra: r.ok ? r.messageKey ?? '' : r.reason }; }, texts: { good: ['Te sentaste con {jefeRival} y llevaste los números de su equipo, no los tuyos.'], ok: ['Pasillo, café y {jefeRival} mirando el reloj.'], bad: ['Agarraste a {jefeRival} en un mal día.'] },
  },
  recruit: {
    cost: 1, energy: 6, period: 9, skill: 'negotiation', no: s => (recruitTargets(s).length ? null : 'No tenés negociaciones abiertas. Abrí una desde el mercado.'), targets: recruitTargets, need: s => clamp(s.market.negotiations.filter(n => n.team === s.playerTeam && n.status === 'open').length / 2, 0, 1), sit: s => (hasPerk(s, 'cafe') ? 14 : 0), hint: s => { const n = recruitTargets(s).length; return n ? `${n} negociaciones abiertas. Una charla cara a cara mejora el clima antes de la próxima oferta.` : 'No tenés negociaciones abiertas.'; },
    run: (s, k, tier, t) => { const f = ppl('recruitTalk'); if (t && f && tier !== 'bad') f(s, t, clamp(k / 1.5, 0, 1)); const d = t ? s.drivers[t] : undefined, p = t ? s.staff[t] : undefined; return { vars: { nombre: d ? `${d.first} ${d.last}` : p?.name ?? 'la otra parte' } }; }, texts: { good: ['{nombre} preguntó por la fábrica, por la gente y recién al final por la plata.'], ok: ['Café con {nombre}. Escuchó.'], bad: ['{nombre} fue con el representante, y habló el representante.'] },
  },
  academyVisit: {
    cost: 1, energy: 4, period: 45, skill: 'motivation', no: s => (player(s).academy.length ? null : 'No tenés pilotos en la academia.'), targets: s => player(s).academy.map(i => s.drivers[i]).filter((d): d is Driver => !!d).map(d => lab(d, d.series)), need: (s, t) => { const l = player(s).academy.map(i => s.drivers[i]).filter((d): d is Driver => !!d && (!t || d.id === t)); return Math.max(0.25, ...l.map(d => low(d.morale, 80, 30))); }, hint: s => `${player(s).academy.length} juveniles. Que los vaya a ver el jefe pesa más que un informe.`,
    run: (s, k, tier, t) => { const f = ppl('academyVisit'), d = t ? s.drivers[t] : undefined; if (f && d) f(s, d.id, clamp(k / 1.5, 0, 1)); else if (d && tier !== 'bad') { d.morale = clamp(d.morale + 6 * k, 0, 100); d.relTeam = clamp(d.relTeam + 7 * k, -100, 100); d.scouted = clamp(d.scouted + 0.08, 0, 1); } return { ...(d ? { actors: { driver: d.id } } : {}) }; }, texts: { good: ['{piloto} te mostró su planilla de notas. Tiene más preguntas que muchos titulares.'], ok: ['Visita a la academia. {piloto} estuvo formal y nervioso.'], bad: ['Tuviste que irte a mitad de la vuelta de {piloto}.'] },
  },
  pitStopPractice: {
    cost: 1, energy: 4, period: 14, skill: 'strategy', need: s => Math.max(low((player(s).pit.skill + player(s).pit.consistency) / 2, 92, 50), 0.12), sit: s => (player(s).pit.fatigue > 65 ? -14 : 2), hint: s => { const p = player(s).pit, l = p.history.slice(-6), a = l.length ? l.reduce((x, y) => x + y, 0) / l.length : 0; return `${a ? `Promedio reciente: ${a.toFixed(2).replace('.', ',')} s. ` : ''}Cansancio del plantel: ${Math.round(p.fatigue)}.`; },
    run: (s, k, tier) => { const f = ppl('pitPractice'); meetVoice(s, ['chiefMechanic'], tier === 'bad' ? 0.5 : 3, 'la práctica de paradas con vos ahí'); if (f) { const r = f(s, clamp(k / 1.5, 0, 1)) as { best: number; avg: number }; return { extra: `Mejor parada: ${r.best.toFixed(2).replace('.', ',')} s. Promedio: ${r.avg.toFixed(2).replace('.', ',')} s.` }; } return { fx: [fx('pitSkill', 0.9 * k), fx('fatigue', 3, 'pit')] }; }, texts: { good: ['Doce paradas seguidas y en la última nadie miró el cronómetro: ya sabían.'], ok: ['Práctica completa, con una tuerca rebelde.'], bad: ['Se cruzaron dos hombres en la trasera derecha. Mejor acá que el domingo.'] },
  },
  simulatorSession: {
    cost: 1, energy: 4, period: 20, skill: 'technical', no: noRace, need: s => { const r = upcomingRound(s); return near(s, 12) && r ? clamp(0.7 - 0.5 * Math.min(...mine(s).map(d => d.trackKnowledge[r.circuit] ?? 0), 1) + (r.sprint ? 0.2 : 0), 0.15, 0.95) : 0.12; }, sit: s => (player(s).facilities.simulator.level - 3) * 3, hint: s => { const r = upcomingRound(s); return r ? `${near(s, 12) ? 'Sirve para llegar con una puesta a punto cercana' : 'Falta mucho para la próxima carrera: rinde poco'}. Próxima: ${placeOf(r.circuit)}, en ${daysToNextRace(s)} días.` : 'No quedan carreras.'; },
    run: (s, k, tier) => { const f = ppl('simSession'); if (f) f(s, clamp(k / 1.5, 0, 1)); if (tier !== 'bad') bump(s, 'setup', (near(s, 12) ? 4.5 : 1.5) * k); return { fx: [fx('confidence', (near(s, 12) ? 1.5 : 0.5) * k, 'both')] }; }, texts: { good: ['Con el jefe mirando, el simulador encontró en {circuito} una altura que no estaba en ningún plan.'], ok: ['Tarde de simulador en {circuito}. Confirmó lo que ya se sabía.'], bad: ['El modelo de goma de {circuito} no cerraba. Se perdió la tarde buscando el error.'] },
  },
  financeReview: { cost: 1, energy: 5, period: 30, skill: 'negotiation', need: s => { const f = player(s).finance; return Math.max(low(f.cashM, 30, 0), clamp((f.capSpentM / Math.max(1, f.capLimitM) - 0.7) * 3, 0, 1) * 0.8, 0.2); }, hint: s => { const f = player(s).finance; return `Caja ${dinero(f.cashM)}. Tope usado: ${Math.round((f.capSpentM / Math.max(1, f.capLimitM)) * 100)} %.`; }, run: (s, k) => business(s, k, 'financeReview', [fx('cash', 0.25)]), texts: { good: ['Renglón por renglón. Apareció plata que nadie estaba mirando.'], ok: ['Las cuentas cierran. Con lo justo.'], bad: ['Dos horas para descubrir que el error estaba en la planilla.'] } },
  puSupplierVisit: {
    cost: 1, energy: 7, period: 60, skill: 'negotiation', need: s => (player(s).pu.works ? 0.2 : 0.45) + (player(s).cars.some(c => c.gridPenalty > 0) ? 0.2 : 0), hint: s => `${s.puMakers[player(s).pu.pu]?.maker ?? 'El motorista'}: contrato hasta ${player(s).pu.until}. Un día entero de viaje.`,
    run: (s, k, tier) => { tec('puRelation')?.(s, s.playerTeam, 0.06 * k); if (tier !== 'bad') bump(s, 'setup', k); return { fx: [fx('devBoost', 0.9 * k)] }; }, texts: { good: ['En {motorista} te mostraron el banco de pruebas y te dejaron preguntar.'], ok: ['Recorrida por {motorista}, con casco y credencial de visita.'], bad: ['Fuiste a {motorista} a reclamar y te mostraron tu propio consumo.'] },
  },
  strategyReview: {
    cost: 1, energy: 4, period: 20, skill: 'strategy', no: noRace, need: s => (near(s, 11) ? clamp(0.3 + low(player(s).wall.authority, 70, 25) * 0.35 + (titleRace(s) ? 0.3 : 0), 0.15, 0.95) : 0.12), sit: s => (hasPerk(s, 'numeros') ? 12 : 0), hint: s => { const r = upcomingRound(s); return r ? `${near(s, 11) ? 'El muro llega mejor preparado al domingo' : 'Falta mucho para la próxima carrera: rinde poco'}. Próxima: ${placeOf(r.circuit)}.` : 'No quedan carreras.'; },
    run: (s, k, tier) => { if (tier !== 'bad') { bump(s, 'strategy', (near(s, 11) ? 5 : 1.5) * k); const t = player(s); t.wall.authority = clamp(t.wall.authority + 0.8 * k, 0, 100); } return {}; }, texts: { good: ['Armaron tres planes para {circuito} y uno para cuando los tres fallen.'], ok: ['Repaso de {circuito}: ventanas, pérdida en boxes y un poco de fe.'], bad: ['{estratega} y vos defendieron planes distintos para {circuito}. No se cerró ninguno.'] },
  },
  fanEvent: { cost: 1, energy: 6, period: 35, skill: 'media', need: s => 0.08 + low(player(s).fanbase, 82, 20) * 0.75, costM: 0.03, hint: s => `Afición: ${Math.round(player(s).fanbase)} de 100. Los hinchas no votan, pero llenan tribunas y convencen patrocinadores.`, run: (_s, k, tier) => ({ fx: [fx('fanbase', 2 * k), fl('climate.unity', 1 * k), ...(tier === 'great' ? [fx('sponsorSat', 1.5)] : [])] }), texts: { good: ['Firmaste gorras hasta quedarte sin fibra. Una nena te explicó la estrategia de la última carrera mejor que el muro.'], ok: ['Encuentro con hinchas: fotos, preguntas y una bandera enorme.'], bad: ['Faltó organización y sobró sol. Se fueron a la hora.'] } },
  rest: { cost: 1, energy: -20, period: 1, skill: 'motivation', need: s => low(s.agenda.energy, 75, 15), hint: s => `Tu energía: ${Math.round(s.agenda.energy)} de 100. Con menos de 25 perdés un hueco y decidís peor.`, run: () => ({}), texts: { good: ['Una tarde sin teléfono. El equipo siguió andando igual.'], ok: ['Descansaste, más o menos: contestaste cuatro mensajes.'], bad: ['Te acostaste temprano y pensaste en la tuerca trasera hasta las tres.'] } },
};
function lobbyTargets(s: GameState): Target[] {
  return openProposals(s).filter(p => p.playerVote && p.playerVote !== 'abstain').flatMap(p => { const want = p.playerVote === 'yes' ? 1 : -1; return aiTeams(s).map(t => ({ t, v: ((p.stances[t.id] ?? 0) + (p.lobby[t.id] ?? 0)) * want })).filter(x => x.v < 30).sort((a, b) => b.v - a.v).slice(0, 5).map(x => ({ id: `${p.id}@${x.t.id}`, label: `${x.t.name} · ${p.title}` })); });
}
function recruitTargets(s: GameState): Target[] { return s.market.negotiations.filter(n => n.team === s.playerTeam && n.status === 'open' && (n.kind === 'driver' || n.kind === 'staff')).map(n => ({ id: n.target, label: `${s.drivers[n.target] ? `${s.drivers[n.target]!.first} ${s.drivers[n.target]!.last}` : s.staff[n.target]?.name ?? n.target} · clima ${Math.round(n.mood)}` })); }

// ───────────── Semana ─────────────
export function weekSlots(s: GameState, monday = mondayOf(s.date)): number {
  const k = weekKind(s, monday), base = { race: 3, tour: 2, normal: 5, quiet: 5, shutdown: 3 }[k];
  return Math.max(1, base + (hasPerk(s, 'ajedrez') && k !== 'race' && k !== 'tour' ? 1 : 0) - (s.agenda.energy < 25 ? 1 : 0));
}
const closeWeek = (s: GameState): void => { for (const p of s.agenda.planned) if (!p.done) perform(s, p); };
/** Lunes: cierra la semana anterior, recupera energía según lo que no usaste y abre huecos. */
export function weeklyAgenda(s: GameState): void {
  const a = s.agenda; closeWeek(s); const free = Math.max(0, a.slots - a.planned.reduce((n, p) => n + ACTIVITIES[p.activity].cost, 0)), k = weekKind(s, addDays(mondayOf(s.date), -7));
  a.energy = clamp(a.energy + 11 + (hasPerk(s, 'resistente') ? 6 : 0) + free * 3 + { race: -7, tour: -12, normal: 0, quiet: 4, shutdown: 16 }[k], 0, 100);
  a.log.unshift(...a.planned.filter(p => p.done).reverse()); if (a.log.length > 60) a.log.length = 60; a.planned = []; a.week = mondayOf(s.date);
  const debt = numFlag(s, 'world:slotDebt'), n = weekSlots(s); a.slots = Math.max(0, n - debt); s.flags['world:slotDebt'] = Math.max(0, debt - n);
  if (a.energy < 25 && daysSince(s, s.flags['world:tired']) > 60) { s.flags['world:tired'] = s.date; addInbox(s, { kind: 'info', from: 'Pilar Quiroga', fromRole: 'Médica del equipo', subject: `Tu energía está en ${Math.round(a.energy)}`, body: 'Los análisis están bien. La agenda, no. Esta semana tenés un hueco menos, porque te lo saqué yo. Si seguís así, las reuniones que tengas van a salir peor de lo que creés.', link: { screen: 'agenda' } }); }
}
const usedSlots = (s: GameState): number => s.agenda.planned.reduce((n, p) => n + ACTIVITIES[p.activity].cost, 0);
export const freeSlots = (s: GameState): number => Math.max(0, s.agenda.slots - usedSlots(s));
/** Días hábiles que quedan: en semana de carrera, hasta el jueves. */
function nextDay(s: GameState): ISODate {
  const race = raceInWeek(s, s.agenda.week), lastDay = addDays(s.agenda.week, race ? 3 : 4), busy = new Set(s.agenda.planned.filter(p => !p.done).map(p => String(p.vars?.on))); let d = addDays(s.date, 1);
  const end = d > lastDay ? addDays(s.agenda.week, 6) : lastDay; for (let x = d; x <= end; x = addDays(x, 1)) if (!busy.has(x)) return x; if (d > end) d = end; return d;
}
export function agendaOptions(s: GameState): { activity: AgendaActivity; cost: number; available: boolean; reason?: string; targets?: Target[]; hint: string }[] {
  const free = freeSlots(s);
  return (Object.keys(ACTIVITIES) as AgendaActivity[]).map(a => {
    const d = ACTIVITIES[a], targets = d.targets?.(s), why = s.manager.unemployed ? 'Hoy no tenés equipo.' : d.no?.(s) ?? (d.cost > free ? `Necesita ${d.cost} ${d.cost === 1 ? 'hueco' : 'huecos'} y ${free > 1 ? `te quedan ${free}` : free ? 'te queda uno' : 'no te queda ninguno'}.` : targets && !targets.length ? 'No hay con quién.' : s.agenda.planned.some(p => p.activity === a && !p.done && !targets) && a !== 'rest' ? 'Ya está en la agenda de esta semana.' : d.costM && player(s).finance.cashM < d.costM ? 'No hay caja para eso.' : null);
    const ago = daysSince(s, s.flags[`world:ag.${a}`]), stale = !targets && a !== 'rest' && ago < d.period * 0.6 ? ` Lo hiciste hace ${ago} días: ahora rinde menos.` : ''; let hint = ''; try { hint = d.hint(s); } catch { hint = content().agenda[a]?.hint ?? ''; }
    return { activity: a, cost: d.cost, available: !why, ...(why ? { reason: why } : {}), ...(targets ? { targets } : {}), hint: hint + stale };
  });
}
export function planAgenda(s: GameState, activity: AgendaActivity, target?: string): ActionResult {
  const o = agendaOptions(s).find(x => x.activity === activity); if (!o) return fail('Esa actividad no existe.'); if (!o.available) return fail(o.reason ?? 'No se puede.');
  if (o.targets && !o.targets.some(t => t.id === target)) return fail('Elegí con quién.'); if (s.agenda.planned.some(p => !p.done && p.activity === activity && p.target === target) && activity !== 'rest') return fail('Eso ya está en la agenda.');
  s.agenda.planned.push({ id: newId(s, 'a'), activity, ...(target ? { target } : {}), week: s.agenda.week, done: false, vars: { on: nextDay(s) } }); return ok();
}
export function unplanAgenda(s: GameState, id: Id): ActionResult {
  const i = s.agenda.planned.findIndex(p => p.id === id); if (i < 0) return fail('Eso no está en la agenda.'); if (s.agenda.planned[i]!.done) return fail('Eso ya pasó.'); s.agenda.planned.splice(i, 1); return ok();
}
/** Calidad de 0 a 100 sin el azar: la usa también el informe de balance. */
export function quality(s: GameState, a: AgendaActivity, target?: string): { q: number; fresh: number; need: number } {
  const d = ACTIVITIES[a], key = target && d.targets ? `world:agt.${a}.${target}` : `world:ag.${a}`, fresh = a === 'rest' ? 1 : clamp(0.25 + 0.75 * daysSince(s, s.flags[key]) / d.period, 0.25, 1), need = clamp(d.need(s, target), 0, 1);
  return { q: 48 + (managerSkill(s, d.skill) - 50) * 0.42 + (d.sit?.(s, target) ?? 0) + (Math.min(s.agenda.energy, 75) - 55) * 0.3 - (1 - fresh) * 22 + need * 8, fresh, need };
}
const MULT: Record<Tier, number> = { bad: -0.4, ok: 0.55, good: 1, great: 1.45 };
export const tierOf = (q: number): Tier => (q < 30 ? 'bad' : q < 53 ? 'ok' : q < 80 ? 'good' : 'great');
function perform(s: GameState, p: AgendaSlot): void {
  const d = ACTIVITIES[p.activity], why = d.no?.(s) ?? (d.targets && !d.targets(s).some(t => t.id === p.target) ? 'Ya no tenía sentido.' : null); p.done = true;
  if (why) { p.outcomeKey = 'agenda.cancelled'; p.vars = { ...p.vars, text: `Se suspendió. ${why}`, tier: 'ok' }; return; }
  const { q, fresh, need } = quality(s, p.activity, p.target); let tier = tierOf(q + rndRange(s, -24, 24)); if (p.activity === 'rest' && tier === 'great') tier = 'good';
  const k = MULT[tier] * (tier === 'bad' ? 1 : (0.35 + 0.65 * fresh) * (0.55 + 0.75 * need)), r = d.run(s, k, tier, p.target); if (r.tier) tier = r.tier; const applied: Applied[] = r.fx ? applyEffects(s, r.fx, { ...(r.actors ? { actors: r.actors } : {}), reasonKey: `agenda.${p.activity}`, text: ACTIVITY[p.activity] }) : [];
  if (d.costM) addLedger(s, s.playerTeam, 'marketing', -d.costM, { noteKey: 'led.event' }); s.agenda.energy = clamp(s.agenda.energy - (p.activity === 'rest' ? -{ bad: 10, ok: 16, good: 22, great: 22 }[tier] : d.energy), 0, 100);
  s.flags[`world:ag.${p.activity}`] = s.date; if (p.target && d.targets) s.flags[`world:agt.${p.activity}.${p.target}`] = s.date; if (p.activity !== 'rest') practice(s, d.skill, 0.6 + (tier === 'great' ? 0.4 : 0)); s.flags['world:n.agenda'] = numFlag(s, 'world:n.agenda') + 1; if (tier === 'great') s.flags['world:n.great'] = numFlag(s, 'world:n.great') + 1;
  p.outcomeKey = `agenda.${p.activity}.${tier}`; p.vars = { ...p.vars, tier, text: [r.text ?? narrate(s, p.activity, tier, r), r.extra ?? '', summarize(applied)].filter(Boolean).join(' ') };
}
function narrate(s: GameState, a: AgendaActivity, tier: Tier, r: Run): string {
  const lvl = tier === 'great' ? 'good' : tier, vars = { ...actorVars(s, r.actors ?? {}), ...(r.vars ?? {}) };
  for (const bank of [content().agenda[a]?.[lvl], ACTIVITIES[a].texts[lvl]]) if (bank?.length) { const miss = new Set<string>(), t = fill(bank[pickVariant(bank.length, () => rnd(s), s.flags, `ag.${a}.${lvl}`)]!, vars, miss); if (!miss.size) return t; } return '';
}
/** Cada día se cumple lo que estaba anotado para hoy. */
export function dailyAgenda(s: GameState): void {
  if (s.agenda.week !== mondayOf(s.date)) return; for (const p of s.agenda.planned) if (!p.done && String(p.vars?.on ?? '') <= s.date) perform(s, p);
  if (weekday(s.date) === 3 && freeSlots(s) >= 3 && s.settings.rookieHelp && teamPos(s, s.playerTeam) && daysSince(s, s.flags['world:agHelp']) > 40 && chance(s, 0.6)) { s.flags['world:agHelp'] = s.date; const b = suggest(s); if (b) addInbox(s, { kind: 'info', from: s.voices.find(v => v.role === 'cabinet' && !v.gone)?.name ?? 'Secretaría', fromRole: 'Jefa de gabinete', subject: `Te quedan ${freeSlots(s)} huecos esta semana`, body: `Si me preguntás a mí: ${b.name.toLowerCase()}. ${b.hint}`, link: { screen: 'agenda' } }); }
}
/** Lo que más falta hace hoy, a criterio de la jefa de gabinete. */
export function suggest(s: GameState): { activity: AgendaActivity; name: string; hint: string } | null {
  const l = agendaOptions(s).filter(o => o.available).map(o => { const x = quality(s, o.activity, o.targets?.[0]?.id); return { o, v: x.need * x.fresh * (o.cost === 2 ? 0.8 : 1) }; }).sort((a, b) => b.v - a.v)[0]; return l && l.v > 0.25 ? { activity: l.o.activity, name: content().agenda[l.o.activity]?.name ?? ACTIVITY[l.o.activity], hint: l.o.hint } : null;
}
export const raceBoosts = (s: GameState): { strategy: number; setup: number } => ({ strategy: numFlag(s, 'world:boost.strategy'), setup: numFlag(s, 'world:boost.setup') });
export const clearBoosts = (s: GameState): void => { delete s.flags['world:boost.strategy']; delete s.flags['world:boost.setup']; };
