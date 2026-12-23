/** Circuito y geometría sintéticos para probar los módulos sin depender de los datos reales. */
import type { RawCircuit } from '../../src/core/types/data';
import type { TrackGeom } from '../../src/core/types/session';

export const circuit = (over: Partial<RawCircuit> = {}): RawCircuit => ({
  id: 'prueba', name: 'Prueba', shortName: 'Prueba', city: 'X', country: 'X', nat: 'AR', lat: 50.4, lon: 5.97, altitude: 400, tz: 'Europe/Brussels',
  lengthM: 5400, laps: 57, corners: 16, clockwise: true, street: false, night: 'day', firstGp: 1950, refPole: 85, refPoleSource: 'prueba',
  pitLossGreen: 22, pitSpeedLimit: 80, scProb: 0.55, vscProb: 0.4, redFlagProb: 0.12, overtaking: 55, tyreWear: 50, tyreThermal: 50, brakeWear: 50, powerSens: 50, downforce: 50, gripEvolution: 50,
  typicalStops: 1.6, overtakeSpots: [], cornerNames: {}, climate: [{ month: 7, airMin: 13, airMax: 24, trackMax: 42, rainProb: 0.35, humidity: 65, wind: 12 }], history: '', ...over,
});

/** óvalo deformado con `n` curvas */
export function geom(c: RawCircuit = circuit()): TrackGeom {
  const ds = 5, n = Math.round(c.lengthM / ds), L = n * ds, R = L / (2 * Math.PI), z = (v: number): number[] => new Array<number>(n).fill(v);
  const x: number[] = [], zz: number[] = [];
  for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n; x.push(R * Math.cos(a) * 1.3); zz.push(R * Math.sin(a) * 0.7); }
  const corners = Array.from({ length: c.corners }, (_, i) => { const s = ((i + 0.6) * L) / c.corners; return { n: i + 1, s, s0: s - 60, s1: s + 60, dir: (i % 3 ? 'R' : 'L') as 'L' | 'R', radius: 30 + ((i * 47) % 160) }; });
  return {
    id: c.id, version: 1, lengthM: L, ds, n, closed: true, x, y: z(0), z: zz, wl: z(6), wr: z(6), bank: z(0), k: z(0), rl: z(0), rk: z(0), sectors: [L * 0.31, L * 0.68], speedTrap: L * 0.95, corners,
    straightZones: [{ s0: L * 0.9, s1: L * 0.99 }], overtakeDetect: L * 0.85, overtakeActivate: L * 0.9, grid: { poleSide: 'L', slot0: 8, spacing: 8 },
    pit: { side: 'R', entryS: L - 350, exitS: 300, x: [], y: [], z: [], lengthM: 650, limitS0: 100, limitS1: 500, boxS: Array.from({ length: 11 }, (_, i) => 150 + i * 28), garageSide: 'R' },
    runoff: { l: [], r: [] }, kerbs: [], start: { heading: 0 }, bbox: [], minY: 0, maxY: 0,
  };
}
