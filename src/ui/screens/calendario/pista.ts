/** Qué pide cada pista, cómo le cae a tu auto y a qué hora se corre. */
import { CIRCUIT_BY_ID, CIRCUITS, SESSION_TIMES, type SessionSlot } from '@core/data';
import { circuitWear } from '@core/engine/tyres';
import { publicError } from '@core/mgmt/tech/level';
import { areaWeights, carScore, PCT_PER_POINT } from '@core/mgmt/quickResult';
import type { CarRatings, GameState, PuRatings, RawCircuit, RoundState } from '@core/types';
import { addDays, diffDays } from '@core/util/dates';
import { query } from '@app/api';

export type Round = RoundState;
export interface Fit { /** puesto de tu auto en esa pista, con lo que se sabe de los rivales */ pos: number; lo: number; hi: number; /** cuántos puestos mejor (+) o peor (−) que en una pista promedio */ vs: number; gaps: { team: string; s: number }[] }
const AVG: RawCircuit = { ...CIRCUITS[0]!, ...(Object.fromEntries((['lengthM', 'refPole', 'downforce', 'powerSens', 'brakeWear', 'tyreWear'] as const).map((k) => [k, CIRCUITS.reduce((a, c) => a + c[k], 0) / CIRCUITS.length])) as Pick<RawCircuit, 'lengthM'>) };

export function fits(s: GameState): (circuit: string) => Fit | null {
  // lo que no se sabe de los rivales, en puntos de nota del auto entero: el error por área se compensa en parte
  const FOG = 0.55 * publicError(s);
  const cars = s.teamOrder.map((id) => { const t = s.teams[id]!, mine = id === s.playerTeam, r = mine ? query('carRatings', (a) => a.carRatings(s, id, 0), null) : query('estimatedRatings', (a) => a.estimatedRatings(s, id), null); return r && { id, mine, r: r as CarRatings, pu: s.puMakers[t.pu.pu]!.ratings as PuRatings }; }).filter((x) => !!x);
  const me = cars.find((c) => c.mine), at = (c: RawCircuit): { pos: number; lo: number; hi: number; gaps: Fit['gaps'] } => {
    const sc = cars.map((x) => ({ id: x.id, mine: x.mine, v: carScore(x.r, x.pu, c) })), m = sc.find((x) => x.mine)!.v, top = Math.max(...sc.map((x) => x.v)), rank = (d: number): number => 1 + sc.filter((x) => !x.mine && x.v + d > m).length;
    return { pos: rank(0), lo: rank(-FOG), hi: rank(FOG), gaps: sc.map((x) => ({ team: x.id, s: ((top - x.v) * PCT_PER_POINT * c.refPole) / 100 })) };
  };
  if (!me || cars.length < 5) return () => null;
  const base = at(AVG), memo = new Map<string, Fit>(), rel = (c: RawCircuit): number => { const sc = cars.filter((x) => !x.mine).map((x) => carScore(x.r, x.pu, c)).sort((a, b) => b - a), near = sc.slice(Math.max(0, base.pos - 3), base.pos + 2); return carScore(me.r, me.pu, c) - near.reduce((a, b) => a + b, 0) / near.length; }, zero = rel(AVG);
  return (id) => { const c = CIRCUIT_BY_ID[id]; if (!c) return null; let f = memo.get(id); if (!f) { f = { ...at(c), vs: rel(c) - zero }; memo.set(id, f); } return f; };
}
export const fitWord = (vs: number): { text: string; tone: 'up' | 'down' | 'same' } => (vs >= 0.45 ? { text: 'te favorece', tone: 'up' } : vs <= -0.45 ? { text: 'te cuesta', tone: 'down' } : { text: 'pareja', tone: 'same' });

const AREA: Record<string, string> = { aeroLow: 'las curvas lentas', aeroMid: 'las curvas medias', aeroHigh: 'las curvas rápidas', dragEff: 'la recta', mech: 'la tracción', brakes: 'los frenos' };
/** Lo que más pesa en esta pista frente a una promedio, y cómo está tu auto en eso. */
export function weigh(s: GameState, c: RawCircuit): { key: string; name: string; pos: number; more: number }[] {
  const w = areaWeights(c), b = areaWeights(AVG), me = query('carRatings', (a) => a.carRatings(s, s.playerTeam, 0), null), rivals = s.teamOrder.filter((t) => t !== s.playerTeam).map((t) => query('estimatedRatings', (a) => a.estimatedRatings(s, t), null));
  if (!me) return [];
  return (Object.keys(AREA) as (keyof CarRatings)[]).map((k) => ({ key: k, name: AREA[k]!, more: (w[k] ?? 0) / (b[k] ?? 1), pos: 1 + rivals.filter((r) => r && r[k] > me[k]).length })).sort((x, y) => y.more - x.more);
}
/** cuánto gasta gomas de verdad (0-100): lo mismo que usa la carrera */
export const desgaste = (c: RawCircuit): number => ((circuitWear(c) - 0.304) / 1.392) * 100;
export const pide = (c: RawCircuit, k: Pide): number => (k === 'tyreWear' ? desgaste(c) : c[k]);
export type Pide = 'downforce' | 'powerSens' | 'brakeWear' | 'tyreWear' | 'overtaking';
export const mean = (k: Pide): number => CIRCUITS.reduce((a, c) => a + pide(c, k), 0) / CIRCUITS.length;

// ───────────── Horarios ─────────────
const parts = (ms: number, tz: string | undefined): number => { const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms), g = (t: string): number => Number(f.find((x) => x.type === t)!.value); return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')); };
/** instante real de una hora de reloj en el circuito */
const instant = (day: string, hm: string, tz: string): number => { const want = Date.parse(`${day}T${hm}:00Z`); let t = want; for (let i = 0; i < 2; i++) t += want - parts(t, tz); return t; };
export interface Slot { key: string; name: string; day: string; local: string; here: string; hereDay: number }
const NAME: Record<string, string> = { FP1: 'Práctica 1', FP2: 'Práctica 2', FP3: 'Práctica 3', SQ: 'Clasificación sprint', SPRINT: 'Sprint', Q: 'Clasificación', RACE: 'Carrera' };
export function schedule(r: Round, c: RawCircuit): Slot[] {
  const own = SESSION_TIMES.byCircuit[r.dates[0].slice(0, 4)]?.[r.circuit], base = own ?? (r.sprint ? SESSION_TIMES.sprint : SESSION_TIMES.normal);
  return (base as SessionSlot[]).map((x) => { const day = addDays(r.dates[0], x.day), local = x.session === 'RACE' ? r.raceStartLocal : x.start, d = new Date(instant(day, local, c.tz)), pad = (n: number): string => String(n).padStart(2, '0'); return { key: x.session, name: NAME[x.session] ?? x.session, day, local, here: `${pad(d.getHours())}:${pad(d.getMinutes())}`, hereDay: diffDays(day, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`) }; });
}
export const sameClock = (l: Slot[]): boolean => l.every((x) => x.here === x.local && !x.hereDay);

/** semanas entre fechas: seguidas o con receso */
export const gapWeeks = (a: Round, b: Round): number => Math.round(diffDays(a.dates[1], b.dates[1]) / 7);
