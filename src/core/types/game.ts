/**
 * Estado completo de la partida: JSON puro, serializable, con versión.
 * Cada subsistema es dueño de su rama. Nada de clases ni funciones acá adentro.
 */
import type {
  CareerStats, CarRatings, CircuitId, DriverAttrs, DriverId, PuId, PuRatings, RawContract, RawPu, RawRound, SessionKey,
  StaffAttrs, StaffId, StaffRole, TeamId,
} from './data';
import type { CarSetup, PuElementState, SessionResult, SetupKnowledge, StrategyPlan, TyreSetState } from './session';

export type { StaffAttrs, StaffRole } from './data';
export const SAVE_VERSION = 1;
export type ISODate = string; // YYYY-MM-DD
export type Id = string;

// ───────────── Personas ─────────────
export interface Contract extends RawContract {
  team: TeamId; from: number;
  signedOn: ISODate;
  bonusWinM?: number; bonusPodiumM?: number; bonusPointM?: number; bonusTitleM?: number;
  releaseClauseM?: number;
  /** cláusula de salida: el piloto puede irse si el equipo queda peor que esta posición */
  exitBelowPos?: number;
  optionYear?: boolean;       // opción del equipo por un año más
  loanFrom?: TeamId;
}
export interface MoraleEvent { date: ISODate; delta: number; reasonKey: string; vars?: Record<string, string | number> }

export interface Driver {
  id: DriverId; first: string; last: string; code: string; number?: number; nat: string; birth: ISODate; gender?: 'm' | 'f';
  attrs: DriverAttrs; potential: number; aggression: number; marketability: number; traits: string[];
  helmet: [string, string, string]; fictional?: boolean;
  series: 'F1' | 'F2' | 'F3' | 'FREE' | 'OTHER' | 'RETIRED'; seriesTeam?: string; academy?: TeamId;
  contract?: Contract; nextContract?: Contract;
  morale: number; confidence: number; form: number;       // 0-100
  fatigue: number; injury?: { until: ISODate; desc: string; severity: number };
  superLicence: { year: number; points: number }[]; penaltyPoints: { date: ISODate; points: number }[]; banned?: number;
  career: CareerStats; seasons: { year: number; series: string; team: string; pos?: number; points: number; wins: number; podiums: number; poles: number }[];
  trackKnowledge: Record<CircuitId, number>;
  relTeam: number; relMate: number;                        // -100..100
  wants: { roleFirst: boolean; winning: number; money: number; loyalty: number; project: number }; // pesos 0-1
  scouted: number;                                         // 0-1: cuánto conoce el jugador los atributos reales
  moraleLog: MoraleEvent[];
  growthRate: number; peakAge: number; retireIntent: number;
}

export interface Staff {
  id: StaffId; name: string; nat: string; birth: ISODate; role: StaffRole; attrs: StaffAttrs;
  team?: TeamId; engineerOf?: DriverId; contract?: { salaryM: number; until: number; from: number }; next?: { team: TeamId; from: ISODate };
  gardeningUntil?: ISODate; morale: number; traits: string[]; fictional?: boolean; scouted: number;
}

// ───────────── Auto y desarrollo ─────────────
export type PartType = 'frontWing' | 'rearWing' | 'floor' | 'sidepods' | 'suspension' | 'brakes' | 'gearbox' | 'chassis';
/** Aporte de una pieza a cada área de CarRatings. La suma de piezas + PU + plantel = CarRatings del auto. */
export type PartStats = Partial<Record<keyof CarRatings, number>>;

