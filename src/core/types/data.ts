/**
 * Formas de los datos estáticos (src/core/data/json/*.json).
 * Los producen los agentes de investigación; los consume newgame.ts y el motor.
 * Unidades: M = millones de USD, kg, m, s, km/h, °C. Atributos en escala 0-100.
 */

export type TeamId = string;      // 'mercedes','ferrari','mclaren','redbull','racingbulls','alpine','haas','audi','williams','astonmartin','cadillac'
export type DriverId = string;    // slug: 'max-verstappen'
export type StaffId = string;
export type CircuitId = string;   // slug estable: 'albert-park','shanghai','suzuka','bahrain','jeddah','miami','montreal','monaco','barcelona','red-bull-ring','silverstone','spa','hungaroring','zandvoort','monza','madring','baku','singapore','cota','mexico','interlagos','las-vegas','lusail','yas-marina','portimao','istanbul','imola','paul-ricard','hockenheim','nurburgring','sepang','buenos-aires','kyalami','estoril','mugello','magny-cours','indianapolis'
export type PuId = string;        // 'mercedes','ferrari','rbpt-ford','honda','audi', 'gm' (futuro)

export type Compound = 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
export type TyreSet = 'S' | 'M' | 'H' | 'I' | 'W';

/** Atributos de piloto 0-100. 60-66 = nivel F2 medio, 75 = F1 sólido, 90+ = élite. */
export interface DriverAttrs {
  pace: number;          // vuelta de clasificación
  racePace: number;      // ritmo en stint largo
  tyreMgmt: number;
  wet: number;
  overtaking: number;
  defending: number;
  consistency: number;   // menos errores y menos varianza
  starts: number;
  energyMgmt: number;    // uso de batería / modo adelantamiento 2026
  feedback: number;      // puesta a punto y desarrollo
  adaptability: number;  // circuitos y autos nuevos
  composure: number;     // presión
  fitness: number;
}

export interface CareerStats {
  starts: number; wins: number; podiums: number; poles: number; fastestLaps: number;
  points: number; titles: number; bestFinish?: number;
}

export interface RawContract {
  /** temporada (año) hasta la que corre inclusive, según lo sabido en enero de 2026 */
  until: number;
  salaryM: number;       // salario anual estimado
  role: 'first' | 'second' | 'equal' | 'reserve' | 'academy' | 'loan';
  notes?: string;
}

export interface RawDriver {
  id: DriverId; first: string; last: string; code: string; number?: number;
  nat: string;           // ISO 3166-1 alpha-2
  birth: string;         // YYYY-MM-DD
  attrs: DriverAttrs;
  potential: number;     // techo de media ponderada 0-100
  aggression: number;    // 0-100 estilo
  marketability: number; // 0-100
  traits: string[];      // ver docs/DESIGN.md#traits
  team?: TeamId;         // equipo F1 en 2026 (titular o reserva)
  series: 'F1' | 'F2' | 'F3' | 'FREE' | 'OTHER';
  seriesTeam?: string;   // equipo de F2/F3/otra categoría en 2026
  academy?: TeamId;      // academia F1 a la que pertenece
  superLicencePoints?: number;
  contract?: RawContract;
  career: CareerStats;   // F1, hasta fin de 2025 inclusive
  helmet: [string, string, string]; // 3 colores hex aproximados
}

export type StaffRole =
  | 'teamPrincipal' | 'technicalDirector' | 'headAero' | 'chiefDesigner' | 'headPerformance'
  | 'headStrategy' | 'sportingDirector' | 'raceEngineer' | 'pitCrewChief' | 'commercialDirector'
  | 'academyDirector' | 'scout' | 'headPU';

export interface StaffAttrs {
  aero: number; mech: number; innovation: number; leadership: number; strategy: number;
  communication: number; negotiation: number; scouting: number; reliability: number;
}

export interface RawStaff {
  id: StaffId; name: string; nat: string; birth?: string; role: StaffRole;
  team?: TeamId; engineerOf?: DriverId;
  attrs: StaffAttrs; salaryM: number; until?: number; traits?: string[];
}

/**
 * Rendimiento del auto por área. Escala abierta: 0 = auto apenas legal del reglamento 2026,
 * 100 = lo mejor concebible con ese reglamento. El mejor auto a comienzos de 2026 ronda 70-78;
 * el peor, 45-52.
 */
