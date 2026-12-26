/** Condiciones y elección de personajes para sucesos e historias. Los pesos dan 0 si la situación no los justifica. */
import { allTeams, daysToNextRace, isShutdown, lastDoneRound, player, staffOf, teamDrivers, teamStanding, upcomingRound } from '../core/mgmt/common';
import { closestRival, doneRounds, flying, formRatio, inCrisis, roundsLeft, scorelessRun, sillySeason, teamPos, versusTarget } from '../core/mgmt/world/ctx';
import { TEAM_BY_ID } from '../core/data';
import type { StaffRole } from '../core/types/data';
import type { Driver, GameState, PartDesign } from '../core/types/game';
import type { SessionCarResult } from '../core/types/session';
import { ageAt, dayOf, diffDays, monthOf } from '../core/util/dates';
import type { Actors, StageDef, StorylineDef } from './types';

export type Rnd = () => number;
export { daysToNextRace as diasGp, flying as volando, inCrisis as crisis, isShutdown, player, roundsLeft as faltan, sillySeason as mercado };
export { doneRounds as hechas };

export const mes = (s: GameState): number => monthOf(s.date);
export const dia = (s: GameState): number => dayOf(s.date);
export const entre = (s: GameState, a: number, b: number): boolean => { const m = mes(s); return a <= b ? m >= a && m <= b : m >= a || m <= b; };
export const temporada = (s: GameState): boolean => s.season.phase === 'season';
export const pos = (s: GameState): number => teamPos(s, s.playerTeam);
export const puntos = (s: GameState): number => teamStanding(s, s.playerTeam)?.points ?? 0;
/** positivo = mejor que lo que pide el directorio */
export const contraMeta = (s: GameState): number => versusTarget(s, player(s));
export const forma = (s: GameState): number => formRatio(s, s.playerTeam);
export const sequia = (s: GameState): number => scorelessRun(s, s.playerTeam);
export const caja = (s: GameState): number => player(s).finance.cashM;
export const topeLibre = (s: GameState): number => { const f = player(s).finance; return f.capLimitM - f.capSpentM; };
export const directorio = (s: GameState): number => player(s).board.confidence;
export const edad = (s: GameState, d: Driver): number => ageAt(d.birth, s.date);
export const pilotos = (s: GameState): Driver[] => teamDrivers(s, player(s));
export const relacion = (s: GameState): number => { const l = pilotos(s); return l.length < 2 ? 0 : (l[0]!.relMate + l[1]!.relMate) / 2; };
export const motorCliente = (s: GameState): boolean => !player(s).pu.works;
export const proximaEs = (s: GameState, ...ids: string[]): boolean => { const r = upcomingRound(s); return !!r && ids.includes(r.circuit) && daysToNextRace(s) <= 20; };
export const ultimaEn = (s: GameState, ...ids: string[]): boolean => { const r = lastDoneRound(s); return !!r && ids.includes(r.circuit) && diffDays(r.dates[1], s.date) <= 12; };
/** Circuitos a los que se llega por ruta desde las fábricas. Al resto se va en avión, y la carga pesada en barco. */
const POR_RUTA = new Set(['barcelona', 'madring', 'monaco', 'spa', 'zandvoort', 'red-bull-ring', 'hungaroring', 'monza', 'imola', 'silverstone', 'portimao', 'hockenheim']);
export const vaPorRuta = (s: GameState): boolean => { const r = upcomingRound(s); return !!r && POR_RUTA.has(r.circuit); };
export const vuelvePorRuta = (s: GameState): boolean => { const r = lastDoneRound(s); return !!r && POR_RUTA.has(r.circuit); };
/** Años de historia del equipo: Cadillac y el equipo propio no tienen autos viejos en la entrada. */
export const antiguedad = (s: GameState): number => { const f = TEAM_BY_ID[s.playerTeam]?.founded; return f ? s.year - f : s.archive.length; };
export const diasDesdeCarrera = (s: GameState): number => { const r = lastDoneRound(s); return r ? diffDays(r.dates[1], s.date) : 999; };
/** nuestros autos en la última carrera */
export const ultima = (s: GameState): SessionCarResult[] => lastDoneRound(s)?.results.RACE?.classification.filter(c => c.teamId === s.playerTeam) ?? [];
export const lluviaUltima = (s: GameState): boolean => (lastDoneRound(s)?.results.RACE?.weatherSummary.rainShare ?? 0) > 0.15;
export const podio = (s: GameState): boolean => ultima(s).some(c => c.status === 'finished' && c.pos <= 3);
export const abandonos = (s: GameState): number => ultima(s).filter(c => c.status === 'dnf').length;
export const roturaUltima = (s: GameState): boolean => ultima(s).some(c => c.dnfKind === 'mechanical');
export const choqueUltima = (s: GameState): boolean => ultima(s).some(c => c.damageCost > 0.8 || c.dnfKind === 'crash' || c.dnfKind === 'collision');
/** la parada más lenta de la última carrera, en segundos */
export const paradaLenta = (s: GameState): number => Math.max(0, ...ultima(s).flatMap(c => c.pitTimes));
export const proyectos = (s: GameState): number => player(s).projects.filter(p => p.stage !== 'done').length;
export const apurados = (s: GameState): number => player(s).projects.filter(p => p.stage !== 'done' && p.rush).length;
/** piezas de este año que no dieron en pista lo que prometían */
export const noCorrelaciona = (s: GameState): number => player(s).designs.filter(d => d.year === s.year && d.introducedRound !== undefined && !d.correlated).length;
/** diseño de este año con menos margen reglamentario */
export const alLimite = (s: GameState): PartDesign | undefined => player(s).designs.filter(d => d.year === s.year).sort((a, b) => a.legality - b.legality)[0];
export const lesionado = (s: GameState): Driver | undefined => pilotos(s).find(d => d.injury && d.injury.until > s.date);
export const rivalCerca = (s: GameState): string => closestRival(s).id;

