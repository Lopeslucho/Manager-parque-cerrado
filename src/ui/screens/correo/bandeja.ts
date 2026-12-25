/** Orden y agrupación del correo: primero lo que espera respuesta, después por fecha. */
import type { GameState, InboxItem, InboxKind } from '@core/types';
import { addDays, diffDays, mesLargo, mondayOf, monthOf, yearOf } from '@core/util/dates';
import { resolve } from '@app/router';
import type { IconName } from '@ui/kit';
import { screenDef } from '../registry';

export const waiting = (i: InboxItem): boolean => !!i.choices?.length && !i.chosen;
export const left = (s: GameState, i: InboxItem): number => (i.expires ? diffDays(s.date, i.expires) : 99);
/** los partes de lo delegado y los logros no compiten con el resto */
export const minor = (i: InboxItem): boolean => i.fromRole === 'Parte semanal' || i.from === 'Tu cuaderno';

const ICONS: Record<InboxKind, IconName> = { info: 'fabrica', decision: 'alerta', report: 'lista', offer: 'acuerdo', board: 'directorio', fia: 'fia', press: 'prensa', staff: 'personal', driver: 'casco', sponsor: 'acuerdo', academy: 'academia', result: 'bandera' };
export const icon = (i: InboxItem): IconName => (i.from === 'Tu cuaderno' ? 'medalla' : i.fromRole === 'Parte semanal' ? 'gente' : ICONS[i.kind]);

export type Box = 'todo' | 'nuevo' | 'decidido';
/** áreas para filtrar: agrupan los doce tipos del motor en las que el jugador reconoce */
export const ORIGIN: { id: string; label: string; kinds: InboxKind[] }[] = [
  { id: 'fabrica', label: 'Fábrica e informes', kinds: ['info', 'report', 'decision', 'result'] }, { id: 'pilotos', label: 'Pilotos', kinds: ['driver'] }, { id: 'personal', label: 'Personal y academia', kinds: ['staff', 'academy'] },
  { id: 'plata', label: 'Patrocinadores y ofertas', kinds: ['sponsor', 'offer'] }, { id: 'directorio', label: 'Directorio', kinds: ['board'] }, { id: 'fia', label: 'FIA', kinds: ['fia'] }, { id: 'prensa', label: 'Prensa', kinds: ['press'] },
];
export interface Group { key: string; title: string; items: InboxItem[] }
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export function groups(s: GameState, box: Box, origin: string, q: string): Group[] {
  const kinds = ORIGIN.find((o) => o.id === origin)?.kinds, text = q.trim().toLocaleLowerCase('es');
  const list = s.inbox.filter((i) => (!kinds || kinds.includes(i.kind)) && (!text || `${i.subject} ${i.from} ${i.fromRole} ${i.body}`.toLocaleLowerCase('es').includes(text)));
  const pend = list.filter(waiting).sort((a, b) => Number(b.urgent ?? 0) - Number(a.urgent ?? 0) || left(s, a) - left(s, b)), out: Group[] = [];
  if (box !== 'decidido' && pend.length) out.push({ key: 'pend', title: 'Esperan tu respuesta', items: pend });
  const mon = mondayOf(s.date), prev = addDays(mon, -7), by = new Map<string, InboxItem[]>();
  for (const i of list) {
    if (waiting(i) || (box === 'nuevo' && (i.read || minor(i))) || (box === 'decidido' && !i.chosen)) continue;
    const k = i.date >= mon ? 'Esta semana' : i.date >= prev ? 'La semana pasada' : cap(mesLargo(monthOf(i.date))) + (yearOf(i.date) === s.year ? '' : ` ${yearOf(i.date)}`), l = by.get(k);
    if (l) l.push(i); else by.set(k, [i]);
  }
  for (const [k, items] of by) out.push({ key: k, title: k, items });
  return out;
}

/** a dónde lleva el correo, con el nombre de esa pantalla */
const VERB: Record<string, string> = { patrocinadores: 'Ver en Patrocinadores', desarrollo: 'Ver el desarrollo', politica: 'Ver la votación', opciones: 'Cambiar qué resuelve tu gente', cuaderno: 'Ver tus compromisos', auto: 'Ver el auto', directorio: 'Ver al directorio', personal: 'Ver al personal', academia: 'Ver la academia', logros: 'Ver la vitrina', mercado: 'Ver el mercado', fabrica: 'Ver la fábrica', finanzas: 'Ver las cuentas', motor: 'Ver el motor', boxes: 'Ver el equipo de boxes', clasificacion: 'Ver el campeonato', pilotos: 'Ver al piloto', prensa: 'Ver la prensa', agenda: 'Abrir la agenda', finde: 'Ir al fin de semana', escritorio: 'Volver al escritorio' };
export const target = (i: InboxItem): { screen: string; id?: string; label: string } | null => {
  if (!i.link) return null;
  const r = resolve(i.link.screen, i.link.id), d = screenDef(r.screen);
  return d ? { screen: r.screen, id: r.param, label: VERB[r.screen] ?? `Ver ${d.title.toLowerCase()}` } : null;
};
/** Mensajes anteriores de la misma historia o del mismo remitente por el mismo asunto. */
export function thread(s: GameState, i: InboxItem): InboxItem[] {
  const st = /^st:([^:]+)/.exec(String(i.vars?._src ?? ''))?.[1], same = (x: InboxItem): boolean =>
    (!!st && String(x.vars?._src ?? '').startsWith(`st:${st}:`)) || (!minor(i) && !!i.link?.id && x.link?.id === i.link.id && x.link.screen === i.link.screen) || (!!i.choices && !!x.chosen && x.from === i.from && i.kind !== 'fia');
  return s.inbox.filter((x) => x.id !== i.id && x.date <= i.date && same(x)).slice(0, 3);
}
/** Los pilotos y la gente de los que habla el correo: los que trae el motor y los tuyos nombrados en el texto. */
export function people(s: GameState, i: InboxItem): { drivers: string[]; staff: string[] } {
  const t = s.teams[s.playerTeam]!, v = i.vars ?? {}, txt = `${i.subject} ${i.body}`, has = (n: string): boolean => new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'u').test(txt);
  const d = new Set<string>(), p = new Set<string>();
  for (const k of ['driver', 'driver2']) { const id = v[`_a.${k}`]; if (typeof id === 'string' && s.drivers[id]) d.add(id); }
  const st = v['_a.staff']; if (typeof st === 'string' && s.staff[st]) p.add(st);
  for (const id of [...t.drivers, t.reserve, ...t.academy]) { const x = id && s.drivers[id]; if (x && has(x.last)) d.add(x.id); }
  for (const id of t.staff) { const x = s.staff[id]; if (x && x.name === i.from) p.add(id); }
  return { drivers: [...d].slice(0, 3), staff: [...p].slice(0, 2) };
}
/** ¿Lo firma una persona con nombre y apellido, o un área? */
export const signed = (s: GameState, i: InboxItem): boolean => i.kind !== 'sponsor' && i.kind !== 'fia' && i.kind !== 'board' && (/^\p{Lu}\p{L}+( \p{Ll}+)* \p{Lu}/u.test(i.from) || s.voices.some((v) => v.name === i.from));
/** Cuántos piden atención: sin contestar o sin leer. Los partes de lo delegado y el cuaderno no cuentan. */
export const attentionCount = (s: GameState): number => s.inbox.reduce((n, i) => n + (i.choices?.length && !i.chosen ? 1 : i.read || i.fromRole === 'Parte semanal' || i.from === 'Tu cuaderno' ? 0 : 1), 0);
