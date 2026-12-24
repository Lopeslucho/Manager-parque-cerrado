/** Módulo mundo: agenda, sucesos, historias, prensa, noticias, política, legales, inteligencia, clima, voces, compromisos, logros y documental. */
import './wire';
import type { GameState, ScheduledEvent, SessionResult, WorldApi } from '../../types';
import { weekday } from '../../util/dates';
import { sum } from '../../util/math';
import type { Subsystem } from '../hooks';
import { addInbox, addMoment, driverName, numFlag, player, teammate, schedule, unflag } from '../common';
import { achievementsList, raceAchievements, weeklyAchievements, yearAchievements } from './achievements';
import { agendaOptions, clearBoosts, dailyAgenda, planAgenda, unplanAgenda, weeklyAgenda, weekSlots } from './agenda';
import { expectedPoints, initClimate, raceClimate, weeklyClimate } from './climate';
import { dailyCommitments, renegotiate } from './commitments';
import { hasPerk, teamPos } from './ctx';
import { releaseDocumentary } from './documentary';
import { dailyEvents, pruneEventFlags } from './events';
import { afterRoundHooks, weekendHooks } from './hooks';
import { seedHorizon } from './horizon';
import { dailyIntel, monthlyRivalIntel, startIntel, weeklyIntel } from './intel';
import { aiProtests, applyDirective, dailyLegal, isPart, monthlyDirective, protest, resolveAppeal } from './legal';
import { chooseInbox, expireInbox } from './mail';
import { grantInitialPerks } from './manager';
import { dailyNews, emitNews, practiceNews, qualiNews, raceNews, seasonNews, sprintNews, weeklyRumors } from './news';
import { applyPassedProposals, dailyPolitics, initPolitics, lobby, propose, vote, weeklyPolitics } from './politics';
import { answerPress, dailyPress, newSeasonPress, seatContradiction, sessionPress, skipPress } from './press';
import { checkPacts, rivalMoves } from './rivalMoves';
import { activeStories, dailyStories, weeklyStories } from './storylines';
import { placeOf } from './vars';
import { dailyVoices, initVoices, introduce, raceVoices, replaceVoice, voiceEvent, voicesPush, weeklyFacts, weeklyVoices } from './voices';

export { applyPassedProposals };
export { climateMods, climateOf } from './climate';
export { ACTIVITIES, freeSlots, raceBoosts, suggest } from './agenda';
export { useWeekendSlot, WEEKEND_ACTIVITY, WEEKEND_SLOTS, weekendSlots } from './weekend';
export { lobbyCost, nextMeeting, PROPOSE_COST, proposalCatalog, readings } from './politics';
export { INTEL, intelOn } from './intel';
export { DEPOSIT, evidenceOn, protestWindow, subjectText } from './legal';
export { bossMemory, favor } from './rivals';
export { pactUntil } from './rivalMoves';
export { addCommitment, commitText } from './commitments';
export { documentary, type Documentary } from './documentary';
export { managerLevel, PERKS, SKILL_LABEL } from './manager';
export { mediaRel } from './press';
export { memoryText, VOICE_TITLE, voiceOf } from './voices';
export { ACTIVITY } from './vars';

const idle = (s: GameState): boolean => !!s.manager.unemployed;
const count = (s: GameState, k: string, v = 1): void => { s.flags[`world:n.${k}`] = numFlag(s, `world:n.${k}`) + v; };

