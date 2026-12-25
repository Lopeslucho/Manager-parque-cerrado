/** I1 cuaderno del jefe: el día de revisión compara lo previsto con lo que pasó y lo cuenta. */
import type { DecisionRecord, GameState } from '../types';
import { fechaCorta } from '../util/dates';
import { round } from '../util/math';
import { addInbox, driverStanding, flag, numFlag, player } from './common';
import { measure } from './scenarios';

/** Métricas en las que un número más bajo es mejor. */
const LOWER = /^(teamPos|driverPos|standing\.team|capOver|qGap|cost|costM|stopMean|pos|biz:pos|biz:constructorsPos|world\.constructorsPos|world\.titleGap)(:|$)/;
/** ¿En esta métrica conviene el número más bajo? Algunas traen el equipo o el piloto detrás: `biz:pos:haas`. */
export const lowerIsBetter = (metric: string): boolean => LOWER.test(metric);
/** Valor actual de una métrica común. Las propias de cada área llegan con `actual` ya cargado. */
export function metricValue(s: GameState, m: string): number {
  const [k, id] = m.split(':') as [string, string | undefined];
  if (k === 'driverPos') return driverStanding(s, id ?? '')?.pos ?? NaN; if (k === 'driverPoints') return driverStanding(s, id ?? '')?.points ?? NaN;
  if (k === 'board') return player(s).board.confidence; if (k === 'pitSkill') return player(s).pit.skill; if (k === 'factoryMorale') return s.climate.factoryMorale; return measure(s, m);
}
export function judge(d: DecisionRecord, v: number): NonNullable<DecisionRecord['verdict']> {
  if (!Number.isFinite(v)) return 'unknown'; const e = d.expected, tol = Math.max(Math.abs(e.value) * 0.1, 0.01), lo = e.lo ?? e.value - tol, hi = e.hi ?? e.value + tol;
  if (v >= lo && v <= hi) return 'asExpected'; return v > hi !== lowerIsBetter(e.metric) ? 'better' : 'worse';
}
const n = (v: number): string => String(round(v, Math.abs(v) < 10 ? 2 : 1)).replace('.', ',');
const LINE = { better: 'Salió mejor de lo que esperabas.', asExpected: 'Salió como esperabas.', worse: 'Salió peor de lo que esperabas.', unknown: 'No hay datos suficientes para compararlo.' };
/** Revisa lo que vence hoy. Si vencen varias, van en un mismo correo. */
export function reviewDecisions(s: GameState): void {
  if (s.manager.unemployed) return; const due = s.decisions.filter(d => !d.reviewed && d.reviewOn <= s.date); if (!due.length) return;
  for (const d of due) { const v = d.actual ?? metricValue(s, d.expected.metric); d.reviewed = true; if (Number.isFinite(v)) d.actual = round(v, 3); d.verdict = judge(d, v); if (d.verdict === 'better') flag(s, 'core:goodCalls', numFlag(s, 'core:goodCalls') + 1); if (d.verdict === 'worse') flag(s, 'core:badCalls', numFlag(s, 'core:badCalls') + 1); }
  const one = due[0]!, what = (d: DecisionRecord): string => String(d.vars.texto ?? d.vars.nombre ?? d.vars.pieza ?? d.vars.piloto ?? '');
  addInbox(s, {
    kind: 'report', from: 'Tu cuaderno', fromRole: 'Revisión', subject: due.length === 1 ? `Lo que decidiste el ${fechaCorta(one.date)}` : `${due.length} decisiones tuyas para revisar`,
    body: due.map(d => `${what(d) ? `${what(d)} (${fechaCorta(d.date)}). ` : ''}${d.actual === undefined ? '' : `Esperabas ${n(d.expected.value)} y salió ${n(d.actual)}. `}${LINE[d.verdict!]}`).join('\n'), link: { screen: 'cuaderno', id: one.id }, vars: { decision: one.id, n: due.length },
  });
}
