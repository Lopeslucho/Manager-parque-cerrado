/** Lo que ya dijiste en público y lo que pasa si ahora decís otra cosa. */
import '@core/mgmt/api';
import type { GameState, ISODate, NewsItem, PressConference } from '@core/types';
import { addDays, diffDays } from '@core/util/dates';
import { flagS, gpShort } from '../clasificacion/comun';

export const VENTANA = 150;
const TEMA: Record<string, string> = { costCap: 'El tope de gastos', driverSafe: 'El asiento de un piloto', equalStatus: 'El trato a tus dos pilotos', jobs: 'Los puestos de trabajo', legal: 'Si el auto es legal', lineup: 'La pareja de pilotos', nextYear: 'El auto del año que viene', payDriver: 'Los pilotos que pagan', promiseResult: 'El puesto a fin de año', protest: 'Las protestas', pu: 'El motor', reliability: 'La fiabilidad', rival: 'Un rival', sprints: 'Los sprints', staff: 'Tu gente', title: 'El título', win: 'Ganar una carrera' };
export interface Frase { key: string; tema: string; date: ISODate; quote: string; dias: number }
export function frases(s: GameState): Frase[] {
  const ks = Object.keys(s.flags).filter((k) => k.startsWith('saidq.')).map((k) => k.slice(6)), per = ks.some((k) => k.startsWith('driverSafe.'));
  return ks.filter((k) => !(per && k === 'driverSafe') && flagS(s, `saidq.${k}`)).map((k) => { const [t = '', id] = k.split('.'), date = flagS(s, `saidd.${k}`), d = id ? s.drivers[id] : undefined; return { key: k, tema: d ? `El asiento de ${d.last}` : TEMA[t] ?? 'Lo que dijiste', date, quote: flagS(s, `saidq.${k}`), dias: VENTANA - diffDays(date, s.date) }; }).filter((f) => f.date).sort((a, b) => b.date.localeCompare(a.date));
}
type Q = PressConference['questions'][number];
/** Qué arrastra una respuesta: si contradice otra tuya y si queda anotada como promesa. */
export function arrastre(s: GameState, q: Q, o: Q['options'][number]): { choca?: Frase; promesa?: string } {
  const [, driver] = flagS(s, `world:pq.${q.id}`).split('|'), l = frases(s); let choca: Frase | undefined, promesa: string | undefined;
  for (const e of o.effects) { const t = e.type === 'flag' && e.target?.startsWith('said.') ? e.target.slice(5) : ''; if (!t) continue; const k = t === 'driverSafe' && driver ? `${t}.${driver}` : t, old = s.flags[`said.${k}`];
    if (t !== 'promiseResult' && typeof old === 'number' && old * e.value < 0) { const f = l.find((x) => x.key === k); if (f && f.dias > 0) choca = f; }
    if (t === 'promiseResult' && e.value >= 1) promesa = `Queda como promesa: terminar ${e.value}.º o mejor`; else if (t === 'title' && e.value > 0) promesa = 'Queda como promesa: pelear el título'; else if (t === 'driverSafe' && e.value > 0 && driver && s.drivers[driver]) promesa = `Queda como promesa: ${s.drivers[driver]!.last} sigue`; }
  return { ...(choca ? { choca } : {}), ...(promesa ? { promesa } : {}) };
}
export const CONTEXTO: Record<string, string> = { weekend: 'Previa', season: 'Antes de empezar el año', crisis: 'En plena mala racha', silly: 'En época de fichajes', postRace: 'Después de la carrera', postQuali: 'Después de la clasificación', title: 'Con el título en juego' };

export interface Edicion { key: string; title: string; from: ISODate; to: ISODate; news: NewsItem[] }
const peso = (s: GameState, n: NewsItem): number => (n.big ? 6 : 0) + (n.about.includes(s.playerTeam) ? 4 : 0) + (n.about.some((x) => s.teams[s.playerTeam]!.drivers.includes(x)) ? 3 : 0) + Math.abs(n.tone) + (n.about.length ? 0.5 : 0) - (/presentó|de los tests/.test(n.headline) ? 1.5 : 0);
/** Las noticias del año agrupadas de carrera en carrera, la más nueva primero. */
export function ediciones(s: GameState): Edicion[] {
  const R = s.season.rounds.filter((r) => r.status !== 'cancelled'), first = R[0], out: Edicion[] = []; let from = `${s.year}-01-01`;
  const add = (key: string, title: string, a: ISODate, b: ISODate): void => { const news = s.news.filter((n) => n.date >= a && n.date <= b).sort((x, y) => peso(s, y) - peso(s, x) || y.date.localeCompare(x.date)); if (news.length) out.push({ key, title, from: a, to: b, news }); };
  add('antes', 'El año pasado', '2000-01-01', addDays(from, -1));
  if (first) { const cut = addDays(first.dates[0], -4); add('pre', 'Pretemporada', from, addDays(cut, -1)); from = cut; }
  for (const r of R) { const to = addDays(r.dates[1], 1); add(String(r.round), gpShort(r), from, to); from = addDays(to, 1); }
  add('post', 'Después de la última', from, `${s.year}-12-31`); return out.reverse();
}
