/** Todo lo que la interfaz puede pedirle a la gestión. Une el núcleo con los cuatro subsistemas. */
import './augment';
import type { ActionResult, CoreApi, GameApi, GameSettings, GameState } from '../types';
import { fail } from './common';
import { fromWorld } from './bridge';
import { techApi } from './tech';
import { peopleApi } from './people';
import { businessApi } from './business';
import { worldApi } from './world';
import { advance, advanceDay } from './advance';
import { acceptJob, resign } from './career';
import { debriefRound, topCauses } from './debrief';
import { horizon } from './horizon';
import { newGame } from './newgame';
import { newElementPenalty, usedCount } from './penalties';
import { PU_TYPES } from './defaults';
import { puLimit } from './regs';
import { listScenarios } from './scenarios';
import { applySession, breakParcFerme, buildSession, changePuElement, chooseStrategy, finishWeekend, nextRound, roundRef, setRookieFP1, setSetup, startWeekend } from './weekend';
import { finalizeResult } from './stewards';
import { autopsy, buildDrill, countDrill } from './whatif';

type Slots = ReturnType<CoreApi['weekendSlots']>;
export const coreApi: CoreApi = {
  newGame, listScenarios, advanceDay, advance, nextRound, startWeekend, buildSession: (s, k, g) => buildSession(s, k, g), applySession, setSetup, chooseStrategy, setRookieFP1, changePuElement, finishWeekend, horizon, buildDrill, resign,
  acceptJob: (s, t) => acceptJob(s, t),
  explainRound(s, round) { const rd = s.season.rounds.find(r => r.round === round); return topCauses(s.debriefs[roundRef(s, round)] ?? (rd ? debriefRound(s, rd) : [])); },
  autopsy: (s, round, car, ch, g) => autopsy(s, round, car, ch, g),
  puAllowance: (s, car) => PU_TYPES.map(type => ({ type, used: usedCount(s.teams[s.playerTeam]!.cars[car], type), limit: puLimit(s, s.playerTeam, type), nextPenalty: newElementPenalty(s, s.playerTeam, car, type) })),
  breakParcFerme, finalizeResult, countDrill,
  setLiveSave: (s, data) => { if (!s.weekend) return; if (data === undefined) delete s.weekend.liveSave; else s.weekend.liveSave = data; },
  // los huecos del fin de semana son del módulo mundo (M8)
  weekendSlots: s => fromWorld<(s: GameState) => Slots>('weekendSlots')?.(s) ?? [],
  useWeekendSlot: (s, a, t) => { if (!s.weekend) return fail('Sólo durante un fin de semana de carrera.'); return fromWorld<(s: GameState, a: string, t?: string) => ActionResult>('useWeekendSlot')?.(s, a, t) ?? fail('Esa actividad todavía no está disponible.'); },
  updateSettings(s: GameState, p: Partial<GameSettings>) { s.settings = { ...s.settings, ...p, delegate: { ...s.settings.delegate, ...p.delegate }, stopOn: { ...s.settings.stopOn, ...p.stopOn } }; },
};
export const api: GameApi = { ...coreApi, ...techApi, ...peopleApi, ...businessApi, ...worldApi };
export { breakParcFerme, setDayPasser, simulateWeekend, type SessionRunner } from './weekend';
export { finalizeResult } from './stewards';
export { quickSession } from './quickResult';
export { checkNewTeam, NEW_TEAM, suggestDrivers } from './newgame';
export { circuitWinners, driverRanking, recordHolder, teamRanking } from './records';
export { goalProgress, scenarioById } from './scenarios';
export { countDrill } from './whatif';
