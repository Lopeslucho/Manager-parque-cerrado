/** Rasgos del circuito que le importan a la fábrica. Con un circuito desconocido devuelve valores neutros. */
import type { CircuitId, RawCircuit } from '../../types/data';
import { CIRCUIT_BY_ID } from '../../data';

export interface CircuitTraits { downforce: number; powerSens: number; lengthKm: number; avgMs: number }
const NEUTRAL: CircuitTraits = { downforce: 50, powerSens: 50, lengthKm: 5.3, avgMs: 61 };
export function circuitTraits(id: CircuitId | undefined): CircuitTraits {
  const c = id ? CIRCUIT_BY_ID[id] : undefined;
  return c ? traitsOf(c) : NEUTRAL;
}
/** Los mismos rasgos a partir de la ficha completa (sirve también con un circuito inventado para comparar). */
export const traitsOf = (c: Pick<RawCircuit, 'downforce' | 'powerSens' | 'lengthM' | 'refPole'>): CircuitTraits => ({ downforce: c.downforce, powerSens: c.powerSens, lengthKm: c.lengthM / 1000, avgMs: c.refPole > 0 ? c.lengthM / c.refPole : 61 });
/** Circuitos que piden alerón propio: 'low' = recta larga (Monza), 'high' = carga máxima (Mónaco). */
export function circuitKit(id: CircuitId | undefined): 'high' | 'low' | null {
  if (id === 'monza') return 'low';
  if (id === 'monaco') return 'high';
  const c = circuitTraits(id);
  if (c.powerSens >= 88 && c.downforce <= 25) return 'low';
  if (c.downforce >= 90 && c.powerSens <= 25) return 'high';
  return null;
}
