/**
 * Contrato del motor de sesión (prácticas, clasificación, sprint, carrera).
 * Lo implementa src/core/engine. Lo consumen: mgmt (construye SessionConfig y aplica SessionResult),
 * la interfaz (comandos y tablas), el render 3D (SessionFrame) y el audio.
 * Determinista: misma config + mismos comandos en los mismos ticks = mismo resultado.
 */
import type { CarRatings, Compound, DriverAttrs, DriverId, PuId, PuRatings, RawCircuit, SessionKey, TeamId, TyreSet } from './data';

/** public/tracks/<id>/track.json. Ver tools/geo. Arrays de longitud n, paso ds metros, s=0 en meta. */
export interface TrackGeom {
  id: string; version: number; lengthM: number; ds: number; n: number; closed: true;
  x: number[]; y: number[]; z: number[]; wl: number[]; wr: number[]; bank: number[];
  k: number[]; rl: number[]; rk: number[];
  sectors: [number, number]; speedTrap: number;
  corners: { n: number; s: number; s0: number; s1: number; dir: 'L' | 'R'; radius: number; name?: string }[];
  straightZones: { s0: number; s1: number }[];
  overtakeDetect: number; overtakeActivate: number;
  grid: { poleSide: 'L' | 'R'; slot0: number; spacing: number };
  pit: { side: 'L' | 'R'; entryS: number; exitS: number; x: number[]; y: number[]; z: number[]; lengthM: number; limitS0: number; limitS1: number; boxS: number[]; garageSide: 'L' | 'R'; /** m */ width?: number };
  runoff: { l: { s0: number; s1: number; type: string; dist: number }[]; r: { s0: number; s1: number; type: string; dist: number }[]; /** m de escape por tramo de la pista, a cada lado */ dl?: number[]; dr?: number[] };
  kerbs: { s0: number; s1: number; side: 'L' | 'R' }[];
  start: { heading: number }; bbox: number[]; minY: number; maxY: number;
  /** s=0 es la línea de cronometraje; la largada está startOffset m más adelante (por eso grid.slot0 puede ser > 0) */ startOffset?: number;
  clockwise?: boolean; geo?: { lat0: number; lon0: number; scale: number; y0: number }; street?: boolean; tunnels?: { s0: number; s1: number }[];
}

// ───────────── Puesta a punto ─────────────
/** Todos 0-100 (50 = base). El óptimo depende de circuito, auto, clima y estilo del piloto. */
export interface CarSetup {
  frontWing: number;     // carga delantera
  rearWing: number;      // carga trasera
  rideHeight: number;    // bajo = más carga, más desgaste de patín / porpoising
  suspension: number;    // blanda ↔ rígida
  antiRoll: number;      // balance mecánico: subviraje ↔ sobreviraje
  diff: number;          // tracción ↔ rotación
  brakeBias: number;
  cooling: number;       // cerrado (menos drag) ↔ abierto
}
export type SetupKey = keyof CarSetup;
/** Lo que se sabe del óptimo: el rango se achica con vueltas y con buen feedback. */
export type SetupKnowledge = Record<SetupKey, { lo: number; hi: number }>;
export interface SetupFeedback { key: SetupKey | 'balance' | 'traction' | 'braking' | 'highSpeed' | 'lowSpeed' | 'straight'; mood: -2 | -1 | 0 | 1 | 2; textKey: string }

// ───────────── Neumáticos ─────────────
export interface TyreSetState {
  id: string; kind: TyreSet; compound?: Compound; // compound sólo en slicks
  ageLaps: number; wear: number;                  // 0 nuevo – 1 en las lonas
  used: boolean; reservedFor?: SessionKey; returned?: boolean;
}

// ───────────── Entradas ─────────────
export interface PuElementState { type: 'ICE' | 'TC' | 'ES' | 'CE' | 'MGUK' | 'EXH'; wear: number; index: number; /** kilómetros recorridos */ km?: number; /** número de fecha en la que se montó */ since?: number } // wear 0-1, index = nº usado

