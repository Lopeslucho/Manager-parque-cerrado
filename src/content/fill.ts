/**
 * Relleno de plantillas compartido por prensa, noticias, relato, ayudas y explicaciones.
 *   {var}                     valor tal cual
 *   {n|punto|puntos}          número + sustantivo concordado: «1 punto», «4 puntos»
 *   {n#fue|fueron}            sólo la palabra concordada, sin el número
 *   {Var}                     igual que {var} con la primera letra en mayúscula (para abrir oración)
 */
import type { Vars } from './types';

const RE = /\{([A-Za-z][A-Za-z0-9_]*)(?:([|#])([^|{}]*)\|([^|{}]*))?\}/g;

const isOne = (v: string | number): boolean => Math.abs(Number(v)) === 1;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function fill(tpl: string, vars: Vars = {}): string {
  return tpl.replace(RE, (whole, name: string, op?: string, one?: string, many?: string) => {
    let v = vars[name];
    let up = false;
    if (v === undefined && /^[A-Z]/.test(name)) { v = vars[name.charAt(0).toLowerCase() + name.slice(1)]; up = true; }
    if (v === undefined) return whole;
    if (op === '|') return `${v} ${isOne(v) ? one : many}`;
    if (op === '#') return isOne(v) ? one! : many!;
    return up ? cap(String(v)) : String(v);
  });
}

/** Nombres de variables que usa una plantilla (en minúscula inicial). Sirve para validar. */
export function varsOf(tpl: string): string[] {
  const out = new Set<string>();
  for (const m of tpl.matchAll(RE)) out.add(m[1]!.charAt(0).toLowerCase() + m[1]!.slice(1));
  return [...out];
}

/** Elige una variante evitando repetir la última. `rnd` devuelve 0-1. */
export function pickVariant<T>(list: readonly T[], rnd: () => number, last = -1): { value: T; index: number } {
  const n = list.length;
  if (n === 0) throw new Error('banco de textos vacío');
  let i = Math.min(n - 1, Math.floor(rnd() * n));
  if (n > 1 && i === last) i = (i + 1) % n;
  return { value: list[i]!, index: i };
}