export interface PartDesign {
  id: Id; type: PartType; name: string; year: number; version: number; stats: PartStats;
  weightKg: number; reliability: number;          // 0-100
  unitCostM: number; buildDays: number; createdOn: ISODate; introducedRound?: number;
  /** lo prometido por túnel/CFD frente a lo real: se descubre en pista */
  expected: PartStats; correlated: boolean;
  legality: number;                               // 0-100; bajo = riesgo de directiva o protesta
  trackType?: 'high' | 'low';                     // pieza de circuito (baja carga Monza, alta Mónaco)
  /** 0-1: cuánto se validó en pista. Con 1 hay veredicto. */
  verified?: number;
  /** resultado de la validación: anda, anda a medias, o no anda */
  verdict?: 'ok' | 'partial' | 'fail';
  /** lo medido en pista (aporte total, como `stats`). Es lo que se muestra cuando existe. */
  measured?: PartStats;
  /** enfoque con que se diseñó */
  focus?: ProjectFocus;
  /** ambición con que se diseñó */
  ambition?: 'minor' | 'major' | 'concept';
  /** fecha de homologación (ensayos de choque de trompa y monocasco) */
  homologatedOn?: ISODate;
  /** diseño retirado por ilegal u obsoleto: no se puede montar ni fabricar */
  withdrawn?: boolean;
  /** diseño del que evoluciona */
  baseId?: Id;
  /** se diseñó o fabricó apurado */
  rushed?: boolean;
}
export interface PartUnit { id: Id; designId: Id; condition: number; km: number; fittedTo?: 0 | 1; readyOn?: ISODate; /** rota: no se puede montar hasta repararla */ broken?: boolean }

export type ProjectFocus = 'peak' | 'balanced' | 'reliability' | 'weight' | 'following' | 'tyres';
export interface DevProject {
  id: Id; type: PartType; forYear: number; focus: ProjectFocus; ambition: 'minor' | 'major' | 'concept';
  trackType?: 'high' | 'low'; targetAreas: (keyof CarRatings)[];
  startedOn: ISODate; stage: 'concept' | 'cfd' | 'tunnel' | 'design' | 'manufacture' | 'done';
  progress: number; workTotal: number; workDone: number; atrPerWeek: number; engineers: number;
  costM: number; spentM: number; expected: PartStats; confidence: number; eta: ISODate; rush: boolean; designId?: Id;
  /** corridas de túnel ya consumidas */
  runsUsed?: number;
  /** cálculos de CFD ya consumidos */
  cfdUsed?: number;
  /** 0-1: cuánto se estira el reglamento */
  legalityRisk?: number;
  /** unidades que se fabrican al terminar el diseño */
  qty?: number;
  /** OCULTO: la verdad física del proyecto, fijada al empezar */
  hidden?: { mult: number; corr: 'ok' | 'partial' | 'fail'; factor: number };
  /** fecha para la que se apunta el estreno */
  targetRound?: number;
  /** motivo por el que está frenado hoy, si lo está */
  blocked?: 'noRuns' | 'noCfd' | 'noMoney' | 'shutdown' | 'homologation';
  /** día en que terminó o se canceló */
  closedOn?: ISODate;
}

export interface FacilityState { level: number; condition: number; upgrading?: { to: number; doneOn: ISODate; costM: number } }
export type FacilityKey = 'windTunnel' | 'cfd' | 'simulator' | 'factory' | 'designOffice' | 'pitTraining' | 'academy' | 'hq';

export interface PuSupply { pu: PuId; until: number; costM: number; works: boolean }
export interface PuMaker extends RawPu {
  ratings: PuRatings; development: { focus: 'power' | 'ers' | 'reliability'; progress: number }; aduo: { eligible: boolean; upgradesLeft: number; gapPct: number }; budgetM: number; active: boolean;
}

export interface CarSlot {
  driverId: DriverId | null; number: number;
  fitted: Partial<Record<PartType, Id>>;          // PartUnit id
  puPool: PuElementState[]; puActive: Partial<Record<PuElementState['type'], number>>; // índice en puPool
  gearboxWear: number; gridPenalty: number; pitLaneStart?: boolean;
  setup: CarSetup; setupKnowledge: SetupKnowledge; setupMemory: Record<CircuitId, CarSetup>;
  tyreSets: TyreSetState[];
}

// ───────────── Finanzas ─────────────
export type LedgerCat =
  | 'prize' | 'sponsor' | 'owner' | 'merch' | 'engineSales' | 'driverSales' | 'other_in'
  | 'salDrivers' | 'salStaff' | 'salEngineers' | 'development' | 'manufacture' | 'pu' | 'facilities' | 'facilityBuild' | 'logistics' | 'hospitality' | 'entryFee'
  | 'crash' | 'academy' | 'scouting' | 'fines' | 'interest' | 'marketing' | 'politics' | 'other_out';
