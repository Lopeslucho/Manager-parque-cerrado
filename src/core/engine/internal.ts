/**
 * Contrato interno del motor de sesión.
 *  - Física, bucle, neumáticos, energía, boxes, largada, incidentes: agente `motor-fisica` (session.ts, physics.ts, laptime.ts, tyres.ts, energy.ts…)
 *  - Clima, dirección de carrera, estrategia, prácticas/clasificación, puesta a punto: agente `motor-estrategia`
 *
 * Reglas:
 *  - Los módulos LEEN CarState; sólo lo modifica el motor (vía ctx.command o ctx.act). Excepción: campos marcados [estrategia].
 *  - Nada de Math.random / Date.now: cada módulo tira de su propio flujo `ctx.rng(stream)`.
 *  - Todo módulo con memoria implementa save()/load() con JSON puro. Los flujos de azar los guarda el motor.
 *  - Unidades: m, s, m/s, kg, °C, MJ, kW. `s` crece en el sentido de marcha; `d` + izquierda.
 */
import type { Compound, TyreSet } from '../types/data';
import type {
  CarSetup, CarStatus, CommandResult, ErsMode, FightMode, Flag, PaceMode, RunProgram, SessionCommand, SessionConfig, SessionEntry,
  SessionFrame, SetupKnowledge, SimEvent, SimEventType, StrategyPlan, TyreSetState, WeatherForecast, WeatherPoint,
} from '../types/session';
import type { Rng } from '../util/rng';
import type { TrackTables } from './track';

export type Phase = SessionFrame['phase'];
export type RngStream = 'weather' | 'control' | 'strategy' | 'quali' | 'setup' | 'phys' | 'fight' | 'incident' | 'pit';

// ───────────────────────── Estado por auto ─────────────────────────
export interface PitRequest { set: string; wingAdjust?: number; repairWing?: boolean; by: 'ai' | 'player' | 'engineer' | 'control' }

export interface CarTyre {
  set: string; kind: TyreSet; compound?: Compound;
  /** vueltas totales del juego (incluye uso previo) y vueltas de este stint */
  age: number; stintLaps: number;
  /** desgaste 0-1 medio y por rueda [DI, DD, TI, TD] */
  wear: number; wheelWear: Float64Array;
  surf: Float64Array; core: Float64Array;       // °C por rueda
  graining: number; blister: number; flat: number; // 0-1
  puncture: boolean;
  /** 0 = lejos de la caída, 1 = en plena caída */
  cliff: number;
  /** agarre relativo actual por eje (1 = C3 nuevo en ventana en seco) */
  gripF: number; gripR: number;
}

export interface CarDamage { frontWing: number; floor: number; suspension: number; engine: number; gearbox: number }

export interface LapInfo {
  lap: number; type: 'out' | 'push' | 'cool' | 'in' | 'race' | 'formation';
  time: number; sectors: [number, number, number]; valid: boolean;
  /** s perdidos por tráfico/aire sucio estimados en la vuelta */
  /** s perdidos detrás de otros según el motor (cuenta de más en los trenes) */ traffic: number; /** ritmo medio de la vuelta: 1-5 */ mode: number; tyreAge: number; kind: TyreSet; compound?: Compound; fuelKg: number; wear: number;
}

/** Tanda pedida por el planificador (prácticas/clasificación). */
export interface RunOrder { program: RunProgram; set: string; laps: number; fuelKg: number; setup?: Partial<CarSetup>; push: boolean }

