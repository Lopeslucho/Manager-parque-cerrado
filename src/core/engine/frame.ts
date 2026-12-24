/** Cuadro para interfaz, 3D y audio. Un solo objeto reutilizado: no se crea memoria por llamada. */
import type { CarFrame, SectorColor, SessionFrame } from '../types/session';
import { Z, type Car } from './car';
import { surfaceAt } from './incidents';
import type { Sim } from './sim';

function blankCar(idx: number): CarFrame {
  return {
    idx, status: 'garage', s: 0, lap: 0, dist: 0, d: 0, pitS: -1, v: 0, ax: 0, ay: 0, yaw: 0, gear: 1, rpm: 0, throttle: 0, brake: 0, steer: 0, straightMode: false, overtakeMode: false, soc: 1, ersKW: 0, fuelKg: 0, fuelDelta: 0,
    pos: idx + 1, gapLeader: 0, gapAhead: 0, lapsDown: 0, lastLap: 0, bestLap: 0, curLapTime: 0, sectors: [0, 0, 0], bestSectors: [0, 0, 0], sectorColors: ['none', 'none', 'none'],
    tyre: { set: '', kind: 'M', age: 0, wear: 0, surf: [0, 0, 0, 0], core: [0, 0, 0, 0], graining: 0, blister: 0, flat: 0, puncture: false }, brakeTemp: [0, 0, 0, 0], engineTemp: 0, damage: { frontWing: 0, floor: 0, suspension: 0, engine: 0, gearbox: 0 },
    paceMode: 3, ersMode: 'balanced', fight: 'normal', liftCoast: 0, stops: 0, pitPlanned: false, inBattle: false, blueFlag: false, penaltyS: 0, warnings: 0, surface: 'track', estPace: 0,
  };
}
export function makeFrame(S: Sim): SessionFrame {
  return {
    t: 0, kind: S.cfg.kind, phase: 'pre', lights: 0, segment: 0, timeLeft: 0, lap: 0, totalLaps: 0, flag: 'green', sectorFlags: ['green', 'green', 'green'], sc: { active: false, s: 0, v: 0, d: 0, ending: false },
    weather: { ...S.weather.now }, wetness: 0, dryLine: 0, rubber: 0, sectorWet: [0, 0, 0], daylight: 1, cars: S.cars.map((c) => blankCar(c.idx)), order: [], fastest: null,
  };
}
const color = (x: number, mine: number, best: number): SectorColor => (!x ? 'none' : best && x <= best + 1e-6 ? 'purple' : mine && x <= mine + 1e-6 ? 'green' : 'yellow');

