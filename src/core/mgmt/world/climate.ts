/** Clima interno: ánimo de fábrica, presión, unidad y filtraciones (0-100). Afecta a los demás subsistemas con multiplicadores acotados. */
import type { GameState, Team, TeamClimate, TeamId } from '../../types';
import { avg, clamp } from '../../util/math';
import { player } from '../common';
import { doneRounds, formRatio, hasPerk, inCrisis, seasonProgress, titleAlive, versusTarget } from './ctx';

/** Todos ~1; mayor que 1 es mejor. */
export interface ClimateMods { pace: number; pit: number; reliability: number; dev: number; /** facilidad para retener gente */ retention: number }

const staffMorale = (s: GameState, t: Team): number => { const l = t.staff.map(i => s.staff[i]?.morale).filter((x): x is number => typeof x === 'number'); return l.length ? avg(l) : 60; };

/** Hacia dónde tira el clima según la situación real. Los rivales viven en este valor; el jugador se acerca de a poco y sus decisiones lo mueven. */
export function climateTarget(s: GameState, t: Team): TeamClimate {
  const vs = clamp(versusTarget(s, t), -6, 6), form = formRatio(s, t.id), conf = t.board.confidence;
  const rush = t.projects.filter(p => p.rush && p.stage !== 'done').length;
  const ds = t.drivers.map(d => (d ? s.drivers[d] : undefined)).filter(d => !!d), mates = ds.length === 2 ? (ds[0]!.relMate + ds[1]!.relMate) / 2 : 0;
  const mor = ds.length ? avg(ds.map(d => d!.morale)) : 60;
  const fight = seasonProgress(s) > 0.6 && ds.some(d => titleAlive(s, d!.id)) && s.season.drivers.slice(0, 3).some(r => ds.some(d => d!.id === r.id));
  const factoryMorale = clamp(58 + vs * 4 + (form - 1) * 10 + (staffMorale(s, t) - 60) * 0.35 - rush * 4 - (t.finance.cashM < 0 ? 12 : 0), 10, 95);
  const pressure = clamp((t.board.targetPos <= 2 ? 46 : 39) - vs * 4.5 + (55 - conf) * (conf < 55 ? 0.5 : 0.2) + (fight ? 18 : 0) + (inCrisis(s, t) ? 8 : 0) + (t.board.ultimatum ? 14 : 0), 5, 98);
  const unity = clamp(62 + mates * 0.18 + (mor - 60) * 0.3 + (factoryMorale - 58) * 0.35 - Math.max(0, pressure - 60) * 0.25, 5, 95);
  const leaks = clamp(12 + (60 - unity) * 0.7 + Math.max(0, pressure - 50) * 0.3, 2, 90);
  return { factoryMorale, pressure, unity, leaks };
}

export function initClimate(s: GameState): void {
  const c = climateTarget(s, player(s)); s.climate = { factoryMorale: c.factoryMorale, pressure: c.pressure, unity: c.unity, leaks: c.leaks };
}
export function weeklyClimate(s: GameState): void {
  const tg = climateTarget(s, player(s)), c = s.climate;
  for (const k of ['factoryMorale', 'pressure', 'unity', 'leaks'] as const) { const d = (tg[k] - c[k]) * 0.16; c[k] = clamp(c[k] + clamp(d, -4, 4), 0, 100); }
  if (hasPerk(s, 'calma')) c.pressure = clamp(c.pressure - 0.6, 0, 100);
}
/** Domingo de carrera: el garaje reacciona enseguida. */
export function raceClimate(s: GameState, points: number, expected: number): void {
  const d = clamp((points - expected) / 6, -3, 4), c = s.climate;
  c.factoryMorale = clamp(c.factoryMorale + d, 0, 100); c.pressure = clamp(c.pressure - d * 0.9, 0, 100); c.unity = clamp(c.unity + d * 0.4, 0, 100);
}

export const climateOf = (s: GameState, team: TeamId): TeamClimate => (team === s.playerTeam ? s.climate : climateTarget(s, s.teams[team]!));
export function climateMods(s: GameState, team: TeamId): ClimateMods {
  if (!s.teams[team]) return { pace: 1, pit: 1, reliability: 1, dev: 1, retention: 1 };
  const c = climateOf(s, team);
  // algo de presión despierta; demasiada, paraliza
  const press = c.pressure < 45 ? 1 : 1 - (c.pressure - 45) / 55, m = (c.factoryMorale - 58) / 42, u = (c.unity - 60) / 40;
  return {
    pace: clamp(1 + u * 0.002 + (press - 0.8) * 0.004, 0.996, 1.003),
    pit: clamp(1 + m * 0.03 + (press - 0.8) * 0.06, 0.93, 1.05),
    reliability: clamp(1 + m * 0.012 + (press - 0.8) * 0.015, 0.97, 1.02),
    dev: clamp(1 + m * 0.05 + u * 0.025, 0.92, 1.07),
    retention: clamp(1 + m * 0.25 + u * 0.15, 0.6, 1.35),
  };
}
/** Puntos que se esperaban de una fecha según el objetivo de constructores. */
export const expectedPoints = (s: GameState, t: Team): number => {
  const by = [38, 30, 23, 17, 9, 7, 5, 4, 3, 2, 1, 0.5]; return by[clamp(t.board.targetPos, 1, by.length) - 1]! * (doneRounds(s) ? 1 : 0.9);
};
