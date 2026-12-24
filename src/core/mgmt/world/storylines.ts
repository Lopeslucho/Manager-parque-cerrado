/** Historias encadenadas: etapas con demora, ramas con peso, vencimientos y cierre. Hasta tres a la vez. */
import type { Actors, StageDef, StorylineDef, Vars } from '../../../content/types';
import type { GameState, InboxItem, Storyline } from '../../types';
import { clamp } from '../../util/math';
import { addDays, diffDays, mondayOf } from '../../util/dates';
import { chance, rnd, rndInt, weighted } from '../../util/rng';
import { addMoment, log, newId, numFlag } from '../common';
import { content } from './content';
import { daysSince, weekKind } from './ctx';
import { decisionBudget, storyChoice } from './events';
import { late } from './hooks';
import { actorsValid, packActors, sendDef, unpackActors, weekDecisions } from './mail';

export const MAX_STORIES = 3;
const WAIT = '9999-12-31';
const defOf = (key: string): StorylineDef | undefined => content().storylines.find(d => d.id === key);
export const activeStories = (s: GameState): Storyline[] => s.storylines.filter(x => !x.done);
type Next = StageDef['next'];
const pickNext = (s: GameState, n: Next): string | null => (!n ? null : typeof n === 'string' ? n : n.length ? weighted(s, n, x => x.weight).stage : null);

function finish(s: GameState, st: Storyline, outcome?: string): void {
  st.done = true; st.nextOn = s.date; if (outcome) st.outcomeKey = outcome; s.flags[`world:st.${st.key}`] = s.date;
  if (outcome) addMoment(s, clamp(3 + Math.round(st.heat / 25), 3, 7), 'mom.story', { historia: defOf(st.key)?.title ?? st.key, final: outcome });
  const old = s.storylines.filter(x => x.done); if (old.length > 30) s.storylines = s.storylines.filter(x => !x.done || old.indexOf(x) >= old.length - 30);
  log(s, 'world', `historia ${st.key} termina (${outcome ?? 'sin final propio'})`);
}
function goTo(s: GameState, st: Storyline, next: string | null, outcome?: string): void {
  const stage = next ? defOf(st.key)?.stages[next] : undefined; if (!next || !stage) { finish(s, st, outcome); return; }
  st.stage = next; const [a, b] = stage.delayDays; st.nextOn = addDays(s.date, Math.max(0, rndInt(s, a, b))); st.heat = clamp(st.heat + 12, 0, 100);
}
export function startStory(s: GameState, id: string, forced?: Actors): boolean {
  const d = defOf(id); if (!d || activeStories(s).some(x => x.key === id)) return false;
  let a: Actors | null = null; try { a = forced && (forced.driver || forced.staff || forced.team || forced.sponsor) ? { ...(d.actors(s, () => rnd(s)) ?? {}), ...forced } : d.actors(s, () => rnd(s)); } catch (e) { log(s, 'world', `historia ${id}: ${String(e)}`); } if (!a || !actorsValid(s, a)) return false;
  let v: Vars = {}; try { v = d.vars?.(s, a) ?? {}; } catch { return false; }
  const st: Storyline = { id: newId(s, 'h'), key: id, stage: d.first, startedOn: s.date, nextOn: s.date, actors: Object.values(a).filter((x): x is string => !!x), vars: { ...v, ...packActors(a) }, heat: 20 };
  s.storylines.push(st); goTo(s, st, d.first); s.flags['world:stLast'] = s.date; s.flags[`world:stn.${id}`] = numFlag(s, `world:stn.${id}`) + 1; log(s, 'world', `historia ${id} empieza`); return true;
}
function play(s: GameState, st: Storyline): void {
  const d = defOf(st.key), stage = d?.stages[st.stage], a = unpackActors(st.vars); if (!d || !stage || !actorsValid(s, a)) { finish(s, st); return; }
  let can = true; try { can = !stage.when || stage.when(s, a); } catch { can = false; }
  if (!can) { if (stage.elseStage && stage.elseStage !== st.stage) goTo(s, st, stage.elseStage); else finish(s, st, stage.outcome); return; }
  const decides = !!stage.choices?.length, room = decisionBudget(s) + 1 - weekDecisions(s);
  // una historia puede esperar hasta cinco días si la semana ya viene cargada, salvo urgencias
  if (decides && room <= 0 && !stage.urgent && diffDays(st.nextOn, s.date) < 5) return;
  let v: Vars = {}; try { v = d.vars?.(s, a) ?? {}; } catch { /* quedan las del comienzo */ }
  const base = Object.fromEntries(Object.entries(st.vars).filter(([k, x]) => !k.startsWith('_a.') && typeof x !== 'boolean')) as Vars;
  const it = sendDef(s, stage, { src: `st:${st.id}:${st.stage}`, actors: a, vars: { ...base, ...v } });
  if (it?.choices?.length) { st.nextOn = WAIT; return; }
  if (stage.end) finish(s, st, stage.outcome); else goTo(s, st, pickNext(s, stage.next), stage.outcome);
}
storyChoice.def = (s, it, id) => { const [, sid = '', stage = ''] = String(it.vars?._src).split(':'), st = s.storylines.find(x => x.id === sid); return st ? defOf(st.key)?.stages[stage]?.choices?.find(c => c.id === id) ?? null : null; };
storyChoice.done = (s: GameState, it: InboxItem, c) => {
  const [, sid = '', key = ''] = String(it.vars?._src).split(':'), st = s.storylines.find(x => x.id === sid); if (!st || st.done) return; const stage = defOf(st.key)?.stages[key];
  st.vars[`c.${key}`] = it.chosen ?? ''; const next = pickNext(s, c?.next ?? stage?.next); if (!next || stage?.end) finish(s, st, stage?.outcome); else goTo(s, st, next);
};
late.startStory = startStory; late.endStory = (s, id) => { for (const x of activeStories(s)) if (x.key === id) finish(s, x); };

export function dailyStories(s: GameState): void { for (const st of [...s.storylines]) if (!st.done && st.nextOn <= s.date) play(s, st); }
export function storyWeight(s: GameState, d: StorylineDef): number {
  if (daysSince(s, s.flags[`world:st.${d.id}`]) < Math.max(200, d.cooldownDays) || activeStories(s).some(x => x.key === d.id)) return 0;
  let w = 0; try { w = d.weight(s); } catch (e) { log(s, 'world', `historia ${d.id}: ${String(e)}`); } return w > 0 ? w / (1 + numFlag(s, `world:stn.${d.id}`) * 0.8) : 0;
}
/** Lunes: puede arrancar una historia. Si el horizonte está vacío (I6), casi seguro. */
export function weeklyStories(s: GameState): void {
  const live = activeStories(s).length, k = weekKind(s), seeded = s.flags['world:seed'] === mondayOf(s.date); if (live >= MAX_STORIES || k === 'shutdown') return;
  if (daysSince(s, s.flags['world:stLast']) < (seeded ? 5 : 9)) return;
  const p = seeded ? 0.9 : ([0.6, 0.4, 0.22][live] ?? 0) * (k === 'quiet' ? 0.6 : 1); if (!chance(s, p)) return;
  const l = content().storylines.map(d => ({ d, w: storyWeight(s, d) })).filter(x => x.w > 0);
  for (let i = 0; i < 4 && l.length; i++) { const x = weighted(s, l, y => y.w); if (startStory(s, x.d.id)) return; l.splice(l.indexOf(x), 1); }
}
