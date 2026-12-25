/** Paradas de verdad: las que se hicieron en el año, contadas por equipo y por carrera. Y qué deja cada plan de entrenamiento. */
import type { GameState, RoundState, Team, TeamId } from '@core/types';
import { addDays } from '@core/util/dates';
import { ask } from '../pilotos/gente';

/** a partir de acá la parada salió mal: una tuerca, una pistola, el gato */
export const MALA = 3.3;
export type Plan = Team['pit']['training'];
export interface Parada { t: number; r: RoundState; car: 0 | 1 }
export const corridas = (s: GameState): RoundState[] => s.season.rounds.filter((r) => r.results?.RACE);
export function paradas(s: GameState, id: TeamId): Parada[] {
  return corridas(s).flatMap((r) => r.results!.RACE!.classification.filter((c) => c.teamId === id).flatMap((c) => c.pitTimes.filter((x) => x > 1.6 && x < 60).map((t) => ({ t, r, car: (s.teams[id]!.drivers[1] === c.driverId ? 1 : 0) as 0 | 1 }))));
}
export const mediana = (v: number[]): number => { const l = [...v].sort((a, b) => a - b), n = l.length; return n ? (n % 2 ? l[n >> 1]! : (l[n / 2 - 1]! + l[n / 2]!) / 2) : 0; };
export interface Fila { id: TeamId; l: Parada[]; tipica: number; mejor: number; malas: number }
/** los once, del más rápido al más lento */
export const tabla = (s: GameState): Fila[] => s.teamOrder.map((id) => { const l = paradas(s, id), v = l.map((x) => x.t); return { id, l, tipica: mediana(v), mejor: v.length ? Math.min(...v) : 0, malas: v.filter((x) => x >= MALA).length }; }).sort((a, b) => (a.tipica || 99) - (b.tipica || 99));

interface Crew { stopMean: number; stopSigma: number; errorProb: number }
export const crew = (s: GameState, id: TeamId): Crew => ask<Crew>('crewFor', { stopMean: 2.5, stopSigma: 0.2, errorProb: 0.06 }, s, id);
/** lo que marca el cronómetro en una parada normal */
export const normal = (c: Crew): number => c.stopMean + c.stopSigma * 0.48;
export interface Futuro { tipica: number; malas: number; cansancio: number; carreras: number }
/** Cómo estaría la cuadrilla en unas semanas con ese plan. Es la misma cuenta que hace la gestión semana a semana; si existe `pitForecast`, manda esa. */
export function futuro(s: GameState, k: Plan, weeks = 4): Futuro {
  const own = ask<Futuro | null>('pitForecast', null, s, k, weeks); if (own) return own;
  const t = s.teams[s.playerTeam]!, p = { ...t.pit }, top = Math.max(30, Math.min(97, 34 + t.facilities.pitTraining.level * 4 + ask<number>('staffEffect', 60, s, t.id, 'pitCrewChief') * 0.3)); let n = 0;
  for (let w = 0; w < weeks; w++) {
    const g = 0.045 * (1 - p.fatigue / 220), a = addDays(s.date, w * 7), b = addDays(a, 7), gp = s.season.rounds.filter((r) => r.status !== 'cancelled' && r.dates[1] > a && r.dates[1] <= b).length; n += gp;
    if (k === 'speed') { p.skill += (top - p.skill) * g; p.consistency += (top - 6 - p.consistency) * g * 0.2 - 0.12; p.fatigue += 2.2; } else if (k === 'consistency') { p.consistency += (top - p.consistency) * g; p.skill += (top - 6 - p.skill) * g * 0.2 - 0.08; p.fatigue += 1.8; } else { p.skill -= 0.2; p.consistency -= 0.12; p.fatigue -= 9; }
    p.fatigue = Math.max(0, Math.min(100, p.fatigue - 2.6 - p.fatigue * 0.03 + gp * 5.5));
  }
  const c = crew({ ...s, teams: { ...s.teams, [t.id]: { ...t, pit: p } } }, t.id); return { tipica: normal(c), malas: c.errorProb * 100, cansancio: p.fatigue, carreras: n };
}
export const PLAN: Record<Plan, { n: string; d: string }> = {
  speed: { n: 'Velocidad', d: 'Más series contra el reloj. Baja el tiempo; la prolijidad queda para después.' }, consistency: { n: 'Regularidad', d: 'La misma parada, igual, cien veces. Menos tuercas trabadas.' }, rest: { n: 'Descanso', d: 'Gimnasio liviano y días libres. Se afloja la carga y se pierde un poco de filo.' },
};
export const PUESTO: Record<string, string> = {
  gunFL: 'Pistola delantera izquierda', gunFR: 'Pistola delantera derecha', gunRL: 'Pistola trasera izquierda', gunRR: 'Pistola trasera derecha', offFL: 'Saca la delantera izquierda', offFR: 'Saca la delantera derecha', offRL: 'Saca la trasera izquierda', offRR: 'Saca la trasera derecha',
  onFL: 'Pone la delantera izquierda', onFR: 'Pone la delantera derecha', onRL: 'Pone la trasera izquierda', onRR: 'Pone la trasera derecha', jackFront: 'Gato delantero', jackRear: 'Gato trasero', steadyL: 'Estabiliza, lado izquierdo', steadyR: 'Estabiliza, lado derecho', wingL: 'Alerón delantero, lado izquierdo', wingR: 'Alerón delantero, lado derecho', release: 'Da la salida', spareJackFront: 'Gato delantero de repuesto', spareJackRear: 'Gato trasero de repuesto',
};
/** lugar de cada uno alrededor del auto, en porcentaje; la trompa apunta a la izquierda */
export const LUGAR: Record<string, [number, number]> = {
  jackFront: [4, 50], spareJackFront: [6, 22], wingL: [15, 78], wingR: [15, 22], offFL: [22.5, 92], gunFL: [29, 92], onFL: [35.5, 92], offFR: [22.5, 8], gunFR: [29, 8], onFR: [35.5, 8], steadyL: [49, 84], steadyR: [49, 16], release: [59, 95],
  offRL: [67.5, 92], gunRL: [74, 92], onRL: [80.5, 92], offRR: [67.5, 8], gunRR: [74, 8], onRR: [80.5, 8], jackRear: [96, 50], spareJackRear: [94, 22],
};
