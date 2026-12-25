/** Lo que se sabe de los rivales: tiempos públicos, documentos de novedades y estimaciones con margen. Nada sale del auto verdadero. */
import '@core/mgmt/api';
import type { GameState, PartType, RoundState, TeamId } from '@core/types';
import { puRatingsFor, roundUpdates } from '@core/mgmt/tech';
import { publicError, estimatedRatings, ranking } from '@core/mgmt/tech/level';
import { lapValue, puLapValue } from '@core/mgmt/tech/lapgain';
import { num } from '@core/util/format';
import { byZone, minus, type PaceKey } from '../auto/comun';

export interface Fila { id: TeamId; gap: number; /** segundos respecto de tu auto: positivo, te sacan */ vs: number }
export function parrilla(s: GameState): Fila[] { const r = ranking(s), me = r.find((x) => x.team === s.playerTeam)!.paceGapS; return r.map((x) => ({ id: x.team, gap: x.paceGapS, vs: Math.round((me - x.paceGapS) * 100) / 100 })); }
export const margenS = (s: GameState, rival?: string): number => Math.max(0.03, publicError(s, rival) * 0.028);
/** Novedades por fecha y equipo. */
export function estrenos(s: GameState): Record<TeamId, Record<number, PartType[]>> {
  const o: Record<TeamId, Record<number, PartType[]>> = Object.fromEntries(s.teamOrder.map((t) => [t, {}]));
  for (const r of s.season.rounds) for (const u of roundUpdates(s, r.round)) (o[u.team]![r.round] ??= []).push(u.part);
  return o;
}
const best = (r: RoundState, t: TeamId): number => Math.min(...(r.results.Q?.classification ?? []).filter((c) => c.teamId === t && c.bestLap > 0).map((c) => c.bestLap));
export interface Punto { r: RoundState; v: number; futuro: boolean }
/** Tu auto contra el de ellos, fecha por fecha: la clasificación donde ya se corrió, el cálculo donde falta. Positivo: vos más rápido. */
export function duelo(s: GameState, rival: TeamId): Punto[] {
  const base = -(parrilla(s).find((x) => x.id === rival)?.vs ?? 0), a = estimatedRatings(s, s.playerTeam), b = estimatedRatings(s, rival), pa = puRatingsFor(s, s.playerTeam), pb = puRatingsFor(s, rival), at = (c?: string): number => lapValue(a, { circuit: c, race: true }) + puLapValue(pa, c) - lapValue(b, { circuit: c, race: true }) - puLapValue(pb, c), gen = at(), out: Punto[] = [];
  for (const r of s.season.rounds) { if (r.status === 'cancelled') continue; if (r.results.Q) { const v = best(r, rival) - best(r, s.playerTeam); if (Number.isFinite(v)) out.push({ r, v, futuro: false }); } else if (r.status !== 'done') out.push({ r, v: base + at(r.circuit) - gen, futuro: true }); }
  return out;
}
/** Segundos por vuelta que gana cada uno en cada zona. Positivo: vos. */
export const zonas = (s: GameState, rival: TeamId): { key: PaceKey; s: number }[] => byZone(s, minus(estimatedRatings(s, s.playerTeam), estimatedRatings(s, rival)));
export const trato = (v: number): string => (v > 45 ? 'Aliados' : v > 20 ? 'Se llevan bien' : v > -15 ? 'Trato correcto' : v > -45 ? 'Fríos' : 'Enfrentados');
export const seg = (v: number): string => `${num(Math.abs(v), 2)} s`;
