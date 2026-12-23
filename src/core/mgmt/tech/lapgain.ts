/**
 * Sensibilidad del tiempo de vuelta a cada área (s/vuelta por punto), en seco y aire limpio, normalizada a una vuelta de 85 s.
 * Son las derivadas MEDIDAS por `motor-fisica` en la física calibrada con telemetría 2026 (media de 22 circuitos), así lo que se le promete
 * al jugador es lo que después pasa en pista. La variación por circuito ajusta sus valores de Monza, Mónaco, Silverstone y Hungaroring.
 */
import type { CarRatings, CircuitId, PuRatings } from '../../types/data';
import type { PartStats } from '../../types/game';
import { clamp } from '../../util/math';
import { circuitTraits } from './circuits';

export const REF_LAP_S = 85;
export const SENS: Record<keyof CarRatings, number> = {
  aeroLow: 0.020, aeroMid: 0.024, aeroHigh: 0.017, dragEff: 0.021, mech: 0.020, brakes: 0.006,
  tyreDeg: 0, tyreWarm: 0.002, cooling: 0.001, following: 0, reliability: 0,
  weightOver: -0.024, // por kg
};
/** Media por vuelta de una tanda larga: suma lo que no se ve en una vuelta sola. */
export const RACE_EXTRA: Partial<Record<keyof CarRatings, number>> = { tyreDeg: 0.006, following: 0.003 };
export const PU_SENS: Record<keyof PuRatings, number> = {
  icePower: 0.018, ersDeploy: 0.014, ersHarvest: 0.011, driveability: 0.004, weight: 0.0015, reliability: 0, fuelEff: 0,
};

/** Cuánto pesa un área en un circuito (1 = media del calendario). */
export function areaWeight(area: keyof CarRatings, circuit?: CircuitId): number {
  if (!circuit) return 1;
  const c = circuitTraits(circuit), v = c.avgMs - 61, df = (c.downforce - 50) / 50;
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
export function lapValue(st: PartStats, o: { circuit?: CircuitId; race?: boolean } = {}): number {
  let v = 0;
  for (const k in st) {
    const a = k as keyof CarRatings;
    v += st[a]! * ((SENS[a] ?? 0) * areaWeight(a, o.circuit) + (o.race ? RACE_EXTRA[a] ?? 0 : 0));
  }
  return v;
}
export function puLapValue(p: PuRatings, circuit?: CircuitId): number {
  const w = circuit ? clamp(1 + 0.055 * (circuitTraits(circuit).avgMs - 61), 0.2, 1.6) : 1;
  let v = 0;
  for (const k in PU_SENS) v += p[k as keyof PuRatings] * PU_SENS[k as keyof PuRatings] * (k === 'driveability' || k === 'weight' ? 1 : w);
  return v;
}
