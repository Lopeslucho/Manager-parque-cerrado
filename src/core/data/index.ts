/**
 * Carga tipada de los datos reales. Los JSON los generan los agentes de datos; acá sólo se tipan e indexan.
 * Mientras un archivo no exista se usa el de tests/fixtures/data (marcado FIXTURE).
 */
import type {
  CircuitId, DriverId, PuId, RawCircuit, RawDriver, RawPu, RawRound, RawStaff, RawTeam, Regulations, SessionKey, SessionRules, SponsorObjective, TeamId,
} from '../types';
import teamsJson from '../../../tests/fixtures/data/teams.json'; // FIXTURE
import driversJson from '../../../tests/fixtures/data/drivers.json'; // FIXTURE
import staffJson from '../../../tests/fixtures/data/staff.json'; // FIXTURE
import puJson from '../../../tests/fixtures/data/pu.json'; // FIXTURE
import regsJson from '../../../tests/fixtures/data/regs.json'; // FIXTURE
import sponsorsJson from '../../../tests/fixtures/data/sponsors.json'; // FIXTURE
import juniorsJson from '../../../tests/fixtures/data/juniors.json'; // FIXTURE
import juniorSeriesJson from '../../../tests/fixtures/data/juniorSeries.json'; // FIXTURE
import namesJson from '../../../tests/fixtures/data/names.json'; // FIXTURE
import cal2026Json from '../../../tests/fixtures/data/calendar2026.json'; // FIXTURE
import cal2027Json from '../../../tests/fixtures/data/calendar2027.json'; // FIXTURE
import circuitsJson from '../../../tests/fixtures/data/circuits.json'; // FIXTURE
import sessionTimesJson from '../../../tests/fixtures/data/sessionTimes.json'; // FIXTURE
import historyJson from './json/history.json';

// ───────────── Formas propias de estos archivos ─────────────
export interface RawSponsor {
  id: string; name: string; sector: string; nat: string; tier: 'title' | 'major' | 'minor' | 'supplier'; valueM: [number, number]; minReputation: number;
  prestige: number; prefers: SponsorObjective['key'][]; style: string[]; region: string; risk: number; colors: [string, string];
}
export interface RegsData {
  seasons: Record<string, Regulations>; sessionRules: Record<string, SessionRules>;
  sporting?: Record<string, unknown>; technical?: Record<string, unknown>; financial?: Record<string, unknown>; aero?: Record<string, unknown>;
}
/** day = días desde dates[0] de la ronda */
export interface SessionSlot { session: SessionKey; day: 0 | 1 | 2; start: string; minutes: number }
export interface QualiSegmentInfo { name: string; minutes: number; breakAfter: number; cars: number; eliminated: number; compound?: 'S' | 'M' }
export interface SessionTimes {
  normal: SessionSlot[]; sprint: SessionSlot[]; byCircuit: Partial<Record<string, Record<CircuitId, SessionSlot[]>>>;
  qualifying: QualiSegmentInfo[]; sprintQualifying: QualiSegmentInfo[]; raceMaxMinutes: number; raceMaxWithStopsMinutes: number; sprintMaxMinutes: number;
}
export type RecordKey = 'wins' | 'podiums' | 'poles' | 'fastestLaps' | 'points' | 'starts' | 'titles';
export interface HistRef { name: string; nat: string; id?: DriverId }
export interface HistoryData {
  meta: { source: string; through: number; notes: Record<string, string> };
  seasons: {
    year: number; driverChampion: { name: string; nat: string; constructor: string; id?: string }; constructorChampion: string | null; races: number;
    driversTop10: (HistRef & { constructor: string; points: number; wins: number })[]; constructorsTop10: { name: string; points: number; wins: number }[];
  }[];
  driverRecords: Record<RecordKey, (HistRef & { value: number; active: boolean })[]>;
  constructorRecords: Record<RecordKey, { name: string; nat: string; value: number; teamId?: TeamId }[]>;
  teamTotals: Record<TeamId, { name: string; wins: number; podiums: number; poles: number; fastestLaps: number; points: number; starts: number; titles: number; driverTitles: number; firstYear: number | null; predecessors: string[] }>;
  gpWinners: Record<CircuitId, { year: number; driver: string; constructor: string; pole: string; gp?: string }[]>;
  ageRecords: Record<'youngest' | 'oldest', Partial<Record<'win' | 'podium' | 'pole' | 'points' | 'fastestLap' | 'start' | 'title', (HistRef & { days: number; age: string; year: number; gp: string })[]>>>;
  curiosities: { key: string; title: string; unit?: string; note?: string; top: { name: string; value: number | string; detail?: string; id?: string }[] }[];
}

