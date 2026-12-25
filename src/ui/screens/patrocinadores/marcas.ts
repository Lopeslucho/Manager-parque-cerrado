/** Lo que la pantalla necesita saber de cada marca: su lugar en el auto, su humor y cómo vienen sus objetivos. */
import '@core/mgmt/api';
import type { GameState, SponsorDeal, SponsorObjective } from '@core/types';
import { SPONSOR_BY_ID } from '@core/data';
import { SLOTS } from '@core/mgmt/business/config';
import { heat, slotValueM } from '@core/mgmt/business/sponsors';
import { funding } from '@core/mgmt/business/flows';
import { contrast } from '@ui/kit/color';
import { flagN, mio, outlook, raced, togo } from '../clasificacion/comun';

export { SLOTS };
export const marca = (id: string): string => SPONSOR_BY_ID[id]?.name ?? 'Sin nombre';
/** Fondo y letra de la marca; si no se leen juntos, la letra pasa a blanco o negro. */
export const colores = (id: string): [string, string] => { const [a, b] = SPONSOR_BY_ID[id]?.colors ?? ['#3a4145', '#f1f2ef']; return [a, contrast(a, b) >= 4 ? b : contrast(a, '#ffffff') > contrast(a, '#0c0d0e') ? '#ffffff' : '#0c0d0e']; };
export const vigente = (s: GameState, slot: number, year = s.year): SponsorDeal | undefined => mio(s).finance.deals.find((d) => d.slot === slot && d.from <= year && d.until >= year);
export const valor = (s: GameState, slot: number, year = s.year): number => slotValueM(s, s.playerTeam, slot, year);
export const HUMOR: [number, string, 'mal' | 'justo' | 'bien'][] = [[14, 'Se quiere ir ya', 'mal'], [26, 'Está por irse', 'mal'], [48, 'Hoy no renovaría', 'justo'], [70, 'Está conforme', 'bien'], [101, 'Está encantada', 'bien']];
export const humor = (v: number): [string, 'mal' | 'justo' | 'bien'] => { const h = HUMOR.find((x) => v < x[0])!; return [h[1], h[2]]; };
/** Chance de que llegue al menos una oferta por un lugar libre en el próximo mes (el motor tira los dados cada lunes). */
export const llega = (s: GameState, slot: number): number => { const t = s.playerTeam, hunt = flagN(s, `biz.hunt.${t}`), p = Math.min(0.7, 0.17 * (0.45 + heat(s, t) / 90) * (SLOTS[slot]!.tier === 'title' ? 0.65 : 1) * (1 + hunt) * (0.7 + 0.3 * Math.max(0, Math.min(1.6, funding(s, t, 'marketing'))))); return 1 - (1 - p) ** 4; };

export interface Meta { text: string; now: string; at: number; p: 'ya' | 'viene' | 'justo' | 'no' | 'nuevo' }
/** Un objetivo en palabras, cuánto lleva y si llega al ritmo que trae. */
export function objetivo(s: GameState, o: SponsorObjective, nuevo = false): Meta {
  const done = raced(s).length, left = togo(s).length, n = o.target, me = s.playerTeam, rate = done ? o.progress / done : 0;
  if (o.key === 'constructorsPos' || o.key === 'beatTeam') {
    const L = outlook(s, 'teams'), mine = L?.p[me], pos = s.season.teams.find((x) => x.id === me)?.pos ?? 0; let p = 0.5;
    if (o.key === 'constructorsPos') { if (mine) p = mine.slice(0, n).reduce((a, x) => a + x, 0); return { text: `Terminar ${n}.º o mejor en constructores`, now: pos ? `Vas ${pos}.º` : 'Todavía no hay tabla', at: pos ? Math.min(1, n / pos) : 0, p: p > 0.7 ? 'viene' : p > 0.35 ? 'justo' : 'no' }; }
    const rv = s.season.teams.find((x) => x.id === o.ref), nm = s.teams[o.ref ?? '']?.name ?? 'un rival', other = L?.p[o.ref ?? '']; if (mine && other) { p = 0; let ahead = 1; for (let i = 0; i < mine.length; i++) { ahead -= other[i] ?? 0; p += mine[i]! * Math.max(0, ahead); } }
    return { text: `Terminar delante de ${nm}`, now: rv && pos ? (pos < rv.pos ? 'Hoy vas adelante' : 'Hoy vas atrás') : 'Todavía no hay tabla', at: rv && pos < rv.pos ? 1 : 0.5, p: p > 0.7 ? 'viene' : p > 0.35 ? 'justo' : 'no' };
  }
  if (nuevo) { const T: Partial<Record<SponsorObjective['key'], string>> = { finishAbove: `Un auto entre los ${n} primeros en la mitad de las carreras`, pointsInRace: `Sumar puntos en ${n} carreras`, podiums: n === 1 ? 'Un podio' : `${n} podios`, wins: n === 1 ? 'Una victoria' : `${n} victorias`, qTop10: `Meter autos en la Q3 ${n} veces`, media: `Cumplir ${n} actos con la marca`, noDnf: `${n} carreras sin abandonos` }; return { text: T[o.key] ?? 'Objetivo del contrato', now: left ? `Se cuenta desde la firma. Quedan ${left} carreras` : 'Se cuenta desde la firma', at: 0, p: 'nuevo' }; }
  if (o.key === 'finishAbove') return { text: `Un auto entre los ${n} primeros en la mitad de las carreras`, now: done ? `En ${o.progress} de ${done}` : 'Se mide desde la primera carrera', at: Math.min(1, rate * 2), p: rate >= 0.6 ? 'viene' : rate >= 0.42 ? 'justo' : done ? 'no' : 'justo' };
  const T: Partial<Record<SponsorObjective['key'], string>> = { pointsInRace: `Sumar puntos en ${n} carreras`, podiums: n === 1 ? 'Un podio' : `${n} podios`, wins: n === 1 ? 'Una victoria' : `${n} victorias`, qTop10: `Meter autos en la Q3 ${n} veces`, media: `Cumplir ${n} actos con la marca`, noDnf: `${n} carreras sin abandonos` }, exp = o.progress + rate * left;
  return { text: T[o.key] ?? 'Objetivo del contrato', now: `${o.progress} de ${n}`, at: Math.min(1, o.progress / Math.max(1, n)), p: o.done || o.progress >= n ? 'ya' : o.progress + left * (o.key === 'qTop10' ? 2 : 1) < n ? 'no' : exp >= n * 1.08 ? 'viene' : exp >= n * 0.88 ? 'justo' : 'no' };
}
export const PINTA: Record<Meta['p'], string> = { ya: 'Cumplido', viene: 'Viene bien', justo: 'Está justo', no: 'No llega', nuevo: '' };
