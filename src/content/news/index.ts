/**
 * Noticias. `writeNews(clave, variables)` elige una variante que se pueda decir con los datos que llegaron (nunca inventa ni deja huecos),
 * distinta de la última usada, y le suma comentarios de la gente. Lo llaman core/mgmt/world/news.ts y core/mgmt/business/texts.ts.
 */
import type { WrittenNews } from '../../core/mgmt/world/content';
import { OUTLETS } from '../outlets';
import { ROTURA } from '../press/facts';
import { fill } from '../text';
import type { Vars } from '../types';
import { CAMPEONATO } from './campeonato';
import { CARRERA } from './carrera';
import { MERCADO } from './mercado';
import { PODER } from './poder';
import { ANIMO_ALIAS, REACCIONES, USUARIOS } from './reacciones';
import { TECNICA } from './tecnica';
import type { Banco, Noticia, Variante } from './_kit';

export const NEWS: Banco = { ...CARRERA, ...CAMPEONATO, ...TECNICA, ...MERCADO, ...PODER };
/** claves viejas o abreviadas → la que tiene texto */
const ALIAS: Record<string, string> = { 'market.release': 'market.sacked', 'market.sign': 'market.signing', 'market.renew': 'market.renewal', 'staff.left': 'staff.poached', 'boss.fired': 'boss.sacked', 'race.dnf': 'race.mechanical' };
export const newsOf = (key: string): Noticia | undefined => NEWS[key] ?? NEWS[ALIAS[key] ?? ''];

/** Variables que una plantilla necesita sí o sí (los condicionales no cuentan). */
export const pide = (x: string): string[] => [...x.matchAll(/\{(?![?g])(?:n:)?\^?([A-Za-z]+)[^{}]*\}/g)].map(m => m[1]!);
const hay = (v: Vars, k: string): boolean => v[k] !== undefined && v[k] !== '' && v[k] !== '—';
const alcanza = (v: Vars, ...x: string[]): boolean => x.every(t => pide(t).every(k => hay(v, k)));

/** Ajustes de los datos que llegan en crudo. */
function preparar(vars: Vars): Vars {
  const v: Vars = { ...vars }, causa = String(v.causa ?? ''), pieza = String(v.pieza ?? '');
  if (ROTURA[causa]) v.causa = ROTURA[causa]!;
  if (/^l[oa]s /.test(pieza)) v.pl = 1; else delete v.pl;
  if (typeof v.tema === 'string') v.tema = v.tema.replace(/^1 (victoria|podio|punto)s\b/, '1 $1');
  if (typeof v.propuesta === 'string') v.propuesta = v.propuesta.replace(/^v(?=\d)/, 'V');
  return v;
}
const uno = <T,>(l: readonly T[], rnd: () => number): T => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))]!;

/** Comentarios de la gente según el ánimo de la nota. */
export function fanReactions(mood: string, vars: Vars, rnd: () => number, n: number): { user: string; text: string; likes: number }[] {
  const pool = (REACCIONES[mood] ?? REACCIONES[ANIMO_ALIAS[mood] ?? ''] ?? REACCIONES.neutro!).filter(x => alcanza(vars, x)), users = new Set<string>(), out: { user: string; text: string; likes: number }[] = [];
  while (out.length < n && pool.length) {
    const text = pool.splice(Math.floor(rnd() * pool.length), 1)[0]!; let user = uno(USUARIOS, rnd); while (users.has(user)) user = USUARIOS[(USUARIOS.indexOf(user) + 1) % USUARIOS.length]!; users.add(user);
    out.push({ user, text: fill(text, vars), likes: Math.round(3 * Math.exp(rnd() * 6)) });
  }
  return out.sort((a, b) => b.likes - a.likes);
}

/** Variantes que se pueden publicar con esos datos (posición en el banco). */
export function publicables(key: string, vars: Vars): number[] {
  const N = newsOf(key); if (!N) return []; const v = preparar(vars);
  let l = N.variantes.map((_, i) => i).filter(i => alcanza(v, N.variantes[i]!.titulo, N.variantes[i]!.cuerpo));
  // con el monto de la multa ya hay fallo: las que hablan de una revisión en curso no van
  if (key === 'pol.cap.minor' && hay(v, 'monto')) l = l.filter(i => /\{monto\}/.test(N.variantes[i]!.cuerpo + N.variantes[i]!.titulo));
  return l;
}
export const redactar = (x: Variante, vars: Vars): { headline: string; body: string } => { const v = preparar(vars); return { headline: fill(x.titulo, v), body: fill(x.cuerpo, v) }; };

export function writeNews(key: string, vars: Vars, rnd: () => number, last?: number): WrittenNews | null {
  const N = newsOf(key); if (!N) return null;
  const l = publicables(key, vars), pool = l.length > 1 ? l.filter(i => i !== last) : l; if (!pool.length) return null;
  const variant = uno(pool, rnd), x = N.variantes[variant]!, r = rnd(), n = N.grande ? 3 + Math.round(r) : r < 0.3 ? 0 : r < 0.65 ? 2 : 3;
  return { outlet: OUTLETS[x.medio], ...redactar(x, vars), tone: N.tono, big: N.grande, variant, reactions: fanReactions(N.animo, preparar(vars), rnd, n) };
}
