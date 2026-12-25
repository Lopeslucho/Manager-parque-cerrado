/** Un juvenil: en qué escalón está, qué le falta para la F1 y qué paso le toca cada año. */
import type { Driver, GameState } from '@core/types';
import { JUNIOR_SERIES } from '@core/data';
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { ask, contractFor, edad, flagNum, flagStr, isRace, juniorTeam, seatOf } from '../pilotos/gente';

const SL = JUNIOR_SERIES.superLicence; export const META = SL.minPoints;
export type Escalon = 'base' | 'F3' | 'F2' | 'listo';
export const ESCALON: { id: Escalon; n: string; sub: string; vacio: string }[] = [
  { id: 'base', n: 'Regionales', sub: 'Karting, F4 y FREC', vacio: 'Nadie en la base.' }, { id: 'F3', n: 'Fórmula 3', sub: 'Aprende los circuitos', vacio: 'Nadie en F3: el año que viene no sube ninguno a F2.' },
  { id: 'F2', n: 'Fórmula 2', sub: 'Se juega la superlicencia', vacio: 'Nadie en F2: no hay relevo cerca.' }, { id: 'listo', n: 'Listo para la F1', sub: `${META} puntos de superlicencia`, vacio: 'Nadie tuyo puede correr hoy un Gran Premio.' },
];
/** terminación según el género: «listo» o «lista» */
export const oa = (d: Driver): string => (d.gender === 'f' ? 'a' : 'o');
export const juveniles = (s: GameState): Driver[] => s.teams[s.playerTeam]!.academy.map((x) => s.drivers[x]).filter((d): d is Driver => !!d && !seatOf(s, d.id));
export const puntos = (s: GameState, d: Driver): number => ask<number>('superPoints', 0, d, s.year + 1);
export const puedeF1 = (s: GameState, d: Driver): { ok: boolean; reason?: string } => ask('superLicenceOk', { ok: false }, d, s.year + 1, `${s.year + 1}-03-01`);
export const novato = (s: GameState, d: Driver): { ok: boolean; reason?: string } => ask('rookieEligible', { ok: false }, s, d.id);
export const escalon = (s: GameState, d: Driver): Escalon => (puedeF1(s, d).ok ? 'listo' : d.series === 'F2' ? 'F2' : d.series === 'F3' ? 'F3' : 'base');
const serie = (s: GameState, k: string) => (k === 'F2' ? s.juniors.f2 : k === 'F3' ? s.juniors.f3 : null);
export function campania(s: GameState, d: Driver): { pos: number; points: number; wins: number; podiums: number; done: number; left: number } | null {
  const j = serie(s, d.series); if (!j) return null; const i = j.standings.findIndex((x) => x.id === d.id), r = j.standings[i], done = j.rounds.filter((x) => x.done).length; return r && done ? { pos: i + 1, points: r.points, wins: r.wins, podiums: r.podiums, done, left: j.rounds.length - done } : null;
}
export const donde = (s: GameState, d: Driver): string => (d.series === 'F2' || d.series === 'F3' ? `${d.series}, ${juniorTeam(d.seriesTeam)}` : d.contract?.role === 'reserve' ? 'Reserva del equipo' : d.seriesTeam ? d.seriesTeam.replace(' – ', ', ') : 'Sin butaca este año');
/** puntos que sumaría si el campeonato terminara como está hoy */
export function siTermina(s: GameState, d: Driver): number { const c = campania(s, d); return c && c.left > 0 ? (SL.table[d.series]?.[c.pos - 1] ?? 0) : 0; }
export const total = (s: GameState, d: Driver): number => puntos(s, d) + siTermina(s, d);
export const reserva = (s: GameState, d: Driver): { k: 'F2' | 'F3'; team: string } | null => { const v = flagStr(s, `people:place:${d.id}`), [k, team] = v?.split(':') ?? []; return (k === 'F2' || k === 'F3') && team ? { k, team } : null; };
/** en la primera mitad del campeonato la butaca es para este año; después, para el que viene */
export const esYa = (s: GameState, k: 'F2' | 'F3'): boolean => { const r = serie(s, k)!.rounds, done = r.filter((x) => x.done).length; return done <= r.length / 2 && r.length - done > 2; };