export interface CarState {
  readonly idx: number; readonly entry: SessionEntry; readonly team: number;  // índice de equipo 0..nEquipos-1 (cajón)
  status: CarStatus;
  // movimiento
  s: number; lap: number; dist: number; d: number; v: number; ax: number; ay: number; yaw: number; pitS: number;
  // clasificación en vivo
  pos: number; gapAhead: number; gapBehind: number; gapLeader: number; lapsDown: number;   // s; se refrescan a 2 Hz
  // tiempos
  lapStart: number; lapTimes: number[]; positions: number[]; lastLap: number; bestLap: number; bestLapNo: number;
  sectors: [number, number, number]; bestSectors: [number, number, number];
  segBest: number[];               // mejor vuelta válida por segmento (Q1, Q2, Q3)
  lapValid: boolean; lapType: LapInfo['type'];
  // carrera
  stops: number; pitTimes: number[]; usedKinds: Set<TyreSet>; usedCompounds: Set<Compound>;
  tyre: CarTyre; tyreSets: TyreSetState[];
  fuelKg: number; fuelDelta: number;       // margen en vueltas
  soc: number; ersKW: number; overtakeArmed: boolean; overtakeMode: boolean;
  paceMode: PaceMode; ersMode: ErsMode; fight: FightMode; liftCoast: 0 | 1 | 2 | 3; autoOvertake: boolean;
  damage: CarDamage; engineTemp: number;
  /** segundos pendientes de cumplir en box + los que se suman al final: los lleva RaceControl; esto es espejo para la interfaz */
  penaltyS: number; warnings: number;
  pitRequest: PitRequest | null; pitPlanned: boolean;
  /** s/vuelta que está perdiendo por aire sucio (media móvil) */
  inTraffic: number;
  /** idx del rival con el que pelea ahora, o -1 */
  battleWith: number;
  /** ritmo limpio estimado con goma y combustible actuales, s/vuelta (se refresca una vez por vuelta) */
  estPace: number;
  /** [estrategia] piloto automático de estrategia */
  auto: boolean;
  /** [estrategia] plan vigente */
  plan: StrategyPlan | null;
  // prácticas/clasificación
  run: RunOrder | null; runLapsLeft: number; eliminated: boolean;
  setup: CarSetup; setupKnowledge: SetupKnowledge; setupFx: SetupEffect;
  frontWingSpares: number;
  retired: boolean; finished: boolean; dnfKind?: 'crash' | 'collision' | 'mechanical' | 'puncture' | 'retired'; dnfCause?: string;
  overtakes: number; overtaken: number; ledLaps: number; incidents: number;
}

// ───────────────────────── Contexto común ─────────────────────────
export interface EmitOpts { car?: number; other?: number; weight: number; lap?: number; data?: SimEvent['data']; decision?: SimEvent['decision'] }

export interface EngineCtx {
  readonly cfg: SessionConfig;
  readonly track: TrackTables;            // tablas precalculadas por tramo (track.ts)
  t: number; phase: Phase; segment: number; timeLeft: number; lap: number; totalLaps: number; lights: number;
  readonly isRace: boolean;               // RACE o SPRINT
  cars: CarState[]; order: number[];      // idx por posición
  /** cuadro reutilizado; sólo está al día después de frame(). Para lógica usá los campos de arriba */
  frame: SessionFrame;
  rng(stream: RngStream): Rng;
  emit(type: SimEventType, o: EmitOpts): SimEvent;
  command(cmd: SessionCommand, by: 'ai' | 'player' | 'engineer'): CommandResult;
  weather: WeatherModel; control: RaceControl; brain: StrategyBrain; planner: RunPlanner; setup: SetupModel;
  act: EngineActions;
}

/** Cosas que sólo hace el motor y que los módulos piden. */
export interface EngineActions {
  /** anula la vuelta en curso (lap omitido) o una ya cerrada (recalcula mejor vuelta) */
  invalidateLap(car: number, lap?: number): void;
  /** abandono ordenado por dirección de carrera, equipo o avería */
  retire(car: number, kind: NonNullable<CarState['dnfKind']>, cause: string): void;
  /** saca de la pista un auto detenido (grúa); hasta entonces sigue siendo un obstáculo */
  recover(car: number): void;
  /** cambia la puesta a punto y recalcula sus tablas de velocidad (sólo garaje) */
  applySetup(car: number, setup: Partial<CarSetup>): void;
  /** prácticas/clasificación: manda el auto a pista / lo llama a boxes */
  sendOut(car: number, run: RunOrder): CommandResult;
  callIn(car: number): void;
  /** todos al garaje entre segmentos (Q1→Q2) y reinicio de mejores tiempos del segmento */
  startSegment(segment: number): void;
  /** relanza tras bandera roja: arma la grilla con `order` y hace la secuencia de semáforo */
  restartFromGrid(order: number[]): void;
  /** baja la bandera a cuadros: cada auto termina al cruzar la meta */
  chequered(): void;
  /** fin definitivo de la sesión (fija phase='finished') */
  finish(): void;
}

