/** Junta los cuatro subsistemas en el orden oficial de llamada. */
import type { DriverId, GameState, ScheduledEvent, TeamId } from '../types';
import type { Subsystem } from './hooks';
import { subsystem as tech } from './tech';
import { subsystem as people } from './people';
import { subsystem as business } from './business';
import { subsystem as world } from './world';

/** Función y no constante: las carpetas se importan entre sí y, según por dónde se entre, alguna todavía no está evaluada al cargar este módulo. */
export const subsystems = (): readonly (readonly [string, Subsystem])[] => [['tech', tech], ['people', people], ['business', business], ['world', world]];

type HookName = 'onDay' | 'onWeek' | 'onMonth' | 'onRoundDone' | 'onSeasonEnd' | 'onSeasonStart';
export function runHook(s: GameState, h: HookName): void { for (const [, x] of subsystems()) x[h]?.(s); }
export function dispatchEvent(s: GameState, e: ScheduledEvent): boolean {
  const p = e.type.slice(0, e.type.indexOf(':'));
  for (const [name, x] of subsystems()) if (name === p) { x.onEvent?.(s, e); return true; }
  return false;
}
/** Un auto cambió de manos: avisa a todos. Lo llama people.setSeat. */
export function notifySeatChange(s: GameState, team: TeamId, car: 0 | 1, out: DriverId | null, inn: DriverId | null): void {
  for (const [, x] of subsystems()) x.onSeatChange?.(s, team, car, out, inn);
}
export function notifyPlayerTeam(s: GameState, from: TeamId | null, to: TeamId): void { for (const [, x] of subsystems()) x.onPlayerTeamChange?.(s, from, to); }
