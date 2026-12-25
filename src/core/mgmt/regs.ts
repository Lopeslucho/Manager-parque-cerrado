/** Reglamento: por año, evolución posterior a los datos conocidos, reglas de sesión y cupos de unidad de potencia. */
import type { CarRatings, GameState, PuElementState, RawCircuit, Regulations, SessionKey, SessionRules, TeamId } from '../types';
import { REGS } from '../data';
import { hashSeed, Rng } from '../util/rng';
import { round } from '../util/math';
import { applyPassedProposals } from './bridge';
import { PU_TYPES } from './defaults';

const LAST_DATA = Math.max(...Object.keys(REGS.seasons).map(Number));
const LAST_RULES = Math.max(...Object.keys(REGS.sessionRules).map(Number));
/** Años con reglamento técnico nuevo de fondo: la parrilla se reacomoda. Los datos traen el de 2030 (V8); después, cada 5. */
export const isBigReset = (year: number): boolean => year >= 2030 && (year - 2030) % 5 === 0;

/** Reglamento de un año. Con datos reales mientras los hay; después evoluciona a partir del anterior. */
export function buildRegs(s: GameState, year: number, prev?: Regulations): Regulations {
  const data = REGS.seasons[String(year)], g = new Rng(hashSeed(s.seed, 'regs', year));
  const r: Regulations = structuredClone(data ?? prev ?? REGS.seasons[String(LAST_DATA)]!);
  r.year = year; r.reset = { ...(data?.reset ?? {}) }; r.extra = { ...r.extra };
  if (!data) {
    r.costCapM = round(r.costCapM * (1 + g.range(0.018, 0.034)), 1);
    r.extra = { ...(prev?.extra ?? r.extra) };
    for (const k of ['calendarAdd', 'calendarDrop', 'resetTitle']) delete r.extra[k];
  }
  // Lo que se votó se conserva aunque el año siguiente tenga ficha propia de datos
  if (data && prev) for (const [k, v] of Object.entries(prev.extra)) if (!(k in r.extra) && !['calendarAdd', 'calendarDrop', 'resetTitle'].includes(k)) r.extra[k] = v;
  if (Object.keys(r.reset).length === 0 && year > 2026) {
    if (isBigReset(year)) {
      for (const a of ['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'following'] as (keyof CarRatings)[]) r.reset[a] = round(g.range(0.66, 0.76), 2); // como el cambio de 2030, que sale de datos
      for (const a of ['mech', 'brakes', 'tyreDeg', 'tyreWarm', 'cooling'] as (keyof CarRatings)[]) r.reset[a] = round(g.range(0.78, 0.87), 2);
      r.reset.reliability = 0.85; r.extra.resetTitle = 'Reglamento técnico nuevo: chasis y unidad de potencia';
    } else if (g.chance(0.45)) {
      // retoques anuales de la FIA: un área pierde parte de lo aprendido
      const a = g.pick<keyof CarRatings>(['aeroHigh', 'aeroMid', 'aeroLow', 'dragEff', 'following', 'brakes', 'cooling']);
      r.reset[a] = round(g.range(0.86, 0.95), 2);
    }
  }
  applyPassedProposals(s, r);
  return r;
}

const segs = (n: number, k: 'Q' | 'SQ', base: { durationS: number }[]): { name: string; durationS: number; advance: number }[] => {
  // con 22 autos quedan afuera 6 y 6; con 24, 7 y 7; con 20, 5 y 5 (B2.4.3)
  const out = Math.max(0, Math.ceil((n - 10) / 2)), a1 = n - out;
  return [{ name: `${k}1`, durationS: base[0]?.durationS ?? 1080, advance: a1 }, { name: `${k}2`, durationS: base[1]?.durationS ?? 900, advance: 10 }, { name: `${k}3`, durationS: base[2]?.durationS ?? 720, advance: 0 }];
};
/** Reglas deportivas y técnicas que usa el motor de sesión, ya con lo votado y con la cantidad real de autos. */
export function sessionRules(s: GameState, kind: SessionKey, c: RawCircuit, nCars: number): SessionRules {
  const y = String(Math.min(s.year, LAST_RULES)), b = structuredClone(REGS.sessionRules[y] ?? REGS.sessionRules[String(LAST_RULES)]!), x = s.regs.extra, monaco = c.id === 'monaco';
  const minStops = Number(x.minStops ?? b.minStops ?? 0), monacoStops = Number(x.monacoMinStops ?? 2);
  return {
    ...b, points: [...s.regs.points], sprintPoints: [...s.regs.sprintPoints], minMassKg: s.regs.minMassKg, mgukMaxKW: s.regs.mgukKW, iceKW: s.regs.iceKW,
    harvestPerLapMJ: s.regs.harvestMJ,
    qualiSegments: segs(nCars, 'Q', b.qualiSegments),
    sprintQualiSegments: segs(nCars, 'SQ', b.sprintQualiSegments).map((q, i) => ({ ...q, durationS: b.sprintQualiSegments[i]?.durationS ?? [720, 600, 480][i]!, compound: i < 2 ? 'M' as const : 'S' as const })),
    mandatoryCompounds: kind === 'RACE' ? b.mandatoryCompounds || 2 : 1,
    minStops: kind === 'RACE' ? (monaco ? Math.max(minStops, monacoStops) : minStops) : 0,
    pitSpeedKmh: c.pitSpeedLimit, maxRaceS: kind === 'SPRINT' ? 3600 : b.maxRaceS,
    extra: { ...b.extra, ...x },
  };
}

/** Vueltas de carrera: menor cantidad que supera la distancia reglamentaria (305 km en 2026, 290 desde 2027, 260 en Mónaco). */
export function raceLaps(regs: Regulations, c: RawCircuit): number {
  const km = Number(regs.extra.raceKm ?? 305); if (c.id === 'monaco' || km === 305) return c.laps; return Math.floor((km * 1000) / c.lengthM) + 1;
}
export const sprintLaps = (c: RawCircuit): number => Math.floor(100_000 / c.lengthM) + 1;
/** Novatos en FP1: el dato es por equipo (dos por auto). */
export const rookiePerCar = (regs: Regulations): number => Math.ceil(regs.mandatoryRookieFP1 / 2);

/** Cupo de elementos por piloto (B8.2.2 y B8.2.3): 3-3-3-2-2-2, uno más en 2026 y para un motorista en su primer año. */
export function puAllocation(regs: Regulations): Partial<Record<PuElementState['type'], number>> {
  const x = regs.extra, plus = (x.puExtraElement === true || regs.year === 2026 ? 1 : 0) + Number(x.puExtraElements ?? 0);
  const base: Record<PuElementState['type'], number> = { ICE: 3, TC: 3, EXH: 3, ES: 2, CE: 2, MGUK: 2 };
  return Object.fromEntries(PU_TYPES.map(t => [t, base[t] + plus]));
}
export function puLimit(s: GameState, team: TeamId, type: PuElementState['type']): number {
  const m = s.puMakers[s.teams[team]!.pu.pu], rookie = m && m.entryYear === s.year && s.year > 2026 ? 1 : 0;
  return (s.season.puAllocation[type] ?? 3) + rookie;
}

/** Puntos según distancia cubierta por el líder (A2.2.1). Devuelve la tabla que corresponde. */
export function racePoints(regs: Regulations, share: number, laps: number): number[] {
  if (laps < 2) return [];
  if (share >= 0.75) return regs.points;
  if (share >= 0.5) return [19, 14, 12, 10, 8, 6, 4, 3, 2, 1];
  if (share >= 0.25) return [13, 10, 8, 6, 5, 4, 3, 2, 1];
  return [6, 4, 3, 2, 1];
}
export const sprintPoints = (regs: Regulations, share: number): number[] => (share >= 0.5 ? regs.sprintPoints : []);
/** ATR: % de túnel y CFD por posición (1..n); con más equipos que filas, repite la última. */
export const atrPct = (regs: Regulations, pos: number): number => regs.atrTable[Math.min(pos, regs.atrTable.length) - 1] ?? 100;
