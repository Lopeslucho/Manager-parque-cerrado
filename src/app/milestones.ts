/** Lo que viene, con fecha. Sale de api.horizon y, donde falte, de los datos de la partida. */
import type { GameState } from '@core/types';
import { addDays, diffDays, fechaCorta, weekday } from '@core/util/dates';
import { SPONSORS } from '@core/data';
import { label, say } from '@ui/kit/text';
import { query } from './api';

export interface Milestone { key: string; date: string; /** completa «hasta…»: «que llegue el piso nuevo» */ until: string; /** suelto: «Llega el piso nuevo» */ title: string; weight: number; kind: 'gp' | 'part' | 'people' | 'money' | 'vote' | 'mail' | 'other'; when: 'week' | 'races' | 'year'; link?: { screen: string; id?: string } }
const SPONSOR: Record<string, string> = Object.fromEntries(SPONSORS.map((x) => [x.id, x.name]));
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/** «mañana», «el jueves», «el 14 mar» */
export const cuando = (from: string, to: string): string => { const n = diffDays(from, to); return n <= 0 ? 'hoy' : n === 1 ? 'mañana' : n < 7 ? `el ${DIA[weekday(to)]}` : `el ${fechaCorta(to)}`; };
/** para lo que ya pasó: «hoy», «ayer», «el sábado», «14 mar» */
export const hace = (from: string, past: string): string => { const n = diffDays(past, from); return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : n < 7 ? `el ${DIA[weekday(past)]}` : fechaCorta(past); };
export const faltan = (n: number): string => (n <= 0 ? 'es hoy' : n === 1 ? 'falta 1 día' : `faltan ${n} días`);
const art = (t: string): string => ({ frontWing: 'el alerón delantero', rearWing: 'el alerón trasero', floor: 'el piso', sidepods: 'los pontones', suspension: 'la suspensión', brakes: 'los frenos', gearbox: 'la caja', chassis: 'el chasis' })[t] ?? label('partType', t).toLowerCase();