export interface LedgerEntry { date: ISODate; cat: LedgerCat; amountM: number; inCap: boolean; noteKey?: string; vars?: Record<string, string | number> }

export interface SponsorObjective { key: 'finishAbove' | 'pointsInRace' | 'podiums' | 'wins' | 'qTop10' | 'constructorsPos' | 'beatTeam' | 'media' | 'noDnf'; target: number; by: 'race' | 'season'; ref?: string; bonusM: number; penaltyM: number; progress: number; done?: boolean; failed?: boolean }
export interface SponsorDeal { id: Id; sponsorId: Id; tier: 'title' | 'major' | 'minor' | 'supplier'; annualM: number; from: number; until: number; objectives: SponsorObjective[]; satisfaction: number; slot: number }
export interface SponsorOffer extends SponsorDeal { expires: ISODate; rounds: number; demands: number }

export interface Finance {
  cashM: number; ledger: LedgerEntry[]; months: { ym: string; inM: number; outM: number; cashM: number }[];
  capSpentM: number; capLimitM: number; capReports: { year: number; spentM: number; limitM: number; verdict: 'ok' | 'procedural' | 'minor' | 'material'; penaltyKey?: string }[];
  loan?: { principalM: number; ratePct: number; until: ISODate; monthlyM: number };
  deals: SponsorDeal[]; offers: SponsorOffer[];
  ownerBudgetM: number; budgetPlan: Partial<Record<LedgerCat, number>>;
}

// ───────────── Equipos ─────────────
export interface Team {
  id: TeamId; name: string; fullName: string; shortCode: string; nat: string; base: { city: string; country: string; lat: number; lon: number };
  colors: { primary: string; secondary: string; accent: string; text: string }; livery: string; custom?: boolean;
  isPlayer: boolean; chassis: string; reputation: number; fanbase: number; prestige: number;
  pu: PuSupply; nextPu?: PuSupply;
  drivers: [DriverId | null, DriverId | null]; reserve: DriverId | null; academy: DriverId[];
  staff: StaffId[]; engineers: number;               // plantel técnico general (cantidad)
  facilities: Record<FacilityKey, FacilityState>;
  cars: [CarSlot, CarSlot]; designs: PartDesign[]; units: PartUnit[]; projects: DevProject[];
  /** saber acumulado para el auto del año próximo, 0-100 por área */
  nextCar: { focusPct: number; knowledge: PartStats; launched?: boolean; /** I7 filosofía del auto siguiente: se revela en los tests */ concept?: { id: 'bold' | 'balanced' | 'safe'; chosenOn: ISODate; switched: number; revealed?: boolean } };
  atr: { pct: number; runsLeft: number; cfdLeft: number; periodEnds: ISODate };
  finance: Finance;
  pit: { skill: number; consistency: number; fatigue: number; training: 'speed' | 'consistency' | 'rest'; best: number; history: number[] };
  relFIA: number; relTeams: Record<TeamId, number>; politicalCapital: number;
  board: { confidence: number; targetPos: number; targetKey: string; longTerm: { key: string; by: number; target: number }[]; ultimatum?: ISODate; history: { date: ISODate; delta: number; reasonKey: string }[] };
  history: { year: number; pos: number; points: number; wins: number; podiums: number; poles: number; drivers: DriverId[] }[];
  titles: { constructors: number; drivers: number };
  aiProfile: { risk: number; spend: number; patience: number; devFocusNext: number; youth: number };
  teamOrders: 'none' | 'situational' | 'firstDriver'; houseRules?: HouseRules;
  /** I3 confianza del muro en el jefe (0-100) y últimas desautorizaciones */
  wall: { authority: number; overrides: { date: ISODate; round: number; right: boolean | null }[] };
  /** M7 excepciones al toque de queda usadas en el período */
  curfew: { used: number; allowed: number };
  /** datos fuera de temporada */
  bankruptRisk: number;
  /** estado técnico extendido (tipos y reglas de lectura en mgmt/tech/augment.ts); lo crea tech.init */
  tech?: import('../mgmt/tech/augment').TeamTech;
}