export interface JuniorSeriesInfo {
  name: string; cars: number; carsPerTeam: number; teams: { id: string; name: string; nat: string; colors: [string, string]; level: number }[];
  entries: { driver: DriverId; team: string; number: number }[];
  calendar2026: { round: number; circuit: CircuitId; dates: [string, string]; sprintDate: string; featureDate: string }[];
  calendar2026Planned?: JuniorSeriesInfo['calendar2026'];
  points: { sprint: number[]; feature: number[]; pole: number; fastestLap: number; fastestLapMaxPos: number }; reverseGrid: { race: 'sprint'; positions: number; from: 'qualifying' };
}
export interface JuniorSeriesData {
  f2: JuniorSeriesInfo; f3: JuniorSeriesInfo;
  superLicence: { minPoints: number; seasons: number; minAge: number; exceptionAge: number; fp1PointsMax: number; table: Record<string, number[]> };
  costs: { f2SeatM: number; f3SeatM: number; f2RangeM: [number, number]; f3RangeM: [number, number] };
}
export interface NameBank { nat: string; weight: number; firstM: string[]; firstF: string[]; last: string[] }

const as = <T>(x: unknown): T => x as T;
const index = <T extends { id: string }>(a: readonly T[]): Record<string, T> => Object.fromEntries(a.map(x => [x.id, x]));

export const TEAMS = as<RawTeam[]>(teamsJson);
/** Titulares, reservas y pilotos libres con pasado o interés para la F1. */
export const DRIVERS = as<RawDriver[]>(driversJson);
/** F2, F3 y promesas. */
export const JUNIORS = as<RawDriver[]>(juniorsJson);
export const STAFF = as<RawStaff[]>(staffJson);
export const PUS = as<RawPu[]>(puJson);
export const REGS = as<RegsData>(regsJson);
export const SPONSORS = as<RawSponsor[]>(sponsorsJson);
/** Equipos, inscriptos, puntos y calendarios de F2/F3, tabla de superlicencia y costos. */
export const JUNIOR_SERIES = as<JuniorSeriesData>(juniorSeriesJson);
/** Bancos de nombres por país para personas ficticias. */
export const NAMES = as<NameBank[]>(namesJson);
export const CALENDARS: Record<number, RawRound[]> = { 2026: as<RawRound[]>(cal2026Json), 2027: as<RawRound[]>(cal2027Json) };
export const CIRCUITS = as<RawCircuit[]>(circuitsJson);
export const SESSION_TIMES = as<SessionTimes>(sessionTimesJson);
export const HISTORY = as<HistoryData>(historyJson);

export const TEAM_BY_ID: Record<TeamId, RawTeam> = index(TEAMS);
export const DRIVER_BY_ID: Record<DriverId, RawDriver> = index([...DRIVERS, ...JUNIORS]);
export const CIRCUIT_BY_ID: Record<CircuitId, RawCircuit> = index(CIRCUITS);
export const PU_BY_ID: Record<PuId, RawPu> = index(PUS);
export const SPONSOR_BY_ID: Record<string, RawSponsor> = index(SPONSORS);
export const circuit = (id: CircuitId): RawCircuit => { const c = CIRCUIT_BY_ID[id]; if (!c) throw new Error(`Circuito desconocido: ${id}`); return c; };
