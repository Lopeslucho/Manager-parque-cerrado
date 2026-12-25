/** Equipo de boxes: entrenamiento, fatiga, recambio de integrantes y tiempos de parada. */
import type { ActionResult, GameState, SessionResult, Team, TeamId } from '../../types';
import { addDays, diffDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { chance, gauss, normal, pick, rnd, rndInt, type RngHost } from '../../util/rng';
import { addInbox, allTeams, delegated, fail, flag, lastDoneRound, numFlag, ok, player, reportDelegated } from '../common';
import { staffEffect } from './staff';

export interface Crew { stopMean: number; stopSigma: number; errorProb: number }
/** Parámetros de la parada: la buena ronda 2,1-2,5 s; el error es otra historia. Referencia 2026: mejores 1,91-2,2 s, promedio con errores 3,3-5,3 s. */
export function crewFor(s: GameState, team: TeamId): Crew {
  const t = s.teams[team]!, p = t.pit, chief = staffEffect(s, team, 'pitCrewChief'), tired = clamp(p.fatigue, 0, 100);
  return { stopMean: 2.9 - p.skill * 0.0077 + tired * 0.0016, stopSigma: clamp(0.36 - p.consistency * 0.0023 + tired * 0.0008, 0.07, 0.45), errorProb: clamp(0.118 - p.consistency * 0.00085 - (chief - 60) * 0.0003 + tired * 0.0004, 0.018, 0.17) };
}
/** Tiempo detenido de una parada. Mismo reparto que usa el motor; sirve para la práctica y el balance. */
export function sampleStop(h: RngHost, c: Crew): number {
  if (chance(h, c.errorProb)) { const u = rnd(h); return u < 0.72 ? 3.6 + rnd(h) * 2.6 : u < 0.93 ? 6 + rnd(h) * 6 : 12 + rnd(h) * 9; } // pistola o tuerca; rueda mal puesta; gato o reparación
  return Math.max(1.8, c.stopMean + gauss(h) * c.stopSigma * 0.7 + Math.abs(gauss(h)) * c.stopSigma * 0.6);
}
const cap = (s: GameState, t: Team): number => clamp(34 + t.facilities.pitTraining.level * 4 + staffEffect(s, t.id, 'pitCrewChief') * 0.3, 30, 97);
/** Una semana de entrenamiento con un plan. */
function trainStep(p: Team['pit'], top: number, plan: Team['pit']['training']): void {
  const k = 0.045 * (1 - p.fatigue / 220);
  if (plan === 'speed') { p.skill += (top - p.skill) * k; p.consistency += (top - 6 - p.consistency) * k * 0.2 - 0.12; p.fatigue += 2.2; }
  else if (plan === 'consistency') { p.consistency += (top - p.consistency) * k; p.skill += (top - 6 - p.skill) * k * 0.2 - 0.08; p.fatigue += 1.8; }
  else { p.skill -= 0.2; p.consistency -= 0.12; p.fatigue -= 9; }
  p.fatigue = clamp(p.fatigue - 2.6 - p.fatigue * 0.03, 0, 100); p.skill = clamp(p.skill, 20, 98); p.consistency = clamp(p.consistency, 20, 98);
}
/** Lo que suma de cansancio un fin de semana de carrera; con dos seguidos, más. */
const gpFatigue = (tight: boolean, sprint: boolean): number => 5.5 + (tight ? 4 : 0) + (sprint ? 1 : 0);
export interface PitForecast { /** parada típica, s */ tipica: number; /** probabilidad de parada mala, % */ malas: number; /** 0-100 */ cansancio: number; /** carreras en el plazo */ carreras: number }
/** Cómo quedaría tu equipo de boxes en unas semanas con ese plan, contando las carreras del medio. No gasta azar ni cuenta lesiones. */
export function pitForecast(s: GameState, plan: Team['pit']['training'], weeks = 4): PitForecast {
  const t = player(s), p = { ...t.pit }, top = cap(s, t), n = clamp(Math.round(weeks) || 0, 0, 52), live = s.season.rounds.filter(r => r.status !== 'cancelled'); let races = 0;
  for (let w = 0; w < n; w++) {
    trainStep(p, top, plan); const a = addDays(s.date, w * 7), b = addDays(a, 7);
    live.forEach((r, i) => { if (r.status === 'done' || r.dates[1] <= a || r.dates[1] > b) return; const prev = live[i - 1]; races++; p.fatigue = clamp(p.fatigue + gpFatigue(!!prev && diffDays(prev.dates[1], r.dates[1]) <= 7, r.sprint), 0, 100); });
  }
  const c = crewFor({ ...s, teams: { ...s.teams, [t.id]: { ...t, pit: p } } }, t.id); return { tipica: c.stopMean, malas: c.errorProb * 100, cansancio: p.fatigue, carreras: races };
}
export function pitWeek(s: GameState): void {
  for (const t of allTeams(s)) {
    const p = t.pit, top = cap(s, t); if (!t.isPlayer) p.training = p.fatigue > 58 ? 'rest' : p.consistency < p.skill - 3 || chance(s, 0.45) ? 'consistency' : 'speed'; else if (delegated(s, 'pitTraining')) { const w = p.fatigue > 58 ? 'rest' : p.consistency < p.skill ? 'consistency' : 'speed'; if (w !== p.training) { p.training = w; reportDelegated(s, 'pitTraining', w === 'rest' ? 'El equipo de boxes descansa esta semana: venía cargado.' : w === 'speed' ? 'El equipo de boxes entrena velocidad.' : 'El equipo de boxes entrena regularidad.'); } }
    trainStep(p, top, p.training);
    if (chance(s, 0.006)) memberOut(s, t);
  }
}
/** Lesión o renuncia de un mecánico: hay que rearmar puestos. */
function memberOut(s: GameState, t: Team): void {
  const who = pick(s, ['el pistolero de la rueda trasera derecha', 'el encargado del gato delantero', 'uno de los que saca la rueda delantera', 'el mecánico que habilita la salida', 'el pistolero de la rueda delantera izquierda']);
  if (!t.isPlayer || delegated(s, 'pitTraining')) { t.pit.consistency = clamp(t.pit.consistency - 3, 20, 98); if (t.isPlayer) reportDelegated(s, 'pitTraining', `Se lesionó ${who}. Entró el suplente.`); return; }
  addInbox(s, { kind: 'decision', from: 'Jefatura de boxes', fromRole: 'Equipo de paradas', subject: 'Baja en el equipo de boxes', expires: addDays(s.date, 5), defaultChoice: 'spare', link: { screen: 'pit' }, body: `Se lesionó ${who} y no llega a las próximas carreras. Necesito saber cómo seguimos para empezar a entrenar mañana.`, choices: [{ id: 'spare', label: 'Que entre el suplente', hint: 'Un puesto más lento, el resto no se toca', action: 'people:pitSub:spare' }, { id: 'shuffle', label: 'Reacomodar tres puestos', hint: 'Puede quedar mejor, pero al principio va a haber errores', action: 'people:pitSub:shuffle' }] });
}
export function pitSub(s: GameState, how: string): void { const p = player(s).pit; if (how === 'shuffle') { p.consistency = clamp(p.consistency - 7, 20, 98); p.skill = clamp(p.skill + 1.5, 20, 98); } else { p.skill = clamp(p.skill - 2.5, 20, 98); p.consistency = clamp(p.consistency - 2, 20, 98); } }
export function pitRound(s: GameState): void { const r = lastDoneRound(s), prev = r && s.season.rounds.find(x => x.round === r.round - 1), tight = !!r && !!prev && diffDays(prev.dates[1], r.dates[1]) <= 7; for (const t of allTeams(s)) t.pit.fatigue = clamp(t.pit.fatigue + gpFatigue(tight, !!r?.sprint), 0, 100); }
/** Historial y mejor parada. Si el motor informa tiempo de calle, se descarta lo que no sea detención. */
export function pitSession(s: GameState, r: SessionResult): void {
  if (r.kind !== 'RACE') return;
  for (const t of allTeams(s)) { const v = r.classification.filter(c => c.teamId === t.id).flatMap(c => c.pitTimes).filter(x => x > 1.6 && x < 60); if (!v.length) continue; const m = Math.min(...v); if (m < 15 && (!t.pit.best || m < t.pit.best)) { t.pit.best = Math.round(m * 100) / 100; if (m < 2.1) t.pit.consistency = clamp(t.pit.consistency + 0.3, 20, 98); } t.pit.history.push(Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100); if (t.pit.history.length > 48) t.pit.history.shift(); }
}
export function setPitTraining(s: GameState, k: Team['pit']['training']): ActionResult { if (k !== 'speed' && k !== 'consistency' && k !== 'rest') return fail('Ese plan de entrenamiento no existe'); const p = player(s).pit; if (p.training === k) return fail('Ya están con ese plan'); p.training = k; return ok(); }
/** Práctica con el jefe presente (agenda). quality 0-1 */
export function pitPractice(s: GameState, quality: number): { best: number; avg: number } {
  const t = player(s), p = t.pit; p.consistency = clamp(p.consistency + 0.6 + quality * 1.4, 20, 98); p.skill = clamp(p.skill + 0.3 + quality * 0.8, 20, 98); p.fatigue = clamp(p.fatigue + 3, 0, 100); const c = crewFor(s, t.id), v = Array.from({ length: 12 }, () => sampleStop(s, c)); return { best: Math.round(Math.min(...v) * 100) / 100, avg: Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 };
}
/** Pretemporada: entran y salen mecánicos. */
export function pitSeason(s: GameState): void { for (const t of allTeams(s)) { const n = rndInt(s, 2, 5) + (numFlag(s, `biz.unpaid.${t.id}`) ? 3 : 0); t.pit.skill = clamp(t.pit.skill - n * 0.9 + (cap(s, t) - t.pit.skill) * 0.08, 25, 98); t.pit.consistency = clamp(t.pit.consistency - n * 1.3 + (cap(s, t) - t.pit.consistency) * 0.08, 25, 98); t.pit.fatigue = 5; flag(s, `people:pitNew:${t.id}`, n); } }
export function pitInit(s: GameState, avgOf: (t: TeamId) => number | undefined): void { for (const t of allTeams(s)) { const a = avgOf(t.id), base = a ? clamp(89 - (a - 2.72) * 56, 40, 94) : cap(s, t) - 6; t.pit = { skill: clamp(base + normal(s, 0, 1.5), 30, 96), consistency: clamp(base - 2 + normal(s, 0, 3), 30, 95), fatigue: 5, training: 'consistency', best: 0, history: [] }; } }