export interface SessionEntry {
  idx: number;                // índice estable 0..n-1
  driverId: DriverId; teamId: TeamId; number: number; code: string; name: string;
  isPlayer: boolean;          // auto del equipo del jugador
  attrs: DriverAttrs;         // ya ajustados por moral/forma/lesión
  aggression: number; morale: number; confidence: number; traits: string[];
  trackKnowledge: number;     // 0-1 vueltas previas en este circuito
  penaltyPoints: number;
  car: CarRatings;            // con piezas montadas, SIN efecto de puesta a punto
  pu: PuRatings & { id: PuId; elements: PuElementState[]; mode: number };
  gearboxWear: number;
  setup: CarSetup; setupKnowledge: SetupKnowledge;
  tyreSets: TyreSetState[];
  crew: { stopMean: number; stopSigma: number; errorProb: number };
  engineer: number;           // 0-100
  strategist: number;         // 0-100
  plan?: StrategyPlan;
  gridPos?: number;           // para SPRINT y RACE, 1..n; undefined + pitLaneStart
  pitLaneStart?: boolean;
  startSet?: string;          // id del juego de largada
  frontWingSpares: number;
}

export interface StrategyStint { set: string; kind: TyreSet; compound?: Compound; endLap: number; pace: PaceMode }
/** I2 plan del domingo: «si pasa… hacemos…». En vivo sólo preselecciona la respuesta; nunca se ejecuta sola */
export interface PlanTrigger { when: 'sc' | 'vsc' | 'rain' | 'rivalPits' | 'mateFaster' | 'tyreCliff'; fromLap: number; toLap: number; optionId: string }
export interface StrategyPlan { id: string; label: string; stints: StrategyStint[]; expectedTime?: number; risk?: number; triggers?: PlanTrigger[] }

export interface WeatherPoint { t: number; rain: number; cloud: number; air: number; track: number; wind: number; windDir: number; humidity: number } // rain mm/h, cloud 0-1
export interface WeatherForecast { issuedAt: number; points: (WeatherPoint & { rainProb: number; rainLo: number; rainHi: number })[] }

export interface SessionConfig {
  kind: SessionKey; year: number; round: number; circuit: RawCircuit; geom: TrackGeom;
  entries: SessionEntry[]; seed: number;
  laps?: number;              // RACE/SPRINT
  durationS?: number;         // FP
  compounds: [Compound, Compound, Compound];
  /** estado de goma inicial 0 (verde) – 1 (máxima), arrastra sesiones previas */
  rubber: number;
  weatherSeed: number; month: number; startLocalMin: number; // minutos desde medianoche, para la luz
  startWetness?: number;
  rules: SessionRules;
  difficulty: number;         // 0-1: calidad de decisiones de la IA rival (1 = exigente)
  playerTeamId?: TeamId;
  /** I10 simulacro de muro: carrera corta con guion mínimo */
  drill?: { forceScLap?: number; startLap?: number };
  /** I3: ancho de los rangos y demora de los consejos del muro, 0 normal – 1 muy degradado */
  wallDistrust?: number;
  heatHazard?: boolean;
  /** M3 reglas internas firmadas por cada equipo; las respeta la estrategia en vivo */
  houseRules?: Record<string, Pick<import('./game').HouseRules, 'pitPriority' | 'swapBackAfterBadStop' | 'racing'>>;
  assistPlayer?: boolean;     // el ingeniero toma decisiones por el jugador si no responde
}

export interface SessionRules {
  points: number[]; sprintPoints: number[];
  qualiSegments: { name: string; durationS: number; advance: number }[]; // Q1 22→16, Q2 →10, Q3
  sprintQualiSegments: { name: string; durationS: number; advance: number; compound: 'M' | 'S' }[];
  mandatoryCompounds: number; minStops: number;
  minMassKg: number; fuelMaxKg: number;
  mgukMaxKW: number; iceKW: number; esUsableMJ: number; harvestPerLapMJ: number; deployTaperStartKmh: number;
  overtakeExtraMJ: number; overtakeGapS: number;
  pitSpeedKmh: number; formationLaps: number; maxRaceS: number;
  /** cualquier otro dato fino del reglamento del año */
  extra?: Record<string, number | boolean | string>;
}