// ───────────────────────── Ganchos ─────────────────────────
export interface Module { save(): unknown; load(data: unknown): void }

/** Clima y estado de la pista. */
export interface WeatherModel extends Module {
  readonly now: WeatherPoint;
  /** 0 seco – 1 anegado, media de pista */
  readonly wetness: number;
  /** 0 sin línea seca – 1 línea totalmente seca */
  readonly dryLine: number;
  readonly sectorWet: [number, number, number]; readonly sectorDry: [number, number, number];
  readonly rubber: number;                         // 0-1
  readonly daylight: number;                       // 0 noche – 1 día pleno
  /** a 1 Hz. carsOnTrack = autos girando a ritmo (seca la línea y deja goma) */
  step(t: number, dt: number, carsOnTrack: number): void;
  /** agua 0-1 sobre la línea en ese punto / fuera de la línea */
  wetAt(s: number): number; wetOffLine(s: number): number;
  forecast(t: number): WeatherForecast;
  summary(): { rainShare: number; airAvg: number; trackAvg: number };
}

export type IncidentKind = 'spin' | 'offTrack' | 'crash' | 'contact' | 'mechanical' | 'puncture' | 'stopped' | 'debris';
export interface Incident {
  car: number; other?: number; kind: IncidentKind; s: number; d: number; severity: number;
  /** quedó detenido (en la pista o al costado) */
  stopped: boolean; canContinue: boolean;
  /** 0 = culpa del otro, 1 = culpa de `car`; 0.5 incidente de carrera */
  fault?: number;
}
export interface PitServe { addS: number; kind: 'time' | 'stopGo' | 'driveThrough' }
export type RedState = 'toPits' | 'stopped' | 'resume';

/** Dirección de carrera. */
export interface RaceControl extends Module {
  readonly flag: Flag; readonly sectorFlags: [Flag, Flag, Flag];
  readonly sc: { active: boolean; s: number; v: number; d: number; ending: boolean; mayUnlap: Set<number> };
  readonly pitOpen: boolean; readonly raceOver: boolean;
  readonly overtakeModeEnabled: boolean;
  /** aero activa permitida (dirección la anula con pista mojada) */
  readonly straightModeEnabled: boolean;
  readonly redFlag: { state: RedState; order: number[]; standing: boolean } | null;
  readonly counts: { sc: number; vsc: number; red: number };
  /** cada tick de 0,1 s: mueve el SC; el resto de la lógica a 2-5 Hz adentro */
  step(dt: number): void;
  onIncident(i: Incident): void;
  onTrackLimit(car: number, s: number, gained: number): void;
  onPitSpeeding(car: number, kmhOver: number): void;
  onJumpStart(car: number, metres: number): void;
  onUnsafeRelease(car: number, other: number): void;
  onLapDone(car: number): void;
  onPitEntry(car: number): void; onPitExit(car: number): void;
  onOvertakeUnder(car: number, other: number, flag: Flag): void;
  /** factor 0-1 sobre el perfil de velocidad en `s` (amarilla ~0,9; doble ~0,75; VSC ~0,65; reuniéndose con el SC ~0,75) */
  speedCap(car: number, s: number): number;
  noOvertake(s: number): boolean;
  blueFlag(car: number): boolean;
  /** se llama con el auto detenido en el cajón; devuelve la sanción a cumplir en esta parada y la da por cumplida */
  pitServe(car: number): PitServe | null;
  /** tiene que entrar a cumplir drive-through / stop&go */
  mustPit(car: number): boolean;
  /** s de sanción sin cumplir que se suman al resultado */
  finalTimePenalty(car: number): number;
  /** sanciones de puntos de superlicencia nuevas en la sesión */
  newPenaltyPoints(car: number): number;
  disqualified(car: number): boolean;
}

