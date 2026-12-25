/** Armador corto de sucesos sueltos. */
import { PART } from '../../core/mgmt/world/vars';
import type { InboxKind } from '../../core/types/game';
import { diffDays } from '../../core/util/dates';
import { player } from '../cond';
import { flag } from '../fx';
import type { Actors, ChoiceDef, EffectSpec, EventDef, GameState, Vars } from '../types';

type Firma = { from: string; fromRole: string };
export interface Extra extends Partial<Pick<EventDef, 'actors' | 'vars' | 'choices' | 'effects' | 'action' | 'urgent' | 'expiresDays' | 'news' | 'defaultChoice'>> { /** días de espera antes de repetirse */ cd?: number; max?: number }
/** anotación → suceso que la dejó: de ahí sale la fecha */
export const ORIGEN: Record<string, string> = {};
/** suceso: id, peso, firma, tipo, asunto, cuerpo y extras. Por defecto no vuelve en 400 días. */
export const ev = (id: string, weight: (s: GameState) => number, firma: Firma, kind: InboxKind, subject: string | string[], body: string | string[], x: Extra = {}): EventDef => {
  for (const c of x.choices ?? []) for (const e of c.effects) { const m = /^guion\.([\w-]+)/.exec(e.type === 'flag' ? e.target ?? '' : ''); if (m && e.value > 0) ORIGEN[m[1]!] = id; }
  const { cd = 400, max, choices, ...rest } = x, l = (v: string | string[]): string[] => (typeof v === 'string' ? [v] : v);
  return { id, kind, ...firma, subject: l(subject), body: l(body), cooldownDays: cd, ...(max ? { maxPerSeason: max } : {}), weight, ...(choices ? { choices } : {}), ...rest };
};
/** con respuesta al día siguiente */
export const con = (c: ChoiceDef, ...reply: string[]): ChoiceDef => ({ ...c, reply });
/** pieza del proyecto más avanzado, con artículo: «el piso» */
export const enCurso = (s: GameState): Vars => { const p = [...player(s).projects].filter(x => x.stage !== 'done').sort((a, b) => b.progress - a.progress)[0]; return p ? { pieza: PART[p.type], avance: Math.round(p.progress * 100) } : {}; };
export const enTaller = (s: GameState): boolean => player(s).projects.some(p => p.stage === 'manufacture' || p.stage === 'design');

// ───────────── Consecuencias a largo plazo ─────────────
/** En una opción: deja anotado qué se eligió, para que vuelva meses después. Con `quien`, también sobre quién era. */
export const deja = (id: string, n = 1, quien?: '$driver' | '$team'): EffectSpec => flag(`guion.${id}${quien ? `.${quien}` : ''}`, n);
const marca = (s: GameState, id: string): { n: number; quien?: string } | null => { const k = `guion.${id}`; for (const [c, v] of Object.entries(s.flags)) if ((c === k || c.startsWith(`${k}.`)) && Number(v) > 0) return { n: Number(v), ...(c.length > k.length ? { quien: c.slice(k.length + 1) } : {}) }; return null; };
/** ¿pasaron entre `a` y `b` días desde el suceso que dejó la anotación `id`, y se eligió la opción `n`? */
export const tras = (s: GameState, id: string, n: number, a: number, b = a + 330): boolean => { if (marca(s, id)?.n !== n) return false; const d = s.flags[`world:ev.${ORIGEN[id] ?? id}`]; if (typeof d !== 'string') return false; const x = diffDays(d, s.date); return x >= a && x <= b; };
/** quién era el protagonista de aquel suceso */
export const aquel = (id: string, tipo: 'driver' | 'team') => (s: GameState): Actors | null => { const q = marca(s, id)?.quien; return q && (tipo === 'driver' ? s.drivers[q] : s.teams[q]) ? { [tipo]: q } : null; };
/** borra la anotación: va en los efectos del suceso que la usa */
export const cierra = (id: string, quien?: '$driver' | '$team'): EffectSpec => deja(id, 0, quien);
