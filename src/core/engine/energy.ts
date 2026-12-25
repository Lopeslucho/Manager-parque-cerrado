/**
 * Energía 2026: cuánto conviene gastar por vuelta según modo y carga, y con qué umbral de prioridad se reparte en la vuelta.
 * El reparto sale de `prio` (track.ts/laptime.ts): se despliega donde cada MJ ahorra más tiempo y se recarga a fondo (superclipping) donde menos cuesta.
 */
import type { ErsMode } from '../types/session';
import type { CircuitCal } from './laptime';

/**
 * Reserva: dentro de una vuelta la batería sube y baja 2-3 de sus 4 MJ, así que lo que se puede guardar o gastar de una vuelta a otra es sólo lo que
 * sobra (1-2 MJ). `reserve` descuenta ese vaivén (perfil `eRel` de la pista) y da 0 cuando toca fondo en algún punto de la vuelta y 1 cuando se llena.
 */
export const ERS_LEVEL: Record<ErsMode, { /** reserva que busca */ to: number; /** MJ por vuelta que guarda o gasta como mucho */ min: number; max: number; /** qué parte de lo que falta corrige por vuelta */ k: number }> = {
  recharge: { to: 1, min: -1.5, max: 0, k: 2 }, balanced: { to: 0.5, min: -0.5, max: 0.5, k: 0.7 }, push: { to: 0.2, min: -0.3, max: 0.8, k: 1.2 }, attack: { to: 0, min: -0.2, max: 2, k: 2.4 }, defend: { to: 0.15, min: -0.4, max: 0.7, k: 1 },
};
/** MJ que quedan para jugar entre vueltas */
export const reserveMJ = (cal: Pick<CircuitCal, 'eLo' | 'eHi'>, capMJ: number): number => Math.max(0.5, capMJ - (cal.eHi - cal.eLo));
export function reserve(cal: Pick<CircuitCal, 'eLo' | 'eHi' | 'eRel'>, node: number, soc: number, capMJ: number): number {
  const lo = soc * capMJ - cal.eRel[node]! + cal.eLo, r = lo / reserveMJ(cal, capMJ); return r < 0 ? 0 : r > 1 ? 1 : r;
}
/** objetivo neto por vuelta (positivo = vacía la batería) */
export function netTarget(mode: ErsMode, res: number, resMJ: number): number {
  const m = ERS_LEVEL[mode], n = (res - m.to) * resMJ * m.k; return n < m.min ? m.min : n > m.max ? m.max : n;
}
export function thetaFor(cal: CircuitCal, netMJ: number): number {
  const a = cal.thetas; if (netMJ <= a[0]!.net) return a[0]!.theta;
  for (let i = 1; i < a.length; i++) if (netMJ <= a[i]!.net) { const p = a[i - 1]!; const q = a[i]!; return p.theta + ((q.theta - p.theta) * (netMJ - p.net)) / (q.net - p.net); }
  return a[a.length - 1]!.theta;
}