// ───────────── Temporada ─────────────
export interface StandingRow { id: string; points: number; wins: number; podiums: number; poles: number; positions: number[] /* cantidad de 1º,2º,... */; perRound: (number | null)[]; pos: number; /** puesto en el campeonato después de cada fecha (con el desempate oficial); falta en los años archivados antes del 25-12-2026 */ posRound?: (number | null)[] }
export interface RoundState extends RawRound {
  status: 'future' | 'live' | 'done' | 'cancelled'; results: Partial<Record<SessionKey, SessionResult>>; grid?: DriverId[]; sprintGrid?: DriverId[];
  weatherSeed: number; summaryKey?: string;
}
export interface Season {
  year: number; rounds: RoundState[]; drivers: StandingRow[]; teams: StandingRow[]; current: number; // índice de la próxima fecha
  phase: 'preseason' | 'testing' | 'season' | 'summerBreak' | 'postseason';
  testing: { days: { date: ISODate; done: boolean; times?: { id: DriverId; time: number; laps: number }[] }[] };
  puAllocation: Partial<Record<PuElementState['type'], number>>;
}
export interface Regulations {
  year: number; costCapM: number; minMassKg: number; mgukKW: number; iceKW: number; harvestMJ: number; atrTable: number[];
  points: number[]; sprintPoints: number[]; sprints: number; mandatoryRookieFP1: number; curfew: boolean;
  /** multiplicadores por área tras cambios de reglas (reacomodan la parrilla) */
  reset: Partial<Record<keyof CarRatings, number>>; extra: Record<string, number | string | boolean>;
}

// ───────────── Fin de semana ─────────────
export interface WeekendState {
  round: number; stage: 'briefing' | 'garage' | 'live' | 'debrief' | 'done'; nextSession: SessionKey; sessions: SessionKey[]; done: SessionKey[];
  rubber: number; objective: { key: string; target: number }; parcFerme: boolean; scrutineering: { key: string; car: 0 | 1 }[];
  strategies: [StrategyPlan[] | null, StrategyPlan[] | null]; chosen: [StrategyPlan | null, StrategyPlan | null];
  practiceGain: { setup: [number, number]; tyres: [number, number]; aero: number };
  /** M8 huecos del fin de semana del jefe */ slots?: { id: Id; activity: string; target?: string; done: boolean; outcomeKey?: string }[];
  heatHazard?: boolean; rainHazard?: boolean; provisional?: { docs: { no: number; time: string; key: string; vars: Record<string, string | number> }[]; final: boolean };
  /** I5 documentos de novedades del viernes */ updates?: { team: TeamId; part: PartType; reasonKey: string }[];
  rookieFP1?: DriverId; paddockEvents: Id[]; liveSave?: unknown; lastResult?: SessionKey;
}

// ───────────── Mercado y negociación ─────────────
export interface Negotiation {
  id: Id; kind: 'driver' | 'staff' | 'pu' | 'sponsor'; target: string; team: TeamId; startedOn: ISODate; round: number; patience: number; // 0-100
  ask: Record<string, number | string | boolean>; lastOffer?: Record<string, number | string | boolean>; mood: number; status: 'open' | 'agreed' | 'broken' | 'expired'; rivals: TeamId[]; replyOn?: ISODate; log: { date: ISODate; who: 'us' | 'them'; textKey: string; vars?: Record<string, string | number> }[];
}
export interface Rumor { id: Id; date: ISODate; key: string; vars: Record<string, string | number>; truth: number; about: string[] }
export interface ScoutReport { id: Id; driverId: DriverId; date: ISODate; precision: number; notesKeys: string[]; projected: [number, number] }
export interface ScoutAssignment { scoutId: StaffId; target: { type: 'series' | 'region' | 'driver'; id: string }; until: ISODate; progress: number }

