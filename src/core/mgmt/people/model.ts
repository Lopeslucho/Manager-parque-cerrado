/** Modelo de personas: medias, valor, salario, competitividad de equipos, superlicencia e interés. Sólo lee el estado. */
import type { Contract, Driver, DriverAttrs, DriverId, GameState, RawDriver, Team, TeamId } from '../../types';
import { ageAt, diffDays, monthOf, yearOf } from '../../util/dates';
import { avg, clamp } from '../../util/math';
import { allTeams, numFlag, teamStanding } from '../common';
import { JUNIOR_SERIES } from '../../data';
import type { CircuitId } from '../../types';

export type AttrKey = keyof DriverAttrs;
/** Peso de cada atributo en la media. Suma 1. */
export const WEIGHTS: Record<AttrKey, number> = {
  pace: 0.23, racePace: 0.21, tyreMgmt: 0.08, wet: 0.05, overtaking: 0.07, defending: 0.05, consistency: 0.10, starts: 0.03,
  energyMgmt: 0.05, feedback: 0.04, adaptability: 0.03, composure: 0.04, fitness: 0.02,
};
export const ATTR_KEYS = Object.keys(WEIGHTS) as AttrKey[];
export const overallOf = (a: DriverAttrs): number => { let t = 0; for (const k of ATTR_KEYS) t += WEIGHTS[k] * a[k]; return t; };
export const overall = (d: Driver | RawDriver): number => overallOf(d.attrs);
export const ageOf = (s: GameState, d: { birth: string }): number => ageAt(d.birth, s.date);
export const ageExact = (s: GameState, d: { birth: string }): number => diffDays(d.birth, s.date) / 365.25;
export const has = (d: { traits: string[] }, t: string): boolean => d.traits.includes(t);

// ───────────── Datos de F2/F3 ─────────────
export interface JuniorSeriesData {
  name: string; cars: number; carsPerTeam: number;
  teams: { id: string; name: string; nat: string; colors: [string, string]; level: number }[];
  entries: { driver: DriverId; team: string; number: number }[];
  calendar2026: { round: number; circuit: CircuitId; dates: [string, string]; sprintDate: string; featureDate: string }[];
  calendar2026Planned?: JuniorSeriesData['calendar2026'];
  points: { sprint: number[]; feature: number[]; pole: number; fastestLap: number; fastestLapMaxPos: number };
  reverseGrid: { race: string; positions: number; from: string };
}
export interface JuniorData {
  f2: JuniorSeriesData; f3: JuniorSeriesData;
  superLicence: { minPoints: number; seasons: number; minAge: number; exceptionAge: number; fp1PointsMax: number; table: Record<string, number[]> };
  costs: { f2SeatM: number; f3SeatM: number; f2RangeM: [number, number]; f3RangeM: [number, number] };
}
const teamStub = (n: number, p: string): JuniorSeriesData['teams'] => Array.from({ length: n }, (_, i) => ({ id: `${p}-${i + 1}`, name: `Equipo ${i + 1}`, nat: 'GB', colors: ['#888888', '#222222'] as [string, string], level: 70 - i * 3 }));
/** Respaldo con el reglamento 2026 de la FIA (art. 6.3 y 35.1 de F2; Suplemento 1 del Anexo L) por si el archivo todavía no está. */
const FALLBACK: JuniorData = {
  f2: { name: 'F2', cars: 22, carsPerTeam: 2, teams: teamStub(11, 'f2'), entries: [], calendar2026: [], points: { sprint: [10, 8, 6, 5, 4, 3, 2, 1], feature: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], pole: 2, fastestLap: 1, fastestLapMaxPos: 10 }, reverseGrid: { race: 'sprint', positions: 10, from: 'qualifying' } },
  f3: { name: 'F3', cars: 30, carsPerTeam: 3, teams: teamStub(10, 'f3'), entries: [], calendar2026: [], points: { sprint: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1], feature: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], pole: 2, fastestLap: 1, fastestLapMaxPos: 10 }, reverseGrid: { race: 'sprint', positions: 12, from: 'qualifying' } },
  superLicence: { minPoints: 40, seasons: 3, minAge: 18, exceptionAge: 17, fp1PointsMax: 10, table: {
    F2: [40, 40, 40, 30, 20, 10, 8, 6, 4, 3], F3: [30, 25, 20, 15, 12, 9, 7, 5, 3, 2], IndyCar: [40, 30, 25, 20, 15, 10, 8, 6, 3, 1], 'Super Formula': [30, 25, 20, 15, 12, 9, 7, 5, 3, 2], WEC: [30, 24, 20, 16, 12, 10, 8, 6, 4, 2],
  } },
  costs: { f2SeatM: 2.9, f3SeatM: 1.6, f2RangeM: [2.2, 3.5], f3RangeM: [1.2, 1.9] },
};
const src = JUNIOR_SERIES as Partial<JuniorData>;
const series = (k: 'f2' | 'f3'): JuniorSeriesData => (src[k]?.teams?.length ? { ...FALLBACK[k], ...src[k] } : FALLBACK[k]);
export const JUNIOR: JuniorData = {
  f2: series('f2'), f3: series('f3'), superLicence: { ...FALLBACK.superLicence, ...(src.superLicence ?? {}) }, costs: { ...FALLBACK.costs, ...(src.costs ?? {}) },
};
export const slTable = (seriesName: 'F2' | 'F3'): number[] => JUNIOR.superLicence.table[seriesName] ?? FALLBACK.superLicence.table[seriesName]!;

