/**
 * Subsistema técnico: piezas y proyectos, túnel (ATR), fábrica, instalaciones, unidades de potencia, auto del año próximo e IA técnica.
 * Los campos extra del estado están en augment.ts (se importa acá para que el typecheck los vea siempre).
 */
import type { SessionResult, TechApi } from '../../types';
import type { GameState, PartType } from '../../types/game';
import type { Subsystem } from '../hooks';
import { addDays, diffDays } from '../../util/dates';
import { allTeams, logDecision, player, upcomingRound } from '../common';
import { aiMonth, aiWeek } from './ai';
import { atrDay } from './atr';
import { gridAudit, roundUpdates } from './audit';
import { cancelFor, hireFor, markReference, previewFor, projectsDay, projectsWeek, startFor, updateFor } from './develop';
import { art, engineerCapacity, facilitiesMonth, facilityDone, facilityInfo, facLevel, upgradeFacilityFor } from './facilities';
import { autoFitTeam, cleanStock, factoryDay, fitFor, manufactureFor, prepareRound, repairFor } from './factory';
import { initTech } from './init';
import { carRatings, estimatedRatings, ranking } from './level';
import { buildNextCar, chooseConceptFor, closeCar, conceptMonth, conceptOptionsFor, nextCarWeek, revealCars, setFocusFor, testingOver, yardstick } from './nextcar';
import { PART_NAME } from './mails';
import { aduoReview, puDay, puOptionsFor, puSeasonStart, puUpgrade, puWeek, signPuFor, startOwnPuFor } from './pu';
import { applyDirective, roundDone, sessionDone } from './track';
import { views } from './views';

/** Jueves de carrera: cierra la especificación de cada equipo y arma los documentos de novedades. */
function raceWeek(s: GameState): void {
  const r = upcomingRound(s); if (!r) return;
  const k = 'tech:prepared', id = s.year * 100 + r.round;
  if (s.flags[k] !== id && diffDays(s.date, r.dates[0]) <= 1) { prepareRound(s, r); s.flags[k] = id; }
  if (s.weekend && s.weekend.round === r.round && !s.weekend.updates && s.flags[k] === id) s.weekend.updates = roundUpdates(s, r.round);
}
/** Núcleo puede llamarla al abrir el fin de semana si no pasó por onDay. */
export function weekendUpdates(s: GameState): ReturnType<typeof roundUpdates> { raceWeek(s); const r = upcomingRound(s); return r ? roundUpdates(s, r.round) : []; }

export const subsystem: Subsystem = {
  init: initTech,
  onDay(s) {
    atrDay(s); factoryDay(s); projectsDay(s); puDay(s); raceWeek(s);
    if (testingOver(s)) revealCars(s);
    for (const d of s.politics.directives) if (d.date === s.date && d.affects.length && s.flags[`tech:dir.${d.key}.${d.date}`] !== true) { s.flags[`tech:dir.${d.key}.${d.date}`] = true; applyDirective(s, d.affects); }
  },
  onWeek(s) { markReference(s); aiWeek(s); projectsWeek(s); nextCarWeek(s); puWeek(s); },
  onMonth(s) { facilitiesMonth(s); conceptMonth(s); aiMonth(s); for (const t of allTeams(s)) cleanStock(s, t); },
  onSessionDone(s: GameState, r: SessionResult) { if (s.weekend && !s.weekend.updates) s.weekend.updates = roundUpdates(s, r.round); sessionDone(s, r); },
  onRoundDone(s) { const r = s.season.rounds[s.season.current - 1]; if (!r) return; roundDone(s, r.round); aduoReview(s, r.round); },
  onSeasonEnd(s) { closeCar(s); },
  onSeasonStart(s) {
    puSeasonStart(s);
    if (allTeams(s).some(t => !s.flags[`tech:prev.${t.id}`])) closeCar(s);
    const grid = yardstick(s); for (const t of allTeams(s)) buildNextCar(s, t, grid);
    for (const k of Object.keys(s.flags)) if (k.startsWith('tech:spare.') || k.startsWith('tech:dir.')) delete s.flags[k];
    // el 1 de enero también abre período de túnel con la tabla final del año anterior
    atrDay(s);
  },
  onEvent(s, e) {
    const d = e.data ?? {};
    if (e.type === 'tech:facilityDone') facilityDone(s, String(d.team), d.key as Parameters<typeof facilityDone>[2]);
    else if (e.type === 'tech:puUpgrade') puUpgrade(s, String(d.pu), Number(d.gain) || 0);
  },
};

