/** Tablas de piezas: qué aporta cada una, cuánto cuesta desarrollarla, probarla y fabricarla. */
import type { CarRatings } from '../../types/data';
import type { DevProject, PartStats, PartType, ProjectFocus } from '../../types/game';

export type Area = keyof CarRatings;
export type Ambition = DevProject['ambition'];
export const PART_TYPES: readonly PartType[] = ['frontWing', 'rearWing', 'floor', 'sidepods', 'suspension', 'brakes', 'gearbox', 'chassis'];
export const AREAS: readonly Area[] = ['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'mech', 'brakes', 'tyreDeg', 'tyreWarm', 'cooling', 'following', 'reliability', 'weightOver'];
/** Las que definen el ritmo, para rankings por área. */
export const PACE_AREAS: readonly Area[] = ['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'mech', 'brakes', 'tyreDeg', 'tyreWarm', 'cooling', 'following', 'reliability'];

/** Reparto del aporte de cada pieza por área: cada columna (área) suma 1 entre las ocho piezas. */
export const SHARE: Record<PartType, Partial<Record<Area, number>>> = {
  frontWing: { aeroLow: 0.20, aeroMid: 0.18, aeroHigh: 0.16, dragEff: 0.18, brakes: 0.05, tyreDeg: 0.08, tyreWarm: 0.10, cooling: 0.03, following: 0.35, reliability: 0.05, weightOver: 0.06 },
  rearWing: { aeroLow: 0.14, aeroMid: 0.14, aeroHigh: 0.14, dragEff: 0.30, tyreDeg: 0.08, following: 0.15, reliability: 0.06, weightOver: 0.06 },
  floor: { aeroLow: 0.38, aeroMid: 0.42, aeroHigh: 0.46, dragEff: 0.14, mech: 0.05, tyreDeg: 0.20, tyreWarm: 0.10, cooling: 0.05, following: 0.35, reliability: 0.07, weightOver: 0.16 },
  sidepods: { aeroLow: 0.10, aeroMid: 0.10, aeroHigh: 0.10, dragEff: 0.16, tyreDeg: 0.05, cooling: 0.62, following: 0.10, reliability: 0.12, weightOver: 0.10 },
  suspension: { aeroLow: 0.06, aeroMid: 0.05, aeroHigh: 0.04, dragEff: 0.05, mech: 0.55, brakes: 0.10, tyreDeg: 0.35, tyreWarm: 0.40, reliability: 0.15, weightOver: 0.12 },
  brakes: { aeroLow: 0.03, aeroMid: 0.02, aeroHigh: 0.01, dragEff: 0.03, mech: 0.05, brakes: 0.75, tyreDeg: 0.12, tyreWarm: 0.25, cooling: 0.08, reliability: 0.15, weightOver: 0.05 },
  gearbox: { aeroLow: 0.01, aeroMid: 0.01, aeroHigh: 0.01, dragEff: 0.02, mech: 0.15, brakes: 0.05, reliability: 0.25, weightOver: 0.12 },
  chassis: { aeroLow: 0.08, aeroMid: 0.08, aeroHigh: 0.08, dragEff: 0.12, mech: 0.20, brakes: 0.05, tyreDeg: 0.12, tyreWarm: 0.15, cooling: 0.22, following: 0.05, reliability: 0.15, weightOver: 0.33 },
};

export interface PartSpec {
  /** masa real de la pieza, kg */ weightKg: number;
  unitCostM: number; buildDays: number;
  /** km hasta quedar para descarte */ lifeKm: number;
  /** desarrollo sin sueldos (maquetas, matrices, ensayos), M USD */ devM: Record<Ambition, number>;
  /** corridas de túnel necesarias (CFD = ×6,25) */ runs: Record<Ambition, number>;
  /** semanas-ingeniero */ work: Record<Ambition, number>;
  /** equipo de trabajo óptimo; más gente rinde cada vez menos */ optEng: Record<Ambition, number>;
  /** repuestos objetivo además de los dos autos */ spares: number;
  /** exige ensayo de homologación (choque) si es mayor o de concepto */ crashTest: boolean;
  /** qué tan aerodinámica es: escala el riesgo de correlación */ aero: number;
}
const amb = (minor: number, major: number, concept: number): Record<Ambition, number> => ({ minor, major, concept });
export const PARTS: Record<PartType, PartSpec> = {
  frontWing: { weightKg: 10, unitCostM: 0.20, buildDays: 14, lifeKm: 5000, devM: amb(0.45, 1.5, 3.6), runs: amb(22, 60, 130), work: amb(90, 300, 650), optEng: amb(18, 42, 60), spares: 2, crashTest: true, aero: 1 },
  rearWing: { weightKg: 9, unitCostM: 0.14, buildDays: 13, lifeKm: 5500, devM: amb(0.35, 1.1, 2.8), runs: amb(18, 45, 100), work: amb(75, 240, 520), optEng: amb(16, 38, 54), spares: 1, crashTest: false, aero: 1 },
  floor: { weightKg: 38, unitCostM: 0.32, buildDays: 18, lifeKm: 4200, devM: amb(0.6, 2.1, 5), runs: amb(34, 95, 210), work: amb(120, 400, 900), optEng: amb(22, 52, 75), spares: 1, crashTest: false, aero: 1 },
  sidepods: { weightKg: 22, unitCostM: 0.24, buildDays: 16, lifeKm: 7000, devM: amb(0.45, 1.5, 4), runs: amb(22, 60, 140), work: amb(95, 300, 700), optEng: amb(18, 42, 62), spares: 1, crashTest: false, aero: 0.9 },
  suspension: { weightKg: 44, unitCostM: 0.22, buildDays: 18, lifeKm: 5000, devM: amb(0.4, 1.4, 3.2), runs: amb(8, 20, 45), work: amb(80, 280, 600), optEng: amb(16, 40, 56), spares: 1, crashTest: false, aero: 0.55 },
  brakes: { weightKg: 26, unitCostM: 0.09, buildDays: 10, lifeKm: 2600, devM: amb(0.2, 0.6, 1.4), runs: amb(5, 12, 25), work: amb(45, 140, 300), optEng: amb(10, 24, 36), spares: 2, crashTest: false, aero: 0.4 },
  gearbox: { weightKg: 42, unitCostM: 0.42, buildDays: 24, lifeKm: 8000, devM: amb(0.5, 1.8, 4), runs: amb(0, 0, 0), work: amb(70, 260, 600), optEng: amb(14, 38, 56), spares: 1, crashTest: false, aero: 0.25 },
  chassis: { weightKg: 78, unitCostM: 1.0, buildDays: 34, lifeKm: 20000, devM: amb(0.8, 3, 7), runs: amb(6, 15, 60), work: amb(110, 380, 1000), optEng: amb(20, 50, 80), spares: 1, crashTest: true, aero: 0.45 },
};
/** Suba de costos del oficio: las tablas están en dólares de 2026 y el tope de gastos también se ajusta por año. */
export const priceIndex = (year: number): number => 1.03 ** Math.max(0, year - 2026);
export const CFD_PER_RUN = 6.25; // 2000 cálculos / 320 corridas
/** Puntos de ganancia bruta, a repartir según SHARE. */
export const GAIN: Record<Ambition, number> = { minor: 1.75, major: 5.0, concept: 7.5 };
/** Cuánto sube el techo del auto un cambio de concepto, por unidad de SHARE. */
export const CONCEPT_CEILING = 5;

const f = (aero: number, drag: number, mech: number, tyres: number, following: number, reliability: number, cooling: number, brakes: number, weightKg: number) =>
  ({ aeroLow: aero, aeroMid: aero, aeroHigh: aero, dragEff: drag, mech, brakes, tyreDeg: tyres, tyreWarm: tyres, cooling, following, reliability, weightOver: weightKg });
/** Multiplicador por área según el enfoque. En weightOver: kg × ambición (negativo = más liviano). */
export const FOCUS: Record<ProjectFocus, Record<Area, number>> = {
  peak: f(1.18, 1.15, 1.1, 0.35, 0.3, -0.5, 0.4, 1, 0.2),
  balanced: f(1, 1, 1, 0.8, 0.8, 0.35, 0.8, 1, 0),
  reliability: f(0.2, 0.15, 0.2, 0.3, 0.2, 4.2, 2.2, 0.6, 0.1),
  weight: f(0.3, 0.3, 0.4, 0.3, 0.2, -0.2, 0.3, 0.4, -1),
  following: f(0.72, 0.7, 0.6, 0.7, 2.8, 0.2, 0.6, 0.6, 0),
  tyres: f(0.6, 0.5, 0.8, 2.6, 0.6, 0.3, 0.8, 0.9, 0),
};
/** kg que puede bajar un proyecto con foco en peso, por unidad de SHARE.weightOver. */
export const WEIGHT_CUT: Record<Ambition, number> = { minor: 5, major: 14, concept: 20 };

/** Transformación de un alerón de circuito respecto del normal, a nivel de auto. */
export const TRACK_KIT: Record<'low' | 'high', Partial<Record<PartType, PartStats>>> = {
  low: { rearWing: { aeroLow: -2.2, aeroMid: -2.6, aeroHigh: -2.4, dragEff: 6 }, frontWing: { aeroLow: -0.9, aeroMid: -1.0, aeroHigh: -0.9, dragEff: 2.2 }, floor: { aeroLow: -0.8, aeroMid: -0.9, aeroHigh: -0.8, dragEff: 2 } },
  high: { rearWing: { aeroLow: 1.8, aeroMid: 2, aeroHigh: 1.4, dragEff: -6.5 }, frontWing: { aeroLow: 0.9, aeroMid: 0.9, aeroHigh: 0.5, dragEff: -2.6 }, floor: { aeroLow: 0.8, aeroMid: 0.7, aeroHigh: 0.3, dragEff: -2 } },
};
export const canBeTrackPart = (t: PartType): boolean => t === 'rearWing' || t === 'frontWing' || t === 'floor';

/** Etapas y fracción del trabajo. La fabricación va aparte, en días. */
export const STAGES = ['concept', 'cfd', 'tunnel', 'design'] as const;
export const STAGE_FRAC: Record<(typeof STAGES)[number], number> = { concept: 0.10, cfd: 0.28, tunnel: 0.30, design: 0.32 };

// ───────────── Álgebra de PartStats ─────────────
export const addStats = (a: PartStats, b: PartStats, k = 1): PartStats => { const o: PartStats = { ...a }; for (const x in b) o[x as Area] = (o[x as Area] ?? 0) + b[x as Area]! * k; return o; };
export const scaleStats = (a: PartStats, k: number): PartStats => { const o: PartStats = {}; for (const x in a) o[x as Area] = a[x as Area]! * k; return o; };
export const roundStats = (a: PartStats, d = 3): PartStats => { const o: PartStats = {}, m = 10 ** d; for (const x in a) o[x as Area] = Math.round(a[x as Area]! * m) / m + 0; return o; };