// ───────────── Superlicencia ─────────────
/** Puntos vigentes para correr en `year`: las tres temporadas anteriores (y lo sumado en la del momento). */
export const superPoints = (d: Driver, year: number): number => {
  const n = JUNIOR.superLicence.seasons; let t = 0;
  for (const p of d.superLicence) if (p.year >= year - n && p.year <= year) t += p.points;
  return t;
};
/** ¿Puede correr un Gran Premio en `year`? 40 puntos en tres temporadas, o haber tenido superlicencia en las tres últimas, y 18 años. */
export function superLicenceOk(d: Driver, year: number, date?: string): { ok: boolean; reason?: string } {
  const age = ageAt(d.birth, date ?? `${year}-03-01`), sl = JUNIOR.superLicence;
  if (age < sl.exceptionAge) return { ok: false, reason: `Tiene ${age} años y la FIA exige ${sl.minAge}` };
  const pts = superPoints(d, year), f1 = lastF1Year(d);
  if (age < sl.minAge && pts < sl.minPoints * 1.5) return { ok: false, reason: `Tiene ${age} años: la FIA sólo da una excepción con antecedentes sobresalientes` };
  if (d.career.starts > 0 && (f1 === 0 || f1 >= year - sl.seasons)) return { ok: true };
  if (pts >= sl.minPoints) return { ok: true };
  // ex pilotos de F1 con trayectoria: la FIA los exime si siguieron corriendo o probando
  if (d.career.starts >= 40 && f1 >= year - 5) return { ok: true };
  return { ok: false, reason: `Le faltan ${Math.ceil(sl.minPoints - pts)} puntos de superlicencia` };
}
export const lastF1Year = (d: Driver): number => { let y = 0; for (const x of d.seasons) if (x.series === 'F1' && x.year > y) y = x.year; return y; };

// ───────────── Precio ─────────────
/** Inflación del mercado: lenta y lineal, sigue la del tope de gastos. */
export const priceIndex = (year: number): number => 1 + 0.015 * clamp(year - 2026, 0, 60);
/** Salario de mercado por nivel puro (M USD, 2026), ajustado a los sueldos publicados: 80 ≈ 5; 86 ≈ 14; 90 ≈ 28; 96 ≈ 77. */
export const salaryCurve = (o: number): number => clamp(28 * Math.exp(0.17 * (o - 90)), 0.5, 82);
/** Se cierran las puertas: sin nada firmado para el año que viene, desde octubre se pide menos; el que ya quedó a pie, bastante menos. Es la época de las gangas, igual para todos. */
const lateMarket = (s: GameState, d: Driver): number => {
  if (d.nextContract || d.career.starts < 22 || d.series === 'RETIRED') return 1; if (!d.contract) return 0.62;
  return d.contract.until > s.year ? 1 : [1, 1, 1, 1, 1, 1, 1, 1, 1, 0.92, 0.82, 0.7][monthOf(s.date) - 1] ?? 1;
};
export function marketSalary(s: GameState, d: Driver): number {
  const o = overall(d), age = ageOf(s, d), up = age <= 24 ? clamp((d.potential - o) * 0.12, 0, 1.2) : 0;
  const exp = d.career.starts < 22 ? 0.42 : d.career.starts < 48 ? 0.7 : 1;
  const k = (0.85 + d.marketability / 330) * (1 + 0.06 * Math.min(d.career.titles, 4)) * exp * (age >= 38 ? 0.8 : age >= 35 ? 0.92 : 1);
  return clamp(salaryCurve(o + up - clamp(numFlag(s, 'people:levelShift'), -4, 4)) * k * lateMarket(s, d) * priceIndex(s.year), 0.5, 90 * priceIndex(s.year));
}
export const roundSalary = (v: number): number => (v >= 10 ? Math.round(v * 2) / 2 : v >= 2 ? Math.round(v * 10) / 10 : Math.round(v * 20) / 20);

