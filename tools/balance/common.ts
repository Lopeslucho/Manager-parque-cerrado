/** Utilidades de calibración: arma SessionConfig de prueba con datos reales si están y con valores razonables si faltan. */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { CarRatings, Compound, DriverAttrs, PuRatings, RawCircuit, SessionKey, TyreSet } from '../../src/core/types/data';
import type { SessionConfig, SessionEntry, SessionRules, TrackGeom, TyreSetState } from '../../src/core/types/session';
import { NEUTRAL_SETUP } from '../../src/core/engine/internal';
import { Rng } from '../../src/core/util/rng';

const root = fileURLToPath(new URL('../../', import.meta.url));
const json = <T>(f: string): T | null => (existsSync(root + f) ? (JSON.parse(readFileSync(root + f, 'utf8')) as T) : null);
/** carpeta alternativa con pistas de desarrollo (derivadas de telemetría), sólo para calibrar */
const DEV = process.env.PC_DEVTRACKS;

export const RULES26: SessionRules = {
  points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sprintPoints: [8, 7, 6, 5, 4, 3, 2, 1],
  qualiSegments: [{ name: 'Q1', durationS: 1080, advance: 16 }, { name: 'Q2', durationS: 900, advance: 10 }, { name: 'Q3', durationS: 720, advance: 0 }],
  sprintQualiSegments: [{ name: 'SQ1', durationS: 720, advance: 16, compound: 'M' }, { name: 'SQ2', durationS: 600, advance: 10, compound: 'M' }, { name: 'SQ3', durationS: 480, advance: 0, compound: 'S' }],
  mandatoryCompounds: 2, minStops: 1, minMassKg: 768, fuelMaxKg: 80, mgukMaxKW: 350, iceKW: 400, esUsableMJ: 4, harvestPerLapMJ: 8.5, deployTaperStartKmh: 290,
  overtakeExtraMJ: 0.5, overtakeGapS: 1, pitSpeedKmh: 80, formationLaps: 1, maxRaceS: 7200,
};

interface CalibRace { circuit: string; laps: number; lengthKm: number; pole: number; quali: string }
export const calib = json<{ races: CalibRace[]; summary: Record<string, unknown> }>('src/core/data/json/calib2026.json')!;
const circuitsJson = json<RawCircuit[]>('src/core/data/json/circuits.json');
const DF: Record<string, number> = { monza: 5, 'las-vegas': 12, spa: 25, baku: 22, montreal: 30, jeddah: 25, 'red-bull-ring': 45, silverstone: 50, 'albert-park': 50, miami: 45, shanghai: 60, interlagos: 60, cota: 65, sepang: 60, madring: 65, lusail: 65, suzuka: 65, bahrain: 50, 'yas-marina': 60, barcelona: 70, mexico: 90, zandvoort: 80, hungaroring: 90, singapore: 90, monaco: 100 };
const ALT: Record<string, number> = { mexico: 2240, interlagos: 765, 'red-bull-ring': 680, spa: 400, madring: 660, 'las-vegas': 610, hungaroring: 240, cota: 160 };

export function circuit(id: string): RawCircuit {
  const real = circuitsJson?.find((c) => c.id === id); if (real) return real;
  const r = calib.races.find((x) => x.circuit === id);
  return {
    id, name: id, shortName: id, city: '', country: '', nat: '', lat: 0, lon: 0, altitude: ALT[id] ?? 20, tz: 'UTC', lengthM: (r?.lengthKm ?? 5) * 1000, laps: r?.laps ?? 57, corners: 15, clockwise: true,
    street: ['monaco', 'baku', 'singapore', 'las-vegas', 'jeddah'].includes(id), night: 'day', firstGp: 1950, refPole: id === 'interlagos' ? 70.6 : r?.pole ?? 85, refPoleSource: 'calib', pitLossGreen: 21, pitSpeedLimit: id === 'monaco' ? 60 : 80,
    scProb: 0.45, vscProb: 0.4, redFlagProb: 0.1, overtaking: id === 'monaco' ? 3 : id === 'monza' ? 60 : 45, tyreWear: 50, tyreThermal: 50, brakeWear: 50, powerSens: 50, downforce: DF[id] ?? 55, gripEvolution: 50, typicalStops: 1.5,
    overtakeSpots: [], cornerNames: {}, climate: [{ month: 6, airMin: 18, airMax: 27, trackMax: 42, rainProb: 0.15, humidity: 55, wind: 10 }], history: '',
  };
}
export function geom(id: string): TrackGeom | null {
  for (const f of [`public/tracks/${id}/track.json`]) { const g = json<TrackGeom>(f); if (g) return g; }
  if (DEV && existsSync(`${DEV}/${id}.json`)) return JSON.parse(readFileSync(`${DEV}/${id}.json`, 'utf8')) as TrackGeom;
  return null;
}
export const telemetry = (id: string): { ds: number; v: number[]; T: number; vmax: number } | null => (DEV && existsSync(`${DEV}/${id}.tel.json`) ? JSON.parse(readFileSync(`${DEV}/${id}.tel.json`, 'utf8')) : null);
export const circuitIds = (): string[] => calib.races.map((r) => r.circuit).filter((c) => geom(c));
export const NEUTRAL = NEUTRAL_SETUP;
export type { CarRatings, Compound, DriverAttrs, PuRatings, SessionKey, TyreSet, SessionConfig, SessionEntry, TyreSetState };
export { Rng };
