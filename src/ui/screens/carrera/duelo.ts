/**
 * El duelo que más importa en este momento: quién persigue a quién, cuánto le saca por vuelta y si le alcanza la carrera.
 * Es lo que la transmisión muestra como pronóstico de la pelea, con los datos que mide el muro. Lo usan la franja del mapa y la radio.
 */
import type { SessionFrame } from '@core/types/session';
import type { Vivo } from './sesion';
export interface Pelea {
  delante: number; atras: number; /** auto propio de la pelea; null = pelean otros por la punta */ mio: number | null; soyAtras: boolean;
  gap: number; /** s por vuelta que cambia la diferencia; negativo = se acercan */ ritmo: number | null;
  /** vueltas hasta quedar a menos de un segundo; 0 = ya está; null = así no llega */ faltan: number | null; quedan: number; llega: boolean;
  /** diferencia al terminar cada una de las últimas vueltas, de la más vieja a la actual */ historia: number[];
  peso: number;
}
const FUERA = new Set(['retired', 'stopped', 'finished', 'pitEntry', 'pitBox', 'pitExit', 'garage']);
export const quedan = (f: SessionFrame): number => Math.max(0, f.totalLaps - f.lap + 1);
/** qué tan fácil se pasa en esta pista, según su índice real de pases */
export const pasarAca = (ov: number): string => (ov < 25 ? 'casi no se puede pasar' : ov < 45 ? 'cuesta pasar' : ov < 65 ? 'se puede pasar' : 'es fácil pasar');

export function pelea(v: Vivo, f: SessionFrame, delante: number, atras: number): Pelea | null {
  const a = f.cars[delante], b = f.cars[atras]; if (!a || !b || FUERA.has(a.status) || FUERA.has(b.status) || a.lapsDown !== b.lapsDown) return null;
  const gap = b.gapAhead; if (!(gap >= 0) || gap > 9) return null;
  const t = v.reg.tendencia(delante, atras), ritmo = t === null || Math.abs(t) > 4 ? null : t, q = quedan(f);
  const faltan = gap <= 1 ? 0 : ritmo !== null && ritmo < -0.04 ? Math.ceil((gap - 1) / -ritmo) : null, llega = faltan !== null && faltan < q;
  const historia: number[] = []; for (let k = 7; k >= 0; k--) { const x = v.reg.brecha(delante, atras, k); if (x !== null && x >= 0 && x < 40) historia.push(x); }
  const mioA = v.esMio.has(atras), mioD = v.esMio.has(delante), mio = mioA ? atras : mioD ? delante : null, final = q <= Math.max(5, f.totalLaps * 0.12);
  // cuanto más cerca, más arriba y más cerca del final, más importa
  let peso = (gap <= 1 ? 3 : gap <= 2.5 ? 1.6 : 0.6) + (llega ? 2.2 * Math.max(0, 1 - faltan! / 9) : 0) + (a.pos <= 3 ? 1.2 : a.pos <= 10 ? 0.8 : 0) + (final ? 1 : 0);
  if (mio === null) peso = a.pos === 1 && (gap < 2.5 || llega && faltan! <= 6) ? peso * (final ? 0.8 : 0.45) : 0; else if (mioA && mioD) peso *= 0.7;
  if (gap > 2.5 && !llega) peso *= 0.35;
  return { delante, atras, mio, soyAtras: mioA, gap, ritmo, faltan, quedan: q, llega, historia, peso };
}
/** elige una sola pelea; `antes` es la que se estaba mostrando, para no saltar de una a otra */
export function mejor(v: Vivo, f: SessionFrame, antes: { delante: number; atras: number } | null): Pelea | null {
  if (!v.esCarrera || f.phase !== 'running' || f.flag !== 'green' || f.lap < 3) return null; const o = v.orden; let m: Pelea | null = null;
  const pares: [number, number][] = [[o[0]!, o[1]!]]; for (const i of v.mios) { const k = o.indexOf(i); if (k > 0) pares.push([o[k - 1]!, i]); if (k >= 0 && k < o.length - 1) pares.push([i, o[k + 1]!]); }
  for (const [d, a] of pares) { const p = pelea(v, f, d, a); if (!p) continue; if (antes && antes.delante === d && antes.atras === a) p.peso *= 1.35; if (p.peso > 1.5 && (!m || p.peso > m.peso)) m = p; }
  return m;
}