export const nextRace = (s: GameState): { gp: string; circuit: string; nat: string; from: string; to: string; days: number; round: number } | null => {
  const r = s.season.rounds[s.season.current];
  return r && r.status !== 'done' ? { gp: r.gpName, circuit: r.circuit, nat: r.nat, from: r.dates[0], to: r.dates[1], days: diffDays(s.date, r.dates[0]), round: r.round } : null;
};
type V = Record<string, string | number>;
const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1), fem = (t: string): boolean => /^la /.test(t), plu = (t: string): boolean => /^los /.test(t);
const nuevo = (t: string): string => `${t} ${plu(t) ? 'nuevos' : fem(t) ? 'nueva' : 'nuevo'}`, marca = (id: unknown): string => SPONSOR[String(id)] ?? 'un patrocinador';
/** Cada hito del motor, suelto y como final de «Avanzar hasta…» */
const HZ: Record<string, (v: V) => [kind: Milestone['kind'], title: string, until: string]> = {
  'hz.race': (v) => ['gp', String(v.gp), `el ${v.gp}`], 'hz.sprint': (v) => ['gp', `${v.gp}, con sprint`, `el ${v.gp}`],
  'hz.testing': () => ['gp', 'Empiezan los tests', 'los tests'], 'hz.launch': (v) => ['other', `Presentación del ${v.auto}`, 'la presentación del auto'],
  'hz.part': (v) => ['part', `Termina el diseño: ${art(String(v.pieza))}`, `que esté listo el diseño de ${art(String(v.pieza))}`.replace('de el ', 'del ')], 'hz.unit': (v) => ['part', `Llega${plu(art(String(v.pieza))) ? 'n' : ''} ${nuevo(art(String(v.pieza)))}${Number(v.n) > 1 ? ` (${v.n} unidades)` : ''}`, `que llegue${plu(art(String(v.pieza))) ? 'n' : ''} ${nuevo(art(String(v.pieza)))}`],
  'hz.facility': (v) => ['part', `Termina la obra: ${low(label('facility', String(v.obra)))}`, `que termine la obra de ${low(label('facility', String(v.obra)))}`],
  'hz.driverContract': (v) => ['people', `Se vence el contrato de ${v.piloto}`, `que venza el contrato de ${v.piloto}`], 'hz.staffContract': (v) => ['people', `Se vence el contrato de ${v.nombre}`, `que venza el contrato de ${v.nombre}`], 'hz.reply': (v) => ['people', `Contesta ${v.nombre}`, `la respuesta de ${v.nombre}`],
  'hz.pu': () => ['money', 'Se vence el contrato de motor', 'que venza el contrato de motor'], 'hz.sponsor': (v) => ['money', `Se vence ${marca(v.marca)}`, `que venza ${marca(v.marca)}`], 'hz.sponsorOffer': (v) => ['money', `Vence la oferta de ${marca(v.marca)}`, `que venza la oferta de ${marca(v.marca)}`],
  'hz.vote': (v) => ['vote', `Se vota: ${v.titulo}`, `la votación: ${v.titulo}`], 'hz.ruling': (v) => ['vote', `Fallo de la FIA sobre ${v.equipo}`, `el fallo sobre ${v.equipo}`], 'hz.answer': (v) => ['mail', `Vence: ${v.asunto}`, `que venza: ${v.asunto}`],
  'hz.commitment': () => ['people', 'Vence una promesa tuya', 'que venza una promesa'], 'hz.review': () => ['other', 'Se revisa una decisión del cuaderno', 'revisar una decisión'], 'hz.scenario': () => ['money', 'Vence el plazo del desafío', 'el plazo del desafío'],
  'hz.summerShutdown': (v) => ['other', `Receso de agosto, ${v.n} días`, 'el receso de agosto'], 'hz.winterShutdown': (v) => ['other', `Cierre de fin de año, ${v.n} días`, 'el cierre de fin de año'], 'hz.calendar': (v) => ['other', `Sale el calendario ${v.anio}`, `el calendario ${v.anio}`], 'hz.rookieFP1': (v) => ['people', `Prácticas con novatos por cumplir: ${v.n}`, 'cumplir con los novatos'],
};
/** lo que sigue contando para quien se quedó sin equipo */
const SUELTO = /^hz\.(race|sprint|testing|answer|calendar)$/;
/** el primer día de test tiene nombre; los que siguen, también */
const deTest = (s: GameState, date: string): readonly ['gp', string, string] | undefined => { const d = s.season.testing.days, i = d.findIndex((x) => x.date === date); return i <= 0 ? undefined : diffDays(d[i - 1]!.date, date) <= 1 ? ['gp', 'Siguen los tests', 'el próximo día de test'] : ['gp', 'Segundo test', 'el segundo test']; };
const fromCore = (s: GameState): Milestone[] => {
  const by = new Map<string, Milestone & { n: number; v: V; hz: string }>();
  for (const h of query('horizon', (a) => a.horizon(s), [])) {
    if (s.manager.unemployed && !SUELTO.test(h.key)) continue;
    const date = h.date ?? (h.round !== undefined ? s.season.rounds.find((x) => x.round === h.round)?.dates[0] : undefined);
    if (!date || diffDays(s.date, date) <= 0) continue;
    const k = h.key === 'hz.unit' ? `${h.key}${date}${h.vars.pieza}` : `${h.key}${date}${h.link?.id ?? ''}`, had = by.get(k), n = (had?.n ?? 0) + 1, v = h.key === 'hz.unit' ? { ...h.vars, n } : h.vars, f = (h.key === 'hz.testing' ? deTest(s, date) : undefined) ?? HZ[h.key]?.(v) ?? (['other', say(h.key, v), low(say(h.key, v))] as const);
    by.set(k, { key: k, date, kind: f[0], title: f[1], until: f[2], weight: h.key === 'hz.race' || h.key === 'hz.sprint' ? (h.weight >= 10 ? 10 : 6) : h.weight, when: h.when, link: h.link, n, v, hz: h.key });
  }
  return [...by.values()];
};
export function milestones(s: GameState): Milestone[] {
  const core = fromCore(s);
  if (core.length) return core.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.weight - a.weight));
  const t = s.teams[s.playerTeam]!, out: Milestone[] = [], when = (d: string): Milestone['when'] => { const n = diffDays(s.date, d); return n <= 7 ? 'week' : n <= 45 ? 'races' : 'year'; };
  const add = (key: string, date: string | undefined, until: string, title: string, kind: Milestone['kind'], weight: number, link?: Milestone['link']): void => { if (date && diffDays(s.date, date) > 0) out.push({ key, date, until, title, kind, weight, link, when: when(date) }); };
  const r = nextRace(s);
  if (r) add(`gp${r.round}`, r.from, `el ${r.gp}`, r.gp, 'gp', 5, { screen: 'calendario', id: r.circuit });
  if (s.manager.unemployed) return out;
  for (const p of t.projects) if (p.stage !== 'done') add(p.id, p.eta, `que esté listo ${art(p.type)}`, `Termina el diseño: ${art(p.type)}`, 'part', p.ambition === 'major' ? 4 : 3, { screen: 'desarrollo', id: p.id });
  const byDay = new Map<string, { n: number; type: string }>();
  for (const u of t.units) if (u.readyOn && diffDays(s.date, u.readyOn) > 0) { const d = t.designs.find((x) => x.id === u.designId); if (d) { const k = `${u.readyOn}|${d.id}`, c = byDay.get(k); byDay.set(k, { n: (c?.n ?? 0) + 1, type: d.type }); } }
  for (const [k, v] of byDay) add(k, k.split('|')[0], `que llegue ${art(v.type)} nuevo`.replace(/(los \S+) nuevo/, '$1 nuevos').replace(/(la \S+) nuevo/, '$1 nueva'), `Sale de fábrica ${art(v.type)}${v.n > 1 ? ` (${v.n} unidades)` : ''}`, 'part', 4, { screen: 'fabrica' });
  for (const n of s.market.negotiations) if (n.status === 'open' && n.team === t.id && n.replyOn) { const who = n.kind === 'driver' ? s.drivers[n.target]?.last : s.staff[n.target]?.name; add(n.id, n.replyOn, `la respuesta de ${who ?? n.target}`, `Contesta ${who ?? n.target}`, 'people', 4, { screen: n.kind === 'staff' ? 'personal' : 'mercado', id: n.id }); }
  for (const p of s.politics.proposals) if (p.status === 'open') add(p.id, p.votesOn, `la votación: ${p.title}`, `Se vota: ${p.title}`, 'vote', 3, { screen: 'politica', id: p.id });
  if (t.board.ultimatum) add('ult', t.board.ultimatum, 'que venza el ultimátum', 'Vence el ultimátum del directorio', 'money', 5, { screen: 'directorio' });
  for (const [k, f] of Object.entries(t.facilities)) if (f.upgrading) add(`f${k}`, f.upgrading.doneOn, `que termine la obra: ${label('facility', k)}`, `Termina la obra: ${label('facility', k)}`, 'part', 2, { screen: 'fabrica' });
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.weight - a.weight));
}
export const nextDays = (from: string, n: number): string[] => Array.from({ length: n }, (_, i) => addDays(from, i));
