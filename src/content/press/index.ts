/**
 * Ruedas de prensa. `pickPress` arma la rueda con preguntas que citan hechos de la partida; `pressHeadline` saca el titular de lo que
 * contestaste y `pressArticle` escribe la nota. Lo llama core/mgmt/world/press.ts.
 */
import type { PressContext, PressPick } from '../../core/mgmt/world/content';
import { actorVars as coreVars } from '../../core/mgmt/world/vars';
import type { GameState } from '../../core/types/game';
import { OUTLETS, type Outlet } from '../outlets';
import { fill } from '../text';
import type { Actors, PressQuestionDef, Vars } from '../types';
import { actorVars } from '../vars';
import { ARTICULOS } from './articulos';
import { CARRERA } from './carrera';
import { CLASIFICACION } from './clasificacion';
import { CRISIS } from './crisis';
import { hechos, pressActors } from './facts';
import { MERCADO } from './mercado';
import { PREVIA } from './previa';
import { PREVIA2 } from './previa2';
import { TEMPORADA } from './temporada';
import { TITULO } from './titulo';
import { decibles, type Pregunta } from './_kit';

export const PREGUNTAS: Pregunta[] = [...PREVIA, ...PREVIA2, ...CARRERA, ...CLASIFICACION, ...TEMPORADA, ...MERCADO, ...CRISIS, ...TITULO];
const POR_ID = new Map(PREGUNTAS.map(q => [q.id, q]));
/** Todo lo que se puede citar con esos actores. */
export const pressVars = (s: GameState, a: Actors): Vars => ({ ...coreVars(s, a), ...actorVars(s, a), ...hechos(s, a) });

interface Candidata { q: Pregunta; a: Actors; w: number }
function candidatas(s: GameState, ctx: PressContext, avoid: readonly string[]): Candidata[] {
  const out: Candidata[] = [], who = pressActors(s), vars = new Map(who.map(a => [a, pressVars(s, a)])), no = new Set(avoid);
  for (const q of PREGUNTAS) {
    if (!q.ctx.includes(ctx) || no.has(q.id)) continue;
    for (const a of who) if ((q.quien === '' && !a.driver && !a.team) || (q.quien === 'd' && a.driver) || (q.quien === 't' && a.team)) { if (decibles(q, vars.get(a)!).length) out.push({ q, a, w: q.peso * (q.quien === '' ? 1 : 0.6) }); }
  }
  return out;
}
const key = (a: Actors): string => a.driver ?? a.team ?? '';
/** Hasta `n` preguntas distintas, de medios distintos y, si se puede, sobre temas distintos. */
export function pickPress(s: GameState, ctx: PressContext, n: number, rnd: () => number, avoid: string[] = []): PressPick[] {
  const pool = candidatas(s, ctx, avoid), out: PressPick[] = [], usados = new Set<Outlet>(), temas = new Set<string>(), ya = new Set<string>();
  while (out.length < n) {
    const l = pool.filter(x => !ya.has(x.q.id)); if (!l.length) break;
    const w = l.map(x => x.w * (key(x.a) && temas.has(key(x.a)) ? 0.35 : 1) * (x.q.medio.every(m => usados.has(m)) ? 0.4 : 1)); let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < l.length - 1 && (r -= w[i]!) > 0) i++;
    const { q, a } = l[i]!, v = pressVars(s, a), t = decibles(q, v), libres = q.medio.filter(m => !usados.has(m)), ms = libres.length ? libres : q.medio, medio = ms[Math.floor(rnd() * ms.length)] ?? 'vespertino';
    ya.add(q.id); usados.add(medio); if (key(a)) temas.add(key(a));
    out.push({ def: { id: q.id }, actors: a, vars: v, outlet: OUTLETS[medio], text: fill(t[Math.floor(rnd() * t.length)]!, v), options: q.options.map(o => ({ id: o.id, tone: o.tone, text: fill(o.text, v), effects: o.effects })) });
  }
  return out;
}
/** Titular que sale de lo que dijiste. null si falta un dato: entonces se publica la frase textual. */
export function pressHeadline(def: { id: string }, optionId: string, vars: Vars, rnd: () => number): string | null {
  const l = POR_ID.get(def.id)?.options.find(o => o.id === optionId)?.headline ?? []; if (!l.length) return null;
  const miss = new Set<string>(), h = fill(l[Math.floor(rnd() * l.length)]!, vars, miss); return miss.size ? null : h;
}
/** La nota que acompaña al titular: la escena y el contexto, según el tono de la respuesta. */
export function pressArticle(headline: string, tone: number, vars: Vars, rnd: () => number): { outlet: string; headline: string; body: string; tone: number } {
  const g = ARTICULOS[tone <= -0.3 ? 'attack' : tone < 0 ? 'evasive' : tone >= 0.4 ? 'bold' : tone >= 0.2 ? 'honest' : 'calm'], de = <X>(l: readonly X[]): X => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))]!;
  const una = (l: readonly string[]): string => { const u = l.filter(x => { const m = new Set<string>(); fill(x, vars, m); return !m.size; }); return u.length ? fill(de(u), vars) : ''; };
  return { outlet: OUTLETS[de(g.medios)], headline, body: [una(g.abre), una(g.sigue)].filter(Boolean).join(' '), tone };
}
/** Banco con el tipo del contrato (types.ts), para herramientas y pruebas. */
export const PRESS: PressQuestionDef[] = PREGUNTAS.map(q => ({ id: q.id, context: q.ctx, weight: (s, a) => (decibles(q, pressVars(s, a)).length ? q.peso : 0), text: q.text, options: q.options }));
