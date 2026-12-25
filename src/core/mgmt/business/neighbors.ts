/** Acceso tolerante a funciones de los vecinos: si todavía no las exportan, rige un valor propio razonable. */
import type { Driver, GameState, StaffRole, TeamId } from '../../types';
import * as tech from '../tech';
import * as people from '../people';
import { staffOf } from '../common';
import { infl } from './config';

type Mod = Record<string, unknown>;
/** Busca la función en el índice del vecino y, si no está suelta, en su bloque de API. */
const fn = <F>(m: object, k: string): F | undefined => {
  const M = m as Mod, api = (M.techApi ?? M.peopleApi) as Mod | undefined, f = M[k] ?? api?.[k]; return typeof f === 'function' ? f as F : undefined;
};

/** Mantenimiento anual de las instalaciones. */
export function upkeepM(s: GameState, team: TeamId): number {
  const f = fn<(s: GameState, t: TeamId) => number>(tech, 'facilityUpkeepM')?.(s, team);
  if (typeof f === 'number' && Number.isFinite(f)) return f;
  return Object.values(s.teams[team]!.facilities).reduce((a, x) => a + 0.16 * x.level, 0) * infl(s.year);
}
/** Amortización anual del equipamiento, que cuenta para el tope. */
export const equipmentM = (s: GameState, team: TeamId): number => fn<(s: GameState, t: TeamId) => number>(tech, 'facilityDepreciationM')?.(s, team) ?? 0;
/** Efecto de un puesto, 0-100. */
export function staffEffect(s: GameState, team: TeamId, role: StaffRole): number {
  const f = fn<(s: GameState, t: TeamId, r: StaffRole) => number>(people, 'staffEffect')?.(s, team, role);
  if (typeof f === 'number' && Number.isFinite(f)) return f;
  const p = staffOf(s, team, role); return p ? p.attrs.negotiation * 0.6 + p.attrs.communication * 0.4 : 40;
}
/** El directorio de un equipo de la IA cambia al jefe. */
export const replaceBoss = (s: GameState, team: TeamId): void => { fn<(s: GameState, t: TeamId) => unknown>(people, 'replaceTeamPrincipal')?.(s, team); };

/** Equipos ordenados por ritmo de auto según la estimación pública de técnica; null si todavía no la exporta. */
export function carOrder(s: GameState): TeamId[] | null {
  const r = fn<(s: GameState) => { team: TeamId }[]>(tech, 'ranking')?.(s); return Array.isArray(r) && r.length === s.teamOrder.length ? r.map(x => x.team) : null;
}
/** Baja de ingenieros. Técnica cobra la indemnización; si no está, sólo cambia el número. */
export function cutEngineers(s: GameState, team: TeamId, n: number): void { s.teams[team]!.engineers = Math.max(60, s.teams[team]!.engineers - n); }
/** ¿Tiene superlicencia para `year`? */
export function superOk(d: Driver, year: number): boolean {
  const r = fn<(d: Driver, y: number) => { ok: boolean }>(people, 'superLicenceOk')?.(d, year); if (r) return r.ok;
  return d.career.starts > 0 || d.superLicence.filter(x => x.year >= year - 3).reduce((a, x) => a + x.points, 0) >= 40;
}