// ───────────── Comandos ─────────────
export type PaceMode = 1 | 2 | 3 | 4 | 5;   // 1 conservar … 3 normal … 5 ataque total
export type ErsMode = 'recharge' | 'balanced' | 'push' | 'attack' | 'defend';
export type FightMode = 'safe' | 'normal' | 'aggressive';
export type RunProgram = 'setup' | 'longRun' | 'qualiSim' | 'tyreTest' | 'aeroTest' | 'startPractice' | 'installation';

export type SessionCommand =
  | { type: 'pit'; car: number; set: string; wingAdjust?: number; repairWing?: boolean }
  | { type: 'cancelPit'; car: number }
  | { type: 'pace'; car: number; mode: PaceMode }
  | { type: 'ers'; car: number; mode: ErsMode }
  | { type: 'fight'; car: number; mode: FightMode }
  | { type: 'liftCoast'; car: number; level: 0 | 1 | 2 | 3 }
  | { type: 'autoOvertake'; car: number; on: boolean }   // uso automático del modo adelantamiento
  | { type: 'teamOrder'; order: 'free' | 'hold' | 'swap'; }
  | { type: 'plan'; car: number; plan: StrategyPlan }
  | { type: 'autoStrategy'; car: number; on: boolean }
  | { type: 'retire'; car: number }
  | { type: 'oppose'; car: number; rival: number }          // M11: hacé lo contrario que ese rival
  | { type: 'dummyCall'; car: number }                      // M11: amague por radio, uno por carrera
  | { type: 'podiumGuest'; staffId: string }                // M10
  // prácticas y clasificación
  | { type: 'run'; car: number; program: RunProgram; set: string; laps: number; fuelKg?: number; setup?: Partial<CarSetup>; push?: boolean }
  | { type: 'boxNow'; car: number }
  | { type: 'setup'; car: number; setup: Partial<CarSetup> }; // sólo en el garaje y fuera de parque cerrado
export interface CommandResult { ok: boolean; reason?: string }

// ───────────── Cuadro de estado (para interfaz, 3D y audio) ─────────────
export type CarStatus = 'garage' | 'grid' | 'track' | 'pitEntry' | 'pitBox' | 'pitExit' | 'outLap' | 'inLap' | 'slowing' | 'stopped' | 'retired' | 'finished';
export type Flag = 'green' | 'yellow' | 'doubleYellow' | 'vsc' | 'sc' | 'red' | 'chequered' | 'formation';
export type SectorColor = 'none' | 'yellow' | 'green' | 'purple';

export interface CarFrame {
  idx: number; status: CarStatus;
  s: number;             // m en la vuelta (0..length). En boxes: ver pitS
  lap: number;           // vuelta en curso, 1 = primera
  dist: number;          // distancia total de carrera en m (para ordenar)
  d: number;             // desplazamiento lateral, + izquierda, m
  pitS: number;          // m dentro de la calle de boxes, -1 si está en pista
  v: number;             // m/s
  ax: number; ay: number; // m/s² longitudinal y lateral
  yaw: number;           // rad de deriva respecto de la tangente (derrapes, trompos)
  gear: number; rpm: number; throttle: number; brake: number; steer: number;
  straightMode: boolean; // aero activa abierta
  overtakeMode: boolean;
  soc: number;           // batería 0-1
  ersKW: number;         // + despliega, - recarga
  fuelKg: number; fuelDelta: number; // vueltas de margen
  pos: number; gapLeader: number; gapAhead: number; // s; -n = n vueltas
  lapsDown: number;
  lastLap: number; bestLap: number; curLapTime: number; // s, 0 si no hay
  sectors: [number, number, number]; bestSectors: [number, number, number]; sectorColors: [SectorColor, SectorColor, SectorColor];
  tyre: { set: string; kind: TyreSet; compound?: Compound; age: number; wear: number; surf: [number, number, number, number]; core: [number, number, number, number]; graining: number; blister: number; flat: number; puncture: boolean };
  brakeTemp: [number, number, number, number];
  engineTemp: number; damage: { frontWing: number; floor: number; suspension: number; engine: number; gearbox: number };
  paceMode: PaceMode; ersMode: ErsMode; fight: FightMode; liftCoast: number;
  /** plan de carrera vigente (el mismo objeto del motor: no modificar) */
  plan?: StrategyPlan;
  stops: number; pitPlanned: boolean; inBattle: boolean; blueFlag: boolean;
  penaltyS: number; warnings: number;
  surface: 'track' | 'kerb' | 'grass' | 'gravel' | 'asphalt';
  /** ritmo limpio estimado de este stint, s/vuelta (para gráficos) */
  estPace: number;
  /** clasificación/prácticas */
  segment?: number; eliminated?: boolean; program?: RunProgram; runLapsLeft?: number;
}