/** Lo que el domingo deja en la historia, en la fábrica y en el cuaderno. */
function raceDay(s: GameState, r: SessionResult): void {
  const t = player(s), mine = r.classification.filter(c => c.teamId === t.id), fin = mine.filter(c => c.status === 'finished'); if (!mine.length) return;
  const rd = s.season.rounds.find(x => x.round === r.round), gp = rd?.gpName ?? '', best = Math.min(99, ...fin.map(c => c.pos)), top = fin.find(c => c.pos === best), pts = sum(mine.map(c => c.points)), exp = expectedPoints(s, t);
  s.flags['world:n.winRun'] = best === 1 ? numFlag(s, 'world:n.winRun') + 1 : 0; s.flags['world:n.doubleRun'] = mine.length === 2 && mine.every(c => c.points > 0) ? numFlag(s, 'world:n.doubleRun') + 1 : 0;
  if (best === 1 && top) { count(s, 'wins'); const first = !numFlag(s, `world:n.win.${t.id}`); count(s, `win.${t.id}`); addMoment(s, first ? 9 : top.gridPos >= 6 ? 7 : 6, first ? 'mom.firstWin' : 'mom.win', { piloto: driverName(s, top.driverId), gp, grilla: top.gridPos }, r.round); }
  else if (best <= 3 && top && t.board.targetPos >= 4) addMoment(s, t.board.targetPos >= 7 ? 8 : 6, 'mom.podium', { piloto: driverName(s, top.driverId), pos: best, gp }, r.round);
  const clash = r.events.find(e => e.type === 'contact' && mine.some(c => c.idx === e.car) && mine.some(c => c.idx === e.other));
  if (clash && mine[0]) { const b = teammate(s, mine[0].driverId); addMoment(s, 7, 'mom.clash', { piloto: driverName(s, mine[0].driverId), companero: b ? driverName(s, b.id) : '', gp }, r.round); s.climate.unity = Math.max(0, s.climate.unity - 6); } else if (mine.length === 2 && !fin.length) addMoment(s, 6, 'mom.zero', { gp }, r.round);
  raceClimate(s, pts, exp); const broke = mine.filter(c => c.damageCost > 0.8 || c.dnfKind === 'crash' || c.dnfKind === 'collision'), mech = mine.find(c => c.dnfKind === 'mechanical');
  raceVoices(s, { gp, lugar: placeOf(rd?.circuit), best, podium: best <= 3, piloto: top ? driverName(s, top.driverId) : '', ...(broke[0] ? { crash: driverName(s, broke[0].driverId) } : {}), ...(mech ? { mech: driverName(s, mech.driverId) } : {}), crashes: broke.length, points: pts, expected: exp, stops: mine.flatMap(c => c.pitTimes) }); raceAchievements(s, r);
}
function settleIn(s: GameState): void { initClimate(s); initVoices(s); s.flags[`world:start.${s.playerTeam}`] = teamPos(s, s.playerTeam); s.agenda.planned = []; s.agenda.slots = weekSlots(s); s.flags['world:joined'] = s.date; for (const k of ['dry', 'curfew', 'rush', 'wall', 'press', 'eng', 'team']) unflag(s, `world:vf.${k}`); introduce(s, 'cabinet'); schedule(s, 5, 'world:hello', { role: 'pressChief' }); }