// ───────────── Competitividad ─────────────
export const teamCount = (s: GameState): number => s.teamOrder.length;
/** Nivel deportivo actual de un equipo, 0-100: tabla del año (según cuánto se corrió), año anterior y prestigio. */
export function teamForm(s: GameState, id: TeamId): number {
  const t = s.teams[id]!, n = teamCount(s), posScore = (p: number): number => (100 * (n - clamp(p, 1, n))) / Math.max(1, n - 1);
  const done = s.season.rounds.reduce((a, r) => a + (r.status === 'done' ? 1 : 0), 0), w = clamp(done / 10, 0, 1);
  const last = t.history[t.history.length - 1], prev = last ? posScore(last.pos) : t.reputation, st = teamStanding(s, id);
  const now = done && st?.pos ? posScore(st.pos) : prev;
  return clamp(0.8 * (w * now + (1 - w) * prev) + 0.2 * t.reputation, 0, 100);
}
/** Perspectiva para el año próximo: lo que mira un piloto antes de firmar. */
export function teamOutlook(s: GameState, id: TeamId): number {
  const t = s.teams[id]!, f = t.facilities, fac = avg([f.windTunnel.level, f.cfd.level, f.factory.level, f.designOffice.level, f.simulator.level]) * 10;
  return clamp(0.62 * teamForm(s, id) + 0.2 * fac + 0.18 * t.reputation, 0, 100);
}
/** Puesto que le corresponde al auto dentro de la grilla, 1..n */
export const teamRank = (s: GameState, id: TeamId): number => { const me = teamForm(s, id); return 1 + allTeams(s).filter(t => t.id !== id && teamForm(s, t.id) > me).length; };
/** Nivel esperable de un piloto para ese equipo según la grilla actual. */
export const deserves = (o: number): number => clamp((o - 76) * 5, 0, 100);

