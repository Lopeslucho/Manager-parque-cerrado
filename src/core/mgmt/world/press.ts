/**
 * Prensa. La conferencia de la FIA toca una de cada dos o tres fechas; el resto son ruedas por hechos fuertes. Como mucho tres preguntas y ninguna
 * se repite en la temporada. Lo que decís queda: si te contradecís o los hechos te desmienten, sale publicado.
 */
import type { Actors, Vars } from '../../../content/types';
import type { ActionResult, DriverId, EffectSpec, GameState, Id, PressConference, SessionResult, TeamId } from '../../types';
import { clamp, sum } from '../../util/math';
import { addDays, diffDays } from '../../util/dates';
import { chance, rnd } from '../../util/rng';
import { addMoment, addNews, fail, log, numFlag, ok, player, reportDelegated, requestStop, upcomingRound } from '../common';
import { expectedPoints } from './climate';
import { addCommitment, seasonDue } from './commitments';
import { content, type PressContext, type PressPick } from './content';
import { daysSince, doneRounds, flying, hasPerk, inCrisis, managerSkill, roundsLeft, titleAlive } from './ctx';
import { applyEffects, summarize, type Applied } from './effects';
import { late } from './late';
import { practice } from './manager';
import { emitNews, teamVars } from './news';
import { remember } from './rivals';
import { actorVars } from './vars';

const MAX_Q = 3;
/** Relación con la prensa en general, 0-100. */
export const mediaRel = (s: GameState): number => (typeof s.flags['world:media'] === 'number' ? numFlag(s, 'world:media') : 50);
export function addMedia(s: GameState, d: number, outlet?: string): void {
  s.flags['world:media'] = clamp(mediaRel(s) + d, 0, 100); if (outlet) { const k = `world:media.${outlet}`; s.flags[k] = clamp((typeof s.flags[k] === 'number' ? numFlag(s, k) : 50) + d * 2, 0, 100); }
}

// ───────────── Lo dicho ─────────────
const TOPIC_WINDOW = 150;
/** Anota una postura pública. Si contradice otra reciente, la prensa lo publica. */
export function say(s: GameState, topic: string, value: number, text: string, a: Actors): string {
  const per = topic === 'driverSafe' && a.driver ? `${topic}.${a.driver}` : topic, k = `said.${per}`, old = s.flags[k], when = s.flags[`saidd.${per}`], quote = String(s.flags[`saidq.${per}`] ?? '');
  s.flags[k] = value; if (per !== topic) s.flags[`said.${topic}`] = value; s.flags[`saidd.${per}`] = s.date; s.flags[`saidq.${per}`] = text.slice(0, 180);
  let msg = '';
  if (topic !== 'promiseResult' && typeof old === 'number' && old * value < 0 && daysSince(s, when) < TOPIC_WINDOW) {
    if (hasPerk(s, 'offRecord') && chance(s, 0.5)) msg = 'Un par de periodistas notaron el cambio de discurso y te lo dejaron pasar.'; else { exposed(s, quote); msg = 'Dijiste lo contrario hace poco y ya lo están recordando.'; }
  }
  const t = player(s);
  if (topic === 'promiseResult' && value >= 1) addCommitment(s, { to: { kind: 'press', id: 'press' }, textKey: 'com.press.result', vars: { n: value, anio: s.year }, metric: 'world.constructorsPos', target: value, due: seasonDue(s) });
  if (topic === 'title' && value > 0) addCommitment(s, { to: { kind: 'press', id: 'press' }, textKey: 'com.press.title', vars: { n: 50, anio: s.year }, metric: 'world.titleGap', target: 50, due: seasonDue(s) });
  if (topic === 'driverSafe' && value > 0 && a.driver && t.drivers.includes(a.driver)) addCommitment(s, { to: { kind: 'driver', id: a.driver }, textKey: 'com.press.seat', vars: { piloto: s.drivers[a.driver]!.last, driverId: a.driver, anio: s.year }, metric: 'world.keepDriver', target: 1, due: seasonDue(s) });
  return msg;
}
function exposed(s: GameState, quote: string): void {
  addMedia(s, -4); applyEffects(s, [{ type: 'reputation', value: -1.2 }, { type: 'flag', target: 'climate.pressure', value: 3 }], { reasonKey: 'press.contradiction' }); s.flags['world:n.contradictions'] = numFlag(s, 'world:n.contradictions') + 1;
  if (quote) emitNews(s, 'press.contradiction', { ...teamVars(s, s.playerTeam), frase: quote }, [s.playerTeam], true); addMoment(s, 4, 'mom.contradiction', { frase: quote });
}
/** Un hecho desmiente lo que dijiste (echaste al que confirmaste, la pieza «legal» resultó ilegal). */
export function factContradicts(s: GameState, topic: string, id?: string): void {
  const k = id ? `${topic}.${id}` : topic; if (numFlag(s, `said.${k}`) <= 0 || daysSince(s, s.flags[`saidd.${k}`]) > TOPIC_WINDOW) return;
  const quote = String(s.flags[`saidq.${k}`] ?? ''); delete s.flags[`said.${k}`]; exposed(s, quote);
}