const me = (s: GameState): string => s.playerTeam;
export const techApi: TechApi = {
  ...views,
  carRatings, estimatedRatings, ranking, gridAudit,
  previewProject: (s, p) => previewFor(s, me(s), p),
  startProject(s, p) {
    const pv = previewFor(s, me(s), p), r = startFor(s, me(s), p);
    if (r.ok && p.forYear === s.year && p.ambition !== 'minor' && !p.trackType) logDecision(s, {
      kind: 'part', summaryKey: 'dec.part', vars: { pieza: PART_NAME[p.type], ambicion: p.ambition, foco: p.focus, ref: r.value },
      expected: { metric: 'tech.partGain', value: pv.lapGainS, lo: Math.round(pv.lapGainS * 0.3 * 1000) / 1000, hi: Math.round(pv.lapGainS * 1.25 * 1000) / 1000 }, reviewOn: addDays(s.date, pv.days + 35),
    });
    return r;
  },
  updateProject: (s, id, p) => updateFor(s, me(s), id, p),
  cancelProject: (s, id) => cancelFor(s, me(s), id),
  manufacture: (s, id, qty, rush) => manufactureFor(s, me(s), id, qty, rush),
  fitPart: (s, car, unit) => fitFor(s, me(s), car, unit),
  autoFit: s => autoFitTeam(s, player(s)),
  repairUnit: (s, id) => repairFor(s, me(s), id),
  setNextCarFocus: (s, pct) => setFocusFor(s, player(s), pct),
  upgradeFacility(s, key) {
    const r = upgradeFacilityFor(s, me(s), key), f = player(s).facilities[key];
    if (r.ok && f.upgrading) logDecision(s, { kind: 'facility', summaryKey: 'dec.facility', vars: { instalacion: art(key), nivel: f.upgrading.to }, expected: { metric: 'standing.team', value: player(s).board.targetPos }, reviewOn: addDays(f.upgrading.doneOn, 150) });
    return r;
  },
  facilityInfo: (s, key) => facilityInfo(s, key),
  puOptions: s => puOptionsFor(s, player(s)),
  signPu: (s, pu, years) => signPuFor(s, player(s), pu, years),
  startOwnPuProgram: s => startOwnPuFor(s, player(s)),
  hireEngineers: (s, delta) => hireFor(s, me(s), delta, engineerCapacity(facLevel(player(s), 'hq'))),
  conceptOptions: s => conceptOptionsFor(s, player(s)),
  chooseConcept: (s, id) => chooseConceptFor(s, player(s), id),
};

// ───────────── Para los otros subsistemas ─────────────
export { believed, designOf, paceOf, puRatingsFor, specLevel, teamPace, unitOf } from './level';
export { lapValue, puLapValue, SENS, PU_SENS, areaWeight, REF_LAP_S } from './lapgain';
export { facilityEffect, facilityUpkeepM, facilityDepreciationM, upkeepM, equipmentShare, engineerCapacity, factoryCapacity, facilityName } from './facilities';
export { atrWeekly, atrPct, atrPosition } from './atr';
export { designDelta, freeEngineers, partEngineers, usedRuns, designDays } from './develop';
export { frontWingSpares, techBoost, legalityOf, legalise } from './extras';
export { puElementRisk, elementRisk, puModeFor, puRelation, puEstimate, puCompare, setPuFocusFor, setPuModeFor, supplied, isWorks } from './pu';
export { applyDirective, banDesign } from './track';
export { knowledgeAvg, CONCEPTS } from './nextcar';
export { roundUpdates, gridAudit };
export type { TechViews, PaceKey } from './views';
export type { TeamTech, UpgradeAsymmetry, PlannedPackage, Lesson, OwnPuProgram, CapexEntry } from './augment';
export type { PartType };
