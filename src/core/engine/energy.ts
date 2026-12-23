/**
 * Energía 2026: cuánto conviene gastar por vuelta según modo y carga, y con qué umbral de prioridad se reparte en la vuelta.
 * El reparto sale de `prio` (track.ts/laptime.ts): se despliega donde cada MJ ahorra más tiempo y se recarga a fondo (superclipping) donde menos cuesta.
 */
import type { ErsMode } from '../types/session';
import type { CircuitCal } from './laptime';

/** MJ netos por vuelta que pide cada modo (positivo = vacía la batería) */
export const ERS_NET: Record<ErsMode, number> = { recharge: -1.5, balanced: 0, push: 0.7, attack: 1.7, defend: 0.9 };
/** carga que cada modo intenta sostener */
export const ERS_SOC: Record<ErsMode, number> = { recharge: 0.95, balanced: 0.55, push: 0.35, attack: 0.12, defend: 0.25 };

/** objetivo neto por vuelta con corrección por carga actual (la batería utilizable es de ~4 MJ) */
export function netTarget(mode: ErsMode, soc: number, capMJ: number): number {
  const over = soc - ERS_SOC[mode]; let n = ERS_NET[mode] * (mode === 'recharge' ? Math.min(1, (0.98 - soc) * 5) : Math.min(1, Math.max(0, soc - 0.06) * 6)) + over * capMJ * 0.55;
  if (n > 3.6) n = 3.6; if (n < -2.8) n = -2.8; return n;
}
export function thetaFor(cal: CircuitCal, netMJ: number): number {
  const a = cal.thetas; if (netMJ <= a[0]!.net) return a[0]!.theta;
  for (let i = 1; i < a.length; i++) if (netMJ <= a[i]!.net) { const p = a[i - 1]!; const q = a[i]!; return p.theta + ((q.theta - p.theta) * (netMJ - p.net)) / (q.net - p.net); }
  return a[a.length - 1]!.theta;
}