export interface SessionFrame {
  t: number;                 // s de sesión
  kind: SessionKey; phase: 'pre' | 'formation' | 'grid' | 'lights' | 'running' | 'suspended' | 'segmentBreak' | 'finished';
  lights: number;            // 0-5 luces rojas encendidas
  segment: number; timeLeft: number; lap: number; totalLaps: number;
  flag: Flag; sectorFlags: [Flag, Flag, Flag];
  sc: { active: boolean; s: number; v: number; d: number; ending: boolean };
  weather: WeatherPoint; wetness: number; dryLine: number; rubber: number; // 0-1; wetness 0 seco – 1 anegado
  /** agua en la línea de carrera a mitad de cada sector, 0-1 */
  sectorWet?: [number, number, number];
  daylight: number;          // 0 noche – 1 día pleno
  cars: CarFrame[];          // indexado por idx
  order: number[];           // idx por posición
  fastest: { idx: number; time: number; lap: number } | null;
}

// ───────────── Eventos ─────────────
export type SimEventType =
  | 'lightsOut' | 'jumpStart' | 'overtake' | 'lapDone' | 'fastestLap' | 'personalBest' | 'sectorPurple' | 'pitIn' | 'pitStop' | 'pitOut' | 'pitError'
  | 'lockup' | 'offTrack' | 'spin' | 'crash' | 'contact' | 'mechanical' | 'puncture' | 'damage' | 'retire'
  | 'yellow' | 'vscStart' | 'vscEnd' | 'scStart' | 'scIn' | 'redFlag' | 'restart' | 'green'
  | 'rainStart' | 'rainStop' | 'rainHeavy' | 'crossover' | 'trackLimits' | 'investigation' | 'penalty' | 'noAction' | 'blackWhite'
  | 'teamOrderObeyed' | 'teamOrderRefused' | 'overtakeModeUsed' | 'batteryLow' | 'tyresCritical' | 'tyresGood' | 'graining' | 'undercutWindow' | 'gapUpdate'
  | 'segmentEnd' | 'eliminated' | 'runDone' | 'setupFeedback' | 'bestTime' | 'finish' | 'lastLap' | 'message' | 'planChange' | 'decision';
export interface SimEvent {
  id: number; t: number; lap: number; type: SimEventType;
  car?: number; other?: number;
  /** 1 rutina – 5 imperdible: guía la cámara de TV, el relator y las pausas automáticas */
  weight: number;
  data?: Record<string, number | string | boolean | SetupFeedback[]>;
  /** decisión que se le pide al jugador; si vence, decide el ingeniero */
  decision?: { id: string; textKey: string; options: { id: string; labelKey: string; command?: SessionCommand; vars?: Record<string, string | number>; expectedPos?: [number, number]; risk?: number }[]; expiresAt: number; recommended?: string; confidence?: number; planned?: string };
}