/** la próxima carrera cae entre `a` y `b` días */
export const daysOk = (s: GameState, a: number, b: number): boolean => { const d = daysToNextRace(s); return d >= a && d <= b; };
/** 1 si se cumple, 0 si no; con `w` el peso */
export const si = (c: boolean, w = 1): number => (c ? w : 0);
/** ¿sigue siendo titular nuestro? */
export const sigue = (s: GameState, a: Actors): boolean => !a.driver || player(s).drivers.includes(a.driver);
export const siguenLosDos = (s: GameState, a: Actors): boolean => sigue(s, a) && (!a.driver2 || player(s).drivers.includes(a.driver2));
export const esNuestro = (s: GameState, a: Actors): boolean => !!a.staff && s.staff[a.staff]?.team === s.playerTeam;

const uno = <X>(l: readonly X[], rnd: Rnd): X | undefined => (l.length ? l[Math.min(l.length - 1, Math.floor(rnd() * l.length))] : undefined);
export type Elige = (s: GameState, rnd: Rnd) => Actors | null;
/** un titular que cumpla, y su compañero */
export const titular = (ok: (d: Driver, s: GameState) => boolean = () => true): Elige => (s, rnd) => {
  const l = pilotos(s), d = uno(l.filter(x => ok(x, s)), rnd); if (!d) return null; const m = l.find(x => x.id !== d.id); return m ? { driver: d.id, driver2: m.id } : { driver: d.id };
};
/** los dos: primero el que va mejor en el campeonato */
export const pareja: Elige = (s, rnd) => {
  const l = pilotos(s); if (l.length < 2) return null; const p = (d: Driver): number => s.season.drivers.find(r => r.id === d.id)?.points ?? 0, [a, b] = l as [Driver, Driver];
  return (p(a) === p(b) ? rnd() < 0.5 : p(a) > p(b)) ? { driver: a.id, driver2: b.id } : { driver: b.id, driver2: a.id };
};
export const puesto = (r: StaffRole): Elige => s => { const p = staffOf(s, s.playerTeam, r); return p ? { staff: p.id } : null; };
export const hay = (s: GameState, r: StaffRole): boolean => !!staffOf(s, s.playerTeam, r);
/** otro equipo; con `cerca`, el que pelea con nosotros */
export const rival = (cerca = false): Elige => (s, rnd) => { if (cerca) return { team: closestRival(s).id }; const x = uno(allTeams(s).filter(t => !t.isPlayer), rnd); return x ? { team: x.id } : null; };
/** un equipo que nos venda o comparta algo: mejor ubicado que nosotros si se puede */
export const rivalMejor: Elige = (s, rnd) => { const p = pos(s), l = allTeams(s).filter(t => !t.isPlayer && teamPos(s, t.id) < p); const x = uno(l.length ? l : allTeams(s).filter(t => !t.isPlayer), rnd); return x ? { team: x.id } : null; };
export const academia = (s: GameState): Driver[] => player(s).academy.map(x => s.drivers[x]).filter((d): d is Driver => !!d && d.series !== 'F1' && d.series !== 'RETIRED');
export const juvenil = (ok: (d: Driver, s: GameState) => boolean = () => true): Elige => (s, rnd) => { const d = uno(academia(s).filter(x => ok(x, s)), rnd); return d ? { driver: d.id } : null; };
/** ingeniería de pista con su piloto */
export const binomio: Elige = (s, rnd) => {
  const t = player(s), p = uno(t.staff.map(x => s.staff[x]).filter(x => x?.role === 'raceEngineer' && x.engineerOf && t.drivers.includes(x.engineerOf)), rnd); if (!p) return null;
  const m = pilotos(s).find(d => d.id !== p.engineerOf); return { staff: p.id, driver: p.engineerOf!, ...(m ? { driver2: m.id } : {}) };
};
export const patrocinador = (tier?: 'title'): Elige => (s, rnd) => { const d = uno(player(s).finance.deals.filter(x => !tier || x.tier === tier), rnd); return d ? { sponsor: d.sponsorId } : null; };
export const motor: Elige = s => ({ pu: player(s).pu.pu });
export const nadie: Elige = () => ({});
export const junto = (...fs: Elige[]): Elige => (s, rnd) => { const out: Actors = {}; for (const f of fs) { const a = f(s, rnd); if (!a) return null; Object.assign(out, a); } return out; };

/** Historia con una condición de continuidad: si deja de cumplirse (un piloto se fue, por ejemplo), la historia se cierra sola. */
export const historia = (d: StorylineDef, seguir?: (s: GameState, a: Actors) => boolean): StorylineDef => {
  if (!seguir) return d;
  const stages: Record<string, StageDef> = {};
  for (const [k, x] of Object.entries(d.stages)) stages[k] = { ...x, when: x.when ? (s, a) => seguir(s, a) && x.when!(s, a) : seguir };
  return { ...d, stages };
};
