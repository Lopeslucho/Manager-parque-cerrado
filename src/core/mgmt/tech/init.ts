/** Partida nueva: descompone el auto real de 2026 en piezas, fija el techo de cada concepto y deja la fábrica en marcha. */
import type { InitContext } from '../hooks';
import type { RawTeam } from '../../types/data';
import type { GameState, PartStats, Team } from '../../types/game';
import { hashSeed, Rng } from '../../util/rng';
import { clamp } from '../../util/math';
import { seedProjects } from './ai';
import { openPeriod } from './atr';
import { markReference } from './develop';
import { engineerCapacity, FACILITIES, facLevel } from './facilities';
import { installCar, headroom, partsTotal } from './nextcar';
import { AREAS, roundStats } from './parts';
import { initPu } from './pu';

/**
 * Techo del concepto 2026. Parte del margen general (reglamento nuevo: todos tienen de dónde sacar) y se inclina según lo que cada auto real
 * mejoró durante el año, con azar propio de la partida: la historia se parece, pero no se repite.
 */
function firstCeiling(s: GameState, t: Team, raw: RawTeam): { ceiling: PartStats; concept: number } {
  const g = new Rng(hashSeed(s.seed, t.id, 'concept26')), gained = raw.pace2026.startGapPct - raw.pace2026.endGapPct;
  const concept = clamp(1 + 0.95 * clamp(gained, -0.4, 0.6) + g.normal(0, 0.13), 0.55, 1.75), ceiling: PartStats = {};
  for (const a of AREAS) if (a !== 'weightOver') ceiling[a] = Math.min(106, raw.car[a] + (headroom(raw.car[a]) + 1.5) * concept * clamp(g.normal(1, 0.12), 0.7, 1.3));
  return { ceiling: roundStats(ceiling, 2), concept: Math.round(concept * 100) / 100 };
}
/**
 * Estilo técnico de cada equipo real: riesgo, gasto, paciencia (pocos paquetes grandes ↔ goteo constante) y apuro por pasar al auto siguiente.
 * Sale de lo visto en 2026: cantidad de novedades declaradas, tamaño de los paquetes y cuándo dejaron de traer piezas.
 */
const STYLE: Record<string, [risk: number, spend: number, patience: number, next: number]> = {
  mercedes: [0.4, 0.8, 0.7, 0.75], redbull: [0.65, 0.95, 0.25, 0.35], ferrari: [0.6, 0.95, 0.35, 0.4], mclaren: [0.5, 0.95, 0.2, 0.4], williams: [0.35, 0.5, 0.65, 0.7],
  racingbulls: [0.45, 0.6, 0.3, 0.45], astonmartin: [0.75, 0.9, 0.85, 0.6], haas: [0.4, 0.4, 0.5, 0.35], audi: [0.45, 0.75, 0.4, 0.55], alpine: [0.5, 0.55, 0.5, 0.55], cadillac: [0.5, 0.75, 0.4, 0.6],
};
export function initTech(s: GameState, ctx: InitContext): void {
  initPu(s);
  for (const id of s.teamOrder) {
    const t = s.teams[id]!, raw = ctx.raw[id]; if (!raw) throw new Error(`Faltan datos técnicos de ${id}`);
    for (const k of FACILITIES) t.facilities[k] ??= { level: raw.facilities[k] ?? 4, condition: 100 };
    if (!(t.engineers > 0)) t.engineers = Math.round(Math.min(engineerCapacity(facLevel(t, 'hq')), 105 + 0.42 * raw.budgetM));
    const st = STYLE[id]; if (st) Object.assign(t.aiProfile, { risk: st[0], devFocusNext: st[3] });
    const c = firstCeiling(s, t, raw);
    t.tech = { ceiling: c.ceiling, concept: c.concept, lessons: [], plan: [], capex: [], puFidelity: t.pu.works ? 0.95 : 0.68, ...(st ? { style: { risk: st[0], spend: st[1], patience: st[2], next: st[3] } } : {}) };
    s.flags[`tech:atrSeed.${id}`] = raw.results2025.points > 0 || raw.results2025.position > 0 ? raw.results2025.position : s.teamOrder.length;
    openPeriod(s, id);
    t.projects = []; t.nextCar = { focusPct: 8, knowledge: Object.fromEntries(AREAS.map(a => [a, 0])) as PartStats };
    const car: PartStats = { ...raw.car };
    installCar(s, t, car, car, { verified: true });
    t.tech.seasonStart = partsTotal(t);
  }
  markReference(s); seedProjects(s);
}