export interface JuniorSeason { year: number; f2: JuniorSeries; f3: JuniorSeries }
export interface JuniorSeries { rounds: { circuit: CircuitId; date: ISODate; done: boolean; results?: { sprint: DriverId[]; feature: DriverId[]; pole: DriverId } }[]; standings: { id: DriverId; points: number; wins: number; podiums: number }[]; teams: { id: string; points: number; drivers: DriverId[] }[] }

// ───────────── Mundo: correo, prensa, política ─────────────
export type InboxKind = 'info' | 'decision' | 'report' | 'offer' | 'board' | 'fia' | 'press' | 'staff' | 'driver' | 'sponsor' | 'academy' | 'result';
export interface Choice { id: string; label: string; hint?: string; effects?: EffectSpec[]; action?: string }
/** efecto declarativo que interpreta mgmt/effects.ts */
export interface EffectSpec { type: 'morale' | 'confidence' | 'cash' | 'board' | 'reputation' | 'fanbase' | 'relTeam' | 'relFIA' | 'politicalCapital' | 'relDriver' | 'staffMorale' | 'sponsorSat' | 'devBoost' | 'legality' | 'flag' | 'pitSkill' | 'fatigue'; target?: string; value: number; reasonKey?: string }
export interface InboxItem {
  id: Id; date: ISODate; kind: InboxKind; from: string; fromRole: string; subject: string; body: string; read: boolean; urgent?: boolean;
  choices?: Choice[]; chosen?: string; expires?: ISODate; defaultChoice?: string; link?: { screen: string; id?: string }; vars?: Record<string, string | number>;
}
export interface NewsItem { id: Id; date: ISODate; outlet: string; headline: string; body: string; tone: number; about: string[]; big?: boolean; reactions?: { user: string; text: string; likes: number }[] }
export interface PressConference { id: Id; date: ISODate; context: string; questions: { id: Id; outlet: string; text: string; options: { id: string; tone: 'calm' | 'bold' | 'honest' | 'evasive' | 'attack'; text: string; effects: EffectSpec[] }[]; answered?: string }[]; done: boolean }

export interface RuleProposal { id: Id; key: string; title: string; body: string; proposer: TeamId | 'fia' | 'fom'; openedOn: ISODate; votesOn: ISODate; effectiveYear: number; stances: Record<TeamId, number>; playerVote?: 'yes' | 'no' | 'abstain'; lobby: Record<TeamId, number>; status: 'open' | 'passed' | 'rejected'; impact: Record<string, number | string | boolean>; threshold: number }
export interface Investigation { id: Id; date: ISODate; accused: TeamId; by: TeamId | 'fia'; subject: PartType | 'cap' | 'espionage' | 'pu' | 'procedure'; evidence: number; resolvesOn: ISODate; status: 'open' | 'guilty' | 'cleared' | 'settled'; penaltyKey?: string }
export interface IntelOp { id: Id; target: TeamId; type: 'photos' | 'gps' | 'poach' | 'leak'; startedOn: ISODate; endsOn: ISODate; risk: number; status: 'running' | 'success' | 'failed' | 'caught'; result?: string }
export interface Politics { proposals: RuleProposal[]; investigations: Investigation[]; intel: IntelOp[]; directives: { date: ISODate; key: string; title: string; body: string; affects: PartType[]; }[]; concorde: { until: number; shares: number[] } }

export interface Scenario { id: string; startedOn: ISODate; deadline?: ISODate; goals: { key: string; target: number; progress: number; done: boolean }[]; status: 'active' | 'won' | 'lost'; medal?: 'bronze' | 'silver' | 'gold' }
export interface Achievement { id: string; date: ISODate }

export interface Manager {
  name: string; nat: string; avatar: string; background: 'engineer' | 'exDriver' | 'business' | 'strategist' | 'journalist'; reputation: number;
  salaryM: number; contractUntil: number; skills: Record<'technical' | 'negotiation' | 'media' | 'politics' | 'motivation' | 'strategy', number>; xp: number; perks: string[];
  career: { year: number; team: TeamId; pos: number; wins: number; podiums: number; reason?: string }[]; jobOffers: { team: TeamId; salaryM: number; until: number; expires: ISODate }[]; unemployed?: boolean;
}

