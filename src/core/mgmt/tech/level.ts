/** Nivel del auto: suma de piezas montadas + unidad de potencia + plantel de pista. También la mirada externa, con error. */
import type { CarRatings, PuRatings, TeamId } from '../../types/data';
import type { GameState, Id, PartDesign, PartStats, PartType, PartUnit, Team } from '../../types/game';
import { hashSeed, Rng } from '../../util/rng';
import { clamp } from '../../util/math';
import { numFlag, reportFog, staffOf } from '../common';
import { facLevel } from './facilities';
import { lapValue, puLapValue } from './lapgain';
import { addStats, AREAS, PACE_AREAS, PART_TYPES, SHARE, type Area } from './parts';

const NEUTRAL: CarRatings = { aeroLow: 55, aeroMid: 55, aeroHigh: 55, dragEff: 55, mech: 55, brakes: 55, tyreDeg: 55, tyreWarm: 55, cooling: 55, following: 55, reliability: 65, weightOver: 5 };
const NEUTRAL_PU: PuRatings = { icePower: 70, ersDeploy: 70, ersHarvest: 70, reliability: 70, driveability: 70, fuelEff: 70, weight: 70 };

/** Lo que el equipo cree que vale una pieza: lo medido en pista o, si no, lo prometido. */
export const believed = (d: PartDesign): PartStats => d.measured ?? d.expected;
export const designOf = (t: Team, id: Id | undefined): PartDesign | undefined => (id ? t.designs.find(d => d.id === id) : undefined);
export const unitOf = (t: Team, id: Id | undefined): PartUnit | undefined => (id ? t.units.find(u => u.id === id) : undefined);
/** Lista para montar: fabricada, sana y con diseño legal. */
export const usable = (s: GameState, t: Team, u: PartUnit): boolean => !u.broken && (!u.readyOn || u.readyOn <= s.date) && u.condition > 8 && !designOf(t, u.designId)?.withdrawn;

/** Mejor diseño vigente de un tipo, según lo que el equipo cree. */
export function bestDesign(t: Team, type: PartType, kit?: 'high' | 'low'): PartDesign | undefined {
  let b: PartDesign | undefined, bv = -1e9;
  for (const d of t.designs) {
    if (d.type !== type || d.withdrawn || d.trackType !== kit) continue;
    const x = lapValue(believed(d), { race: true }) + (believed(d).reliability ?? 0) * 0.004;
    if (x > bv) { bv = x; b = d; }
  }
  return b;
}

/** Ingenieros de pista y dirección técnica: poco, pero se nota cuando se va alguien. */
export function staffStats(s: GameState, team: TeamId): PartStats {
  const hp = staffOf(s, team, 'headPerformance')?.attrs, td = staffOf(s, team, 'technicalDirector')?.attrs, cd = staffOf(s, team, 'chiefDesigner')?.attrs;
  const mech = hp?.mech ?? 50, rel = ((td?.reliability ?? 50) + (cd?.reliability ?? 50) + (hp?.reliability ?? 50)) / 3;
  return { mech: 0.025 * mech, tyreDeg: 0.045 * mech, tyreWarm: 0.035 * mech, reliability: 0.05 * rel };
}
/** Aporte de la unidad de potencia al auto, aparte de la potencia: confiabilidad y peso (100 = liviana). */
export const puCarStats = (p: PuRatings): PartStats => ({ reliability: 0.28 * p.reliability, weightOver: -0.12 * (p.weight - 75) });

/**
 * Ratings del motor tal como rinden en ESTE equipo. El hardware es igual para todos (paridad reglamentaria); cambia la integración:
 * mapas, embalaje y datos. No descuenta desgaste de elementos ni modo: eso lo aplica el motor de carrera.
 */
export function puRatingsFor(s: GameState, team: TeamId, _car?: 0 | 1): PuRatings {
  const t = s.teams[team], m = t ? s.puMakers[t.pu.pu] : undefined;
  if (!t || !m) return { ...NEUTRAL_PU };
  const k = 1 - (t.tech?.puFidelity ?? (t.pu.works ? 1 : 0.7)), r = m.ratings;
  return {
    icePower: r.icePower, ersDeploy: clamp(r.ersDeploy - 3 * k, 1, 120), ersHarvest: clamp(r.ersHarvest - 3 * k, 1, 120), reliability: clamp(r.reliability - 2 * k, 1, 120),
    driveability: clamp(r.driveability - 6 * k, 1, 120), fuelEff: clamp(r.fuelEff - 1.5 * k, 1, 120), weight: clamp(r.weight - 2 * k, 1, 120),
  };
}

/** Rendimiento de una unidad según su estado: 1 = nueva. */
const wearFactor = (cond: number): number => 1 - 0.035 * (1 - clamp(cond, 0, 100) / 100);
const relFactor = (cond: number): number => 1 - 0.45 * (1 - clamp(cond, 0, 100) / 100) ** 1.4;

/** Aporte real de lo que lleva montado el auto en ese puesto. Si falta la pieza, corre con lo peor que hay a mano. */
function slotStats(t: Team, car: 0 | 1, type: PartType): PartStats {
  const u = unitOf(t, t.cars[car].fitted[type]), d = designOf(t, u?.designId) ?? bestDesign(t, type);
  if (!d) return Object.fromEntries(Object.entries(SHARE[type]).map(([a, k]) => [a, NEUTRAL[a as Area] * k]));
  const cond = u ? (u.broken ? 15 : u.condition) : 40, w = wearFactor(cond), o: PartStats = {};
  // una pieza todavía sin kilómetros es menos confiable que una probada
  const unproven = 0.95 + 0.05 * clamp(d.verified ?? 1, 0, 1);
  for (const a in d.stats) {
    const k = a as Area, v = d.stats[k]!;
    o[k] = k === 'weightOver' ? v : k === 'reliability' ? v * relFactor(cond) * unproven * (0.9 + 0.1 * clamp(d.reliability, 0, 100) / 80) : v * w;
  }
  return o;
}

