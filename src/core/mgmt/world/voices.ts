/**
 * M1. Las ocho voces fijas de la fábrica: personas ficticias con vínculo y memoria. Reaccionan a los hechos fuertes del año, escriben cada tanto
 * citando algo que pasó de verdad y, si el vínculo se rompe, se van y entra otra persona.
 */
import { VOICE_AREA, VOICE_NAMES, type VoiceRole } from '../../../content/cast';
import { fill, pickVariant } from '../../../content/text';
import type { FactoryVoice, GameState, Id, Moment } from '../../types';
import { clamp } from '../../util/math';
import { addDays, diffDays } from '../../util/dates';
import { chance, rnd, rndInt, weighted } from '../../util/rng';
import { addInbox, addLedger, addMoment, isPending, newId, numFlag, schedule, unflag } from '../common';
import { content } from './content';
import { hasPerk, managerSkill, weekKind } from './ctx';
import { practice } from './manager';
import { actorVars } from './vars';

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
/** La memoria guarda «signo|hecho»: el hecho en español, en minúscula y sin punto. */
export const memoryText = (key: string): string => key.slice(key.indexOf('|') + 1);
const signOf = (key: string): number => Number(key.slice(0, key.indexOf('|'))) || 0;

export function voiceEvent(s: GameState, fact: string, deltas: Partial<Record<VoiceRole, number>>, scale = 1): void {
  for (const v of s.voices) { const d = deltas[v.role]; if (v.gone || !d) continue; v.bond = clamp(v.bond + d * scale, 0, 100); v.memory.unshift({ date: s.date, key: `${d > 0 ? 1 : -1}|${fact}` }); if (v.memory.length > MEMORY) v.memory.length = MEMORY; }
}
const all = (n: number): Partial<Record<VoiceRole, number>> => Object.fromEntries(ROLES.map(r => [r, n]));

