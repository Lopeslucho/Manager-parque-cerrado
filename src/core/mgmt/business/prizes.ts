/** Premios: reparto del fondo, cuotas, adelantos y dilución. */
import type { GameState, TeamId } from '../../types';
import { clamp, round } from '../../util/math';
import { addLedger, allTeams, numFlag } from '../common';
import { ANTI_DILUTION_M, HERITAGE_BASE, FIN, PRIZE_GROWTH, PRIZE_GROWTH_LATE, grown, PRIZE_MONTHS, PRIZE_POOL_M, PRIZE_SPLIT, PRIZE_TOP_BOTTOM } from './config';
import { biz } from './state';

/** Fondo que se cobra durante `year` (por la temporada anterior). */
export const poolM = (year: number): number => PRIZE_POOL_M * grown(year, PRIZE_GROWTH, PRIZE_GROWTH_LATE);
/** Parte de la columna por posición para el puesto `pos` entre `n`. */
export function positionShare(pos: number, n: number): number {
  const lo = 2 / (n * (1 + PRIZE_TOP_BOTTOM)), hi = lo * PRIZE_TOP_BOTTOM;
  return n <= 1 ? 1 : hi - (hi - lo) * (clamp(pos, 1, n) - 1) / (n - 1);
}
/** Parte de la columna histórica de cada equipo: 3-2-1 al podio de constructores de los diez años previos. */
export function heritageShare(s: GameState, team: TeamId, seasonYear: number): number {
  let tot = 0, mine = 0;
  for (const h of biz(s).heritage) if (h.year >= seasonYear - 9 && h.year <= seasonYear) h.top3.forEach((id, i) => { const p = 3 - i; tot += p; if (id === team) mine += p; });
  return tot ? mine / tot : 0;
}
/** Lo mismo con el Pacto de la Concordia vigente (`politics.concorde.shares`). Si la grilla cambió de tamaño, conserva su relación entre primero y último. */
export function concordeShare(s: GameState, pos: number, n: number): number {
  const l = s.politics.concorde?.shares ?? [], a = l[0], z = l[l.length - 1]; if (l.length < 2 || !a || !z || a <= z || n <= 1) return positionShare(pos, n);
  if (l.length === n) return l[clamp(Math.round(pos), 1, n) - 1]! / l.reduce((x, y) => x + y, 0);
  const lo = 2 / (n * (1 + a / z)), hi = lo * (a / z); return hi - (hi - lo) * (clamp(pos, 1, n) - 1) / (n - 1);
}
export function prizeFor(s: GameState, team: TeamId, pos: number, n: number, paidYear: number): { totalM: number; positionM: number; heritageM: number } {
  const p = poolM(paidYear), bonus = s.flags['world:concorde.bonusTeam'] === team ? numFlag(s, 'world:concorde.bonusM') : 0, positionM = p * PRIZE_SPLIT.position * concordeShare(s, pos, n) + bonus;
  const heritageM = p * PRIZE_SPLIT.heritage * heritageShare(s, team, paidYear - 1) + (team === 'ferrari' ? p * PRIZE_SPLIT.ferrari : 0);
  return { totalM: positionM + heritageM, positionM, heritageM };
}
export function initHeritage(s: GameState): void {
  const h = FIN.prizes?.history;
  biz(s).heritage = h && Object.keys(h).length >= 8 ? Object.entries(h).map(([y, t]) => ({ year: +y, top3: t.slice(0, 3) })) : HERITAGE_BASE.map(x => ({ year: x.year, top3: [...x.top3] }));
}
/** Arma el libro de premios que se cobra durante `paidYear`. `order` = tabla final de la temporada anterior, sólo los que corrieron. */
export function bookPrizes(s: GameState, paidYear: number, order: TeamId[]): void {
  const b = biz(s), old = b.prizes; b.prizes = {};
  for (const t of allTeams(s)) {
    const i = order.indexOf(t.id); if (i < 0) continue;
    const p = prizeFor(s, t.id, i + 1, order.length, paidYear), prev = old[t.id];
    b.prizes[t.id] = { year: paidYear, pos: i + 1, ...p, paidM: prev?.year === paidYear ? prev.paidM : 0, advancedM: prev?.year === paidYear ? prev.advancedM : 0 };
  }
}
/** Fin de temporada: suma el podio de constructores al historial. */
export function recordHeritage(s: GameState, year: number, order: TeamId[]): void {
  const h = biz(s).heritage.filter(x => x.year !== year); h.push({ year, top3: order.slice(0, 3) }); biz(s).heritage = h.filter(x => x.year > year - 12);
}
export const prizeLeftM = (s: GameState, team: TeamId): number => { const p = biz(s).prizes[team]; return p ? Math.max(0, p.totalM - p.paidM - p.advancedM) : 0; };
/** Cuota de cada mes que falta cobrar este año. */
export function instalmentM(s: GameState, team: TeamId, month: number): number {
  const i = PRIZE_MONTHS.indexOf(month as 3); if (i < 0) return 0;
  return prizeLeftM(s, team) / (PRIZE_MONTHS.length - i);
}
export function payInstalments(s: GameState, month: number): void {
  for (const t of allTeams(s)) {
    const a = instalmentM(s, t.id, month), p = biz(s).prizes[t.id]; if (!p || a <= 0) continue;
    p.paidM += a; addLedger(s, t.id, 'prize', a, { inCap: false, noteKey: 'led.prizeInstalment' });
  }
}
/** Adelanto de premios con descuento: salida de emergencia, como los anticipos que F1 dio a equipos en crisis. */
export function advancePrize(s: GameState, team: TeamId, wantM: number): number {
  const p = biz(s).prizes[team], max = prizeLeftM(s, team) * 0.4, a = round(Math.min(wantM, max), 1); if (!p || a < 1) return 0;
  p.advancedM += a * 1.06; addLedger(s, team, 'prize', a, { inCap: false, noteKey: 'led.prizeAdvance' }); return a;
}
/** Un equipo nuevo entra a la grilla: los demás cobran su cuota de ingreso en partes iguales, en doce meses. */
export function antiDilution(s: GameState, newcomer: TeamId): void {
  const rest = allTeams(s).filter(t => t.id !== newcomer); for (const t of rest) s.flags[`biz.dilution.${t.id}`] = round(ANTI_DILUTION_M / rest.length, 2);
}