// ───────────── Interés ─────────────
export const grudgeKey = (d: DriverId, t: TeamId): string => `people:grudge:${d}:${t}`;
export interface InterestInput { salaryM?: number; role?: string; years?: number }
/** Ganas de un piloto de correr para un equipo, 0-100, y el motivo principal (clave mkt.*). */
export function interestIn(s: GameState, d: Driver, team: Team, offer: InterestInput = {}): { value: number; reason: string } {
  const w = d.wants, o = overall(d), out = teamOutlook(s, team.id), mine = d.contract?.team === team.id, ask = marketSalary(s, d);
  const win = clamp(50 + (out - deserves(o)) * 0.75, 0, 100);
  const pay = offer.salaryM === undefined ? 50 : clamp(50 + 42 * Math.log(Math.max(0.05, offer.salaryM) / ask), 0, 100);
  const proj = clamp(0.55 * out + 0.25 * team.aiProfile.devFocusNext * 100 + 0.2 * (100 - teamRank(s, team.id) * 5), 0, 100);
  const loy = mine ? clamp(55 + d.relTeam * 0.4 + (d.morale - 60) * 0.35, 0, 100) : d.academy === team.id ? 70 : clamp(45 - Math.max(0, d.relTeam) * 0.15 * (d.contract ? 1 : 0), 0, 100);
  const parts: [string, number, number][] = [['mkt.winning', w.winning, win], ['mkt.money', w.money, pay], ['mkt.project', w.project, proj], ['mkt.loyalty', w.loyalty, loy]];
  const tw = parts.reduce((a, p) => a + p[1], 0) || 1;
  let v = parts.reduce((a, p) => a + p[1] * p[2], 0) / tw;
  const role = offer.role;
  if (role === 'first') v += w.roleFirst ? 9 : 3; else if (role === 'second') v -= w.roleFirst ? 16 : 5; else if (role === 'reserve') v -= deserves(o) * 0.25 + (hasSeat(s, d.id) ? 35 : 6);
  // compañero: nadie con ego quiere al lado a alguien claramente mejor o a un enemigo
  const mates = team.drivers.filter((x): x is DriverId => !!x && x !== d.id).map(x => s.drivers[x]!);
  if (mates.some(m => overall(m) > o + 4) && (has(d, 'egoist') || w.roleFirst)) v -= 7;
  if (!hasSeat(s, d.id)) v += role === 'reserve' || role === 'academy' ? 10 : 22; // sin butaca se acepta casi todo
  v -= numFlag(s, grudgeKey(d.id, team.id));
  // nadie firma por migajas: por debajo de dos tercios de lo que vale, el orgullo pesa más que el proyecto
  if (offer.salaryM !== undefined && role !== 'reserve' && role !== 'academy') v -= Math.max(0, 0.66 - offer.salaryM / ask) * (hasSeat(s, d.id) ? 75 : 34) * (o > 80 ? 1 : 0.6);
  if (team.isPlayer) v += (s.manager.reputation - 50) * 0.12; else v += 1;
  if (numFlag(s, `biz.unpaid.${team.id}`) >= 1) v -= 15;
  v = clamp(v, 0, 100);
  const best = [...parts].sort((a, b) => Math.abs(b[2] - 50) * b[1] - Math.abs(a[2] - 50) * a[1])[0]!;
  const reason = numFlag(s, grudgeKey(d.id, team.id)) > 10 ? 'mkt.grudge' : !hasSeat(s, d.id) && v > 50 ? 'mkt.needsSeat' : `${best[0]}.${best[2] >= 50 ? 'good' : 'bad'}`;
  return { value: v, reason };
}
export const hasSeat = (s: GameState, id: DriverId): boolean => s.teamOrder.some(t => { const x = s.teams[t]!; return x.drivers[0] === id || x.drivers[1] === id; });

// ───────────── Contratos: consultas ─────────────
export const isRaceRole = (r: Contract['role']): boolean => r === 'first' || r === 'second' || r === 'equal' || r === 'loan';
/** Contrato que rige en `year` según lo firmado hoy. */
export function contractIn(d: Driver, year: number): Contract | undefined {
  if (d.nextContract && year >= d.nextContract.from && year <= d.nextContract.until) return d.nextContract;
  if (d.contract && year <= d.contract.until && !(d.nextContract && d.nextContract.from <= year)) return d.contract;
  return undefined;
}
/** Titulares ya comprometidos con un equipo para `year`. */
export const signedFor = (s: GameState, team: TeamId, year: number): Driver[] =>
  Object.values(s.drivers).filter(d => { const c = contractIn(d, year); return !!c && c.team === team && isRaceRole(c.role) && d.series !== 'RETIRED'; });
/** Puede irse libre al terminar el año aunque tenga contrato: cláusula de rendimiento activada o sueldos impagos. */
export const freeToLeave = (s: GameState, d: Driver): boolean => numFlag(s, `people:exit:${d.id}`) === s.year || (!!d.contract && numFlag(s, `biz.unpaid.${d.contract.team}`) >= 2);
/** Precio de comprar el contrato vigente para `year`. */
export function buyoutPrice(s: GameState, d: Driver, year: number): number {
  const c = d.contract; if (!c || c.until < year || freeToLeave(s, d)) return 0;
  if (c.releaseClauseM) return c.releaseClauseM;
  const left = c.until - year + 1, o = overall(d);
  return Math.round((c.salaryM * (0.6 + 0.35 * left) + salaryCurve(o) * 0.35 * left + Math.max(0, d.potential - o) * 0.25) * priceIndex(s.year) * 10) / 10;
}
export const yearNow = (s: GameState): number => yearOf(s.date);