// ───────────── Hechos que les llegan ─────────────
type React = { fact: (v: Moment['vars']) => string; d: Partial<Record<VoiceRole, number>> };
const V = (v: Moment['vars'], k: string): string => String(v[k] ?? '');
const REACT: Record<string, React> = {
  'mom.staffGone': { fact: v => `la salida de ${V(v, 'staff')}`, d: { cabinet: -5, chiefMechanic: -4, composites: -3, tunnel: -3, cook: -2 } },
  'mom.staffPoached': { fact: v => `que ${V(v, 'staff')} se fuera a ${V(v, 'rival')}`, d: { cabinet: -3, tunnel: -5, telemetry: -3 } },
  'mom.driverSacked': { fact: v => `el despido de ${V(v, 'piloto')}`, d: { chiefMechanic: -6, telemetry: -5, cook: -4, truckDriver: -2 } },
  'mom.driverSwap': { fact: v => `el cambio de ${V(v, 'piloto')} por ${V(v, 'reemplazo')}`, d: { chiefMechanic: -4, telemetry: -4 } },
  'mom.promiseBroken': { fact: v => (v.texto ? `la promesa que no se cumplió: ${V(v, 'texto').charAt(0).toLowerCase()}${V(v, 'texto').slice(1)}` : `la promesa rota a ${V(v, 'piloto')}`), d: { cabinet: -5, pressChief: -5, cook: -2 } },
  'mom.promiseKept': { fact: v => `que cumpliste: ${V(v, 'texto').charAt(0).toLowerCase()}${V(v, 'texto').slice(1)}`, d: { cabinet: 4, pressChief: 4 } },
  'mom.contradiction': { fact: () => 'lo que dijiste y después desdijiste en público', d: { pressChief: -7, cabinet: -3 } },
  'mom.dsq': { fact: v => `la descalificación en el ${V(v, 'gp')}`, d: { chiefMechanic: -4, composites: -4, tunnel: -4, truckDriver: -2 } },
  'race.dsq': { fact: v => `la descalificación de ${V(v, 'piloto')} en el ${V(v, 'gp')}`, d: { chiefMechanic: -5, telemetry: -3 } },
  'mom.scandal': { fact: () => 'la multa por espionaje', d: all(-6) },
  'moment.upgradeHit': { fact: v => `la mejora de ${V(v, 'pieza')} que funcionó en ${V(v, 'lugar')}`, d: { tunnel: 7, composites: 6, telemetry: 3 } },
  'moment.upgradeFail': { fact: v => `la mejora de ${V(v, 'pieza')} que no funcionó en ${V(v, 'lugar')}`, d: { tunnel: -3, composites: -3 } },
  'moment.carHit': { fact: v => `lo bien que nació el ${V(v, 'chasis')}`, d: all(4) }, 'moment.carFlop': { fact: v => `lo mal que nació el ${V(v, 'chasis')}`, d: { tunnel: -5, composites: -3, telemetry: -3, chiefMechanic: -2 } },
  'title.constructors': { fact: v => `el título de constructores de ${V(v, 'anio')}`, d: all(18) }, 'title.drivers': { fact: v => `el título de ${V(v, 'nombre')}`, d: all(14) },
};
/** Todos los días: los momentos de ayer llegan a la fábrica. */
export function dailyVoices(s: GameState): void {
  const y = addDays(s.date, -1); for (const m of s.moments) if (m.date === y) { const r = REACT[m.key]; if (r) voiceEvent(s, r.fact(m.vars), r.d); }
}
/** Domingo: el resultado, los fierros rotos y los viajes pegados. */
export function raceVoices(s: GameState, o: { gp: string; best: number; podium: boolean; crashes: number; points: number; expected: number }): void {
  if (o.best === 1) voiceEvent(s, `la victoria en el ${o.gp}`, all(7)); else if (o.podium) voiceEvent(s, `el podio en el ${o.gp}`, all(4)); else if (o.points > o.expected * 2 + 6) voiceEvent(s, `los ${o.points} puntos del ${o.gp}`, all(2.5));
  if (o.crashes >= 2) voiceEvent(s, `los dos autos rotos en el ${o.gp}`, { composites: -4, chiefMechanic: -4, truckDriver: -1 }); if (weekKind(s) === 'tour') voiceEvent(s, `las dos carreras seguidas con el ${o.gp}`, { truckDriver: -1.5, cook: -1, chiefMechanic: -1 });
}
/** Alguien de la fábrica te cruza en persona. */
export function meetVoice(s: GameState, roles: readonly VoiceRole[], amount: number, fact: string): FactoryVoice | null {
  const l = s.voices.filter(v => !v.gone && roles.includes(v.role)); if (!l.length) return null; const v = weighted(s, l, x => 110 - x.bond); voiceEvent(s, fact, { [v.role]: amount }); return v;
}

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
  const good = signOf(m.key) > 0, bank = { ...FALLBACK[v.role], ...(content().voices[v.role] ?? {}) }[good ? 'good' : 'bad'], miss = new Set<string>(), key = `voice.${v.role}.${good ? 'g' : 'b'}`;
  const text = fill(bank[pickVariant(bank.length, () => rnd(s), s.flags, key)] ?? '', { ...actorVars(s, {}), hecho: memoryText(m.key) }, miss); if (miss.size || !text) return false;
  const h = memoryText(m.key); addInbox(s, { kind: 'info', from: v.name, fromRole: VOICE_AREA[v.role], subject: `${h.charAt(0).toUpperCase()}${h.slice(1)}`, body: text, link: { screen: 'voices', id: v.id }, vars: { voice: v.role } }); s.flags[`world:voice.${v.role}`] = m.key; return true;
}
/** Lunes: cada tres o cuatro semanas escribe alguien, siempre por un hecho reciente que no haya comentado. */
export function weeklyVoices(s: GameState): void {
  for (const v of s.voices) if (!v.gone) v.bond += (50 - v.bond) * 0.015;
  leavers(s); const since = typeof s.flags['world:voiceLast'] === 'string' ? diffDays(String(s.flags['world:voiceLast']), s.date) : 99; if (since < 17 || !chance(s, since > 30 ? 0.8 : 0.4)) return;
  const l = s.voices.flatMap(v => { const m = v.gone ? undefined : v.memory.find(x => diffDays(x.date, s.date) <= 14); return m && s.flags[`world:voice.${v.role}`] !== m.key ? [{ v, m }] : []; }); if (!l.length) return;
  const used = String(s.flags['world:voiceWho'] ?? ''), x = weighted(s, l, y => (y.v.role === used ? 0.2 : 1) * (1 + Math.abs(y.v.bond - 50) / 40)); if (write(s, x.v, x.m)) { s.flags['world:voiceLast'] = s.date; s.flags['world:voiceWho'] = x.v.role; }
}
/** Con el vínculo por el piso, pide hablar; si no lo arreglás, se va. */
function leavers(s: GameState): void {
  if (s.inbox.some(m => isPending(m) && m.choices!.some(c => c.action?.startsWith('w:voice')))) return;
  const v = s.voices.filter(x => !x.gone && x.bond < 20 && diffDays(String(s.flags[`world:voiceTalk.${x.id}`] ?? '2000-01-01'), s.date) > 90).sort((a, b) => a.bond - b.bond)[0]; if (!v) return; s.flags[`world:voiceTalk.${v.id}`] = s.date;
  const why = v.memory.filter(m => signOf(m.key) < 0).slice(0, 2).map(m => memoryText(m.key)); if (!why.length) return;
  addInbox(s, { kind: 'staff', urgent: true, from: v.name, fromRole: VOICE_AREA[v.role], subject: 'Tengo una oferta para irme', body: `Prefiero que te enteres por mí. Me llamaron de otro lado y esta vez escuché hasta el final. Lo que me pesa es ${why.join(' y ')}.\n\nSi querés hablar, hoy me quedo hasta tarde.`, expires: addDays(s.date, 5), defaultChoice: 'go', link: { screen: 'voices', id: v.id }, vars: { voice: v.role },
    choices: [{ id: 'talk', label: 'Ir a hablar esta noche', hint: 'Te consume una ranura. Puede alcanzar o no.', action: `w:voice:${v.id}:talk` }, { id: 'raise', label: 'Ofrecerle un aumento y hablar', hint: 'Más chances. Cuesta algo de plata y se entera el resto.', action: `w:voice:${v.id}:raise` }, { id: 'go', label: 'Desearle suerte', hint: 'Se va esta semana.', action: `w:voice:${v.id}:go` }] });
}
export function voiceChoice(s: GameState, id: Id, how: string): string {
  const v = s.voices.find(x => x.id === id); if (!v || v.gone) return '';
  if (how !== 'go') {
    s.agenda.slots > s.agenda.planned.length ? s.agenda.slots-- : (s.flags['world:slotDebt'] = numFlag(s, 'world:slotDebt') + 1); practice(s, 'motivation', 1); if (how === 'raise') { addLedger(s, s.playerTeam, 'salStaff', -0.06, { inCap: false, noteKey: 'led.raise' }); voiceEvent(s, `el aumento a ${v.name}`, { cook: -1, composites: -1 }); }
    if (rnd(s) < clamp(0.32 + managerSkill(s, 'motivation') / 180 + (how === 'raise' ? 0.2 : 0) + (hasPerk(s, 'vestuario') ? 0.1 : 0), 0.2, 0.92)) { v.bond = 46; v.memory.unshift({ date: s.date, key: '1|la noche que bajaste a hablar' }); return `${v.name} se queda.`; }
  }
  v.gone = s.date; addMoment(s, 6, 'mom.voiceGone', { nombre: v.name, area: VOICE_AREA[v.role].toLowerCase() }); s.climate.factoryMorale = clamp(s.climate.factoryMorale - 3, 0, 100); s.climate.unity = clamp(s.climate.unity - 2, 0, 100); s.flags['world:n.voicesGone'] = numFlag(s, 'world:n.voicesGone') + 1;
  schedule(s, rndInt(s, 14, 28), 'world:voice', { role: v.role }); return how === 'go' ? `${v.name} se va esta semana.` : `${v.name} te escuchó, te agradeció y se va igual.`;
}
export function replaceVoice(s: GameState, role: VoiceRole): void {
  if (voiceOf(s, role) || !(role in GENDER)) return; const old = s.voices.find(v => v.role === role), v = create(s, role, 44); s.voices.push(v); if (s.voices.length > 24) { const i = s.voices.findIndex(x => x.gone); if (i >= 0) s.voices.splice(i, 1); }
  addInbox(s, { kind: 'staff', from: v.name, fromRole: VOICE_AREA[role], subject: 'Primer día', body: `Me dieron el puesto y la taza de ${old?.name ?? 'quien estaba antes'}. La taza la dejé en la cocina, por si vuelve a buscarla. Cualquier cosa, estoy acá.`, link: { screen: 'voices', id: v.id }, vars: { voice: role } }); unflag(s, `world:voice.${role}`);
}
/** Empuje suave de la gente sobre el ánimo de la fábrica, -1..1 por semana. */
export const voicesPush = (s: GameState): number => { const l = s.voices.filter(v => !v.gone); return l.length ? clamp((l.reduce((a, v) => a + v.bond, 0) / l.length - 50) / 25, -1, 1) : -1; };
