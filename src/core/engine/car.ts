/** Estado completo de un auto en sesión. Implementa CarState (lo que leen los módulos) + campos privados del bucle. */
import type { Compound, TyreSet } from '../types/data';
import type { CarSetup, CarStatus, ErsMode, FightMode, PaceMode, SessionEntry, SetupKnowledge, StrategyPlan, TyreSetState } from '../types/session';
import { NEUTRAL_SETUP, type CarDamage, type CarState, type CarTyre, type LapInfo, type PitRequest, type RunOrder, type SetupEffect } from './internal';
import type { SpeedTable } from './laptime';
import type { CarPhys } from './physics';
import { newTyre } from './tyres';

export const CAR_LEN = 5.4; export const CAR_W = 1.9;
/** dónde está para el bucle: 0 garaje, 1 grilla parado, 2 pista, 3 calle de boxes, 4 detenido fuera de carrera, 5 retirado (sin dibujar en pista) */
export const Z = { garage: 0, grid: 1, track: 2, pit: 3, stopped: 4, gone: 5 } as const;
export const ERR = { none: 0, lockup: 1, wide: 2, spin: 3, crash: 4 } as const;

export class Car implements CarState {
  idx: number; entry: SessionEntry; team: number;
  status: CarStatus = 'garage'; zone = 0;
  s = 0; lap = 0; dist = 0; d = 0; v = 0; ax = 0; ay = 0; yaw = 0; pitS = -1;
  pos = 1; gapAhead = 0; gapBehind = 0; gapLeader = 0; lapsDown = 0;
  lapStart = 0; lapTimes: number[] = []; positions: number[] = []; lastLap = 0; bestLap = 0; bestLapNo = 0;
  sectors: [number, number, number] = [0, 0, 0]; bestSectors: [number, number, number] = [0, 0, 0]; segBest: number[] = []; lapValid = true; lapType: LapInfo['type'] = 'race';
  stops = 0; pitTimes: number[] = []; usedKinds = new Set<TyreSet>(); usedCompounds = new Set<Compound>();
  tyre: CarTyre = newTyre(); tyreSets: TyreSetState[];
  fuelKg = 5; fuelDelta = 0; soc = 0.7; ersKW = 0; overtakeArmed = false; overtakeMode = false;
  paceMode: PaceMode = 3; ersMode: ErsMode = 'balanced'; fight: FightMode = 'normal'; liftCoast: 0 | 1 | 2 | 3 = 0; autoOvertake = true;
  damage: CarDamage = { frontWing: 0, floor: 0, suspension: 0, engine: 0, gearbox: 0 }; engineTemp = 98;
  penaltyS = 0; warnings = 0; pitRequest: PitRequest | null = null; pitPlanned = false; inTraffic = 0; battleWith = -1; estPace = 90;
  auto = true; plan: StrategyPlan | null = null; run: RunOrder | null = null; runLapsLeft = 0; eliminated = false;
  setup: CarSetup; setupKnowledge: SetupKnowledge; setupFx: SetupEffect = NEUTRAL_SETUP; frontWingSpares: number;
  retired = false; finished = false; dnfKind?: CarState['dnfKind']; dnfCause?: string;
  overtakes = 0; overtaken = 0; ledLaps = 0; incidents = 0;