export function fillFrame(S: Sim, f: SessionFrame): SessionFrame {
  const C = S.control; const W = S.weather; f.t = S.t; f.phase = S.phase; f.lights = S.lights; f.segment = S.segment; f.timeLeft = S.timeLeft; f.lap = S.isRace ? Math.max(1, S.lap) : 0; f.totalLaps = S.isRace ? S.totalLaps : 0;
  f.flag = S.phase === 'formation' ? 'formation' : S.chequeredAt >= 0 && C.flag !== 'red' ? 'chequered' : C.flag; for (let q = 0; q < 3; q++) f.sectorFlags[q] = C.sectorFlags[q]!;
  f.sc.active = C.sc.active; f.sc.s = C.sc.s; f.sc.v = C.sc.v; f.sc.d = C.sc.d; f.sc.ending = C.sc.ending; Object.assign(f.weather, W.now); f.wetness = W.wetness; const T = S.track; const w3 = f.sectorWet!; w3[0] = W.wetAt(T.sector1 / 2); w3[1] = W.wetAt((T.sector1 + T.sector2) / 2); w3[2] = W.wetAt((T.sector2 + T.L) / 2); f.dryLine = W.dryLine; f.rubber = W.rubber; f.daylight = W.daylight; f.fastest = S.fastest;
  const order = S.isRace ? S.order : S.planner.order(); f.order.length = order.length; for (let q = 0; q < order.length; q++) f.order[q] = order[q]!;
  const L = S.track.L; const lead = S.isRace ? S.cars[order[0]!]! : null; const best0 = !S.isRace && order.length ? S.cars[order[0]!]!.bestLap : 0;
  for (const c of S.cars) fillCar(S, c, f.cars[c.idx]!, L, lead);
  if (!S.isRace) { let prev = 0; order.forEach((i, k) => { const o = f.cars[i]!; const b = S.cars[i]!.bestLap; o.pos = k + 1; o.gapLeader = b && best0 ? b - best0 : 0; o.gapAhead = b && prev ? b - prev : 0; if (b) prev = b; }); }
  return f;
}
function fillCar(S: Sim, c: Car, o: CarFrame, L: number, lead: Car | null): void {
  o.status = c.status; o.s = c.s; o.lap = c.lap; o.dist = c.dist; o.d = c.d; o.pitS = c.zone === Z.pit ? c.pitS : -1; o.v = c.v; o.ax = c.ax; o.ay = c.ay; o.yaw = c.yaw; o.gear = c.gear; o.rpm = c.rpm; o.throttle = c.throttle; o.brake = c.brake; o.steer = c.steer;
  o.straightMode = c.straight; o.overtakeMode = c.overtakeMode; o.soc = c.soc; o.ersKW = c.ersKW; o.fuelKg = c.fuelKg; o.fuelDelta = c.fuelDelta; o.pos = c.pos; o.lapsDown = c.lapsDown;
  if (lead) { const down = c.finished && lead.finished ? lead.lapTimes.length - c.lapTimes.length : c.lapsDown; o.gapLeader = c.pos === 1 ? 0 : down > 0 ? -down : c.finished && lead.finished ? c.finishT - lead.finishT : c.gapLeader; const a = c.pos > 1 ? S.cars[S.order[c.pos - 2]!]! : c; const da = Math.floor((a.dist - c.dist) / L); o.gapAhead = c.pos === 1 ? 0 : c.finished && a.finished ? Math.max(0, c.finishT - a.finishT) : da > 0 ? -da : c.gapAhead; }
  o.lastLap = c.lastLap; o.bestLap = c.bestLap; o.curLapTime = (c.zone === Z.track || c.zone === Z.pit) && c.lapStart > 0 && !c.finished && S.phase === 'running' ? S.t - c.lapStart : 0;
  const t = c.tyre; const y = o.tyre;
  for (let q = 0; q < 3; q++) { o.sectors[q] = c.sectors[q]!; o.bestSectors[q] = c.bestSectors[q]!; o.sectorColors[q] = color(c.sectors[q]!, c.bestSectors[q]!, S.bestSec[q]!); }
  y.set = t.set; y.kind = t.kind; if (t.compound) y.compound = t.compound; else delete y.compound; y.age = t.age; y.wear = t.wear; y.graining = t.graining; y.blister = t.blister; y.flat = t.flat; y.puncture = t.puncture;
  for (let q = 0; q < 4; q++) { y.surf[q] = t.surf[q]!; y.core[q] = t.core[q]!; o.brakeTemp[q] = c.brkT[q]!; }
  o.engineTemp = c.engineTemp; Object.assign(o.damage, c.damage); o.paceMode = c.paceMode; o.ersMode = c.ersMode; o.fight = c.fight; o.liftCoast = c.liftCoast; if (c.plan) o.plan = c.plan; else delete o.plan; o.stops = c.stops; o.pitPlanned = c.pitPlanned; o.inBattle = c.battleWith >= 0 && c.gapAhead < 1.1; o.blueFlag = c.blue; o.penaltyS = c.penaltyS; o.warnings = c.warnings; o.surface = surfaceAt(S, c); o.estPace = c.estPace;
  if (!S.isRace) { o.segment = S.segment; o.eliminated = c.eliminated; if (c.run) o.program = c.run.program; else delete o.program; o.runLapsLeft = c.runLapsLeft; }
}
