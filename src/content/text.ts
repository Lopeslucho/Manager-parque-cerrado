/**
 * Motor de textos. Sintaxis de las plantillas:
 *   {var}                  valor de la variable (los números usan coma decimal)
 *   {^var}                 igual, con mayúscula inicial
 *   {g:piloto|o|a}         según el género en vars.piloto_g ('m' | 'f'); sin dato, la primera forma
 *   {n:puntos|punto|puntos} sólo la palabra, según la cantidad en vars.puntos (1 = primera forma); también {puntos#punto|puntos}
 *   {puntos|punto|puntos}  número y palabra: «3 puntos»
 *   {?var|si está|si no}   según haya o no valor (vacío, 0 o ausente = no está)
 * Después de completar se corrigen «de el», «a el» y la mayúscula inicial de cada frase.
 */
import type { TextBank, Vars } from './types';

/** Memoria de la última variante usada por clave. Sirve `state.flags`: queda guardada con la partida. */
export type VariantMemory = Record<string, number | string | boolean>;

const TOKEN = /\{([^{}]+)\}/g;
export const MISSING = '—';

const show = (v: string | number): string =>
  typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100).replace('.', ',')) : v;
const capital = (x: string): string => (x ? x.charAt(0).toLocaleUpperCase('es') + x.slice(1) : x);

/** {^var} y {Var} piden mayúscula inicial. */
const keyOf = (raw: string, vars?: Vars): { key: string; up: boolean } => {
  if (raw.startsWith('^')) return { key: raw.slice(1), up: true };
  const low = raw.charAt(0).toLowerCase() + raw.slice(1);
  return low !== raw && vars?.[raw] === undefined ? { key: low, up: true } : { key: raw, up: false };
};

/** Completa una plantilla. Las variables que faltan salen como «—» y, si se pasa `missing`, quedan anotadas ahí. */
export function fill(tpl: string, vars: Vars = {}, missing?: Set<string>): string {
  const lack = (k: string): string => { missing?.add(k); return MISSING; };
  return tidy(tpl.replace(TOKEN, (_, raw: string) => {
    if (raw.startsWith('g:')) {
      const [k = '', m = '', f = ''] = raw.slice(2).split('|');
      return vars[`${k}_g`] === 'f' ? f : m;
    }
    if (raw.startsWith('n:')) {
      const [k = '', one = '', many = ''] = raw.slice(2).split('|');
      const v = vars[k];
      if (v === undefined) return lack(k);
      return Math.abs(Number(v)) === 1 ? one : many;
    }
    if (raw.startsWith('?')) {
      const [k = '', yes = '', no = ''] = raw.slice(1).split('|');
      const v = vars[k];
      return v === undefined || v === '' || v === 0 ? no : yes;
    }
    if (raw.includes('|')) {
      const word = raw.includes('#'), [k = '', one = '', many = ''] = raw.split(/[#|]/), v = vars[k];
      if (v === undefined) return lack(k);
      const w = Math.abs(Number(v)) === 1 ? one : many;
      return word ? w : `${show(v)} ${w}`;
    }
    const { key: k, up } = keyOf(raw, vars), v = vars[k];
    if (v === undefined) return lack(k);
    return up ? capital(show(v)) : show(v);
  }));
}

/** Contracciones y mayúsculas que quedan mal al insertar nombres. */
const tidy = (x: string): string => capital(
  x.replace(/(^|[\s«(])([Dd])e el (?=\S)/g, '$1$2el ').replace(/(^|[\s«(])([Aa]) el (?=\S)/g, '$1$2l ')
    .replace(/([.!?]\s+)([a-záéíóúñ])/g, (_, p: string, c: string) => p + c.toLocaleUpperCase('es'))
    .replace(/ {2,}/g, ' ').trim(),
);

/** Elige un índice de variante sin repetir el último usado para esa clave. */
export function pickVariant(n: number, rnd: () => number, mem?: VariantMemory, memKey?: string): number {
  if (n <= 1) return 0;
  const k = memKey ? `v:${memKey}` : '', last = mem && k ? mem[k] : undefined;
  let i: number;
  if (typeof last === 'number' && last >= 0 && last < n) {
    i = Math.floor(rnd() * (n - 1));
    if (i >= last) i++;
  } else i = Math.floor(rnd() * n);
  i = Math.min(n - 1, i);
  if (mem && k) mem[k] = i;
  return i;
}

/** Elige y completa una variante de una lista suelta. */
export const pickText = (list: readonly string[], vars: Vars, rnd: () => number, mem?: VariantMemory, memKey?: string): string =>
  list.length ? fill(list[pickVariant(list.length, rnd, mem, memKey)]!, vars) : '';

/**
 * Texto de un banco. `mem` (por ejemplo `state.flags`) evita repetir la última variante.
 * Una clave que no existe devuelve la clave: se nota en pantalla y no rompe la partida.
 */
export function t(bank: TextBank, key: string, vars: Vars, rnd: () => number, mem?: VariantMemory): string {
  const list = bank[key];
  return list?.length ? pickText(list, vars, rnd, mem, key) : key;
}

/** Todas las variables que menciona una plantilla (para pruebas e índice). */
export function varsIn(tpl: string): string[] {
  const out = new Set<string>();
  for (const m of tpl.matchAll(TOKEN)) {
    const raw = m[1]!;
    if (raw.startsWith('g:')) out.add(`${raw.slice(2).split('|')[0]}_g`);
    else if (raw.startsWith('n:')) out.add(raw.slice(2).split('|')[0]!);
    else if (raw.startsWith('?')) out.add(raw.slice(1).split('|')[0]!);
    else if (raw.includes('|')) out.add(raw.split(/[#|]/)[0]!);
    else out.add(keyOf(raw).key);
  }
  return [...out];
}

/** «A, B y C», con «e» ante sonido «i». */
export function lista(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  const last = items[items.length - 1]!, y = /^(i|hi(?!e))/i.test(last) ? 'e' : 'y';
  return `${items.slice(0, -1).join(', ')} ${y} ${last}`;
}
