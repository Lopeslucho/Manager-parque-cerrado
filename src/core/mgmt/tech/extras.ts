/** Consultas y empujes chicos que usan otros subsistemas. */
import type { TeamId } from '../../types/data';
import type { GameState, PartType } from '../../types/game';
import { addDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { designOf, unitOf, usable } from './level';

/** Trompas y alerones delanteros de repuesto para la sesión (SessionEntry.frontWingSpares), repartidos entre los dos autos. */
export function frontWingSpares(s: GameState, team: TeamId): number {
  const t = s.teams[team]; if (!t) return 1;
  const n = t.units.filter(u => u.fittedTo === undefined && designOf(t, u.designId)?.type === 'frontWing' && !designOf(t, u.designId)?.trackType && usable(s, t, u)).length;
  return Math.floor(n / 2);
}
/** Empuje temporal al rendimiento de la oficina técnica (reunión técnica, visita, crisis). value 0,05 = +5 %. */
export function techBoost(s: GameState, team: TeamId, value: number, days: number): void {
  const x = s.teams[team]?.tech; if (!x) return;
  const cur = x.boost && x.boost.until >= s.date ? x.boost.value : 0;
  x.boost = { value: clamp(cur + value, -0.2, 0.2), until: addDays(s.date, days) };
}
/** Legalidad (0-100) de lo que lleva montado un equipo en esa pieza: base para protestas y directivas. */
export function legalityOf(s: GameState, team: TeamId, type: PartType): number {
  const t = s.teams[team]; if (!t) return 100;
  return Math.min(...([0, 1] as const).map(c => designOf(t, unitOf(t, t.cars[c].fitted[type])?.designId)?.legality ?? 100));
}