// ───────────── Armar la rueda ─────────────
const asked = (s: GameState): string[] => String(s.flags['world:asked'] ?? '').split(',').filter(Boolean);
export function openPress(s: GameState, ctx: PressContext, n = MAX_Q): boolean {
  const pick = content().pickPress; if (!pick || (s.press && !s.press.done)) return false; const seen = asked(s);
  let l: PressPick[] = []; try { l = pick(s, ctx, Math.min(MAX_Q, n), () => rnd(s), seen); } catch (e) { log(s, 'world', `prensa ${ctx}: ${String(e)}`); } l = l.filter(q => !seen.includes(q.def.id) && q.options.length >= 2).slice(0, MAX_Q); if (!l.length) return false;
  const pc: PressConference = { id: `p${(s.nextId++).toString(36)}`, date: s.date, context: ctx, done: false, questions: l.map((q, i) => ({ id: `q${i}`, outlet: q.outlet, text: q.text, options: q.options.map(o => ({ id: o.id, tone: o.tone, text: o.text, effects: bind(o.effects, q.actors) })) })) };
  l.forEach((q, i) => { s.flags[`world:pq.q${i}`] = `${q.def.id}|${q.actors.driver ?? ''}|${q.actors.driver2 ?? ''}|${q.actors.team ?? ''}`; });
  s.flags['world:asked'] = [...seen, ...l.map(q => q.def.id)].join(','); if (ctx !== 'launch') s.flags['world:pressRound'] = doneRounds(s); s.flags['world:pressDate'] = s.date; s.press = pc; log(s, 'world', `prensa ${ctx} (${l.length})`);
  const rule = s.settings.delegate.press; if (rule.mode === 'resolve') { sendChief(s, pc); reportDelegated(s, 'press', `La rueda del ${pc.date.slice(8)}/${pc.date.slice(5, 7)} la dio la jefa de prensa: respuestas correctas, ningún título.`); } else requestStop(s, 'press', pc.id);
  return true;
}
/** Deja los destinos concretos en la partida: así no dependen del guion al contestar. */
const bind = (l: EffectSpec[], a: Actors): EffectSpec[] => l.map(e => ({ ...e, ...(e.target?.startsWith('$') ? { target: a[e.target.slice(1) as keyof Actors] ?? 'none' } : {}) })).filter(e => e.target !== 'none');
const metaOf = (s: GameState, qid: Id): { def: string; actors: Actors } => { const [def = '', d, d2, t] = String(s.flags[`world:pq.${qid}`] ?? '').split('|'); return { def, actors: { ...(d ? { driver: d } : {}), ...(d2 ? { driver2: d2 } : {}), ...(t ? { team: t } : {}) } }; };

