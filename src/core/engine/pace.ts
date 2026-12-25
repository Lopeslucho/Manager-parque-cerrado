/** Estimaciones por vuelta, puras y baratas, coherentes con la física. Las usan la estrategia y la interfaz. */
import type { Compound, TyreSet } from '../types/data';
import type { PaceMode, SessionConfig, SessionEntry, TrackGeom } from '../types/session';
import { RACE_G, calibrate, quickLap, type CircuitCal } from './laptime';
import { softShift, tyrePace } from './tyres';
import { buildTrack, type TrackTables } from './track';

export interface EngineTables { track: TrackTables; cal: CircuitCal; clean: Map<string, number> }
const cache = new WeakMap<TrackGeom, { key: string; t: EngineTables }>();
/** tablas de pista + calibración; se comparten entre sesiones del mismo circuito */
export function engineTables(cfg: Pick<SessionConfig, 'geom' | 'circuit' | 'rules'>): EngineTables {
  const r = cfg.rules; const key = [cfg.circuit.refPole, cfg.circuit.downforce, cfg.circuit.altitude, r.iceKW, r.mgukMaxKW, r.esUsableMJ, r.harvestPerLapMJ, r.minMassKg, r.deployTaperStartKmh].join('|');
  const c = cache.get(cfg.geom); if (c && c.key === key) return c.t;
  const track = buildTrack(cfg.geom); const cal = calibrate(track, cfg.circuit, cfg.rules); const t = { track, cal, clean: new Map<string, number>() };
  cache.set(cfg.geom, { key, t }); return t;
}

/** s/vuelta, desgaste y consumo relativos al modo 3 */
export const paceModeDelta: Record<PaceMode, { pace: number; wear: number; fuel: number; grip: number }> = {
  1: { pace: 1.25, wear: 0.72, fuel: 0.955, grip: 0.968 }, 2: { pace: 0.55, wear: 0.85, fuel: 0.98, grip: 0.986 }, 3: { pace: 0, wear: 1, fuel: 1, grip: 1 },
  4: { pace: -0.45, wear: 1.2, fuel: 1.015, grip: 1.012 }, 5: { pace: -0.85, wear: 1.45, fuel: 1.03, grip: 1.023 },
};
export const fuelPerLap = (cfg: SessionConfig): number => engineTables(cfg).cal.fuelLap;
export const fuelTimePerKg = (cfg: SessionConfig): number => engineTables(cfg).cal.perKg;

export interface PaceCond { fuelKg: number; kind: TyreSet; compound?: Compound; wear: number; trackTemp: number; wetness: number; dryLine: number; pace?: PaceMode; rubber?: number }
/** ritmo limpio del auto+piloto en C3 nuevo, seco, sin combustible, a ritmo de carrera (cacheado) */
export function baseRaceLap(cfg: SessionConfig, e: SessionEntry): number {
  const T = engineTables(cfg); const k = `${e.driverId}|${Object.values(e.car).join(',')}|${e.pu.id}|${e.pu.icePower},${e.pu.ersDeploy},${e.pu.ersHarvest},${e.pu.mode}`;
  let v = T.clean.get(k);
  if (v === undefined) {
    v = quickLap(T.track, T.cal, e.car, e.pu, cfg.circuit, cfg.rules, undefined, { grip: RACE_G * driverGrip(e, true, 0), fuel: 0, netMJ: 0 }).time;
    T.clean.set(k, v);
  }
  return v;
}
export function cleanLap(cfg: SessionConfig, e: SessionEntry, c: PaceCond): number {
  const T = engineTables(cfg);
  return baseRaceLap(cfg, e) + (c.kind === 'I' || c.kind === 'W' ? 0 : softShift(cfg.compounds[2]) * cfg.circuit.refPole) + c.fuelKg * T.cal.perKg + (paceModeDelta[c.pace ?? 3].pace * cfg.circuit.refPole) / 85 + rubberLoss(c.rubber ?? 0.6) * cfg.circuit.refPole
    + tyrePace({ kind: c.kind, compound: c.compound, wear: c.wear, trackTemp: c.trackTemp, wetness: c.wetness, dryLine: c.dryLine, entry: e, circuit: cfg.circuit });
}
/** pista verde: ~1,5 % más lenta que con toda la goma; sigue mejorando hasta el final (en 2026 la clasificación gana ~0,4 % de pista de Q1 a Q3) */
export const rubberLoss = (r: number): number => (1 - r) * (0.0125 + 0.004 * (1 - r));

/** agarre que saca el piloto: 1 = piloto de referencia (95) */
export function driverGrip(e: SessionEntry, race: boolean, water: number): number {
  const a = e.attrs; const dry = race ? 0.35 * a.pace + 0.65 * a.racePace : a.pace;
  const w = Math.min(1, water * 4); const x = dry * (1 - 0.6 * w) + a.wet * 0.6 * w;
  const know = (1 - e.trackKnowledge) * (100 - a.adaptability) * 0.00006;
  return 1 + (x - 95) * (0.00072 + 0.0009 * w) - know + (e.confidence - 50) * 0.00003;
}

/** tiempo perdido por una parada (incluye ~2,3 s detenido) */
export function pitLoss(cfg: SessionConfig, flag: 'green' | 'vsc' | 'sc'): number {
  const g = cfg.circuit.pitLossGreen || 21.5; return flag === 'green' ? g : flag === 'vsc' ? g * 0.62 : g * 0.50;
}
