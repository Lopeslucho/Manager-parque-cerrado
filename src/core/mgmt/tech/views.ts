/**
 * Consultas para las pantallas de auto, desarrollo, fábrica y motor. Nada de acá cambia el estado ni muestra la verdad oculta de un proyecto:
 * lo propio sale de lo que el equipo cree y lo ajeno de las estimaciones públicas, siempre con su margen.
 */
import type { CarRatings, CircuitId, PuId, PuRatings } from '../../types/data';
import type { ActionResult, GameState, Id, ISODate, PartStats, PartType, PuMaker } from '../../types/game';
import { addDays, diffDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { player, teamStanding } from '../common';
import { atrPosition, atrWeekly, CFD_100, periodIndex, periodSpan, RUNS_100 } from './atr';
import { freeEngineers, partEngineers, usedRuns } from './develop';
import { engineerCapacity, facLevel, factoryCapacity } from './facilities';
import { inProduction, unitDays } from './factory';
import { biz } from './finance';
import { lapValue, puLapValue } from './lapgain';
import { believed, designOf, estimatedRatings, publicError, puRatingsFor, unitOf } from './level';
import { addStats, PARTS, PART_TYPES } from './parts';
import { puElementRisk, puEstimate, puModeFor, setPuFocusFor, setPuModeFor } from './pu';

type Focus = PuMaker['development']['focus'];
export type PaceKey = 'slow' | 'mid' | 'fast' | 'straight' | 'traction' | 'braking' | 'stint' | 'weight';
export interface TechViews {
  /** Segundos por vuelta que valen esos puntos (positivo = más rápido). */
  lapValue(s: GameState, stats: PartStats, o?: { circuit?: CircuitId; race?: boolean }): number;
  /** Dónde gana y dónde pierde el auto: s/vuelta que cada equipo te saca en cada tipo de zona (positivo = más rápido que vos). `err` = un desvío. */
  paceBreakdown(s: GameState, circuit?: CircuitId): { key: PaceKey; teams: { team: string; s: number; err: number }[] }[];
  /** Cuánto puede errar lo que se ve de un auto rival: un desvío, en puntos por área, y en kilos de sobrepeso. El propio no lleva error. */
  estimateError(s: GameState): { area: number; weightKg: number };
  /** Pronóstico de un proyecto en marcha, con su margen. Nunca usa la verdad oculta. */
  projectOutlook(s: GameState, id: Id): { gainS: number; loS: number; hiS: number; failP: number; daysLeft: number; arrivesRound: number | null } | null;
  /** Lo prometido contra lo medido de un diseño, respecto del que reemplazó. */
  designReport(s: GameState, id: Id): { baseId?: Id; promisedS: number; measuredS: number | null; delta: PartStats; verified: number; verdict?: 'ok' | 'partial' | 'fail' } | null;
  /** Cupo aerodinámico del período. `use` = corridas por semana comprometidas hoy; `pctIfToday` = cupo que tocaría con la tabla actual. */
  atrView(s: GameState): { pos: number; pct: number; from: ISODate; to: ISODate; index: number; runs: { total: number; left: number }; cfd: { total: number; left: number }; weeks: number; perWeek: { runs: number; cfd: number }; use: { parts: number; nextCar: number }; pctIfToday: number; periods: { from: ISODate; to: ISODate }[] };
  workforce(s: GameState): { total: number; capacity: number; parts: number; nextCar: number; free: number };
  /** `targets` = unidades que conviene tener de cada tipo: dos autos más repuestos. */
  factoryView(s: GameState): { capacity: number; inProduction: number; targets: Partial<Record<PartType, number>> };
  manufacturePreview(s: GameState, designId: Id, qty: number, rush: boolean): { costM: number; readyOn: ISODate[]; over: boolean; condition: [number, number]; capAfterM: number } | null;
  repairPreview(s: GameState, unitId: Id): { costM: number; days: number; condition: number } | null;
  /** Riesgo de rotura por carrera de cada elemento activo del auto. */
  puRisk(s: GameState, car: 0 | 1): ReturnType<typeof puElementRisk>;
  /** Modo de motor de base para carrera: 0 cuida, 1 a fondo. */
  puMode(s: GameState, car: 0 | 1): number;
  setPuMode(s: GameState, car: 0 | 1, mode: number): ActionResult;
  /** Lo que se sabe de cada motorista; `lapS` contra el tuyo (positivo = mejor). */
  puView(s: GameState): { pu: PuId; ratings: PuRatings; lapS: number; err: number; mine: boolean }[];
  /** Sólo el equipo de fábrica decide en qué trabaja su motorista. */
  setPuFocus(s: GameState, focus: Focus): ActionResult;
}
declare module '../../types/api' {
  interface TechApi extends TechViews {}
}
const r2 = (v: number): number => Math.round(v * 100) / 100, r3 = (v: number): number => Math.round(v * 1000) / 1000;
const ZONES: [PaceKey, (keyof CarRatings)[]][] = [['slow', ['aeroLow']], ['mid', ['aeroMid']], ['fast', ['aeroHigh']], ['straight', ['dragEff']], ['traction', ['mech']], ['braking', ['brakes']], ['stint', ['tyreDeg', 'following', 'tyreWarm']], ['weight', ['weightOver']]];
/** Motor estimado de un rival o el propio tal como rinde en el auto. */
const puOf = (s: GameState, team: string): PuRatings => (team === s.playerTeam ? puRatingsFor(s, team) : puEstimate(s, s.teams[team]!.pu.pu));

/** Costo, plazo y estado final de arreglar una unidad. Es la misma cuenta que usa la acción. */
export function repairQuote(s: GameState, team: string, unitId: Id): { costM: number; days: number; condition: number } | null {
  const t = s.teams[team], u = t ? unitOf(t, unitId) : undefined, d = t ? designOf(t, u?.designId) : undefined;
  if (!u || !d || (u.readyOn && u.readyOn > s.date) || (!u.broken && u.condition >= 88) || u.condition < 6) return null;
  return { costM: d.unitCostM * (0.1 + 0.4 * (1 - u.condition / 100)), days: Math.max(2, Math.round(3 + PARTS[d.type].buildDays * 0.35 * (1 - u.condition / 100))), condition: Math.round(clamp(80 + u.condition * 0.12, 0, 92)) };
}

export const views: TechViews = {
  lapValue: (_s, stats, o) => lapValue(stats, o),
  paceBreakdown(s, circuit) {
    const me = estimatedRatings(s, s.playerTeam), myPu = puLapValue(puOf(s, s.playerTeam), circuit), est = s.teamOrder.map(team => ({ team, r: team === s.playerTeam ? me : estimatedRatings(s, team), pu: team === s.playerTeam ? myPu : puLapValue(puOf(s, team), circuit) }));
    return ZONES.map(([key, areas]) => {
      const errOf = (e: number): number => { const one = Object.fromEntries(areas.map(a => [a, a === 'weightOver' ? e * 0.5 : e])) as PartStats; return Math.sqrt(areas.reduce((x, a) => x + lapValue({ [a]: one[a]! }, { race: true, ...(circuit ? { circuit } : {}) }) ** 2, key === 'straight' ? 0.06 ** 2 : 0)); };
      return { key, teams: est.map(x => ({ team: x.team, s: r3(lapValue(Object.fromEntries(areas.map(a => [a, x.r[a] - me[a]])) as PartStats, { race: true, ...(circuit ? { circuit } : {}) }) + (key === 'straight' ? x.pu - myPu : 0)), err: x.team === s.playerTeam ? 0 : r3(errOf(publicError(s, x.team))) })) };
    });
  },
  estimateError(s) { const e = publicError(s); return { area: Math.round(e * 106) / 100, weightKg: Math.round(e * 50) / 100 }; },
  projectOutlook(s, id) {
    const t = player(s), p = t.projects.find(x => x.id === id); if (!p) return null;
    const kit = p.trackType === 'low' ? 'monza' : p.trackType === 'high' ? 'monaco' : undefined, gain = lapValue(p.expected, { race: true, ...(kit ? { circuit: kit } : {}) }), done = clamp(p.workDone / p.workTotal, 0, 1), failP = clamp(1 - p.confidence, 0, 1);
    // a medida que pasa por CFD y túnel la estimación se cierra
    const sd = { minor: 0.13, major: 0.19, concept: 0.3 }[p.ambition] * (1 - 0.6 * done), a = Math.abs(gain), daysLeft = p.closedOn || p.stage === 'done' ? 0 : Math.max(0, diffDays(s.date, p.eta));
    const r = p.forYear === s.year ? s.season.rounds.find(x => x.status === 'future' && x.dates[0] >= p.eta) : undefined;
    return { gainS: r3(gain), loS: r3(gain - a * (sd * 1.3 + failP * 1.4)), hiS: r3(gain + a * sd * 1.3), failP: r2(failP), daysLeft, arrivesRound: r?.round ?? null };
  },
  designReport(s, id) {
    const t = player(s), d = designOf(t, id); if (!d) return null;
    const base = designOf(t, d.baseId), from = base ? believed(base) : undefined, k = d.trackType ? { circuit: d.trackType === 'low' ? 'monza' : 'monaco' } : {}, log = t.tech?.log?.find(x => x.designId === id);
    const diff = (x: PartStats): PartStats => (from ? addStats(x, from, -1) : {}), delta = diff(believed(d));
    return { ...(d.baseId ? { baseId: d.baseId } : {}), promisedS: from ? r3(lapValue(diff(d.expected), { race: true, ...k })) : log?.promisedS ?? 0, measuredS: d.measured ? (from ? r3(lapValue(diff(d.measured), { race: true, ...k })) : log?.measuredS ?? 0) : null, delta, verified: d.verified ?? 1, ...(d.verdict ? { verdict: d.verdict } : {}) };
  },
  atrView(s) {
    const t = player(s), i = periodIndex(s.date), span = periodSpan(s.year, i), wk = atrWeekly(s, t.id), f = t.nextCar.focusPct / 100, tb = s.regs.atrTable?.length ? s.regs.atrTable : [70, 75, 80, 85, 90, 95, 100, 105, 110, 115], now = teamStanding(s, t.id)?.pos || atrPosition(s, t.id);
    return {
      pos: atrPosition(s, t.id), pct: t.atr.pct, ...span, index: i, runs: { total: Math.round(RUNS_100 * t.atr.pct / 100), left: Math.round(t.atr.runsLeft) }, cfd: { total: Math.round(CFD_100 * t.atr.pct / 100), left: Math.round(t.atr.cfdLeft) }, weeks: Math.round(wk.weeks * 10) / 10,
      perWeek: { runs: Math.round(wk.runs * 10) / 10, cfd: Math.round(wk.cfd) }, use: { parts: Math.round(usedRuns(t) * 10) / 10, nextCar: Math.round(wk.runs * f * 10) / 10 }, pctIfToday: clamp(tb[clamp(now, 1, tb.length) - 1]! - biz.atrCut(s, t.id), 30, 130), periods: [0, 1, 2, 3, 4, 5].map(x => periodSpan(s.year, x)),
    };
  },
  workforce(s) { const t = player(s), parts = partEngineers(t); return { total: t.engineers, capacity: engineerCapacity(facLevel(t, 'hq')), parts, nextCar: t.engineers - parts, free: Math.max(0, freeEngineers(t)) }; },
  factoryView(s) { const t = player(s); return { capacity: factoryCapacity(facLevel(t, 'factory')), inProduction: inProduction(s, t), targets: Object.fromEntries(PART_TYPES.map(x => [x, 2 + PARTS[x].spares])) }; },
  manufacturePreview(s, designId, qty, rush) {
    const t = player(s), d = designOf(t, designId), n = clamp(Math.round(qty) || 0, 0, 10); if (!d || !n) return null;
    const cap = factoryCapacity(facLevel(t, 'factory')), busy = inProduction(s, t), days = unitDays(t, d.type, rush), costM = r2(d.unitCostM * (rush ? 1.45 : 1) * n);
    const readyOn = Array.from({ length: n }, (_, i) => addDays(s.date, Math.max(2, Math.round(days * (1 + Math.max(0, busy + i + 1 - cap) / cap) + Math.floor(i / 2) * 3))));
    return { costM, readyOn, over: busy + n > cap, condition: rush ? [90, 97] : [100, 100], capAfterM: r2(t.finance.capLimitM - biz.projectedCapM(s, t.id) - costM) };
  },
  repairPreview(s, unitId) { const q = repairQuote(s, s.playerTeam, unitId); return q && { ...q, costM: r3(q.costM) }; },
  puRisk: (s, car) => puElementRisk(s, s.playerTeam, car),
  puMode: (s, car) => puModeFor(s, s.playerTeam, car),
  setPuMode: (s, car, mode) => setPuModeFor(s, player(s), car, mode),
  puView(s) {
    const mine = player(s).pu.pu, my = puLapValue(puEstimate(s, mine));
    return Object.values(s.puMakers).filter(m => m.active || m.entryYear <= s.year + 1).map(m => { const r = puEstimate(s, m.id); return { pu: m.id, ratings: r, lapS: r2(puLapValue(r) - my), err: m.id === mine ? 0 : 0.06, mine: m.id === mine }; }).sort((a, b) => b.lapS - a.lapS);
  },
  setPuFocus: (s, focus) => setPuFocusFor(s, player(s), focus),
};
