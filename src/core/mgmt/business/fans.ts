/** Reputación y afición: suben y bajan por lo que pasa en la pista y por lo que se invierte. */
import type { GameState, TeamId } from '../../types';
import { clamp, sum } from '../../util/math';
import { allTeams, lastDoneRound, teamDrivers, teamStanding } from '../common';
import { funding } from './flows';
import { relativeResult } from './board';

export function addReputation(s: GameState, team: TeamId, d: number): void { const t = s.teams[team]; if (t && Number.isFinite(d)) t.reputation = clamp(t.reputation + d * (d > 0 ? 1.15 - t.reputation / 140 : 1), 5, 100); }
export function addFanbase(s: GameState, team: TeamId, d: number): void { const t = s.teams[team]; if (t && Number.isFinite(d)) t.fanbase = clamp(t.fanbase + d * (d > 0 ? 1.2 - t.fanbase / 120 : 1), 3, 100); }
export function fansAfterRound(s: GameState): void {
  const r = lastDoneRound(s)?.results.RACE; if (!r) return;
  for (const t of allTeams(s)) {
    const mine = r.classification.filter(c => c.teamId === t.id); if (!mine.length) continue; const best = Math.min(...mine.map(c => c.pos)), rel = relativeResult(s, t.id) ?? 0, passes = sum(mine.map(c => c.overtakes));
    addFanbase(s, t.id, (best === 1 ? 0.28 : best <= 3 ? 0.13 : best <= 10 ? 0.02 : -0.04) + clamp(rel * 0.012, -0.05, 0.08) + Math.min(0.05, passes * 0.004)); addReputation(s, t.id, (best === 1 ? 0.2 : best <= 3 ? 0.09 : 0) + clamp(rel * 0.012, -0.06, 0.08));
  }
}
/** Cada mes la afición se mueve hacia lo que generan pilotos populares, historia y marketing. */
export function fansMonth(s: GameState): void {
  for (const t of allTeams(s)) {
    const ds = teamDrivers(s, t), mk = ds.length ? sum(ds.map(d => d.marketability)) / ds.length : 40, pull = 0.45 * mk + 0.3 * t.prestige + 0.25 * t.reputation, m = clamp(funding(s, t.id, 'marketing'), 0, 1.8); t.fanbase = clamp(t.fanbase + (pull - t.fanbase) * 0.012 + (m - 1) * 0.18, 3, 100);
  }
}
/** Fin de año: la reputación se acerca a lo que dicen los resultados. */
export function reputationYear(s: GameState): void {
  const n = s.teamOrder.length; for (const t of allTeams(s)) { const r = teamStanding(s, t.id); if (!r) continue; const deserved = 97 - 47 * (r.pos - 1) / Math.max(1, n - 1); t.reputation = clamp(t.reputation + (deserved - t.reputation) * (deserved > t.reputation ? 0.17 : 0.1), 5, 100); t.prestige = clamp(t.prestige + (r.pos === 1 ? 2 : 0) + Math.min(1.5, r.wins * 0.15) - 0.15, 0, 100); }
}
