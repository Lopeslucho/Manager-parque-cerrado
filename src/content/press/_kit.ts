/**
 * Formato corto para escribir preguntas. Una pregunta se hace sólo si están todas las variables que usa (ver facts.ts) y se cumple `si`.
 * `si`: condiciones separadas por espacio: `racha`, `!enCasa`, `racha>=3`, `dijoV_title>0`, `pos<meta`.
 * Los titulares usan sólo variables de actorVars (piloto, equipo, rival…): los hechos ya no están cuando se publican.
 */
import type { EffectSpec } from '../../core/types/game';
import type { Outlet } from '../outlets';
import { varsIn } from '../text';
import type { PressQuestionDef, Vars } from '../types';

export type Ctx = PressQuestionDef['context'][number];
type Tone = PressQuestionDef['options'][number]['tone'];
export interface Respuesta { id: string; tone: Tone; text: string; effects: EffectSpec[]; headline: string[] }
export interface Pregunta { id: string; ctx: Ctx[]; quien: '' | 'd' | 't'; medio: Outlet[]; peso: number; si: string; text: string[]; options: Respuesta[] }

const CTX: Record<string, Ctx> = { pre: 'prerace', quali: 'postQuali', post: 'postRace', season: 'season', launch: 'launch', silly: 'silly', crisis: 'crisis', title: 'title' };
type R = Omit<Respuesta, 'id'>;
const mk = (tone: Tone) => (text: string, headline: string | string[], ...effects: EffectSpec[]): R => ({ tone, text, headline: typeof headline === 'string' ? [headline] : headline, effects });
/** calma, apuesta, sinceridad, evasiva y ataque */
export const C = mk('calm'), B = mk('bold'), H = mk('honest'), E = mk('evasive'), A = mk('attack');
/** pregunta: id, contextos, de quién habla ('' equipo, 'd' piloto, 't' rival), medios, peso, texto(s), respuestas y condición */
export const p = (id: string, ctx: string, quien: Pregunta['quien'], medio: string, peso: number, text: string | string[], options: R[], si = ''): Pregunta => {
  const n: Partial<Record<Tone, number>> = {};
  return { id, ctx: ctx.split(' ').map(x => CTX[x]!), quien, medio: medio.split(' ') as Outlet[], peso, si, text: typeof text === 'string' ? [text] : text, options: options.map(o => { const k = (n[o.tone] = (n[o.tone] ?? 0) + 1); return { ...o, id: k > 1 ? `${o.tone}${k}` : o.tone }; }) };
};
/** ¿Se cumple la condición con estos hechos? */
export function cumple(si: string, v: Vars): boolean {
  return si.split(' ').filter(Boolean).every(c => {
    const no = c.startsWith('!'), m = /^!?(\w+)(?:(>=|<=|=|>|<)(-?[\d.]+|\w+))?$/.exec(c); if (!m) return false; const x = v[m[1]!], has = x !== undefined && x !== '' && x !== 0;
    if (!m[2]) return no ? !has : has; if (x === undefined) return false; const a = Number(x), b = Number(/^-?[\d.]+$/.test(m[3]!) ? m[3] : v[m[3]!]); return m[2] === '>=' ? a >= b : m[2] === '<=' ? a <= b : m[2] === '>' ? a > b : m[2] === '<' ? a < b : a === b;
  });
}
const optional = (t: string): Set<string> => new Set([...t.matchAll(/\{\?(\w+)\|/g)].map(m => m[1]!));
/** variables que tienen que existir para que el texto cierre */
export const pide = (t: string): string[] => { const o = optional(t); return varsIn(t).filter(k => !o.has(k) && !k.endsWith('_g')); };
/** variantes del texto que se pueden decir hoy */
export const decibles = (q: Pregunta, v: Vars): string[] => (cumple(q.si, v) && q.options.every(o => pide(o.text).every(k => v[k] !== undefined)) ? q.text.filter(t => pide(t).every(k => v[k] !== undefined)) : []);
