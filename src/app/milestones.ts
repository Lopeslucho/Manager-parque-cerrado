/** Lo que viene, con fecha. Sale de api.horizon y, donde falte, de los datos de la partida. */
import type { GameState } from '@core/types';
import { addDays, diffDays, fechaCorta, weekday } from '@core/util/dates';
import { label, say } from '@ui/kit/text';
import { query } from './api';

export interface Milestone { key: string; date: string; /** completa «hasta…»: «que llegue el piso nuevo» */ until: string; /** suelto: «Llega el piso nuevo» */ title: string; weight: number; kind: 'gp' | 'part' | 'people' | 'money' | 'vote' | 'mail' | 'other'; when: 'week' | 'races' | 'year'; link?: { screen: string; id?: string } }
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/** «mañana», «el jueves», «el 14 mar» */
export const cuando = (from: string, to: string): string => { const n = diffDays(from, to); return n <= 0 ? 'hoy' : n === 1 ? 'mañana' : n < 7 ? `el ${DIA[weekday(to)]}` : `el ${fechaCorta(to)}`; };
export const faltan = (n: number): string => (n <= 0 ? 'es hoy' : n === 1 ? 'falta 1 día' : `faltan ${n} días`);
const art = (t: string): string => ({ frontWing: 'el alerón delantero', rearWing: 'el alerón trasero', floor: 'el piso', sidepods: 'los pontones', suspension: 'la suspensión', brakes: 'los frenos', gearbox: 'la caja', chassis: 'el chasis' })[t] ?? label('partType', t).toLowerCase();

export const nextRace = (s: GameState): { gp: string; circuit: string; nat: string; from: string; to: string; days: number; round: number } | null => {
  const r = s.season.rounds[s.season.current];
  return r && r.status !== 'done' ? { gp: r.gpName, circuit: r.circuit, nat: r.nat, from: r.dates[0], to: r.dates[1], days: diffDays(s.date, r.dates[0]), round: r.round } : null;
};
export function milestones(s: GameState): Milestone[] {
  const t = s.teams[s.playerTeam]!, out: Milestone[] = [], when = (d: string): Milestone['when'] => { const n = diffDays(s.date, d); return n <= 7 ? 'week' : n <= 45 ? 'races' : 'year'; };
  const add = (key: string, date: string | undefined, until: string, title: string, kind: Milestone['kind'], weight: number, link?: Milestone['link']): void => { if (date && diffDays(s.date, date) > 0) out.push({ key, date, until, title, kind, weight, link, when: when(date) }); };
  const r = nextRace(s);
  if (r) add(`gp${r.round}`, r.from, `el ${r.gp}`, r.gp, 'gp', 5, { screen: 'calendario', id: r.circuit });
  for (const p of t.projects) if (p.stage !== 'done') add(p.id, p.eta, `que esté listo ${art(p.type)}`, `Termina el diseño: ${art(p.type)}`, 'part', p.ambition === 'major' ? 4 : 3, { screen: 'desarrollo', id: p.id });
  const byDay = new Map<string, { n: number; type: string }>();
  for (const u of t.units) if (u.readyOn && diffDays(s.date, u.readyOn) > 0) { const d = t.designs.find((x) => x.id === u.designId); if (d) { const k = `${u.readyOn}|${d.id}`, c = byDay.get(k); byDay.set(k, { n: (c?.n ?? 0) + 1, type: d.type }); } }
  for (const [k, v] of byDay) add(k, k.split('|')[0], `que llegue ${art(v.type)} nuevo`.replace(/(los \S+) nuevo/, '$1 nuevos').replace(/(la \S+) nuevo/, '$1 nueva'), `Sale de fábrica ${art(v.type)}${v.n > 1 ? ` (${v.n} unidades)` : ''}`, 'part', 4, { screen: 'fabrica' });
  for (const n of s.market.negotiations) if (n.status === 'open' && n.team === t.id && n.replyOn) { const who = n.kind === 'driver' ? s.drivers[n.target]?.last : s.staff[n.target]?.name; add(n.id, n.replyOn, `la respuesta de ${who ?? n.target}`, `Contesta ${who ?? n.target}`, 'people', 4, { screen: n.kind === 'staff' ? 'personal' : 'mercado', id: n.id }); }
  for (const p of s.politics.proposals) if (p.status === 'open') add(p.id, p.votesOn, `la votación: ${p.title}`, `Se vota: ${p.title}`, 'vote', 3, { screen: 'politica', id: p.id });
  if (t.board.ultimatum) add('ult', t.board.ultimatum, 'que venza el ultimátum', 'Vence el ultimátum del directorio', 'money', 5, { screen: 'directorio' });
  for (const [k, f] of Object.entries(t.facilities)) if (f.upgrading) add(`f${k}`, f.upgrading.doneOn, `que termine la obra: ${label('facility', k)}`, `Termina la obra: ${label('facility', k)}`, 'part', 2, { screen: 'fabrica' });
  for (const h of query('horizon', (a) => a.horizon(s), [])) {
    const date = h.date ?? (h.round !== undefined ? s.season.rounds.find((x) => x.round === h.round)?.dates[0] : undefined);
    if (!date || diffDays(s.date, date) <= 0 || out.some((o) => o.date === date && o.link?.screen === h.link?.screen)) continue;
    const text = say(h.key, h.vars);
    out.push({ key: `${h.key}${date}`, date, until: text.charAt(0).toLowerCase() + text.slice(1), title: text, weight: h.weight, kind: 'other', when: h.when, link: h.link });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.weight - a.weight));
}
export const nextDays = (from: string, n: number): string[] => Array.from({ length: n }, (_, i) => addDays(from, i));
