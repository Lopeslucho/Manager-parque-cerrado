/** Motor de sucesos sueltos: elige qué pasa según la situación real, con ritmo controlado y sin repetirse. */
import type { Actors, EventDef } from '../../../content/types';
import { fill } from '../../../content/text';
import type { GameState } from '../../types';
import { mondayOf, weekday } from '../../util/dates';
import { chance, rnd, weighted } from '../../util/rng';
import { log, numFlag } from '../common';
import { content } from './content';
import { daysSince, inCrisis, sillySeason, weekKind } from './ctx';
import { citesFact, onChoice, scheduleReply, sendDef, weekDecisions } from './mail';
import { actorVars } from './vars';

/** Correos con decisión que admite la semana, contando los de todos los subsistemas. */
export function decisionBudget(s: GameState): number {
  const k = weekKind(s); const base = { race: 2, tour: 1, normal: 2, quiet: 1, shutdown: 1 }[k];
  return Math.min(3, base + (k === 'normal' && (inCrisis(s) || sillySeason(s)) ? 1 : 0));
}
const INFO_MAX = 2;
const infoThisWeek = (s: GameState): number => { const m = mondayOf(s.date); return s.flags['world:infoWeek'] === m ? numFlag(s, 'world:info') : 0; };
const countInfo = (s: GameState): void => { const m = mondayOf(s.date), n = infoThisWeek(s) + 1; s.flags['world:infoWeek'] = m; s.flags['world:info'] = n; };

/** Peso de un suceso hoy: el del guion, corregido por novedad. 0 = no puede salir. */
export function eventWeight(s: GameState, e: EventDef): number {
  if (daysSince(s, s.flags[`world:ev.${e.id}`]) < Math.max(e.cooldownDays, 45)) return 0;
  if (numFlag(s, `world:evn.${s.year}.${e.id}`) >= (e.maxPerSeason ?? 1)) return 0;
  if (!citesFact(e)) return 0;
  let w = 0; try { w = e.weight(s); } catch (x) { log(s, 'world', `suceso ${e.id}: ${String(x)}`); } if (!(w > 0)) return 0;
  const seen = numFlag(s, `world:evt.${e.id}`), last = String(s.flags['world:lastKinds'] ?? '').split(',');
  return w * (seen ? 1 / (1 + seen * 0.7) : 1.5) * (last[0] === e.kind ? 0.35 : last.includes(e.kind) ? 0.7 : 1);
}
export function fireEvent(s: GameState, e: EventDef, forced?: Actors): boolean {
  let a: Actors | null = forced ?? {}; if (!forced && e.actors) { try { a = e.actors(s, () => rnd(s)); } catch { a = null; } } if (!a) return false;
  // el mismo protagonista no ocupa dos semanas seguidas
  const who = a.driver ?? a.staff ?? a.sponsor; if (!forced && who && daysSince(s, s.flags[`world:hero.${who}`]) < 9 && chance(s, 0.75)) return false;
  let v = {}; try { v = e.vars?.(s, a) ?? {}; } catch { return false; }
  if (!sendDef(s, e, { src: `ev:${e.id}`, actors: a, vars: v })) return false;
  if (who) s.flags[`world:hero.${who}`] = s.date;
  s.flags[`world:ev.${e.id}`] = s.date; s.flags[`world:evn.${s.year}.${e.id}`] = numFlag(s, `world:evn.${s.year}.${e.id}`) + 1; s.flags[`world:evt.${e.id}`] = numFlag(s, `world:evt.${e.id}`) + 1;
  s.flags['world:lastKinds'] = [e.kind, ...String(s.flags['world:lastKinds'] ?? '').split(',').filter(Boolean)].slice(0, 3).join(','); if (!e.choices?.length) countInfo(s);
  log(s, 'world', `suceso ${e.id}`); return true;
}
function draw(s: GameState, pool: EventDef[]): boolean {
  const l = pool.map(e => ({ e, w: eventWeight(s, e) })).filter(x => x.w > 0);
  for (let i = 0; i < 5 && l.length; i++) { const x = weighted(s, l, y => y.w ** 1.4); if (fireEvent(s, x.e)) return true; l.splice(l.indexOf(x), 1); } return false;
}
/** Una vez por día. Los domingos y sábados sólo pasan cosas si hay carrera. */
export function dailyEvents(s: GameState): void {
  const wd = weekday(s.date), k = weekKind(s), racing = k === 'race' || k === 'tour'; if ((wd === 0 || wd === 6) && !racing) return; if (wd === 0) return;
  const evs = content().events, left = Math.max(1, 6 - wd), room = decisionBudget(s) - weekDecisions(s), seeded = s.flags['world:seed'] === mondayOf(s.date);
  if (room > 0 && chance(s, Math.min(0.85, room / (left + 1.4) + (seeded ? 0.3 : 0)) * (k === 'quiet' ? 0.6 : 0.8))) { if (draw(s, evs.filter(e => e.choices?.length)) && seeded) delete s.flags['world:seed']; return; }
  if (infoThisWeek(s) < INFO_MAX && chance(s, k === 'shutdown' ? 0.08 : 0.15)) draw(s, evs.filter(e => !e.choices?.length));
}

/** Resuelve la definición y la respuesta de una opción de suceso; storylines.ts agrega las suyas. */
export const storyChoice: { def: typeof onChoice.def; done: typeof onChoice.done } = { def: null, done: null };
onChoice.def = (s, it, id) => { const src = String(it.vars?._src ?? ''); if (src.startsWith('st:')) return storyChoice.def?.(s, it, id) ?? null; return src.startsWith('ev:') ? content().events.find(e => e.id === src.slice(3))?.choices?.find(c => c.id === id) ?? null : null; };
onChoice.done = (s, it, c) => {
  if (c?.reply?.length) { const a: Actors = Object.fromEntries(Object.entries(it.vars ?? {}).filter(([k]) => k.startsWith('_a.')).map(([k, v]) => [k.slice(3), v])), miss = new Set<string>(), t = fill(c.reply[Math.floor(rnd(s) * c.reply.length)]!, actorVars(s, a), miss); if (!miss.size) scheduleReply(s, it, t); }
  if (String(it.vars?._src ?? '').startsWith('st:')) storyChoice.done?.(s, it, c);
};
/** Al cambiar de año se olvidan los contadores viejos. */
export function pruneEventFlags(s: GameState): void { for (const k of Object.keys(s.flags)) { const m = /^world:evn\.(\d+)\./.exec(k); if ((m && Number(m[1]) < s.year) || (k.startsWith('world:hero.') && daysSince(s, s.flags[k]) > 30)) delete s.flags[k]; } }
