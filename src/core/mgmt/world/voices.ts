/**
 * M1. Las ocho voces fijas de la fábrica: personas ficticias con vínculo y memoria. Reaccionan a los hechos fuertes del año, escriben cada tanto
 * citando algo que pasó de verdad y, si el vínculo se rompe, se van y entra otra persona.
 */
import { VOICE_AREA, VOICE_NAMES, type VoiceRole } from '../../../content/cast';
import { fill, pickVariant } from '../../../content/text';
import type { Vars } from '../../../content/types';
import type { FactoryVoice, GameState, Id, Moment } from '../../types';
import { clamp } from '../../util/math';
import { addDays, diffDays } from '../../util/dates';
import { chance, rnd, rndInt, weighted } from '../../util/rng';
import { addInbox, addLedger, addMoment, isPending, isShutdown, lastDoneRound, newId, numFlag, player, schedule, unflag } from '../common';
import { content } from './content';
import { doneRounds, hasPerk, managerSkill, teamPos, weekKind } from './ctx';
import { practice } from './manager';
import { actorVars, PART, placeOf } from './vars';

const GENDER: Record<VoiceRole, 'm' | 'f'> = { cabinet: 'f', pressChief: 'f', chiefMechanic: 'm', truckDriver: 'm', composites: 'f', telemetry: 'm', cook: 'm', tunnel: 'f' };
const ROLES = Object.keys(GENDER) as VoiceRole[];
const MEMORY = 14;
export const VOICE_TITLE = VOICE_AREA;
function create(s: GameState, role: VoiceRole, bond: number): FactoryVoice {
  const used = s.voices.map(v => v.name), l = VOICE_NAMES[role].filter(n => !used.includes(n)), pool = l.length ? l : VOICE_NAMES[role];
  return { id: newId(s, 'v'), role, name: pool[Math.floor(rnd(s) * pool.length)]!, gender: GENDER[role], quirkKey: `voice.quirk.${role}`, bond, memory: [] };
}
export function initVoices(s: GameState): void { s.voices = []; for (const r of ROLES) s.voices.push(create(s, r, 50)); }
export const voiceOf = (s: GameState, role: VoiceRole): FactoryVoice | null => s.voices.find(v => v.role === role && !v.gone) ?? null;
/** Hecho con frase propia en el banco: disparador y variables, congeladas el día que pasó. */
export interface Cue { t: string; v?: Vars }
/** La memoria guarda «signo|hecho|disparador|variables»: el hecho en español, en minúscula y sin punto. */
export const memoryText = (key: string): string => key.split('|')[1] ?? '';
const cueOf = (key: string): Cue | null => { const [, , t, v] = key.split('|'); return t ? { t, v: v ? (JSON.parse(v) as Vars) : {} } : null; };
const signOf = (key: string): number => Number(key.slice(0, key.indexOf('|'))) || 0;

export function voiceEvent(s: GameState, fact: string, deltas: Partial<Record<VoiceRole, number>>, scale = 1, cue?: Cue): void {
  const text = fact.replace(/\|/g, '/').replace(/\bde el\b/g, 'del'), tail = cue ? `|${cue.t}|${JSON.stringify(cue.v ?? {}).replace(/\|/g, '/')}` : '';
  for (const v of s.voices) { const d = deltas[v.role]; if (v.gone || !d) continue; v.bond = clamp(v.bond + d * scale, 0, 100); v.memory.unshift({ date: s.date, key: `${d > 0 ? 1 : -1}|${text}${tail}` }); if (v.memory.length > MEMORY) v.memory.length = MEMORY; }
}
const all = (n: number): Partial<Record<VoiceRole, number>> => Object.fromEntries(ROLES.map(r => [r, n]));