const harmful = (e: EffectSpec): boolean => (e.target === 'climate.pressure' || e.target === 'climate.leaks' || e.type === 'fatigue' ? e.value > 0 : e.value < 0);
export function answerPress(s: GameState, questionId: Id, optionId: string): ActionResult {
  const pc = s.press; if (!pc || pc.done) return fail('No hay rueda de prensa abierta.'); const q = pc.questions.find(x => x.id === questionId); if (!q) return fail('Esa pregunta no está.'); if (q.answered) return fail('Ya contestaste eso.');
  const o = q.options.find(x => x.id === optionId); if (!o) return fail('Esa respuesta no existe.'); q.answered = optionId;
  const { actors } = metaOf(s, questionId), sk = managerSkill(s, 'media'), rel = mediaRel(s), ctx = { actors, reasonKey: `press.${o.tone}`, text: `Lo que dijiste en rueda de prensa: «${o.text.slice(0, 90)}${o.text.length > 90 ? '…' : ''}»` };
  const said = o.effects.filter(e => e.type === 'flag' && e.target?.startsWith('said.')), rest = o.effects.filter(e => !said.includes(e));
  const fx: Applied[] = [...applyEffects(s, rest.filter(e => !harmful(e)), { ...ctx, scale: 0.8 + sk / 220 + (hasPerk(s, 'titular') ? 0.1 : 0) }), ...applyEffects(s, rest.filter(harmful), { ...ctx, scale: clamp(1.28 - sk / 260 - (rel - 50) / 250, 0.6, 1.4) })];
  let note = ''; for (const e of said) note = say(s, e.target!.slice(5), e.value, o.text, actors) || note;
  addMedia(s, { calm: 0.5, bold: 1.5, honest: 1.8, evasive: -1.6, attack: 0.4 }[o.tone], q.outlet); practice(s, 'media', o.tone === 'evasive' ? 0.15 : 0.35);
  if (o.tone === 'attack' && actors.team && s.teams[actors.team]) { remember(s, actors.team, -3, 'Lo atacaste en rueda de prensa'); if (chance(s, 0.3)) emitNews(s, 'press.war', { ...teamVars(s, s.playerTeam), rival: s.teams[actors.team]!.name }, [s.playerTeam, actors.team]); }
  if (pc.questions.every(x => x.answered)) close(s, pc);
  return ok(undefined, [note, summarize(fx)].filter(Boolean).join(' '));
}
/** Al terminar, la prensa se queda con la frase más fuerte. */
function close(s: GameState, pc: PressConference): void {
  pc.done = true; const C = content(), W = { attack: 5, bold: 4, honest: 3, calm: 1.2, evasive: 0.8 };
  const best = pc.questions.map(q => ({ q, o: q.options.find(x => x.id === q.answered)! })).filter(x => x.o).sort((a, b) => W[b.o.tone] - W[a.o.tone])[0]; if (!best || (W[best.o.tone] < 2 && !chance(s, 0.4))) return;
  const { def, actors } = metaOf(s, best.q.id), vars: Vars = { ...actorVars(s, actors), ...teamVars(s, s.playerTeam) }, h = C.pressHeadline?.({ id: def }, best.o.id, vars, () => rnd(s)) ?? null, tone = { attack: -0.3, bold: 0.4, honest: 0.2, calm: 0.1, evasive: -0.2 }[best.o.tone];
  const art = h && C.pressArticle ? C.pressArticle(h, tone, vars, () => rnd(s)) : null; if (art) addNews(s, { outlet: best.q.outlet || art.outlet, headline: art.headline, body: art.body, tone: art.tone, about: [s.playerTeam] }); else emitNews(s, 'press.quote', { ...teamVars(s, s.playerTeam), frase: best.o.text }, [s.playerTeam]);
  s.flags['world:skips'] = 0; s.flags['world:n.press'] = numFlag(s, 'world:n.press') + 1;
}
/** Va la jefa de prensa: contesta lo más prudente, con la mitad del efecto. */
function sendChief(s: GameState, pc: PressConference): void {
  for (const q of pc.questions) if (!q.answered) { const o = q.options.find(x => x.tone === 'calm') ?? q.options.find(x => x.tone === 'evasive') ?? q.options[0]!; q.answered = o.id; applyEffects(s, o.effects.filter(e => !(e.type === 'flag' && e.target?.startsWith('said.'))), { actors: metaOf(s, q.id).actors, reasonKey: 'press.chief', scale: 0.45 }); }
  pc.done = true;
}
export function skipPress(s: GameState): ActionResult {
  const pc = s.press; if (!pc || pc.done) return fail('No hay rueda de prensa abierta.'); const untouched = pc.questions.every(q => !q.answered); sendChief(s, pc); if (!untouched) return ok(undefined, 'El resto lo contestó la jefa de prensa.');
  const n = numFlag(s, 'world:skips') + 1; s.flags['world:skips'] = n; addMedia(s, n >= 3 ? -5 : -1.5); if (n >= 3) emitNews(s, 'press.skip', teamVars(s, s.playerTeam), [s.playerTeam]);
  return ok(undefined, n >= 3 ? 'Fue la jefa de prensa. Es la tercera vez seguida y los medios ya preguntan por qué no das la cara.' : 'Fue la jefa de prensa. Respuestas correctas, ningún título.');
}
late.openPress = (s, ctx) => openPress(s, ctx);