// ───────────── El oficio: agenda del jefe de equipo e historias ─────────────
export type AgendaActivity =
  | 'factoryWalk' | 'techMeeting' | 'driverOneOnOne' | 'driverDinner' | 'allHands' | 'boardMeeting' | 'ownerCall' | 'sponsorEvent' | 'sponsorHunt'
  | 'mediaDay' | 'exclusiveInterview' | 'fiaMeeting' | 'teamPrincipalsLunch' | 'lobby' | 'recruit' | 'academyVisit' | 'pitStopPractice' | 'simulatorSession'
  | 'financeReview' | 'puSupplierVisit' | 'strategyReview' | 'fanEvent' | 'rest';
export interface AgendaSlot { id: Id; activity: AgendaActivity; target?: string; week: ISODate; done: boolean; outcomeKey?: string; vars?: Record<string, string | number> }
/** Las horas del jefe de equipo son el recurso más escaso: pocas ranuras por semana (menos en semana de carrera) */
export interface Agenda { week: ISODate; slots: number; planned: AgendaSlot[]; energy: number; log: AgendaSlot[] }

/** Historia encadenada (pelea de pilotos, fuga del director técnico, crisis de resultados, venta del equipo…) */
export interface Storyline { id: Id; key: string; stage: string; startedOn: ISODate; nextOn: ISODate; actors: string[]; vars: Record<string, string | number | boolean>; heat: number; done?: boolean; outcomeKey?: string }

export interface TeamClimate { factoryMorale: number; pressure: number; unity: number; leaks: number }

/** I1 cuaderno del jefe: toda decisión de peso vuelve semanas después con previsto, real y causa */
export interface DecisionRecord {
  id: Id; date: ISODate; kind: 'signing' | 'release' | 'part' | 'focus' | 'concept' | 'vote' | 'promise' | 'override' | 'strategy' | 'sponsor' | 'facility' | 'pu' | 'press' | 'story' | 'other';
  summaryKey: string; vars: Record<string, string | number>; alternatives: string[];
  expected: { metric: string; value: number; lo?: number; hi?: number }; reviewOn: ISODate;
  actual?: number; verdict?: 'better' | 'asExpected' | 'worse' | 'unknown'; causeKey?: string; reviewed?: boolean;
}
/** I9 libro de compromisos: condición medible, plazo y avance visibles para las dos partes */
export interface Commitment {
  id: Id; to: { kind: 'driver' | 'staff' | 'board' | 'sponsor' | 'press' | 'team'; id: string }; madeOn: ISODate; textKey: string; vars: Record<string, string | number>;
  metric: string; target: number; progress: number; due: ISODate; status: 'open' | 'kept' | 'broken' | 'renegotiated' | 'void'; warned?: boolean;
}
/** M12 documental del año */
export interface Moment { date: ISODate; weight: number; key: string; vars: Record<string, string | number>; round?: number }
/** I6 horizonte: lo que madura pronto */
export interface HorizonItem { when: 'week' | 'races' | 'year'; date?: ISODate; round?: number; key: string; vars: Record<string, string | number>; link?: { screen: string; id?: string }; weight: number }
/** M4 cuenta de aciertos de las probabilidades que mostramos */
export interface OddsLedger { buckets: { p: number; shown: number; hit: number }[] }
/** M1 las ocho voces fijas de la fábrica (ficticias) */
export interface FactoryVoice { id: Id; role: 'cabinet' | 'pressChief' | 'chiefMechanic' | 'truckDriver' | 'composites' | 'telemetry' | 'cook' | 'tunnel'; name: string; gender: 'm' | 'f'; quirkKey: string; bond: number; memory: { date: ISODate; key: string }[]; gone?: ISODate }
/** M3 reglas internas entre compañeros, firmadas en pretemporada */
export interface HouseRules { signedOn: ISODate; pitPriority: 'ahead' | 'first' | 'alternate'; swapBackAfterBadStop: boolean; racing: 'free' | 'noContact' | 'holdAfterStops'; newParts: 'ahead' | 'first' | 'alternate'; broken: { date: ISODate; rule: string; by: string }[] }