// ───────────── Hechos que les llegan ─────────────
type React = { fact: (v: Moment['vars']) => string; d: Partial<Record<VoiceRole, number>>; cue?: string };
const V = (v: Moment['vars'], k: string): string => String(v[k] ?? '');
const REACT: Record<string, React> = {
  'mom.staffGone': { fact: v => `la salida de ${V(v, 'staff')}`, d: { cabinet: -5, chiefMechanic: -4, composites: -3, tunnel: -3, cook: -2 }, cue: 'staffFired' },
  'mom.staffPoached': { fact: v => `la ida de ${V(v, 'staff')} a ${V(v, 'rival')}`, d: { cabinet: -3, tunnel: -5, telemetry: -3 } },
  'mom.driverSacked': { fact: v => `el despido de ${V(v, 'piloto')}`, d: { chiefMechanic: -6, telemetry: -5, cook: -4, truckDriver: -2 }, cue: 'driverSacked' },
  'mom.driverSwap': { fact: v => `el cambio de ${V(v, 'piloto')} por ${V(v, 'reemplazo')}`, d: { chiefMechanic: -4, telemetry: -4 } },
  'mom.promiseBroken': { fact: v => (v.texto ? `la promesa que no se cumplió: ${V(v, 'texto').charAt(0).toLowerCase()}${V(v, 'texto').slice(1)}` : `la promesa rota a ${V(v, 'piloto')}`), d: { cabinet: -5, pressChief: -5, cook: -2, composites: -1, tunnel: -1 }, cue: 'promiseBroken' },
  'mom.promiseKept': { fact: v => `la promesa cumplida: ${V(v, 'texto').charAt(0).toLowerCase()}${V(v, 'texto').slice(1)}`, d: { cabinet: 4, pressChief: 4, composites: 1 }, cue: 'promiseKept' },
  'mom.contradiction': { fact: () => 'lo que dijiste y después desdijiste en público', d: { pressChief: -7, cabinet: -3 } },
  'mom.dsq': { fact: v => `la descalificación en el ${V(v, 'gp')}`, d: { chiefMechanic: -4, composites: -4, tunnel: -4, truckDriver: -2 } },
  'race.dsq': { fact: v => `la descalificación de ${V(v, 'piloto')} en el ${V(v, 'gp')}`, d: { chiefMechanic: -5, telemetry: -3 } },
  'mom.scandal': { fact: () => 'la multa por espionaje', d: all(-6) },
  'moment.upgradeHit': { fact: v => `la mejora de ${V(v, 'pieza')} que funcionó en ${V(v, 'lugar')}`, d: { tunnel: 7, composites: 6, telemetry: 3, chiefMechanic: 2, truckDriver: 1 }, cue: 'upgradeWorks' },
  'moment.upgradeFail': { fact: v => `la mejora de ${V(v, 'pieza')} que no funcionó en ${V(v, 'lugar')}`, d: { tunnel: -3, composites: -3, chiefMechanic: -1, truckDriver: -1, telemetry: -1 }, cue: 'upgradeFails' },
  'moment.carHit': { fact: v => `lo bien que nació el ${V(v, 'chasis')}`, d: all(4) }, 'moment.carFlop': { fact: v => `lo mal que nació el ${V(v, 'chasis')}`, d: { tunnel: -5, composites: -3, telemetry: -3, chiefMechanic: -2 } },
  'title.constructors': { fact: v => `el título de constructores de ${V(v, 'anio')}`, d: all(18), cue: 'title' }, 'title.drivers': { fact: v => `el título de ${V(v, 'nombre')}`, d: all(14), cue: 'title' },
};
/** Todos los días: los momentos de ayer llegan a la fábrica. */
export function dailyVoices(s: GameState): void {
  const y = addDays(s.date, -1); for (const m of s.moments) if (m.date === y) { const r = REACT[m.key]; if (r) voiceEvent(s, r.fact(m.vars), r.d, 1, r.cue ? { t: r.cue, v: { ...m.vars } } : undefined); }
  s.voices.forEach(v => { if (!v.gone && v.bond < 30 && !s.flags[`world:voiceLow.${v.id}`]) s.flags[`world:voiceLow.${v.id}`] = s.date; else if (v.bond >= 38) unflag(s, `world:voiceLow.${v.id}`); });
}
/** Lo que se nota mirando una semana entera: ausencias, apuros, despidos, toque de queda, muro. Cada hecho se cuenta una sola vez. */
export function weeklyFacts(s: GameState): void {
  const t = player(s), last = lastDoneRound(s), at = last ? placeOf(last.circuit) : '', mark = (k: string, v: string | number): boolean => { const o = s.flags[`world:vf.${k}`]; s.flags[`world:vf.${k}`] = v; return o !== undefined && o !== v; };
  const walk = String(s.flags['world:ag.factoryWalk'] ?? s.flags['world:joined'] ?? ''), weeks = walk ? Math.floor(diffDays(walk, s.date) / 7) : 0;
  if (weeks >= 6 && !isShutdown(s) && weeks % 4 === 2) voiceEvent(s, `el tiempo que llevás sin bajar (${weeks} semanas)`, { cabinet: -2, cook: -2.5, composites: -2.5, telemetry: -2, chiefMechanic: -1.5, truckDriver: -1.5, tunnel: -2.5, pressChief: -1 }, 1, { t: 'absent', v: { n: weeks } });
  const eng = numFlag(s, 'world:vf.eng'), gone = eng - t.engineers; if (eng && gone >= 8 && !String(s.flags['world:vf.team'] ?? t.id).localeCompare(t.id)) voiceEvent(s, `los ${gone} despidos`, all(-9), 1, { t: 'layoffs', v: { n: gone } }); s.flags['world:vf.eng'] = t.engineers; s.flags['world:vf.team'] = t.id;
  const p = t.projects.find(x => x.stage !== 'done' && x.rush); if (p) { if (mark('rush', p.id)) voiceEvent(s, `el apuro con ${PART[p.type]}`, { composites: -4, cook: -1.5, truckDriver: -2, tunnel: -2.5 }, 1, { t: 'rush', v: { pieza: PART[p.type] } }); } else s.flags['world:vf.rush'] ??= '';
  if (mark('curfew', t.curfew.used) && t.curfew.used > 0) voiceEvent(s, `la noche en ${at}, pasada la hora`, { chiefMechanic: -3, telemetry: -1 }, 1, { t: 'curfew', v: { ultimoLugar: at } });
  const o = t.wall.overrides.at(-1); if (o && last && o.round === last.round && o.right !== null && mark('wall', `${s.year}.${o.round}`)) voiceEvent(s, o.right ? `tu decisión en el muro de ${at}, que salió bien` : `tu decisión en el muro de ${at}, que salió mal`, o.right ? { telemetry: 2, cabinet: 1 } : { cabinet: -1, pressChief: -1.5, chiefMechanic: -1.5, telemetry: -2, tunnel: -1 }, 1, { t: o.right ? 'overrideRight' : 'overrideWrong', v: { ultimoLugar: at } }); else s.flags['world:vf.wall'] ??= '';
  const pos = teamPos(s, t.id); if (last && last.round >= 6 && last.round % 6 === 0 && t.board.confidence < 45 && pos > t.board.targetPos && mark('press', `${s.year}.${last.round}`)) voiceEvent(s, `la distancia con el objetivo: ${pos}.º contra ${t.board.targetPos}.º`, { cabinet: -0.5, pressChief: -0.5, tunnel: -0.5 }, 1, { t: 'pressure', v: { pos, objetivo: t.board.targetPos } }); else s.flags['world:vf.press'] ??= '';
}
/** Domingo: el resultado, los fierros rotos, las paradas y los viajes pegados. */
export function raceVoices(s: GameState, o: { gp: string; lugar: string; best: number; podium: boolean; piloto: string; crash?: string; mech?: string; crashes: number; points: number; expected: number; stops: number[] }): void {
  const v: Vars = { ultimoLugar: o.lugar, ultimosPuntos: o.points, piloto: o.piloto }, few: Partial<Record<VoiceRole, number>> = { cabinet: 2.5, composites: 3, cook: 2, chiefMechanic: 2.5, telemetry: 2.5, tunnel: 2, pressChief: 2, truckDriver: 1.5 };
  const dry = o.points > 0 ? 0 : numFlag(s, 'world:vf.dry') + 1; s.flags['world:vf.dry'] = dry;
  if (o.best === 1) voiceEvent(s, `la victoria en el ${o.gp}`, all(7), 1, { t: 'win', v }); else if (o.podium) voiceEvent(s, `el podio en el ${o.gp}`, all(4), 1, { t: 'podium', v }); else if (o.points > o.expected * 2 + 6) voiceEvent(s, `los ${o.points} puntos del ${o.gp}`, few, 1, { t: 'good', v });
  else if (dry >= 3 && player(s).board.targetPos <= 9) voiceEvent(s, `las ${dry} carreras sin puntos`, all(-1.5), 1, { t: 'scoreless', v: { n: dry } }); else if (o.points < o.expected * 0.35 && o.expected >= 4) voiceEvent(s, `el domingo del ${o.gp}`, all(-1), 1, { t: 'bad', v });
  if (o.crash) voiceEvent(s, o.crashes >= 2 ? `los dos autos rotos en el ${o.gp}` : `el golpe de ${o.crash} en el ${o.gp}`, o.crashes >= 2 ? { composites: -4, chiefMechanic: -4, truckDriver: -1, cook: -1, pressChief: -1 } : { composites: -1.5, chiefMechanic: -1.5, cook: -0.5 }, 1, { t: 'crash', v: { ...v, piloto: o.crash } });
  if (o.mech) voiceEvent(s, `la rotura de ${o.mech} en el ${o.gp}`, { chiefMechanic: -2, telemetry: -2 }, 1, { t: 'mechDnf', v: { ...v, piloto: o.mech } });
  const min = Math.min(99, ...o.stops), max = Math.max(0, ...o.stops), rec = numFlag(s, `world:vf.pit.${s.playerTeam}`), sec = (x: number): string => x.toFixed(1).replace('.', ',');
  if (!rec) { if (min < 90) s.flags[`world:vf.pit.${s.playerTeam}`] = min; } else if (min < rec - 0.03) { s.flags[`world:vf.pit.${s.playerTeam}`] = min; voiceEvent(s, `la parada de ${sec(min)} segundos en el ${o.gp}`, { chiefMechanic: 4, telemetry: 1.5 }, 1, { t: 'pitRecord', v: { ...v, tiempo: min.toFixed(2).replace('.', ',') } }); }
  if (max > 5 && max < 60) voiceEvent(s, `la parada de ${sec(max)} segundos en el ${o.gp}`, { chiefMechanic: -2.5, telemetry: -1 }, 1, { t: 'pitError', v: { ...v, tiempo: sec(max) } });
  if (weekKind(s) === 'tour') voiceEvent(s, `las dos carreras seguidas con el ${o.gp}`, { truckDriver: -1.5, cook: -1, chiefMechanic: -1 });
}
/** Alguien de la fábrica te cruza en persona. */
export function meetVoice(s: GameState, roles: readonly VoiceRole[], amount: number, fact: string, cue?: Cue): FactoryVoice | null {
  const l = s.voices.filter(v => !v.gone && roles.includes(v.role)); if (!l.length) return null; const v = weighted(s, l, x => 110 - x.bond); voiceEvent(s, fact, { [v.role]: amount }, 1, cue); return v;
}
const line = (s: GameState, v: FactoryVoice, trigger: string, vars: Vars = {}): string => content().voiceLine?.(v.role, trigger, { ...actorVars(s, {}), ...vars }, () => rnd(s), s.flags) ?? '';
/** Lo que te dice en persona: la primera vez se presenta. */
export function inPerson(s: GameState, v: FactoryVoice): string { const k = `world:met.${v.id}`, t = s.flags[k] ? line(s, v, 'visited') : line(s, v, 'intro'); s.flags[k] = true; return t; }
/** Arranque en un equipo: escribe la jefa de gabinete y, a los días, la de prensa. */
export function introduce(s: GameState, role: VoiceRole): void { const v = voiceOf(s, role); if (!v || s.flags[`world:met.${v.id}`]) return; const t = line(s, v, 'intro'); if (!t) return; s.flags[`world:met.${v.id}`] = true; addInbox(s, { kind: 'info', from: v.name, fromRole: VOICE_AREA[role], subject: role === 'cabinet' ? 'Tu oficina, tu agenda y tu puerta' : 'Tres reglas de prensa', body: t, link: { screen: 'voices', id: v.id }, vars: { voice: role } }); }

