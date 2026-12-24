/** Acceso a la gestión (src/core/mgmt/api.ts) con carga diferida. La interfaz no importa el núcleo por ningún otro lado. */
import type { GameApi, GameState } from '@core/types';

const mods = import.meta.glob<{ api?: GameApi }>('../core/mgmt/api.ts');
let impl: Partial<GameApi> = {};
let pending: Promise<boolean> | null = null;
export const loadApi = (): Promise<boolean> => (pending ??= (async () => {
  const load = mods['../core/mgmt/api.ts'];
  if (!load) return false;
  try { const m = await load(); if (!m.api) return false; impl = m.api; return true; } catch (e) { console.error('gestión:', e); pending = null; return false; }
})());
export const hasApi = (k?: keyof GameApi): boolean => (k ? typeof impl[k] === 'function' : typeof impl.newGame === 'function');
/** Acciones: usalas dentro de run((api, s) => api.x(s, …)). */
export const api: GameApi = new Proxy({} as GameApi, {
  get: (_t, k: string) => {
    const f = (impl as Record<string, unknown>)[k];
    return typeof f === 'function' ? (f as (...a: unknown[]) => unknown).bind(impl) : () => ({ ok: false, reason: 'Esto todavía no está disponible.' });
  },
});
/** Consultas: devuelve `fallback` si la función no existe o falla, y lo anota una sola vez. */
const warned = new Set<string>();
export function query<T>(name: keyof GameApi, fn: (a: GameApi) => T, fallback: T): T {
  if (!hasApi(name)) return fallback;
  try { return fn(impl as GameApi) ?? fallback; } catch (e) { if (!warned.has(name)) { warned.add(name); console.error(`consulta ${name}:`, e); } return fallback; }
}
export type { GameApi, GameState };
