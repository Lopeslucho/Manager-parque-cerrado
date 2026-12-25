/** Lo compartido por las pantallas de negocio, paddock y temporada: palabras, lecturas cortas y cuentas de campeonato. */
import '@core/mgmt/api';
import type { GameApi, GameState, RoundState, StandingRow, Team, TeamId } from '@core/types';
import { compareRows } from '@core/mgmt/standings';
import { Rng } from '@core/util/rng';
import { diffDays, fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { query } from '@app/api';
import { ensureContrast, hash } from '@ui/kit';
import { gpShort } from '../auto/comun';

export { gpShort };
export const mio = (s: GameState): Team => s.teams[s.playerTeam]!;
export const flagN = (s: GameState, k: string): number => { const v = s.flags[k]; return typeof v === 'number' ? v : 0; };
export const flagS = (s: GameState, k: string): string => { const v = s.flags[k]; return typeof v === 'string' ? v : ''; };
export const ask = <T,>(name: string, fallback: T, ...args: unknown[]): T => query(name as keyof GameApi, (a) => (a as unknown as Record<string, (...x: unknown[]) => T>)[name]!(...args), fallback);
export const plural = (n: number, uno: string, varios: string): string => `${num(n)} ${n === 1 ? uno : varios}`;
export const lower = (t: string): string => t.charAt(0).toLocaleLowerCase('es') + t.slice(1);
export const upper = (t: string): string => t.charAt(0).toLocaleUpperCase('es') + t.slice(1);
export const lista = (l: string[]): string => (l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(l[l.length - 1]!) ? 'e' : 'y'} ${l[l.length - 1]}`);
/** «hoy», «mañana», «en 12 días», «el 4 oct» */
export const cuando = (hoy: string, d: string): string => { const n = diffDays(hoy, d); return n < 0 ? (n === -1 ? 'ayer' : n > -45 ? `hace ${-n} días` : `el ${fechaCorta(d)}${d.slice(0, 4) !== hoy.slice(0, 4) ? ` de ${d.slice(0, 4)}` : ''}`) : n === 0 ? 'hoy' : n === 1 ? 'mañana' : n < 45 ? `en ${n} días` : `el ${fechaCorta(d)}${d.slice(0, 4) !== hoy.slice(0, 4) ? ` de ${d.slice(0, 4)}` : ''}`; };
/** Una chance dicha como la diría una persona (M4): «3 de cada 4». */
export function chance(p: number): string {
  if (p <= 0) return 'imposible'; if (p < 0.02) return 'casi imposible'; if (p >= 1) return 'seguro'; if (p > 0.98) return 'casi seguro';
  let best: [number, number] = [1, 20], err = 1; for (const n of [2, 3, 4, 5, 10, 20]) { const k = Math.round(p * n); if (k < 1 || k >= n || (n === 20 && p > 0.08 && p < 0.92)) continue; const e = Math.abs(k / n - p) + n * 0.0009; if (e < err) { err = e; best = [k, n]; } }
  return `${best[0]} de cada ${best[1]}`;
}
export const teamColor = (t: Pick<Team, 'colors'>, on = '#17191b', min = 2.6): string => ensureContrast(t.colors.primary, on, min);

// ───────────── Campeonato ─────────────
export const raced = (s: GameState): { r: RoundState; i: number }[] => s.season.rounds.map((r, i) => ({ r, i })).filter((x) => !!x.r.results.RACE);
export const togo = (s: GameState): RoundState[] => s.season.rounds.filter((r) => r.status !== 'cancelled' && !r.results.RACE);
/** puntos que todavía puede sumar un piloto o un equipo */
export function leftPoints(s: GameState, kind: 'teams' | 'drivers'): number {
  const P = s.regs.points, Q = s.regs.sprintPoints, race = kind === 'teams' ? (P[0] ?? 25) + (P[1] ?? 18) : (P[0] ?? 25), spr = kind === 'teams' ? (Q[0] ?? 8) + (Q[1] ?? 7) : (Q[0] ?? 8);
  return togo(s).reduce((a, r) => a + race + (r.sprint && !r.results.SPRINT ? spr : 0), 0);
}
/** Puesto de cada uno después de cada fecha corrida, con el desempate reglamentario. */
export function history(s: GameState, kind: 'teams' | 'drivers'): { rounds: RoundState[]; pos: Record<string, number[]>; pts: Record<string, number[]> } {
  const rows = s.season[kind], R = raced(s), pos: Record<string, number[]> = {}, pts: Record<string, number[]> = {}, acc = new Map<string, StandingRow>(rows.map((r) => [r.id, { ...r, points: 0, positions: [] }]));
  for (const r of rows) { pos[r.id] = []; pts[r.id] = []; }
  for (const { r, i } of R) {
    for (const c of r.results.RACE!.classification) { if (c.status !== 'finished') continue; const a = acc.get(kind === 'teams' ? c.teamId : c.driverId); if (!a) continue; while (a.positions.length < c.pos) a.positions.push(0); a.positions[c.pos - 1]!++; }
    for (const x of rows) acc.get(x.id)!.points += x.perRound[i] ?? 0;
    // el puesto ya viene con el desempate oficial; se recalcula sólo en partidas guardadas antes de que existiera
    [...acc.values()].sort((a, b) => compareRows(a, b)).forEach((x, k) => { pos[x.id]!.push(rows.find((y) => y.id === x.id)?.posRound?.[i] ?? k + 1); pts[x.id]!.push(x.points); });
  }
  return { rounds: R.map((x) => x.r), pos, pts };
}
export interface Outlook { /** chance de terminar en cada puesto, por id */ p: Record<string, number[]>; /** cuántas fechas se usaron de base */ base: number }
export const DRIFT = 0.65, LIFT = 0.4;
/**
 * Cómo termina el campeonato: se sortean fechas enteras de las últimas ocho, con más peso a las recientes, y en cada vuelta de la cuenta
 * todos mejoran o empeoran un poco, más cuanto más falta. `drift` y `lift` salen de repetir temporadas ya simuladas (docs/progreso/pantallas.md).
 */
export function outlook(s: GameState, kind: 'teams' | 'drivers', runs = 1500, drift = DRIFT, lift = LIFT): Outlook | null {
  const R = raced(s).slice(-8), left = togo(s).length, rows = s.season[kind]; if (R.length < 3 || !left) return null;
  const g = new Rng(hash(`${s.id}${kind}${R.length}`)), w = R.map((_, k) => 1 + k * 0.25), tot = w.reduce((a, b) => a + b, 0), gain = R.map(({ i }) => rows.map((x) => x.perRound[i] ?? 0)), n = rows.length, count = rows.map(() => new Array<number>(n).fill(0)), order = rows.map((_, k) => k);
  const sd = drift * Math.sqrt(left / (left + raced(s).length)), avg = gain.reduce((a, l) => a + l.reduce((x, y) => x + y, 0), 0) / gain.length / n;
  for (let k = 0; k < runs; k++) {
    const pts = rows.map((x) => x.points + x.wins * 0.001 + g.float() * 0.0005), f = rows.map(() => Math.exp(g.normal(0, sd))), up = rows.map(() => Math.abs(g.normal(0, sd)) * avg * lift);
    for (let j = 0; j < left; j++) { let r = g.float() * tot, q = 0; while (q < w.length - 1 && (r -= w[q]!) > 0) q++; const a = gain[q]!; for (let z = 0; z < n; z++) pts[z]! += a[z]! * f[z]! + up[z]!; }
    order.sort((a, b) => pts[b]! - pts[a]!); order.forEach((z, at) => { count[z]![at]!++; });
  }
  return { p: Object.fromEntries(rows.map((x, z) => [x.id, count[z]!.map((c) => c / runs)])), base: R.length };
}
/** Mejor y peor puesto que todavía dan las cuentas. */
export function reach(s: GameState, kind: 'teams' | 'drivers', id: string): [number, number] {
  const rows = s.season[kind], me = rows.find((r) => r.id === id), left = leftPoints(s, kind); if (!me) return [1, rows.length];
  return [1 + rows.filter((r) => r.id !== id && r.points > me.points + left).length, rows.length - rows.filter((r) => r.id !== id && r.points + left < me.points).length];
}
/** puntos por fecha en las últimas n */
export const pace = (s: GameState, kind: 'teams' | 'drivers', id: string, n = 5): number => { const row = s.season[kind].find((r) => r.id === id), l = raced(s).slice(-n).map(({ i }) => row?.perRound[i] ?? 0); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; };
export const lastPos = (s: GameState, t: TeamId): number | null => s.teams[t]?.history.find((h) => h.year === s.year - 1)?.pos ?? s.biz?.lastPos[t] ?? null;

// ───────────── Pruebas en seco ─────────────
/** Copia de trabajo de la partida para preguntarle al motor «¿y si…?» sin tocar la real. Sólo se copia lo que mueven las acciones de negocio y de mundo. */
export function sandbox(s: GameState, seed = s.rng): GameState {
  const t = mio(s), f = t.finance;
  return { ...s, rng: seed, flags: { ...s.flags }, inbox: [...s.inbox], news: [...s.news], decisions: [...s.decisions], moments: [...s.moments], commitments: structuredClone(s.commitments), climate: { ...s.climate }, agenda: structuredClone(s.agenda), biz: structuredClone(s.biz), politics: structuredClone(s.politics), events: [...s.events],
    teams: { ...s.teams, [t.id]: { ...t, relTeams: { ...t.relTeams }, board: { ...t.board, history: [...t.board.history] }, finance: { ...f, ledger: [...f.ledger], budgetPlan: { ...f.budgetPlan }, offers: structuredClone(f.offers), deals: structuredClone(f.deals), ...(f.loan ? { loan: { ...f.loan } } : {}) } } } };
}
/** Qué tan seguido sale bien algo que depende del azar: se prueba en copias. */
export const odds = (s: GameState, fn: (x: GameState) => boolean, n = 60): number => { let ok = 0; for (let k = 0; k < n; k++) if (fn(sandbox(s, (k + 1) * 7919))) ok++; return ok / n; };