// ───────────── Correos ─────────────
const FALLBACK: Record<VoiceRole, { good: string[]; bad: string[] }> = {
  cabinet: { good: ['Hoy ordené tu correo y casi todo hablaba de {hecho}. Lo archivé en la carpeta azul, la de las cosas para releer.', 'Tres personas distintas pasaron por mi escritorio a comentar {hecho}. Nadie pidió nada. Eso no pasa nunca.'], bad: ['Te filtré catorce correos sobre {hecho}. Los que quedaron son los que de verdad tenés que leer.', 'En los pasillos se habla de {hecho}. No te lo digo para que contestes: te lo digo para que lo sepas antes de entrar.'] },
  pressChief: { good: ['Usaron {hecho} de apertura en cuatro portales. Por una vez no tuve que llamar a ninguno.', 'Me pidieron una frase sobre {hecho}. Les di una corta. Las largas te las guardo para cuando haga falta.'], bad: ['Hoy contesté nueve veces la misma pregunta sobre {hecho}. A la décima dije que no con la cabeza y colgué.', 'Van a volver a preguntar por {hecho}. Preparemos una respuesta de una línea y no la cambiemos más.'] },
  chiefMechanic: { good: ['Los muchachos pegaron una foto de {hecho} al lado de la pistola de la rueda trasera. No la saquen, trae suerte.', 'Desde {hecho} llegan todos diez minutos antes. Yo no dije nada.'], bad: ['Lo de {hecho} se siente en el garaje. Trabajan igual, pero no pone música nadie.', 'Terminamos a las cuatro de la mañana. Entre {hecho} y el toque de queda, el café no alcanza.'] },
  truckDriver: { good: ['Paré en la frontera y el de la aduana me habló de {hecho}. Me hizo pasar primero.', 'Once horas de ruta se hacen más cortas cuando en la radio cuentan {hecho}.'], bad: ['Mucho kilómetro para pensar en {hecho}. Llegué bien, los fierros también.', 'En el estacionamiento de camiones de los otros equipos se enteraron de {hecho} antes que yo.'] },
  composites: { good: ['Mandé enmarcar un pedazo de fibra que sobró. Abajo le puse la fecha de {hecho}.', 'Mi turno noche quiere que sepas que {hecho} también salió de este horno.'], bad: ['Estamos rehaciendo piezas por {hecho}. Las chicas del turno noche preguntan si alguien va a bajar a decir algo.', 'La autoclave no sabe de {hecho}: necesita las mismas horas de siempre. Que nadie me pida milagros.'] },
  telemetry: { good: ['Me quedé hasta tarde mirando los datos de {hecho}. Hay una curva que podría mirar toda la noche.', 'Le mostré a mi mamá la planilla de {hecho}. No entendió nada y lloró igual.'], bad: ['Repasé los datos de {hecho} tres veces. Los números están bien. Eso es lo que más me molesta.', 'Desde {hecho} nadie hace chistes en el canal de datos. Lo noto porque los hacía yo.'] },
  cook: { good: ['Por {hecho} hubo torta. Quedó una porción con tu nombre y no la toca nadie.', 'Hoy repitieron todos. Con {hecho} vuelve el hambre, siempre digo lo mismo.'], bad: ['Volvieron veinte platos por la mitad. Con {hecho} en la cabeza no come nadie.', 'Hice guiso. Para {hecho} no conozco otro remedio.'] },
  tunnel: { good: ['El túnel guarda registro de todo. Marqué la corrida que terminó en {hecho}, por si algún día alguien pregunta.', 'Con {hecho} se terminó la discusión sobre la maqueta nueva. Por una semana.'], bad: ['Volví a poner la maqueta después de {hecho}. O nos mintió el túnel o le preguntamos mal. Apuesto a lo segundo.', 'Tengo una idea por {hecho}, pero necesito que alguien me escuche diez minutos sin mirar el teléfono.'] },
};
function write(s: GameState, v: FactoryVoice, m: { date: string; key: string }): boolean {
  const h = memoryText(m.key), cue = diffDays(m.date, s.date) <= 9 ? cueOf(m.key) : null, own = cue ? line(s, v, cue.t, cue.v) : '';
  const good = signOf(m.key) > 0, bank = { ...FALLBACK[v.role], ...(content().voices[v.role] ?? {}) }[good ? 'good' : 'bad'], miss = new Set<string>(), key = `voice.${v.role}.${good ? 'g' : 'b'}`;
  const text = own || fill(bank[pickVariant(bank.length, () => rnd(s), s.flags, key)] ?? '', { ...actorVars(s, {}), hecho: h }, miss); if ((!own && miss.size) || !text) return false;
  addInbox(s, { kind: 'info', from: v.name, fromRole: VOICE_AREA[v.role], subject: `${h.charAt(0).toUpperCase()}${h.slice(1)}`, body: text, link: { screen: 'voices', id: v.id }, vars: { voice: v.role } }); s.flags[`world:voice.${v.role}`] = m.key; return true;
}
/** Lunes: cada tres o cuatro semanas escribe alguien, siempre por un hecho reciente que no haya comentado. */
export function weeklyVoices(s: GameState): void {
  for (const v of s.voices) if (!v.gone) v.bond += (50 - v.bond) * 0.015;
  leavers(s); const since = typeof s.flags['world:voiceLast'] === 'string' ? diffDays(String(s.flags['world:voiceLast']), s.date) : 99; if (since < 17 || !chance(s, since > 30 ? 0.8 : 0.4)) return;
  const l = s.voices.flatMap(v => { const l = v.gone ? [] : v.memory.filter(x => diffDays(x.date, s.date) <= 14), m = l.find(x => { const c = cueOf(x.key); return c && diffDays(x.date, s.date) <= 9 && !!content().voiceLine?.(v.role, c.t, { ...c.v }, () => 0); }) ?? l[0]; return m && s.flags[`world:voice.${v.role}`] !== m.key ? [{ v, m }] : []; }); if (!l.length) return;
  const used = String(s.flags['world:voiceWho'] ?? ''), x = weighted(s, l, y => (y.v.role === used ? 0.2 : 1) * (1 + Math.abs(y.v.bond - 50) / 40)); if (write(s, x.v, x.m)) { s.flags['world:voiceLast'] = s.date; s.flags['world:voiceWho'] = x.v.role; }
}
/** Con el vínculo por el piso, pide hablar; si no lo arreglás, se va. */
function leavers(s: GameState): void {
  if (s.inbox.some(m => isPending(m) && m.choices!.some(c => c.action?.startsWith('w:voice')))) return;
  const v = s.voices.filter(x => !x.gone && x.bond < 15 && diffDays(String(s.flags[`world:voiceTalk.${x.id}`] ?? '2000-01-01'), s.date) > 90).sort((a, b) => a.bond - b.bond)[0]; if (!v) return; s.flags[`world:voiceTalk.${v.id}`] = s.date;
  const why = v.memory.filter(m => signOf(m.key) < 0).slice(0, 2).map(m => memoryText(m.key)); if (!why.length) return;
  addInbox(s, { kind: 'staff', urgent: true, from: v.name, fromRole: VOICE_AREA[v.role], subject: 'Tengo una oferta para irme', body: `${line(s, v, 'leaving', { n: v.role === 'truckDriver' ? Math.max(20, doneRounds(s) * 5) : Math.max(2, Math.round(diffDays(String(s.flags[`world:voiceLow.${v.id}`] ?? addDays(s.date, -21)), s.date) / 7)) }) || 'Prefiero que te enteres por mí. Me llamaron de otro lado y esta vez escuché hasta el final.'}\n\nLo que más pesa es ${why.join(' y ')}. Si querés hablar, hoy me quedo hasta tarde.`, expires: addDays(s.date, 5), defaultChoice: 'go', link: { screen: 'voices', id: v.id }, vars: { voice: v.role },
    choices: [{ id: 'talk', label: 'Ir a hablar esta noche', hint: 'Te consume un hueco de agenda. Puede alcanzar o no.', action: `w:voice:${v.id}:talk` }, { id: 'raise', label: 'Ofrecerle un aumento y hablar', hint: 'Más chances. Cuesta algo de plata y se entera el resto.', action: `w:voice:${v.id}:raise` }, { id: 'go', label: 'Desearle suerte', hint: 'Se va esta semana.', action: `w:voice:${v.id}:go` }] });
}
export function voiceChoice(s: GameState, id: Id, how: string): string {
  const v = s.voices.find(x => x.id === id); if (!v || v.gone) return '';
  if (how !== 'go') {
    s.agenda.slots > s.agenda.planned.length ? s.agenda.slots-- : (s.flags['world:slotDebt'] = numFlag(s, 'world:slotDebt') + 1); practice(s, 'motivation', 1); if (how === 'raise') { addLedger(s, s.playerTeam, 'salStaff', -0.06, { inCap: false, noteKey: 'led.raise' }); voiceEvent(s, `el aumento a ${v.name}`, { cook: -1, composites: -1 }); }
    if (rnd(s) < clamp(0.32 + managerSkill(s, 'motivation') / 180 + (how === 'raise' ? 0.2 : 0) + (hasPerk(s, 'vestuario') ? 0.1 : 0), 0.2, 0.92)) { v.bond = 46; v.memory.unshift({ date: s.date, key: '1|la noche que bajaste a hablar' }); return line(s, v, 'stays') || `${v.name} se queda.`; }
  }
  v.gone = s.date; addMoment(s, 6, 'mom.voiceGone', { nombre: v.name, area: VOICE_AREA[v.role].toLowerCase() }); s.climate.factoryMorale = clamp(s.climate.factoryMorale - 3, 0, 100); s.climate.unity = clamp(s.climate.unity - 2, 0, 100); s.flags['world:n.voicesGone'] = numFlag(s, 'world:n.voicesGone') + 1;
  const bye = line(s, v, 'goodbye'); if (bye) addInbox(s, { kind: 'staff', from: v.name, fromRole: VOICE_AREA[v.role], subject: 'Último día', body: bye, link: { screen: 'voices', id: v.id }, vars: { voice: v.role } });
  schedule(s, rndInt(s, 14, 28), 'world:voice', { role: v.role }); return how === 'go' ? `${v.name} se va esta semana.` : `${v.name} te escuchó, te agradeció y se va igual.`;
}
export function replaceVoice(s: GameState, role: VoiceRole): void {
  if (voiceOf(s, role) || !(role in GENDER)) return; const old = s.voices.find(v => v.role === role), v = create(s, role, 44); s.voices.push(v); if (s.voices.length > 24) { const i = s.voices.findIndex(x => x.gone); if (i >= 0) s.voices.splice(i, 1); }
  const hello = line(s, v, 'intro'); s.flags[`world:met.${v.id}`] = true;
  addInbox(s, { kind: 'staff', from: v.name, fromRole: VOICE_AREA[role], subject: 'Primer día', body: `${hello ? `${hello}\n\n` : ''}Me dieron el puesto y la taza de ${old?.name ?? 'quien estaba antes'}. La taza la dejé en la cocina, por si vuelve a buscarla. Cualquier cosa, estoy acá.`, link: { screen: 'voices', id: v.id }, vars: { voice: role } }); unflag(s, `world:voice.${role}`);
}
/** Empuje suave de la gente sobre el ánimo de la fábrica, -1..1 por semana. */
export const voicesPush = (s: GameState): number => { const l = s.voices.filter(v => !v.gone); return l.length ? clamp((l.reduce((a, v) => a + v.bond, 0) / l.length - 50) / 25, -1, 1) : -1; };