export interface CarRatings {
  aeroLow: number;    // carga en curva lenta
  aeroMid: number;
  aeroHigh: number;   // carga en curva rápida
  dragEff: number;    // baja resistencia en recta (modo recta)
  mech: number;       // agarre mecánico, tracción, bordillos
  brakes: number;
  tyreDeg: number;    // 100 = cuida mucho el neumático
  tyreWarm: number;   // 100 = calienta rápido
  cooling: number;
  following: number;  // 100 = pierde poco en aire sucio
  reliability: number;
  weightOver: number; // kg sobre el mínimo (no es escala 0-100)
}

export interface PuRatings {
  icePower: number; ersDeploy: number; ersHarvest: number; reliability: number;
  driveability: number; fuelEff: number; weight: number;
}

export interface RawPu {
  id: PuId; name: string; maker: string; nat: string; ratings: PuRatings;
  customers: TeamId[]; worksTeam?: TeamId; costM: number; entryYear: number;
}

export interface RawTeam {
  id: TeamId; name: string; fullName: string; shortCode: string; nat: string;
  base: { city: string; country: string; lat: number; lon: number };
  chassis: string; pu: PuId;
  colors: { primary: string; secondary: string; accent: string; text: string; /** color de cronometraje en tablas y mapa */ timing?: string };
  principal: string; owner: string; founded: number;
  /** ritmo real 2026: déficit medio de clasificación en % respecto del más rápido */
  pace2026: { startGapPct: number; endGapPct: number; notes: string };
  car: CarRatings;       // nivel al inicio de 2026
  reputation: number;    // 0-100
  budgetM: number;       // presupuesto operativo total anual estimado
  cashM: number;
  boardExpectation: number;  // posición de constructores esperada en 2026
  facilities: { windTunnel: number; cfd: number; simulator: number; factory: number; designOffice: number; pitTraining: number; academy: number; hq: number }; // 1-10
  pitStopAvg: number;    // s, media de parada 2025/2026
  results2025: { position: number; points: number };
  results2026: { position: number; points: number }; // sólo para calibrar, nunca se muestra
  titles: { constructors: number; drivers: number };
  sponsorsAppeal: number; // 0-100
  fanbase: number;        // 0-100
}

export type SessionKey = 'FP1' | 'FP2' | 'FP3' | 'SQ' | 'SPRINT' | 'Q' | 'RACE';

export interface RawRound {
  round: number; circuit: CircuitId; gpName: string; country: string; nat: string;
  dates: [string, string];           // primer y último día, YYYY-MM-DD
  sprint: boolean;
  compounds: [Compound, Compound, Compound]; // duro, medio, blando
  raceStartLocal: string;            // 'HH:MM'
}

export interface RawCircuit {
  id: CircuitId; name: string; shortName: string; city: string; country: string; nat: string;
  lat: number; lon: number; altitude: number; tz: string;
  lengthM: number; laps: number; corners: number; clockwise: boolean; street: boolean;
  night: 'day' | 'dusk' | 'night';
  firstGp: number;
  /** vuelta de pole 2026 real (s); si no hubo, estimada con reglamento 2026 */
  refPole: number; refPoleSource: string;
  lapRecord?: { time: number; driver: string; year: number };
  pitLossGreen: number;       // s perdidos por parada en carrera normal (incluye 2.3 s detenido)
  pitSpeedLimit: 60 | 80;
  scProb: number;             // prob. de al menos un SC en carrera 0-1
  vscProb: number; redFlagProb: number;
  overtaking: number;         // 0 imposible – 100 muy fácil
  tyreWear: number;           // 0-100 abrasión + energía
  tyreThermal: number;        // 0-100
  brakeWear: number; powerSens: number; downforce: number; // 0-100
  gripEvolution: number;      // 0-100
  typicalStops: number;       // 1, 1.5, 2...
  overtakeSpots: string[];
  cornerNames: Record<string, string>; // {'1':'Abbey',...} sólo los que tienen nombre
  climate: { month: number; airMin: number; airMax: number; trackMax: number; rainProb: number; humidity: number; wind: number }[]; // meses en los que hubo o puede haber GP
  history: string;            // 1-2 frases en español
}