/** Nivel REAL del auto con lo que tiene montado hoy. Nunca devuelve NaN. */
export function carRatings(s: GameState, team: TeamId, car: 0 | 1): CarRatings {
  const t = s.teams[team];
  if (!t || !t.designs.length) return { ...NEUTRAL };
  let sum: PartStats = addStats(staffStats(s, team), puCarStats(puRatingsFor(s, team, car)));
  for (const type of PART_TYPES) sum = addStats(sum, slotStats(t, car, type));
  const out = {} as CarRatings;
  for (const a of AREAS) { const v = sum[a] ?? 0; out[a] = a === 'weightOver' ? clamp(v, 0, 80) : clamp(Number.isFinite(v) ? v : NEUTRAL[a], 1, 120); }
  return out;
}

/** Nivel del equipo con la mejor especificación (a partir de lo que cree o de lo real), sin desgaste. Base de los proyectos. */
export function specLevel(s: GameState, team: TeamId, mode: 'real' | 'believed'): PartStats {
  const t = s.teams[team]!;
  let sum: PartStats = addStats(staffStats(s, team), puCarStats(puRatingsFor(s, team)));
  for (const type of PART_TYPES) { const d = bestDesign(t, type); if (d) sum = addStats(sum, mode === 'real' ? d.stats : believed(d)); }
  return sum;
}
/** Ritmo en s/vuelta respecto de un auto de cero puntos: sólo sirve para comparar. */
export const paceOf = (r: PartStats, pu: PuRatings, o: { circuit?: string; race?: boolean } = {}): number => lapValue({ ...r, weightOver: Math.max(0, r.weightOver ?? 0) }, o) + puLapValue(pu, o.circuit);
export const teamPace = (s: GameState, team: TeamId, o: { circuit?: string; race?: boolean } = {}): number => {
  const p = puRatingsFor(s, team);
  return Math.max(paceOf(carRatings(s, team, 0), p, o), paceOf(carRatings(s, team, 1), p, o));
};

// ───────────── Mirada externa ─────────────
/** Error típico (puntos) de los ojos de afuera: mucho antes de correr, menos con carreras y con buen simulador propio. */
export function publicError(s: GameState, team?: TeamId): number {
  const done = s.season.rounds.filter(r => r.status === 'done').length;
  const me = s.teams[s.playerTeam], own = me ? facLevel(me, 'simulator') * 0.05 + facLevel(me, 'cfd') * 0.03 : 0.4;
  // lo que se averiguó de ese rival (`intelOn`, world/intel.ts) achica el error hasta un 60 %; se va olvidando con las semanas
  const known = team && team !== s.playerTeam ? clamp(numFlag(s, `world:intel.${team}`), 0, 100) / 100 : 0;
  return clamp(4.6 / Math.sqrt(1 + done * 0.55) + 0.9 - own * 0.8, 0.8, 5) * reportFog(s) * (1 - 0.6 * known);
}
/** Estimación pública del auto de un equipo. Determinista por mes (no gasta azar de la partida). Del propio se devuelve lo que el equipo cree. */
export function estimatedRatings(s: GameState, team: TeamId): CarRatings {
  const own = team === s.playerTeam, src = own ? specLevel(s, team, 'believed') : (() => { const a = carRatings(s, team, 0), b = carRatings(s, team, 1); return lapValue(a) >= lapValue(b) ? a : b; })();
  const out = {} as CarRatings;
  if (own) { for (const a of AREAS) out[a] = a === 'weightOver' ? Math.max(0, src[a] ?? 0) : clamp(src[a] ?? 55, 1, 120); return out; }
  const e = publicError(s, team), r = new Rng(hashSeed(s.seed, team, s.year, s.date.slice(5, 7), 'est')), common = r.normal(0, e * 0.35);
  for (const a of AREAS) {
    const n = r.normal(0, a === 'weightOver' ? e * 0.5 : e) + (a === 'weightOver' ? 0 : common);
    out[a] = a === 'weightOver' ? Math.max(0, Math.round((src[a] ?? 0) + n)) : Math.round(clamp((src[a] ?? 55) + n, 1, 120));
  }
  return out;
}
export function ranking(s: GameState): { team: TeamId; overall: number; paceGapS: number; areas: Record<string, number> }[] {
  const rows = s.teamOrder.map(team => {
    const est = estimatedRatings(s, team), r = new Rng(hashSeed(s.seed, team, s.year, s.date.slice(5, 7), 'rk'));
    // el ritmo del conjunto se ve en los tiempos: mucho más fácil de estimar que cada área por separado
    const real = teamPace(s, team, { race: true }), pace = real + (team === s.playerTeam ? 0 : r.normal(0, publicError(s, team) * 0.028));
    return { team, est, pace };
  });
  const best = Math.max(...rows.map(x => x.pace));
  const pos = {} as Record<string, Record<TeamId, number>>;
  for (const a of PACE_AREAS) { const o = [...rows].sort((x, y) => y.est[a] - x.est[a]); pos[a] = Object.fromEntries(o.map((x, i) => [x.team, i + 1])); }
  return rows.sort((a, b) => b.pace - a.pace).map(x => ({
    team: x.team, paceGapS: Math.round((best - x.pace) * 100) / 100,
    overall: Math.round(clamp(100 - (best - x.pace) * 9, 0, 100)),
    areas: Object.fromEntries(PACE_AREAS.map(a => [a, pos[a]![x.team]!])),
  }));
}