export interface Paso { year: number; t: string; sub: string; k: Escalon | 'fuera' | 'nada'; cierto: boolean; vence?: boolean }
/** El camino año por año. Lo firmado va como hecho; lo demás es lo que hoy parece razonable. */
export function camino(s: GameState, d: Driver, years = 4): Paso[] {
  const o: Paso[] = [{ year: s.year, t: d.series === 'F2' || d.series === 'F3' ? d.series : d.contract?.role === 'reserve' ? 'Reserva' : 'Regional', sub: d.series === 'F2' || d.series === 'F3' ? juniorTeam(d.seriesTeam) : donde(s, d).split(', ').pop()!, k: escalon(s, d) === 'listo' ? 'listo' : (d.series === 'F2' || d.series === 'F3' ? d.series : 'base'), cierto: true }];
  const c = campania(s, d); let now = d.series as string, pts = total(s, d), f2 = d.series === 'F2' ? 1 : 0, age = edad(s, d);
  let listo = 0, fuera = false;
  for (let i = 1; i < years; i++) {
    const y = s.year + i, r = i === 1 ? reserva(s, d) : null, own = contractFor(d, y); age++;
    if (own && isRace(own)) { o.push({ year: y, t: 'Titular en F1', sub: s.teams[own.team]?.name ?? '', k: 'listo', cierto: true }); continue; }
    if (r) { o.push({ year: y, t: r.k, sub: juniorTeam(r.team), k: r.k, cierto: true }); now = r.k; if (r.k === 'F2') f2++; pts += r.k === 'F2' ? 20 : 9; continue; }
    if (fuera) { o.push({ year: y, t: '', sub: '', k: 'nada', cierto: false }); continue; }
    if (listo) { o.push({ year: y, t: 'F1', sub: `Si subió en ${listo}`, k: 'nada', cierto: false }); continue; }
    if (pts >= META && age >= 18 && now !== 'F3') { listo = y; o.push({ year: y, t: 'Puede subir a F1', sub: 'Si hay butaca; si no, reserva', k: 'listo', cierto: false }); now = 'F1'; continue; }
    if (now === 'F1' || (now === 'F2' && (f2 >= 3 || age >= 25))) { fuera = true; o.push({ year: y, t: 'Sin camino claro', sub: 'Conviene decidir', k: 'fuera', cierto: false }); now = 'F1'; continue; }
    if (now === 'F2' || (now === 'F3' && (i > 1 || (c?.pos ?? 99) <= 8))) { f2++; o.push({ year: y, t: 'F2', sub: f2 > 1 ? 'A pelear el título' : 'Primer año', k: 'F2', cierto: false }); now = 'F2'; pts += f2 > 1 ? 30 : 10; continue; }
    if (age > 21 && now !== 'F3') { fuera = true; o.push({ year: y, t: 'Sin camino claro', sub: 'Tarde para F3', k: 'fuera', cierto: false }); continue; }
    o.push({ year: y, t: 'F3', sub: now === 'F3' ? 'Otro año' : 'Primer año', k: 'F3', cierto: false }); now = 'F3'; pts += 7;
  }
  return o.map((x) => ({ ...x, vence: d.contract?.until === x.year }));
}
/** lo que le toca ahora, en una frase */
export function paso(s: GameState, d: Driver): { t: string; d: string } {
  const e = escalon(s, d), c = campania(s, d), p = puntos(s, d), y = s.year + 1, q = siTermina(s, d), falta = Math.max(0, Math.ceil(META - p));
  if (e === 'listo') return { t: `Está list${oa(d)} para una butaca`, d: `Tiene la superlicencia. Si ${y} no le ofrece un auto, otro equipo lo va a hacer.` };
  if (e === 'F2') return { t: p + q >= META ? 'Terminar el año donde está' : 'Terminar más arriba', d: c ? (p + q >= META ? `${c.pos}.º en F2: si queda ahí suma ${q} y llega a ${p + q}, con ${META} alcanza.` : `Va ${c.pos}.º. Así suma ${q} y queda en ${p + q}: le faltarían ${META - p - q}. Las prácticas de los viernes dan un punto cada una.`) : `Le faltan ${falta} puntos. En F2, los tres primeros reciben 40.` };
  if (e === 'F3') return { t: c && c.pos <= 8 ? `Subir a F2 en ${y}` : 'Un año más en F3', d: c ? `Va ${c.pos}.º, con ${num(c.points)} puntos${c.wins ? ` y ${c.wins === 1 ? 'una victoria' : `${c.wins} victorias`}` : ''}. ${c.pos <= 8 ? 'La butaca buena de F2 se reserva ahora.' : 'Saltar antes de tiempo cuesta caro y quema.'}` : 'Todavía no empezó el campeonato.' };
  return edad(s, d) > 21 ? { t: 'Decidir si sigue', d: `Tiene ${edad(s, d)} años y todavía no pasó por la F3. El lugar puede servirle a otro.` } : { t: `Llegar a la F3 en ${y}`, d: 'Los circuitos de F3 son los mismos de la F1: es el año que más enseña.' };
}
export const pruebas = (s: GameState): number => flagNum(s, `people:tpcDays:${s.playerTeam}`);
export const cuando = fechaCorta;
