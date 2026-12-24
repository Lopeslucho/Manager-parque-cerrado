/** Convierte una definición del guion (suceso o etapa) en un correo de la partida, y resuelve la opción elegida. */
import type { Actors, ChoiceDef, MessageDef, Vars } from '../../../content/types';
import { fill, pickVariant, varsIn } from '../../../content/text';
import type { ActionResult, GameState, Id, InboxItem } from '../../types';
import { addDays, mondayOf } from '../../util/dates';
import { rnd } from '../../util/rng';
import { addInbox, addMoment, addNews, fail, isPending, lastDoneRound, log, logDecision, ok, player, schedule } from '../common';
import { applyEffects, summarize } from './effects';
import { runHook } from './hooks';
import { appeal, defend, directiveChoice, isPart } from './legal';
import { concordeChoice, favorChoice, vote } from './politics';
import { biz, ppl, reasonOf, succeeded } from './neighbors';
import { rivalChoice } from './rivalMoves';
import { voiceChoice, voiceEvent } from './voices';
import { actorVars, placeOf } from './vars';

const A_KEYS = ['driver', 'driver2', 'staff', 'team', 'sponsor', 'pu'] as const;
export const packActors = (a: Actors): Vars => Object.fromEntries(A_KEYS.filter(k => a[k]).map(k => [`_a.${k}`, a[k]!]));
export const unpackActors = (v: Record<string, unknown> | undefined): Actors => Object.fromEntries(A_KEYS.filter(k => typeof v?.[`_a.${k}`] === 'string').map(k => [k, v![`_a.${k}`]])) as Actors;
/** ¿Siguen existiendo y en el lugar que la historia supone? */
export function actorsValid(s: GameState, a: Actors): boolean {
  const t = player(s), here = (id: string | undefined): boolean => !id || (!!s.drivers[id] && s.drivers[id]!.series !== 'RETIRED');
  if (!here(a.driver) || !here(a.driver2)) return false;
  if (a.staff && (!s.staff[a.staff] || (s.staff[a.staff]!.team !== t.id && !s.staff[a.staff]!.next))) return false;
  if (a.sponsor && !t.finance.deals.some(d => d.id === a.sponsor || d.sponsorId === a.sponsor)) return false;
  return !a.team || !!s.teams[a.team];
}

/** Regla dura: el texto tiene que citar un hecho de la partida, o sea llevar al menos una variable. */
export const citesFact = (m: MessageDef): boolean => [...m.subject, ...m.body].some(x => varsIn(x).length > 0);
export const weekDecisions = (s: GameState): number => { const m = mondayOf(s.date); let n = 0; for (const x of s.inbox) { if (x.date < m) break; if (x.choices?.length) n++; } return n; };

export interface SendOpts { src: string; actors: Actors; vars: Vars; rename?: (s: GameState) => string }
/** Envía el correo. Devuelve null si el texto quedó incompleto: mejor silencio que un correo con agujeros. */
export function sendDef(s: GameState, m: MessageDef, o: SendOpts): InboxItem | null {
  const vars: Vars = { ...actorVars(s, o.actors), ...o.vars }, r = (): number => rnd(s), missing = new Set<string>();
  const line = (l: readonly string[], k: string): string => fill(l[pickVariant(l.length, r, s.flags, `${o.src}.${k}`)] ?? '', vars, missing);
  const subject = line(m.subject, 's'), body = line(m.body, 'b'), choices = (m.choices ?? []).filter(c => !c.when || c.when(s, o.actors));
  const labels = choices.map(c => ({ id: c.id, label: fill(c.label, vars, missing), ...(c.hint ? { hint: fill(c.hint, vars, missing) } : {}), ...(c.effects.length ? { effects: c.effects } : {}), ...(c.action ? { action: c.action } : {}) }));
  if (missing.size) { log(s, 'world', `texto incompleto en ${o.src}: ${[...missing].join(', ')}`); return null; }
  const ctx = { actors: o.actors, text: subject }; applyEffects(s, m.effects, ctx); const note = runHook(s, m.action, o.actors, o.src);
  const it = addInbox(s, {
    kind: m.kind, from: fill(m.from, vars), fromRole: fill(m.fromRole, vars), subject, body: note && !choices.length ? `${body}\n\n${note}` : body, ...(m.urgent ? { urgent: true } : {}),
    ...(labels.length ? { choices: labels, expires: addDays(s.date, m.expiresDays ?? 7), defaultChoice: m.defaultChoice && labels.some(l => l.id === m.defaultChoice) ? m.defaultChoice : labels[0]!.id } : {}),
    vars: { ...packActors(o.actors), _src: o.src },
  });
  if (m.news) { const h = line(m.news.headline, 'nh'), b = line(m.news.body, 'nb'); if (h && !missing.size) addNews(s, { outlet: m.news.outlet ?? 'Paddock al Día', headline: h, body: b, tone: m.news.tone, about: [s.playerTeam, ...(o.actors.driver ? [o.actors.driver] : [])], ...(m.news.big ? { big: true } : {}) }); }
  return it;
}

// ───────────── Decidir ─────────────
/** Lo completa events.ts: qué hace el motor con la opción (seguir la historia, mandar la respuesta). */
export const onChoice: { def: ((s: GameState, it: InboxItem, choiceId: string) => ChoiceDef | null) | null; done: ((s: GameState, it: InboxItem, c: ChoiceDef | null) => void) | null } = { def: null, done: null };

