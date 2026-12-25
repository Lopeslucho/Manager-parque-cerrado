/**
 * Sensibilidad del tiempo de vuelta a cada área (s/vuelta por punto), en seco, normalizada a una vuelta de 85 s.
 * Medidas EN SESIÓN (`tools/balance/sens-report.ts`: se le suman 10 puntos a los 22 autos y se compara la misma clasificación y la misma carrera),
 * media de 22 pistas en clasificación y 10 en carrera: así lo que se le promete al jugador es lo que después pasa en pista.
 * Ojo: lo eléctrico vale en pista mucho menos que en la vuelta teórica (0,013 y 0,009) porque el motor reparte la energía con el auto de
 * referencia; está pedido en PENDIENTES. Si `motor` lo corrige, medir de nuevo y cambiar acá.
 */
import type { CarRatings, CircuitId, PuRatings } from '../../types/data';
import type { PartStats } from '../../types/game';
import { clamp } from '../../util/math';
import { circuitTraits, type CircuitTraits } from './circuits';

export const REF_LAP_S = 85;
export const SENS: Record<keyof CarRatings, number> = {
  aeroLow: 0.021, aeroMid: 0.027, aeroHigh: 0.019, dragEff: 0.017, mech: 0.021, brakes: 0.005,
  tyreDeg: 0, tyreWarm: 0.003, cooling: 0.001, following: 0, reliability: 0,
  weightOver: -0.024, // por kg
};
/** Media por vuelta de una tanda larga: suma lo que no se ve en una vuelta sola. */
export const RACE_EXTRA: Partial<Record<keyof CarRatings, number>> = { tyreDeg: 0.006, following: 0.003 };
export const PU_SENS: Record<keyof PuRatings, number> = {
  icePower: 0.014, ersDeploy: 0.007, ersHarvest: 0.003, driveability: 0.004, weight: 0.0015, reliability: 0, fuelEff: 0,
};

/** Cuánto pesa un área en un circuito (1 = media del calendario). */
export function areaWeight(area: keyof CarRatings, circuit?: CircuitId | CircuitTraits): number {
  if (!circuit) return 1;
  const c = typeof circuit === 'string' ? circuitTraits(circuit) : circuit, v = c.avgMs - 61, df = (c.downforce - 50) / 50;
  switch (area) {
    case 'aeroLow': return clamp(1 - 0.045 * v + 0.1 * df, 0.5, 1.7);
    case 'aeroMid': return clamp(1 + 0.2 * df, 0.75, 1.5);
    case 'aeroHigh': return clamp(((v + 16) / 16) * (1 + 0.55 * df), 0.3, 2.3);
    case 'dragEff': return clamp(1 + 0.05 * v, 0.4, 1.55);
    case 'mech': return clamp(1 - 0.045 * v, 0.5, 1.75);
    default: return 1;
  }
}
/** Segundos por vuelta que valen unos puntos (positivo = más rápido). `race` suma degradación y aire sucio. */
export function lapValue(st: PartStats, o: { circuit?: CircuitId | CircuitTraits; race?: boolean } = {}): number {
  let v = 0;
  for (const k in st) {
    const a = k as keyof CarRatings;
    v += st[a]! * ((SENS[a] ?? 0) * areaWeight(a, o.circuit) + (o.race ? RACE_EXTRA[a] ?? 0 : 0));
  }
  return v;
}
export function puLapValue(p: PuRatings, circuit?: CircuitId | CircuitTraits): number {
  const w = circuit ? clamp(1 + 0.055 * ((typeof circuit === 'string' ? circuitTraits(circuit) : circuit).avgMs - 61), 0.2, 1.6) : 1;
  let v = 0;
  for (const k in PU_SENS) v += p[k as keyof PuRatings] * PU_SENS[k as keyof PuRatings] * (k === 'driveability' || k === 'weight' ? 1 : w);
  return v;
}
