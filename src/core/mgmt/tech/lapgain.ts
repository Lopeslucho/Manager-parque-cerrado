/**
 * Sensibilidad del tiempo de vuelta a cada área (s/vuelta por punto) en un circuito neutro de ~5,3 km y 85 s, en seco y aire limpio.
 * Es la traducción «honesta» de puntos a tiempo que ve el jugador. `motor-fisica` la tomó como objetivo de calibración de la física;
 * si sus derivadas medidas difieren, se corrige acá.
 */
import type { CarRatings, CircuitId, PuRatings } from '../../types/data';
import type { PartStats } from '../../types/game';
import { circuitTraits } from './circuits';

export const REF_LAP_S = 85;
export const SENS: Record<keyof CarRatings, number> = {
  aeroLow: 0.020, aeroMid: 0.026, aeroHigh: 0.022, dragEff: 0.020, mech: 0.018, brakes: 0.006,
  tyreDeg: 0, tyreWarm: 0.002, cooling: 0.002, following: 0, reliability: 0,
  weightOver: -0.032, // por kg
};
/** Media por vuelta de una tanda larga: suma lo que no se ve en una vuelta sola. */
export const RACE_EXTRA: Partial<Record<keyof CarRatings, number>> = { tyreDeg: 0.006, following: 0.003 };
export const PU_SENS: Record<keyof PuRatings, number> = {
  icePower: 0.020, ersDeploy: 0.014, ersHarvest: 0.010, driveability: 0.004, weight: 0.003, reliability: 0, fuelEff: 0,
};

/** Cuánto pesa un área en un circuito (1 = neutro). */
export function areaWeight(area: keyof CarRatings, circuit?: CircuitId): number {
  if (!circuit) return 1;
  const c = circuitTraits(circuit), df = (c.downforce - 50) / 50, pw = (c.powerSens - 50) / 50;
  switch (area) {
    case 'aeroLow': return Math.max(0.35, 1 + 0.35 * df - 0.2 * pw);
    case 'aeroMid': return Math.max(0.4, 1 + 0.3 * df - 0.1 * pw);
    case 'aeroHigh': return Math.max(0.3, 1 + 0.15 * df - 0.05 * pw);
    case 'dragEff': return Math.max(0.35, 1 + 0.5 * pw - 0.3 * df);
    case 'mech': return Math.max(0.5, 1 + 0.25 * df - 0.25 * pw);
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
  const w = circuit ? Math.max(0.4, 1 + 0.4 * (circuitTraits(circuit).powerSens - 50) / 50) : 1;
  let v = 0;
  for (const k in PU_SENS) v += p[k as keyof PuRatings] * PU_SENS[k as keyof PuRatings];
  return v * w;
}