export const subsystem: Subsystem = {
  init(s) { initPolitics(s); grantInitialPerks(s); s.flags['world:perks0'] = s.manager.perks.length; settleIn(s); weeklyRumors(s); },
  onDay(s) {
    if (idle(s)) { if (!s.flags['world:idle']) { s.flags['world:idle'] = true; releaseDocumentary(s, 'fired'); for (const x of activeStories(s)) x.done = true; } dailyPolitics(s); dailyLegal(s); dailyNews(s); return; }
    expireInbox(s); dailyVoices(s); dailyPolitics(s); dailyLegal(s); dailyIntel(s); dailyCommitments(s); dailyAgenda(s); dailyStories(s); dailyEvents(s); dailyPress(s); dailyNews(s); checkPacts(s); if (weekday(s.date) === 2) rivalMoves(s);
    for (const m of s.moments) if (m.date === s.date && m.key === 'moment.upgradeHit') count(s, 'upgradeHit');
  },
  onWeek(s) {
    weeklyPolitics(s); weeklyRumors(s); if (idle(s)) return;
    weeklyClimate(s); s.climate.factoryMorale = Math.max(0, Math.min(100, s.climate.factoryMorale + voicesPush(s) * 0.6)); weeklyIntel(s); weeklyAgenda(s); weeklyFacts(s); weeklyVoices(s); seedHorizon(s); weeklyStories(s); weeklyAchievements(s);
  },
  onMonth(s) { monthlyDirective(s); if (!idle(s)) monthlyRivalIntel(s); },
  onSessionDone(s, r) {
    if (r.kind.startsWith('FP')) { practiceNews(s, r); if (!idle(s)) weekendHooks(s); return; } if (r.kind === 'Q') qualiNews(s, r); else if (r.kind === 'SPRINT') sprintNews(s, r); else if (r.kind === 'RACE') raceNews(s, r);
    if (idle(s)) return; if (r.kind === 'RACE') { sessionPress(s, r); raceDay(s, r); } else sessionPress(s, r);
  },
  onRoundDone(s) { aiProtests(s); clearBoosts(s); if (hasPerk(s, 'relato')) s.climate.pressure = Math.max(0, s.climate.pressure - 1.5); if (!idle(s)) afterRoundHooks(s); },
  onSeasonEnd(s) { seasonNews(s, false); if (idle(s)) return; yearAchievements(s); const pos = teamPos(s, s.playerTeam), up = player(s).board.targetPos - pos; voiceEvent(s, `el ${pos}.º puesto de ${s.year}`, Object.fromEntries((['cabinet', 'chiefMechanic', 'truckDriver', 'cook', 'tunnel'] as const).map(r => [r, up >= 0 ? 2 : -1.5])), 1, { t: 'yearEnd', v: { pos, anio: s.year } }); releaseDocumentary(s, 'season'); },
  onSeasonStart(s) { pruneEventFlags(s); newSeasonPress(s); seasonNews(s, true); },
  onEvent(s, e: ScheduledEvent) {
    const d = e.data ?? {};
    switch (e.type) {
      case 'world:news': emitNews(s, String(d.key), d.vars as Record<string, string | number>, d.about as string[], false, Number(d.tries ?? 1)); break;
      case 'world:appeal': if (!idle(s)) resolveAppeal(s, String(d.id)); break;
      case 'world:directive': if (isPart(String(d.part))) applyDirective(s, d.part as Parameters<typeof applyDirective>[1]); break;
      case 'world:hello': if (!idle(s)) introduce(s, d.role as Parameters<typeof introduce>[1]); break;
      case 'world:voice': if (!idle(s)) replaceVoice(s, d.role as Parameters<typeof replaceVoice>[1]); break;
      case 'world:reply': if (!idle(s)) addInbox(s, { kind: d.kind as 'info', from: String(d.from), fromRole: String(d.fromRole), subject: `Re: ${String(d.subject)}`, body: String(d.text) }); break;
      default: break;
    }
  },
  onPlayerTeamChange(s) {
    delete s.flags['world:idle']; for (const x of activeStories(s)) x.done = true; for (const c of s.commitments) if (c.status === 'open' && c.metric.startsWith('world.')) c.status = 'void';
    for (const o of s.politics.intel) if (o.status === 'running') o.status = 'failed'; for (const m of s.inbox) if (m.choices?.length && !m.chosen && (m.vars?._src || m.choices.some(c => c.action?.startsWith('w:')))) m.chosen = m.defaultChoice ?? m.choices[0]!.id;
    for (const k of Object.keys(s.flags)) if (/^(said|saidd|saidq)\.|^world:(favor|mem|pact|jab|against|boost|standIn|rookieFP1|skips|seed)/.test(k)) delete s.flags[k]; settleIn(s);
  },
  onSeatChange(s, team, _car, out) { if (!idle(s)) seatContradiction(s, team, out); },
};
export const worldApi: WorldApi = {
  agendaOptions, planAgenda, unplanAgenda, chooseInbox: (s, i, c) => chooseInbox(s, i, c), markRead(s, id) { const m = s.inbox.find(x => x.id === id); if (m) m.read = true; },
  answerPress, skipPress, vote, lobby, propose, protest, startIntel, commitments: s => s.commitments, renegotiate, achievementsList,
};
