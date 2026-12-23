/**
 * Llamadas a los subsistemas vecinos por nombre. Si el vecino todavía no exporta la función, devuelve null y quien llama resuelve
 * con una mutación simple. Se consulta al usarla, nunca al evaluar el módulo (evita ciclos).
 */
import * as business from '../business';
import * as people from '../people';
import * as tech from '../tech';
import type { ActionResult } from '../../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...a: any[]) => any;
const get = (m: unknown, k: string): Fn | null => { const f = (m as Record<string, unknown> | undefined)?.[k]; return typeof f === 'function' ? (f as Fn) : null; };
export const biz = (k: string): Fn | null => get(business, k) ?? get(business.businessApi, k);
export const ppl = (k: string): Fn | null => get(people, k) ?? get(people.peopleApi, k);
export const tec = (k: string): Fn | null => get(tech, k) ?? get(tech.techApi, k);
export const succeeded = (r: unknown): boolean => !(r && typeof r === 'object' && (r as ActionResult).ok === false);
export const reasonOf = (r: unknown): string => (r && typeof r === 'object' && !(r as ActionResult).ok ? (r as { reason?: string }).reason ?? '' : '');