/** Explicación de un resultado o de un cambio: se muestra al jugador */
export interface Explanation { key: string; weight: number; vars?: Record<string, string | number>;
  /** efecto en segundos de carrera o en puestos */ seconds?: number; places?: number; /** pantalla donde se arregla */ link?: { screen: string; id?: string };
  /** contra qué se cuentan los puestos. `expected`: el puesto que daban auto, motor y piloto ese día (viene en `vars.esperado` y `vars.final`); la suma de las causas da esperado − final */ vs?: 'expected' }

export interface ScheduledEvent { date: ISODate; type: string; data?: Record<string, unknown>; id: Id }

export type DelegateArea = 'setup' | 'strategy' | 'parts' | 'pu' | 'sponsors' | 'press' | 'scouting' | 'pitTraining' | 'manufacture' | 'staff';
export interface DelegateRule { mode: 'yo' | 'resolve' | /** retirado el 25-12-2026: al abrir la partida pasa a 'yo' o 'resolve' (save.ts). Se borra de acá cuando `opciones/delegar.ts` deje de nombrarlo */ 'consultame'; maxM?: number; notIf?: ('armonia' | 'legalidad' | 'tope')[] }

export interface GameSettings {
  difficulty: 'accesible' | 'realista' | 'exigente' | 'leyenda'; autosave: boolean; rookieHelp: boolean;
  /** I4: delegar con condiciones */
  delegate: Record<DelegateArea, DelegateRule>;
  stopOn: Record<InboxKind, boolean>;
}

export interface GameState {
  version: number; id: Id; name: string; seed: number; rng: number; createdOn: string; playedMin: number;
  date: ISODate; year: number; mode: 'career' | 'newTeam' | 'scenario';
  playerTeam: TeamId; manager: Manager; settings: GameSettings;
  teams: Record<TeamId, Team>; teamOrder: TeamId[]; drivers: Record<DriverId, Driver>; staff: Record<StaffId, Staff>; puMakers: Record<PuId, PuMaker>;
  season: Season; regs: Regulations; nextRegs: Regulations; weekend: WeekendState | null;
  archive: { year: number; drivers: StandingRow[]; teams: StandingRow[]; rounds: { circuit: CircuitId; gpName: string; /** día de la carrera; falta en los años archivados antes del 25-12-2026 */ date?: ISODate; winner: DriverId; pole: DriverId; fastest: DriverId; podium: DriverId[]; sprintWinner?: DriverId }[]; awards: Record<string, string> }[];
  market: { negotiations: Negotiation[]; rumors: Rumor[]; scouting: ScoutAssignment[]; reports: ScoutReport[]; transferLog: { date: ISODate; who: string; from?: TeamId; to?: TeamId; kind: string; salaryM?: number }[] };
  agenda: Agenda; storylines: Storyline[]; climate: TeamClimate; debriefs: Record<string, Explanation[]>;
  decisions: DecisionRecord[]; commitments: Commitment[]; moments: Moment[]; odds: OddsLedger; voices: FactoryVoice[];
  juniors: JuniorSeason; inbox: InboxItem[]; news: NewsItem[]; press: PressConference | null; politics: Politics;
  scenario?: Scenario; achievements: Achievement[]; events: ScheduledEvent[]; flags: Record<string, number | string | boolean>;
  records: Record<string, { value: number; holder: string; date: ISODate }>;
  nextId: number;
  /** rama del negocio: dueños, premios, contratos, libro. Tipos en mgmt/business/state.ts */
  biz?: import('../mgmt/business/state').BizState;
}

// ───────────── Resultado de acciones y avance ─────────────
export type ActionResult<T = undefined> = { ok: true; value: T; messageKey?: string } | { ok: false; reason: string };
/** Por qué se detuvo el avance del calendario */
export interface AdvanceStop { reason: 'decision' | 'weekend' | 'news' | 'testing' | 'seasonEnd' | 'fired' | 'dayLimit' | 'negotiation' | 'press' | 'scenario'; ref?: string; date: ISODate }
