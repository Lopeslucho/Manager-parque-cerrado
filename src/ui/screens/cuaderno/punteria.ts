/** Lo que esperabas contra lo que pasó, en una sola escala para todas las decisiones. */
import type { Commitment, DecisionRecord, GameState } from '@core/types';
import { diffDays } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import type { IconName } from '@ui/kit';

type Kind = DecisionRecord['kind'];
export const TIPO: Record<Kind, [string, IconName]> = { signing: ['Fichajes', 'fichar'], release: ['Despidos', 'persona'], part: ['Piezas', 'desarrollo'], focus: ['Reparto de esfuerzo', 'balanza'], concept: ['Auto del año que viene', 'chip'], vote: ['Votos', 'politica'], promise: ['Metas y promesas', 'acuerdo'], override: ['Órdenes en el muro', 'radio'], strategy: ['Estrategia', 'cronometro'], sponsor: ['Patrocinadores', 'maletin'], facility: ['Obras', 'obra'], pu: ['Motores', 'rayo'], press: ['Prensa', 'prensa'], story: ['Problemas del día', 'mensaje'], other: ['Plata y equipo', 'finanzas'] };
/** Métricas donde un número más bajo es mejor, vengan con el prefijo que vengan. */
const menos = (m: string): boolean => /^(teamPos|driverPos|standing\.team|capOver|qGap|cost|costM|stopMean|pos|biz:pos)(:|$)/.test(m) || m === 'biz:constructorsPos';
const banda = (d: DecisionRecord): [number, number] => { const e = d.expected, t = Math.max(Math.abs(e.value) * 0.1, 0.01); return [e.lo ?? e.value - t, e.hi ?? e.value + t]; };
/** −1 a 1 es «como esperabas»; más allá, mejor (positivo) o peor. Nulo si no se puede medir. */
export function desvio(d: DecisionRecord): number | null {
  if (d.actual === undefined || !Number.isFinite(d.actual) || !d.reviewed || d.verdict === 'unknown') return null;
  const [lo, hi] = banda(d), half = Math.max((hi - lo) / 2, 0.005), x = (d.actual - (lo + hi) / 2) / half; return menos(d.expected.metric) ? -x : x;
}
export const juicio = (x: number): 'better' | 'asExpected' | 'worse' => (x > 1.001 ? 'better' : x < -1.001 ? 'worse' : 'asExpected');
export const JUICIO = { better: 'Mejor de lo que esperabas', asExpected: 'Como esperabas', worse: 'Peor de lo que esperabas' } as const;
/** Nombre de lo que se midió y cómo se escribe su valor. */
export function medida(m: string): { que: string; val: (v: number) => string } {
  const k = m.split(':').slice(0, m.startsWith('biz:') || m.startsWith('people:') ? 2 : 1).join(':'), cien = (v: number): string => `${num(v)} de 100`, puesto = (v: number): string => `${num(v)}.º`;
  switch (k) {
    case 'tech.partGain': return { que: 'Lo que ganó por vuelta', val: (v) => `${num(v, 3)} s` };
    case 'tech.launchS': return { que: 'Ritmo frente al promedio', val: (v) => `${v > 0 ? '+' : ''}${num(v, 2)} s` };
    case 'standing.team': case 'teamPos': case 'biz:pos': return { que: 'Puesto en constructores', val: puesto };
    case 'driverPos': return { que: 'Puesto en pilotos', val: puesto };
    case 'board': case 'biz:confidence': return { que: 'Confianza de los dueños', val: cien };
    case 'biz:sponsorSat': return { que: 'Cuán conforme está la marca', val: cien };
    case 'biz:cash': return { que: 'Caja', val: (v) => dinero(v) };
    case 'factoryMorale': return { que: 'Ánimo de la fábrica', val: cien };
    case 'pitSkill': return { que: 'Nivel del equipo de boxes', val: cien };
    case 'people:driver': return { que: 'Nivel del piloto', val: cien };
    case 'people:staff': return { que: 'Nivel en su puesto', val: cien };
    case 'people:potential': return { que: 'Techo del piloto', val: cien };
    case 'people:rulesKept': return { que: 'Reglas respetadas', val: (v) => `${num(v)} %` };
    case 'people:commit': return { que: 'Promesa', val: (v) => (v >= 1 ? 'cumplida' : 'sin cumplir') };
    default: return { que: 'Resultado', val: (v) => num(v, Math.abs(v) < 10 && v % 1 ? 2 : 0) };
  }
}
export const rango = (d: DecisionRecord): [number, number] => { const [a, b] = banda(d); return a <= b ? [a, b] : [b, a]; };

// ───────────── Promesas ─────────────
/** ¿Se está cumpliendo hoy? */
export const vaBien = (c: Commitment): boolean => (/Pos$|Gap$|beatTeam/.test(c.metric) ? c.progress > 0 && c.progress <= c.target : /world\.vote|keepDriver/.test(c.metric) ? c.progress >= 1 : c.progress >= c.target);
export const corrido = (s: GameState, c: Commitment): number => { const all = Math.max(1, diffDays(c.madeOn, c.due)); return Math.min(1, Math.max(0, diffDays(c.madeOn, s.date) / all)); };