/** Cerebro de estrategia: todos los autos con auto=true y avisos/decisiones para el jugador. */
export interface StrategyBrain extends Module {
  init(): void;
  /** 1 Hz */
  step(): void;
  /** una vez por vuelta, unos 8-10 s antes de la entrada a boxes */
  onDecisionPoint(car: number): void;
  onFlagChange(flag: Flag, prev: Flag): void;
  onEvent(ev: SimEvent): void;
  onLapDone(car: number, info: LapInfo): void;
  plans(car: number): StrategyPlan[];
  insight(car: number): { pitWindow: [number, number] | null; undercut: { target: number; gain: number; chance: number } | null; rejoinPos: number; rejoinGapAhead: number; rejoinGapBehind: number; tyreCliffLap: number; expectedFinish: number };
  decide(id: string, option: string): CommandResult;
  /** el motor le pasa primero los comandos del jugador; null = lo resuelve el motor */
  onPlayerCommand(cmd: SessionCommand): CommandResult | null;
}

/** Prácticas y clasificación. */
export interface RunPlanner extends Module {
  init(): void;
  /** 1 Hz: decide salidas, segmentos, cortes, fin */
  step(): void;
  /** al terminar una vuelta de una tanda; el planificador decide qué sigue */
  onRunLap(car: number, info: LapInfo): 'push' | 'cool' | 'in';
  /** el auto ya está en el garaje */
  onRunDone(car: number): void;
  /** 'run' | 'boxNow' | 'setup' del jugador; null = lo resuelve el motor */
  onPlayerCommand(cmd: SessionCommand): CommandResult | null;
  /** orden de la tabla (mejor primero) */
  order(): number[];
  practice(car: number): { setup: number; tyres: number; aero: number; racePaceEst?: number; qualiEst?: number } | undefined;
}

/** Efecto de la puesta a punto sobre la física. Multiplicadores: 1 = ideal para este auto, circuito, clima y piloto. */
export interface SetupEffect {
  low: number; mid: number; high: number;   // agarre/carga por tipo de curva
  drag: number;                             // CxA (menor = más punta)
  traction: number; braking: number;
  wearMult: number; coolingMult: number;    // coolingMult > 1 = más refrigeración
  /** s/vuelta estimados respecto del ideal (≥ 0) */
  lapDelta: number;
  /** -1 subviraje … +1 sobreviraje: carga goma delantera/trasera y sube riesgo de error */
  balance: number;
  /** 0-1 */
  fit: number;
}
export interface SetupCond { trackTemp: number; airTemp: number; wetness: number; wind: number; rubber: number; fuelKg: number }
export interface SetupModel extends Module {
  effect(entry: SessionEntry, setup: CarSetup, cond: SetupCond): SetupEffect;
  onLap(car: number, info: LapInfo): void;
  onRunDone(car: number): void;
}

export const NEUTRAL_SETUP: SetupEffect = { low: 1, mid: 1, high: 1, drag: 1, traction: 1, braking: 1, wearMult: 1, coolingMult: 1, lapDelta: 0, balance: 0, fit: 1 };

/** Quien crea los módulos (session.ts los llama en este orden). */
export interface EngineModules {
  weather(ctx: EngineCtx): WeatherModel;
  control(ctx: EngineCtx): RaceControl;
  brain(ctx: EngineCtx): StrategyBrain;
  planner(ctx: EngineCtx): RunPlanner;
  setup(ctx: EngineCtx): SetupModel;
}
