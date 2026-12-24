/** Jefes rivales con memoria (S3): favores y agravios con fecha, a la vista del jugador, que pesan en la relación durante un año largo. */
import type { GameState, ISODate, TeamId } from '../../types';
import { clamp } from '../../util/math';
import { diffDays } from '../../util/dates';
import { numFlag, relTeamsDelta, unflag } from '../common';

export interface BossMemory { date: ISODate; delta: number; text: string }
const KEY = (t: TeamId): string => `world:mem.${t}`, MAX = 8;
/** Lo que ese jefe de equipo recuerda de vos, lo más reciente primero. */
export function bossMemory(s: GameState, team: TeamId): BossMemory[] {
  const v = s.flags[KEY(team)]; if (typeof v !== 'string' || !v) return [];
  return v.split('\n').map(l => { const [date = '', d = '0', ...x] = l.split('|'); return { date, delta: Number(d), text: x.join('|') }; });
}
/** Mueve la relación y lo deja anotado. `text` en español, desde el punto de vista del rival: «Rompiste tu palabra en la votación del tope». */
export function remember(s: GameState, team: TeamId, delta: number, text: string): void {
  if (!s.teams[team] || team === s.playerTeam) return; relTeamsDelta(s, s.playerTeam, team, delta);
  const l = [{ date: s.date, delta, text }, ...bossMemory(s, team)];
  // si hay que olvidar algo, se olvida lo menos importante
  while (l.length > MAX) { let k = l.length - 1; for (let i = l.length - 1; i > 0; i--) if (Math.abs(l[i]!.delta) < Math.abs(l[k]!.delta)) k = i; l.splice(k, 1); }
  s.flags[KEY(team)] = l.map(m => `${m.date}|${m.delta}|${m.text.replace(/[\n]/g, ' ')}`).join('\n');
}
/** Peso de lo recordado sobre el punto de equilibrio de la relación, -30..30. */
export const memoryWeight = (s: GameState, team: TeamId): number => clamp(bossMemory(s, team).reduce((a, m) => a + m.delta * Math.max(0, 1 - diffDays(m.date, s.date) / 500), 0) * 0.8, -30, 30);

/** Favores pendientes: positivo, te deben; negativo, debés. */
export const favor = (s: GameState, team: TeamId): number => numFlag(s, `world:favor.${team}`);
export const addFavor = (s: GameState, team: TeamId, n: number): void => { const v = clamp(favor(s, team) + n, -3, 3); if (v) s.flags[`world:favor.${team}`] = v; else unflag(s, `world:favor.${team}`); };