// ───────────── Cuándo hay prensa ─────────────
const since = (s: GameState): number => (s.flags['world:pressRound'] === undefined ? 99 : doneRounds(s) - numFlag(s, 'world:pressRound'));
export function dailyPress(s: GameState): void {
  if (s.press && !s.press.done && diffDays(s.press.date, s.date) >= 1) { sendChief(s, s.press); addMedia(s, -1); }
  if (s.press?.done && diffDays(s.press.date, s.date) >= 3) s.press = null;
  // presentación del auto: dos preguntas el día que se muestra (o al siguiente). No cuenta como la conferencia de la primera fecha
  if (s.flags[`core:launched:${s.playerTeam}`] && s.season.phase !== 'season' && doneRounds(s) === 0 && s.flags['world:launchPress'] !== s.year && (!s.press || s.press.done)) { s.flags['world:launchPress'] = s.year; openPress(s, 'launch', 2); }
  const r = upcomingRound(s); if (!r || s.season.phase === 'preseason' && doneRounds(s) === 0 && diffDays(s.date, r.dates[0]) > 1) return;
  if (s.date === addDays(r.dates[0], -1)) {
    const g = since(s), left = roundsLeft(s), title = left <= 5 && player(s).drivers.some(d => d && s.season.drivers.slice(0, 3).some(x => x.id === d) && titleAlive(s, d));
    if (g < 2 && !title) return; if (!title && g === 2 && !chance(s, 0.5)) return; if (title && g < 1) return;
    openPress(s, title ? 'title' : doneRounds(s) === 0 ? 'season' : inCrisis(s) && !flying(s) && daysSince(s, s.flags['world:crisisPress']) > 60 ? (s.flags['world:crisisPress'] = s.date, 'crisis') : /-0[678]-/.test(s.date) && chance(s, 0.4) ? 'silly' : 'prerace');
  }
}
/** Después de una sesión sólo hay rueda si pasó algo fuerte con tu equipo. */
export function sessionPress(s: GameState, r: SessionResult): void {
  const t = player(s), mine = r.classification.filter(c => c.teamId === t.id); if (!mine.length) return; const best = Math.min(...mine.map(c => c.pos)), first = !numFlag(s, `world:n.win.${t.id}`), today = s.flags['world:pressDate'];
  if (typeof today === 'string' && diffDays(today, s.date) <= 3 && !(r.kind === 'RACE' && best === 1 && first)) return;
  if (r.kind === 'Q') { if (best === 1 && since(s) >= 2 && chance(s, 0.4)) openPress(s, 'postQuali', 2); return; } if (r.kind !== 'RACE') return;
  const pts = sum(mine.map(c => c.points)), exp = expectedPoints(s, t), clash = r.events.some(e => e.type === 'contact' && mine.some(c => c.idx === e.car) && mine.some(c => c.idx === e.other)), out = mine.length === 2 && mine.every(c => c.status !== 'finished');
  const strong = best === 1 || clash || out || pts > exp * 2 + 10 || (exp >= 15 && pts <= exp * 0.2); if (strong && (since(s) >= 2 || clash || (best === 1 && first))) openPress(s, 'postRace', 2);
}
/** Butaca que cambia de dueño: ¿habías dicho que estaba confirmado? */
export const seatContradiction = (s: GameState, team: TeamId, out: DriverId | null): void => { if (team === s.playerTeam && out && !s.drivers[out]?.injury && !s.drivers[out]?.banned) factContradicts(s, 'driverSafe', out); };
export const newSeasonPress = (s: GameState): void => { s.flags['world:asked'] = ''; delete s.flags['world:pressRound']; };