// ───────────── Resultado ─────────────
export interface SessionCarResult {
  idx: number; driverId: DriverId; teamId: TeamId; pos: number; status: 'finished' | 'dnf' | 'dns' | 'dsq'; dnfCause?: string; dnfKind?: 'crash' | 'collision' | 'mechanical' | 'puncture' | 'retired';
  laps: number; time: number; gap: number; lapsDown: number; bestLap: number; bestLapNo: number; points: number;
  gridPos: number; stops: number; stints: { kind: TyreSet; compound?: Compound; from: number; to: number }[]; pitTimes: number[];
  lapTimes: number[]; positions: number[]; segmentTimes?: number[];
  penaltyS: number; newPenaltyPoints: number; overtakes: number; overtaken: number; ledLaps: number; incidents: number;
  wear: { ice: number; tc: number; es: number; ce: number; mguk: number; exh: number; gearbox: number }; // sumado en la sesión
  damageCost: number; partsBroken: string[]; tyreSets: TyreSetState[];
  setupKnowledge: SetupKnowledge; setupFit: number; // 0-1
  /** M6 desgaste de la plancha 0-1 (>1 = ilegal) y combustible remanente en kg */ plank?: number; fuelLeft?: number;
  /** segundos ganados/perdidos por causa, para el informe */ causes?: Record<string, number>;
  /** nota 1-10 */
  rating: number;
  practice?: { setup: number; tyres: number; aero: number; racePaceEst?: number; qualiEst?: number };
}
export interface SessionResult {
  kind: SessionKey; circuit: string; year: number; round: number;
  classification: SessionCarResult[]; fastest: { driverId: DriverId; time: number; lap: number } | null;
  weatherSummary: { rainShare: number; airAvg: number; trackAvg: number };
  sc: number; vsc: number; red: number; events: SimEvent[]; leaders: { idx: number; from: number; to: number }[];
  rubberEnd: number; duration: number;
  /** órdenes de equipo de la carrera, propias y ajenas. done: el cambio se hizo de verdad; reason: por qué se pidió */
  orders?: { lap: number; teamId: TeamId; order: 'swap' | 'hold' | 'free'; front: number; back: number; accepted: boolean; done: boolean; reason?: string }[];
}

export interface SessionSim {
  readonly config: SessionConfig;
  readonly time: number;
  readonly finished: boolean;
  /** avanza en ticks fijos internos (0,1 s); dt en segundos simulados */
  step(dt: number): void;
  /** objeto reutilizado entre llamadas: copiar lo que se quiera guardar */
  frame(): SessionFrame;
  command(cmd: SessionCommand): CommandResult;
  decide(decisionId: string, optionId: string): CommandResult;
  drainEvents(): SimEvent[];
  forecast(): WeatherForecast;
  strategies(car: number): StrategyPlan[];
  /** predicción para la interfaz: ventana de parada, undercut, vueltas hasta caída de goma */
  insight(car: number): { pitWindow: [number, number] | null; undercut: { target: number; gain: number; /** chance 0-1 de ganarle el puesto si contesta 1 a 4 vueltas después */ chance: number } | null; rejoinPos: number; rejoinGapAhead: number; rejoinGapBehind: number; tyreCliffLap: number; expectedFinish: number;
    /** 8 de cada 10 veces termina entre estos puestos */ finishRange?: [number, number]; /** puesto de llegada que el muro le ve a cada auto, por idx (0 = ya no corre) */ field?: number[] };
  /** ¿Y si…? Calcula con otras semillas y el pronóstico: nunca con el clima ni los incidentes reales */
  whatIf(car: number, q: { type: 'pitNow'; set: string } | { type: 'letPass' } | { type: 'pace'; mode: PaceMode } | { type: 'pitOnLap'; lap: number; set: string }): { pos: [number, number]; likely: number; risk: number; noteKey?: string };
  /** corre hasta el final sin dibujar (los autos del jugador quedan en manos del ingeniero) */
  runToEnd(): void;
  result(): SessionResult;
  save(): unknown;
}
export type CreateSession = (config: SessionConfig) => SessionSim;
export type RestoreSession = (config: SessionConfig, saved: unknown) => SessionSim;
