/**
 * De valoraciones (0-100) a parámetros físicos de un punto-masa con carga aerodinámica.
 * Órdenes de magnitud verificados contra telemetría 2026 (OpenF1): ~2,5 g a 100 km/h, ~4,1 g a 235 km/h, ~4,8 g a 270 km/h;
 * aceleración a fondo sin eléctrico ≈ 0,12 g a 300 km/h y con eléctrico ≈ 0,5 g.
 */
import type { CarRatings, PuRatings, RawCircuit } from '../types/data';
import type { SessionRules } from '../types/session';
import type { SetupEffect } from './internal';

export const G = 9.80665;
/** auto de referencia de la calibración: mejor auto de 2026 a mitad de año */
export const REF_CAR: CarRatings = { aeroLow: 76, aeroMid: 76, aeroHigh: 76, dragEff: 76, mech: 76, brakes: 76, tyreDeg: 75, tyreWarm: 72, cooling: 74, following: 70, reliability: 82, weightOver: 2 };
export const REF_PU: PuRatings = { icePower: 80, ersDeploy: 80, ersHarvest: 80, reliability: 82, driveability: 80, fuelEff: 80, weight: 80 };

/** pendientes ratings → física (por punto respecto de 75). Ajustadas con tools/balance/engine-report.ts */
export const MAP = {
  aeroLow: 0.0042, aeroMid: 0.0050, aeroHigh: 0.0085, // ClA relativo por punto en su franja de velocidad
  drag: 0.0030,       // CxA relativo por punto
  mech: 0.00050,      // coeficiente de goma por punto en curva lenta (se desvanece con la velocidad)
  tracMech: 0.0010, brake: 0.0023,
  ice: 0.0024, deploy: 0.0042, harvest: 0.0046, driveTrac: 0.0006, puWeight: 0.12,
};

/** constantes base ajustadas contra trazas de velocidad de vueltas de pole 2026 (ver engine-report) */
export const BASE = { mu: 2.06, muSens: 0.055, cla0: 3.4, claPack: 0.85, cdaZ: 1.16, cdaZPack: 0.26, cdaX: 0.826, cdaXPack: 0.10, pEff: 0.90, kDep: 1.0, trac: 0.43, brk: 0.69, hEff: 0.93, kEff: 0.955 };

export interface CarPhys {
  m0: number;                               // kg sin combustible
  mu: number;                               // coeficiente de goma base (C3 en ventana) antes de agarre g
  muLow: number;                            // extra mecánico en curva lenta (multiplicador a v→0)
  claL: number; claM: number; claH: number; // ClA por franja (m²)
  cdaZ: number; cdaX: number;               // con carga / modo recta
  pIce: number;                             // W a la rueda
  kMax: number;                             // W máximos del MGU-K desplegando (a la rueda)
  kEff: number;                             // rendimiento de despliegue (energía de batería por energía a la rueda)
  hEff: number;                             // rendimiento de recuperación
  taperA: number;                           // km/h donde empieza a caer
  trac: number; brk: number;
  rho: number;
}

export const V_LOW = 33; export const V_MID = 52; export const V_HIGH = 70;
export function claAt(p: CarPhys, v: number): number {
  if (v <= V_LOW) return p.claL;
  if (v < V_MID) return p.claL + ((p.claM - p.claL) * (v - V_LOW)) / (V_MID - V_LOW);
  if (v < V_HIGH) return p.claM + ((p.claH - p.claM) * (v - V_MID)) / (V_HIGH - V_MID);
  return p.claH;
}
/** coeficiente efectivo con sensibilidad a la carga y aporte mecánico que se diluye con la velocidad */
export const muAt = (p: CarPhys, v: number, fzRel: number): number => p.mu * (1 - BASE.muSens * (fzRel - 1)) * (v < 60 ? 1 + (p.muLow - 1) * (1 - v / 60) : 1);

/** límite de velocidad del despliegue eléctrico (W): 350 kW hasta 290 km/h, recta de 5 kW por km/h y corte final; con modo adelantamiento la caída empieza en 337 */
export function kLimit(kmax: number, taperKmh: number, v: number, overtake: boolean): number {
  const kmh = v * 3.6;
  if (overtake) return kmh <= taperKmh + 47 ? kmax : Math.max(0, kmax - (kmh - taperKmh - 47) * 20000);
  if (kmh <= taperKmh) return kmax;
  const a = kmax - (kmh - taperKmh) * 5000;
  return kmh > taperKmh + 50 ? Math.max(0, Math.min(a, 100000 - (kmh - taperKmh - 50) * 20000)) : Math.max(0, a);
}

export function airDensity(altitude: number, airC: number): number {
  return 1.225 * Math.exp(-altitude / 8450) * (288.15 / (273.15 + airC));
}

/** paquete aerodinámico que lleva todo el mundo al circuito: 0 Monza … 1 Mónaco */
export const packLevel = (c: Pick<RawCircuit, 'downforce'>): number => Math.max(0, Math.min(1, c.downforce / 100));

export interface PhysMods { setup: SetupEffect; engineMode: number; puWear: number; engineDmg: number }

export function carPhys(car: CarRatings, pu: PuRatings, circuit: Pick<RawCircuit, 'downforce' | 'altitude'>, rules: SessionRules, airC: number, fx: SetupEffect, engineMode = 0, puWear = 0): CarPhys {
  const pack = packLevel(circuit);
  const cla0 = BASE.cla0 + BASE.claPack * pack; const cda0 = BASE.cdaZ + BASE.cdaZPack * pack; // con carga
  const cdaX0 = BASE.cdaX + BASE.cdaXPack * pack;
  const r = (v: number, k: number): number => 1 + (v - 75) * k;
  const alt = Math.exp(-circuit.altitude / 8450);
  const dragMul = r(car.dragEff, -MAP.drag) * fx.drag * (0.985 + 0.015 * fx.coolingMult);
  const power = (rules.iceKW * 1000) * BASE.pEff * r(pu.icePower, MAP.ice) * (0.82 + 0.18 * alt) * (1 - 0.022 * puWear) * (1 + 0.012 * engineMode);
  const mech = r(car.mech, MAP.mech * 2.2);
  return {
    m0: rules.minMassKg + Math.max(0, car.weightOver) + Math.max(0, (75 - pu.weight) * MAP.puWeight),
    mu: BASE.mu, muLow: mech * fx.low,
    claL: cla0 * r(car.aeroLow, MAP.aeroLow) * fx.low, claM: cla0 * r(car.aeroMid, MAP.aeroMid) * fx.mid, claH: cla0 * r(car.aeroHigh, MAP.aeroHigh) * fx.high,
    cdaZ: cda0 * dragMul, cdaX: cdaX0 * dragMul,
    pIce: power, kMax: rules.mgukMaxKW * 1000 * BASE.kDep * r(pu.ersDeploy, MAP.deploy * 0.4), kEff: BASE.kEff * r(pu.ersDeploy, MAP.deploy), hEff: BASE.hEff * r(pu.ersHarvest, MAP.harvest),
    taperA: rules.deployTaperStartKmh,
    trac: BASE.trac * r(car.mech, MAP.tracMech) * r(pu.driveability, MAP.driveTrac) * fx.traction,
    brk: BASE.brk * r(car.brakes, MAP.brake) * fx.braking,
    rho: airDensity(circuit.altitude, airC),
  };
}
