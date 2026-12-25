/**
 * Lo que el núcleo lee de los otros subsistemas para armar sesiones. Si la función del vecino todavía no existe, usa un respaldo simple y válido:
 * así la partida anda con los stubs y mejora sola cuando llega el módulo real.
 */
import type { CarRatings, CarSlot, Driver, DriverAttrs, DriverId, GameState, PuRatings, Regulations, SessionKey, StaffRole, Team, TeamId } from '../types';
import { avg, clamp } from '../util/math';
import { PU_BY_ID, TEAM_BY_ID } from '../data';
import { staffOf } from './common';
import * as tech from './tech';
import * as people from './people';
import * as business from './business';
import * as world from './world';

type Fn = (...a: never[]) => unknown;
const get = <F extends Fn>(m: object, k: string): F | undefined => { const f = (m as Record<string, unknown>)[k]; return typeof f === 'function' ? (f as F) : undefined; };
const finite = <T extends object>(o: T | undefined | null): T | undefined => (o && Object.values(o).every(v => typeof v !== 'number' || Number.isFinite(v)) ? o : undefined);

export const CAR_AREAS: (keyof CarRatings)[] = ['aeroLow', 'aeroMid', 'aeroHigh', 'dragEff', 'mech', 'brakes', 'tyreDeg', 'tyreWarm', 'cooling', 'following', 'reliability', 'weightOver'];
const NEUTRAL_CAR = Object.fromEntries(CAR_AREAS.map(a => [a, a === 'weightOver' ? 8 : 52])) as unknown as CarRatings;

export function carRatings(s: GameState, team: TeamId, car: 0 | 1): CarRatings {
  const r = tech.techApi.carRatings ? finite(tech.techApi.carRatings(s, team, car)) : undefined;
  return r ?? { ...(rawCars.get(team) ?? TEAM_BY_ID[team]?.car ?? NEUTRAL_CAR) };
}
/** Auto de respaldo del equipo propio mientras no haya módulo técnico. */
const rawCars = new Map<TeamId, CarRatings>();
export const setRawCar = (id: TeamId, c: CarRatings): void => { rawCars.set(id, c); };