function internal(s: GameState, action: string): ActionResult {
  const [, what = '', a = '', b = '', c = ''] = action.split(':'); let msg = '';
  if (what === 'vote') { const r = vote(s, a, b as 'yes' | 'no' | 'abstain'); if (!r.ok) return r; msg = 'Voto registrado.'; }
  else if (what === 'favor' || what === 'trade') msg = favorChoice(s, [a, b, c], what === 'trade');
  else if (what === 'concorde') msg = concordeChoice(s, a);
  else if (what === 'defend') msg = defend(s, a, b);
  else if (what === 'appeal') msg = appeal(s, a);
  else if (what === 'rival') msg = rivalChoice(s, a, b);
  else if (what === 'voice') msg = voiceChoice(s, a, b);
  else if (what === 'directive' && isPart(a)) msg = directiveChoice(s, a, b);
  return ok(undefined, msg);
}
export function chooseInbox(s: GameState, itemId: Id, choiceId: string, expired = false): ActionResult {
  const it = s.inbox.find(x => x.id === itemId); if (!it) return fail('Ese correo ya no está.');
  if (!isPending(it)) return fail('Eso ya lo resolviste.'); const ch = it.choices!.find(c => c.id === choiceId); if (!ch) return fail('Esa opción no existe.');
  const actors = unpackActors(it.vars), prefix = ch.action?.split(':')[0]; let msg = '';
  // las de otros subsistemas pueden negarse («no hay caja»): en ese caso la decisión sigue abierta, salvo que haya vencido
  if (prefix === 'biz' || prefix === 'people') {
    const f = prefix === 'biz' ? biz('handleBusinessAction') : ppl('peopleAction'), r = f ? (prefix === 'biz' ? f(s, it, ch) : f(s, ch.action, it)) : ok();
    if (!succeeded(r) && !expired) return fail(reasonOf(r) || 'No se pudo hacer.'); msg = r && typeof r === 'object' && 'messageKey' in r ? String((r as { messageKey?: string }).messageKey ?? '') : '';
  }
  if (prefix === 'w') { const r = internal(s, ch.action!); if (!r.ok && !expired) return r; msg = r.ok ? r.messageKey ?? '' : ''; }
  if (ch.action?.startsWith('people:backCrew') && !expired) { const r = lastDoneRound(s); if (r) voiceEvent(s, 'que pusieras la cara por el equipo de paradas', { chiefMechanic: 6, telemetry: 1 }, 1, { t: 'backedUp', v: { ultimoLugar: placeOf(r.circuit) } }); }
  it.chosen = choiceId; it.read = true; if (expired) it.vars = { ...(it.vars ?? {}), _auto: 1 };
  const done = applyEffects(s, ch.effects, { actors, text: it.subject });
  if (prefix && !['biz', 'people', 'w'].includes(prefix)) msg = runHook(s, ch.action, actors, String(it.vars?._src ?? ''));
  const def = onChoice.def?.(s, it, choiceId) ?? null, weight = done.reduce((a, x) => a + (x.type === 'cash' ? Math.abs(x.delta) * 1.5 : Math.abs(x.delta) / 4), 0) + (ch.action ? 2 : 0);
  if (weight >= 4 && it.vars?._src) addMoment(s, Math.min(6, Math.round(weight / 1.8)), 'mom.choice', { asunto: it.subject, opcion: ch.label });
  if (weight >= 5 && it.vars?._src && !expired) notebook(s, it, ch.label, ch.effects ?? []);
  onChoice.done?.(s, it, def);
  return ok(undefined, [msg, summarize(done)].filter(Boolean).join(' '));
}
/** I1: una decisión de peso vuelve seis semanas después. Se mide lo que la opción prometía mover, contra cómo estaba ese día. */
function notebook(s: GameState, it: InboxItem, label: string, fx: readonly { type: string; target?: string; value: number }[]): void {
  const main = [...fx].sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0], t = player(s); const m: [string, number] | null = main?.type === 'board' ? ['board', t.board.confidence] : main?.type === 'staffMorale' || main?.target === 'climate.factoryMorale' ? ['factoryMorale', s.climate.factoryMorale] : main?.type === 'pitSkill' ? ['pitSkill', t.pit.skill] : null; if (!m) return;
  logDecision(s, { kind: 'story', summaryKey: 'dec.story', vars: { texto: `${it.subject}: ${label}` }, expected: { metric: m[0], value: Math.round(m[1]), lo: Math.round(m[1]) - 5, hi: Math.round(m[1]) + 5 }, reviewOn: addDays(s.date, 42), alternatives: (it.choices ?? []).filter(c => c.label !== label).map(c => c.label) });
}
/** Vence lo que no se contestó: rige la opción por defecto. */
export function expireInbox(s: GameState): void {
  for (const it of s.inbox) if (isPending(it) && it.expires && it.expires < s.date) {
    const id = it.choices!.some(c => c.id === it.defaultChoice) ? it.defaultChoice! : it.choices![0]!.id; if (!chooseInbox(s, it.id, id, true).ok) { it.chosen = id; it.read = true; }
  }
}
export const scheduleReply = (s: GameState, it: InboxItem, text: string): void => { schedule(s, 1, 'world:reply', { from: it.from, fromRole: it.fromRole, kind: it.kind, subject: it.subject, text }); };
