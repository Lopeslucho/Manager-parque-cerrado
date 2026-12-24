/** Consultas y empujes chicos que usan otros subsistemas. */
import type { TeamId } from '../../types/data';
import type { GameState, PartDesign, PartStats, PartType } from '../../types/game';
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
/**
 * Vuelve legal un diseño. `loss` 0-1 = cuánto de lo discutible hay que sacar. OJO: `stats` es el aporte TOTAL de la pieza al auto, no su ganancia;
 * lo que se pierde es una fracción chica (0,25 ≈ 1,5 % del aporte, unas 4 centésimas en un piso). Corrige también lo que el equipo cree.
 */
export function legalise(d: PartDesign, loss = 0.25): void {
  const k = 1 - 0.06 * clamp(loss, 0, 1), cut = (x: PartStats): void => { for (const a in x) { const v = x[a as keyof PartStats]!; if (a !== 'weightOver' && a !== 'reliability' && v > 0) x[a as keyof PartStats] = Math.round(v * k * 1000) / 1000; } };
  cut(d.stats); cut(d.expected); if (d.measured) cut(d.measured);
  d.legality = Math.max(d.legality, 90);
}