export function puRatings(s: GameState, team: TeamId, car: 0 | 1): PuRatings {
  const f = get<(s: GameState, t: TeamId, c: 0 | 1) => PuRatings>(tech, 'puRatingsFor'), r = f && finite(f(s, team, car));
  return r ?? { ...(s.puMakers[s.teams[team]!.pu.pu]?.ratings ?? PU_BY_ID[s.teams[team]!.pu.pu]!.ratings) };
}
export function frontWingSpares(s: GameState, team: TeamId): number {
  const f = get<(s: GameState, t: TeamId) => number>(tech, 'frontWingSpares'), v = f?.(s, team); return typeof v === 'number' && Number.isFinite(v) ? v : 2;
}
export interface SessionDriver { attrs: DriverAttrs; morale: number; confidence: number; aggression: number }
export function sessionDriver(s: GameState, id: DriverId, kind: SessionKey): SessionDriver {
  const f = get<(s: GameState, d: DriverId, k: SessionKey) => SessionDriver>(people, 'sessionDriver'), r = f?.(s, id, kind); if (r && finite(r.attrs)) return r;
  const d = s.drivers[id]!, k = 1 + (d.morale - 60) / 2500 + (d.form - 50) / 2500 - d.fatigue / 4000;
  return { attrs: Object.fromEntries(Object.entries(d.attrs).map(([a, v]) => [a, clamp(v * k, 1, 100)])) as unknown as DriverAttrs, morale: d.morale, confidence: d.confidence, aggression: d.aggression };
}
export function crewFor(s: GameState, team: TeamId): { stopMean: number; stopSigma: number; errorProb: number } {
  const f = get<(s: GameState, t: TeamId) => { stopMean: number; stopSigma: number; errorProb: number }>(people, 'crewFor'), r = f && finite(f(s, team)); if (r) return r;
  const p = s.teams[team]!.pit; return { stopMean: 2.95 - p.skill * 0.0075, stopSigma: 0.42 - p.consistency * 0.0028, errorProb: clamp(0.045 - p.consistency * 0.00035, 0.006, 0.05) };
}
export function staffEffect(s: GameState, team: TeamId, role: StaffRole): number {
  const f = get<(s: GameState, t: TeamId, r: StaffRole) => number>(people, 'staffEffect'), v = f?.(s, team, role); if (typeof v === 'number' && Number.isFinite(v)) return clamp(v, 0, 100);
  const p = staffOf(s, team, role); if (!p) return 45;
  const a = p.attrs; return role === 'headStrategy' ? a.strategy : role === 'raceEngineer' ? avg([a.communication, a.strategy]) : avg([a.leadership, a.reliability]);
}
export function engineerRating(s: GameState, team: TeamId, car: 0 | 1): number {
  const f = get<(s: GameState, t: TeamId, c: 0 | 1) => number>(people, 'engineerRating'), v = f?.(s, team, car); return typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : staffEffect(s, team, 'raceEngineer');
}
export function substituteFor(s: GameState, team: TeamId, car: 0 | 1): DriverId | null {
  const f = get<(s: GameState, t: TeamId, c: 0 | 1) => DriverId | null>(people, 'substituteFor'); if (f) return f(s, team, car);
  const t = s.teams[team]!, busy = new Set(s.teamOrder.flatMap(x => s.teams[x]!.cars.map(c => c.driverId)));
  const can = (id: DriverId | null | undefined): id is DriverId => !!id && !busy.has(id) && !s.drivers[id]!.injury && !s.drivers[id]!.banned;
  if (can(t.reserve)) return t.reserve;
  const pool = Object.values(s.drivers).filter(d => can(d.id) && d.series !== 'RETIRED' && (d.series === 'FREE' || d.series === 'OTHER' || d.academy === team || d.contract?.role === 'reserve'));
  return pool.sort((a, b) => b.attrs.racePace - a.attrs.racePace)[0]?.id ?? null;
}
/** Presta el auto a un suplente sin tocar la butaca del titular. */
export function lendCar(s: GameState, team: TeamId, car: 0 | 1, id: DriverId): void {
  const f = get<(s: GameState, t: Team, c: 0 | 1, d: DriverId) => unknown>(people, 'setCarDriver'); if (f && s.teams[team]!.drivers[car]) { f(s, s.teams[team]!, car, id); return; } setSeat(s, team, car, id);
}
export function setSeat(s: GameState, team: TeamId, car: 0 | 1, id: DriverId): void {
  const f = get<(s: GameState, t: TeamId, c: 0 | 1, d: DriverId) => unknown>(people, 'setSeat'); if (f) { f(s, team, car, id); return; }
  const slot: CarSlot = s.teams[team]!.cars[car]; slot.driverId = id; slot.number = s.drivers[id]!.number ?? slot.number;
}
export function rookieEligible(s: GameState, id: DriverId): { ok: boolean; reason?: string } {
  const f = get<(s: GameState, d: DriverId) => { ok: boolean; reason?: string }>(people, 'rookieEligible'); if (f) return f(s, id);
  const d: Driver | undefined = s.drivers[id]; if (!d) return { ok: false, reason: 'No existe ese piloto.' };
  return d.career.starts <= 2 ? { ok: true } : { ok: false, reason: 'Ya largó más de dos Grandes Premios: no cuenta como novato.' };
}
export interface ClimateMods { pace: number; pit: number; reliability: number; dev: number }
export function climateMods(s: GameState, team: TeamId): ClimateMods {
  const f = get<(s: GameState, t: TeamId) => Partial<ClimateMods>>(world, 'climateMods'), r = f && finite(f(s, team)); return { pace: 1, pit: 1, reliability: 1, dev: 1, ...r };
}
export function raceBoosts(s: GameState): { strategy: number; setup: number } {
  const f = get<(s: GameState) => { strategy: number; setup: number }>(world, 'raceBoosts'), r = f && finite(f(s)); return { strategy: clamp(r?.strategy ?? 0, 0, 10), setup: clamp(r?.setup ?? 0, 0, 10) };
}
export function applyPassedProposals(s: GameState, regs: Regulations): void { get<(s: GameState, r: Regulations) => void>(world, 'applyPassedProposals')?.(s, regs); }
export const takeJob = (s: GameState, team: TeamId): unknown => get<(s: GameState, t: TeamId) => unknown>(business, 'takeJob')?.(s, team);
export const leaveJob = (s: GameState, reason: string): unknown => get<(s: GameState, r: string) => unknown>(business, 'leaveJob')?.(s, reason);
export const hasModule = (m: 'tech' | 'people' | 'business' | 'world'): boolean => ({ tech: tech.subsystem, people: people.subsystem, business: business.subsystem, world: world.subsystem })[m].onDay !== undefined;
/** Función suelta que exporta el módulo mundo, si ya existe. */
export const fromWorld = <F extends Fn>(k: string): F | undefined => get<F>(world, k);
