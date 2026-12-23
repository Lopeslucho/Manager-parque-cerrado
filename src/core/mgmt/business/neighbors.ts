/** Acceso tolerante a funciones de los vecinos: si todavía no las exportan, rige un valor propio razonable. */
import type { GameState, StaffRole, TeamId } from '../../types';
import * as tech from '../tech';
import * as people from '../people';
import { staffOf } from '../common';
import { infl } from './config';

const fn = <F>(m: object, k: string): F | undefined => { const f = (m as Record<string, unknown>)[k]; return typeof f === 'function' ? f as F : undefined; };

/** Mantenimiento anual de las instalaciones. */
export function upkeepM(s: GameState, team: TeamId): number {
  const f = fn<(s: GameState, t: TeamId) => number>(tech, 'facilityUpkeepM')?.(s, team);
  if (typeof f === 'number' && Number.isFinite(f)) return f;
  return Object.values(s.teams[team]!.facilities).reduce((a, x) => a + 0.16 * x.level, 0) * infl(s.year);
}
/** Efecto de un puesto, 0-100. */
export function staffEffect(s: GameState, team: TeamId, role: StaffRole): number {
  const f = fn<(s: GameState, t: TeamId, r: StaffRole) => number>(people, 'staffEffect')?.(s, team, role);
  if (typeof f === 'number' && Number.isFinite(f)) return f;
  const p = staffOf(s, team, role); return p ? p.attrs.negotiation * 0.6 + p.attrs.communication * 0.4 : 40;
}
/** El directorio de un equipo de la IA cambia al jefe. */
export const replaceBoss = (s: GameState, team: TeamId): void => { fn<(s: GameState, t: TeamId) => unknown>(people, 'replaceTeamPrincipal')?.(s, team); };