  // ── privados del bucle ──
  p!: CarPhys; tab!: SpeedTable;
  off = 0; offV = 0; offT = 0;               // desplazamiento respecto de la línea
  throttle = 0; brake = 0; steer = 0; gear = 1; rpm = 4500; straight = false; slide = 0;
  gSlow = 1; gNoise = 1; lapForm = 0; /** forma del fin de semana, igual en todas sus sesiones */ dayForm = 0; cornerForm = 0; aeroLoss = 0; slip = 0; cap = 1; dmgLoss = 0; pwrMul = 1; know = 0;
  /** umbral de reparto; neto por vuelta que busca (MJ); y lo que gasta de más o de menos este auto con el umbral de la referencia: neto = eB + eA·x */ theta = 1; net = 0; /** reserva de batería 0-1, sin el vaivén de la vuelta */ charge = 0.5; eA = 1; eB = 0; harvLap = 0; overLeft = 0; push = 0;
  eLat = 0; eLon = 0; eSide = 0; eT = 0; brkE = 0; flatT = 0;
  cornerI = -1; errT = 0; errKind = 0; errDur = 0; errSide = 0; errV0 = 0; stuck = 0;
  atk = -1; atkSide = 0; atkLeft = 0; atkWin = 0; atkA = 0; atkD = 0; atkCorner = -1; defBy = -1; defSide = 0; clearT = 0;
  mark = -1; decided = -1; lastDist = 0; secI = 0; secT = 0;
  react = 0; launch = 1; launchT = -1; gridDist = 0;
  failAt = 1e12; failKind = 0; failing = 0; slow = 0; puncAt = 1e12; inRing = 0; decLap = -1; gridD = 0; must = false; lostTo = -1; lostT = 0;
  boxT = 0; boxDur = 0; pitIn = 0; pitPhase = 0; pitErr = 0; wantIn = false; queue = 0; entryDist = 0; rejoin = 0;
  cTraffic = 0; cTyres = 0; cPit = 0; cErrors = 0; cDamage = 0; cSc = 0; cEnergy = 0; cStart = 0;
  plank = 0; brkT = new Float64Array(4).fill(350); iceT = 0; stints: { kind: TyreSet; compound?: Compound; from: number; to: number }[] = [];
  /** clasificación y ensayos: se corre de la línea porque viene uno lanzado; y cuánto afloja para despegarse del de adelante */ giveWay = false; giveSide = 1; space = 1; /** % de vuelta que se guarda en Q1 y Q2 cuando le sobra para pasar */ hold = 0;
  segNo = 0; finishT = 0; finPos = 0; blue = false; swapTo = -1; /** regla de la casa: no atacar al compañero */ noMate = false; lapTraffic = 0; /** suma y cuenta del modo de ritmo en la vuelta */ modeSum = 0; modeN = 0; lapOff = 0; yielded = 0; damageCost = 0; broken: string[] = []; pitLapT = 0; tyreLoss = 0; ghost = 0; noise = 0; head = 0.45;

  constructor(e: SessionEntry, team: number) {
    this.idx = e.idx; this.entry = e; this.team = team; this.setup = { ...e.setup };
    this.setupKnowledge = JSON.parse(JSON.stringify(e.setupKnowledge)) as SetupKnowledge; this.tyreSets = e.tyreSets.map((x) => ({ ...x })); this.frontWingSpares = e.frontWingSpares;
  }
  get racing(): boolean { return !this.retired && !this.finished; }

  save(): Record<string, unknown> {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(this)) {
      if (k === 'entry' || k === 'p' || k === 'tab') continue;
      if (v instanceof Set) o[k] = [...v]; else if (v instanceof Float64Array) o[k] = Array.from(v);
      else if (k === 'tyre') { const t = v as CarTyre; o[k] = { ...t, wheelWear: Array.from(t.wheelWear), surf: Array.from(t.surf), core: Array.from(t.core) }; }
      else o[k] = v;
    }
    return JSON.parse(JSON.stringify(o)) as Record<string, unknown>;
  }
  load(o: Record<string, unknown>): void {
    const me = this as unknown as Record<string, unknown>;
    // JSON no guarda undefined ni Infinity: los opcionales ausentes vuelven a su valor inicial
    this.dnfKind = undefined; this.dnfCause = undefined;
    for (const [k, v] of Object.entries(o)) {
      if (k === 'usedKinds') this.usedKinds = new Set(v as TyreSet[]); else if (k === 'usedCompounds') this.usedCompounds = new Set(v as Compound[]);
      else if (k === 'brkT') this.brkT = Float64Array.from(v as number[]);
      else if (k === 'tyre') { const t = v as CarTyre; this.tyre = { ...t, compound: t.compound, wheelWear: Float64Array.from(t.wheelWear), surf: Float64Array.from(t.surf), core: Float64Array.from(t.core) }; }
      else me[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    }
  }
}
