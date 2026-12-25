/**
 * Desarrollo de piezas: concepto → CFD → túnel → diseño → fabricación.
 * La verdad de cada proyecto (cuánto rinde y si correlaciona) se sortea al empezar y queda OCULTA; el equipo va viendo estimaciones y recién la
 * pista da el veredicto. Rendimientos decrecientes: cuanto más cerca del techo del concepto, menos paga cada hora de túnel.
 */
import type { TeamId } from '../../types/data';
import type { ActionResult, DevProject, GameState, Id, PartDesign, PartStats, PartType, StaffAttrs, StaffRole, Team } from '../../types/game';
import type { TechApi } from '../../types/api';
import type { Explanation } from '../../types/game';
import { addDays, diffDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { chance, hashSeed, normal, Rng, rndInt, rndRange } from '../../util/rng';
import * as world from '../world';
import { addLedger, explain, fail, isShutdown, log, newId, ok, staffOf } from '../common';
import { atrWeekly } from './atr';
import { facLevel } from './facilities';
import { orderUnits, unitCostM, unitDays } from './factory';
import { biz } from './finance';
import { lapValue } from './lapgain';
import { believed, bestDesign, specLevel } from './level';
import { con, mail, PART_NAME, PART_SHORT } from './mails';
import { addStats, AREAS, canBeTrackPart, CFD_PER_RUN, CONCEPT_CEILING, FOCUS, GAIN, PACE_AREAS, PARTS, priceIndex, roundStats, SHARE, STAGE_FRAC, STAGES, TRACK_KIT, WEIGHT_CUT, type Area } from './parts';

export type ProjectInput = Parameters<TechApi['previewProject']>[1];
export const MAX_PROJECTS = 12;
const DEFAULT_QTY = 2;

// ───────────── Capacidad del equipo ─────────────
const attr = (s: GameState, team: TeamId, role: StaffRole, k: keyof StaffAttrs): number => staffOf(s, team, role)?.attrs[k] ?? 52;
/** Rendimiento por ingeniero: oficina técnica, ánimo de la fábrica y empujes puntuales. */
export function productivity(s: GameState, t: Team): number {
  const f = (world as unknown as { climateMods?: (s: GameState, team: TeamId) => { dev?: number } }).climateMods;
  const clima = typeof f === 'function' ? clamp(f(s, t.id).dev ?? 1, 0.8, 1.2) : 1;
  const boost = t.tech?.boost && t.tech.boost.until >= s.date ? t.tech.boost.value : 0;
  return (1 + 0.03 * (facLevel(t, 'designOffice') - 6)) * (1 + 0.003 * (attr(s, t.id, 'technicalDirector', 'leadership') - 72)) * clima * (1 + boost);
}
/** Calidad de lo que sale de la oficina para ese tipo de pieza (1 = equipo medio). */
export function quality(s: GameState, t: Team, type: PartType): number {
  const a = PARTS[type].aero;
  const aero = 0.55 * attr(s, t.id, 'headAero', 'aero') + 0.25 * attr(s, t.id, 'technicalDirector', 'innovation') + 0.2 * attr(s, t.id, 'chiefDesigner', 'aero');
  const mech = 0.55 * attr(s, t.id, 'chiefDesigner', 'mech') + 0.25 * attr(s, t.id, 'headPerformance', 'mech') + 0.2 * attr(s, t.id, 'technicalDirector', 'innovation');
  const x = a * aero + (1 - a) * mech;
  return clamp((1 + 0.006 * (x - 74)) * (1 + 0.022 * (facLevel(t, 'windTunnel') - 7) * a) * (1 + 0.01 * (facLevel(t, 'cfd') - 7) * a), 0.65, 1.3);
}
/** Probabilidad de que la pieza no rinda en pista lo que prometió el túnel. */
export function failProb(s: GameState, t: Team, p: Pick<ProjectInput, 'type' | 'ambition' | 'focus' | 'rush'>): number {
  const a = PARTS[p.type].aero, base = { minor: 0.15, major: 0.23, concept: 0.33 }[p.ambition] * (0.45 + 0.55 * a);
  const lesson = t.tech?.lessons.filter(l => l.type === p.type).reduce((m, l) => Math.max(m, l.strength), 0) ?? 0;
  const m = 1 - 0.06 * (facLevel(t, 'windTunnel') - 7) * a - 0.03 * (facLevel(t, 'cfd') - 7) - 0.008 * (attr(s, t.id, 'headAero', 'aero') - 76) - 0.35 * lesson;
  return clamp(base * clamp(m, 0.45, 1.9) + (p.rush ? 0.07 : 0) + (p.focus === 'peak' ? 0.03 : 0), 0.03, 0.6);
}
/** Factor por margen que queda hasta el techo del concepto. */
export const headroomFactor = (left: number): number => (left <= 0 ? 0.03 : clamp((1.6 * left) / (left + 9), 0.03, 1.2));
/**
 * Copiar lo que ya se vio andar en otro auto cuesta menos que inventarlo: la misma pieza rinde más cuanto más lejos está el equipo de la
 * referencia de la parrilla (media de los dos mejores por área). Igual para todos. La referencia se saca los lunes de las fotos del paddock.
 */
const CATCH_UP = 1 / 26, CATCH_UP_MAX = 0.6;
export function markReference(s: GameState): void {
  const all = s.teamOrder.map(id => specLevel(s, id, 'real')), top: PartStats = {};
  for (const a of PACE_AREAS) { const l = all.map(x => x[a] ?? 55).sort((x, y) => y - x); top[a] = Math.round(((l[0]! + (l[1] ?? l[0]!)) / 2) * 100) / 100; }
  s.flags['tech:ref'] = JSON.stringify(top);
}
let refText = '', refTop: PartStats = {};
const reference = (s: GameState): PartStats => { const v = s.flags['tech:ref']; if (typeof v !== 'string') return {}; if (v !== refText) { refTop = JSON.parse(v) as PartStats; refText = v; } return refTop; };
const catchUp = (top: PartStats, a: Area, cur: number): number => 1 + clamp(((top[a] ?? cur) - cur) * CATCH_UP, 0, CATCH_UP_MAX);
/** Gente trabajando → semanas-ingeniero por semana; pasado el óptimo, cada persona extra rinde menos. */
export const effectiveEngineers = (n: number, opt: number): number => (n <= opt ? n : opt + (n - opt) / (1 + (1.4 * (n - opt)) / opt));

/** Mejora teórica (delta a nivel de auto) de un proyecto bien ejecutado, antes de errores y correlación. */
export function theoreticalGain(s: GameState, t: Team, p: Pick<ProjectInput, 'type' | 'ambition' | 'focus' | 'legalityRisk' | 'trackType'>): PartStats {
  const q = quality(s, t, p.type), o: PartStats = {};
  if (p.trackType) {
    const kit = TRACK_KIT[p.trackType][p.type] ?? {};
    for (const a in kit) { const v = kit[a as Area]!; o[a as Area] = v > 0 ? v * q : v / q; }
    return o;
  }
  const cur = specLevel(s, t.id, 'real'), ceil = t.tech?.ceiling ?? {}, g = GAIN[p.ambition];
  const lesson = t.tech?.lessons.find(l => l.type === p.type), edge = 1 + 0.2 * clamp(p.legalityRisk, 0, 1), ref = reference(s);
  for (const a of AREAS) {
    const sh = SHARE[p.type][a]; if (!sh) continue;
    const fm = FOCUS[p.focus][a];
    if (a === 'weightOver') {
      const w = p.focus === 'weight' ? -WEIGHT_CUT[p.ambition] * sh * clamp(((cur.weightOver ?? 0) + 6) / 10, 0.12, 1) * q : fm * { minor: 0.3, major: 1, concept: 1.6 }[p.ambition];
      if (Math.abs(w) > 0.005) o[a] = w;
      continue;
    }
    const room = headroomFactor((ceil[a] ?? 90) + (p.ambition === 'concept' ? CONCEPT_CEILING * sh * 2 : 0) - (cur[a] ?? 60));
    o[a] = fm < 0 ? g * sh * fm : g * sh * fm * room * q * (a === 'reliability' ? 1 : edge) * catchUp(ref, a, cur[a] ?? 60) + (lesson?.latent[a] ?? 0) * 0.45 * (lesson?.strength ?? 0);
  }
  return o;
}

// ───────────── Previsión ─────────────
export const projectCostM = (s: GameState, t: Team, p: Pick<ProjectInput, 'type' | 'ambition' | 'rush' | 'trackType'>): number =>
  priceIndex(s.year) * PARTS[p.type].devM[p.ambition] * (p.rush ? 1.35 : 1) * (p.trackType ? 0.8 : 1) * (1.06 - 0.01 * facLevel(t, 'factory'));
export const runsNeeded = (p: Pick<ProjectInput, 'type' | 'ambition' | 'trackType'>): number => PARTS[p.type].runs[p.ambition] * (p.trackType ? 0.75 : 1);
export const workNeeded = (p: Pick<ProjectInput, 'type' | 'ambition' | 'trackType'>): number => PARTS[p.type].work[p.ambition] * (p.trackType ? 0.75 : 1);
/** Rinde más cada corrida con mejor túnel, y cada cálculo con mejor CFD. */
const runYield = (t: Team): number => clamp(1 + 0.035 * (facLevel(t, 'windTunnel') - 7), 0.8, 1.12);
const cfdYield = (t: Team): number => clamp(1 + 0.05 * (facLevel(t, 'cfd') - 6), 0.75, 1.2);
/** Trompa (alerón delantero) y monocasco nuevos pasan por el ensayo de choque de la FIA. */
const needsCrash = (p: Pick<ProjectInput, 'type' | 'ambition' | 'trackType'>): boolean => PARTS[p.type].crashTest && p.ambition !== 'minor' && !p.trackType;
const kitCircuit = (k: 'high' | 'low' | undefined): string | undefined => (k === 'low' ? 'monza' : k === 'high' ? 'monaco' : undefined);

/** Días de diseño (sin fabricación) para lo que falta. */
export function designDays(s: GameState, t: Team, p: Pick<ProjectInput, 'type' | 'ambition' | 'trackType' | 'atrPerWeek' | 'engineers' | 'rush'>, done = 0): number {
  const W = workNeeded(p), runs = runsNeeded(p), rate = effectiveEngineers(p.engineers, PARTS[p.type].optEng[p.ambition]) * productivity(s, t) * (p.rush ? 1.3 : 1);
  if (rate <= 0) return 999;
  let left = 0, acc = 0;
  for (const st of STAGES) {
    const w = STAGE_FRAC[st] * W, rem = clamp(acc + w - done, 0, w); acc += w;
    if (rem <= 0) continue;
    let days = (rem / rate) * 7;
    if (runs > 0 && (st === 'tunnel' || st === 'cfd')) days = p.atrPerWeek > 0 ? Math.max(days, ((runs / (st === 'tunnel' ? runYield(t) : cfdYield(t))) * (rem / w) / p.atrPerWeek) * 7) : 999;
    left += days;
  }
  return Math.min(999, left);
}
const cleanInput = (p: ProjectInput): ProjectInput => ({
  ...p, atrPerWeek: Math.max(0, p.atrPerWeek || 0), engineers: Math.max(0, Math.round(p.engineers || 0)), legalityRisk: clamp(p.legalityRisk || 0, 0, 1),
  ambition: p.trackType ? 'minor' : p.ambition,
});

/** Previsión honesta con margen de error: el ruido depende de las herramientas del equipo y no se puede «volver a tirar». */
export function previewFor(s: GameState, team: TeamId, raw: ProjectInput): ReturnType<TechApi['previewProject']> {
  const t = s.teams[team]!, p = cleanInput(raw), warnings: string[] = [], next = p.forYear > s.year;
  const theo = theoreticalGain(s, t, p), r = new Rng(hashSeed(s.seed, team, p.type, p.ambition, p.focus, p.trackType ?? '-', s.date.slice(0, 7), 'pv'));
  const sd = { minor: 0.1, major: 0.15, concept: 0.24 }[p.ambition] * clamp(1.5 - 0.06 * facLevel(t, 'cfd') - 0.02 * facLevel(t, 'windTunnel'), 0.6, 1.4);
  const k = clamp(r.normal(1.04, sd), 0.5, 1.6), expected: PartStats = {};
  for (const a in theo) expected[a as Area] = theo[a as Area]! * (theo[a as Area]! > 0 ? k : 1);
  const costM = projectCostM(s, t, p), days = Math.ceil(designDays(s, t, p) + (next ? 0 : unitDays(t, p.type, p.rush)) + (needsCrash(p) ? 9 : 0));
  const build = next ? 0 : DEFAULT_QTY * unitCostM(s, t, p.type, p.rush), confidence = clamp(1 - failProb(s, t, p), 0.2, 0.97);
  const free = freeEngineers(t), wk = atrWeekly(s, team);
  if (p.engineers < 4) warnings.push('warn.noEngineers'); else if (p.engineers > free) warnings.push('warn.engineersOver');
  if (p.engineers > PARTS[p.type].optEng[p.ambition] * 1.6) warnings.push('warn.tooManyCooks');
  if (runsNeeded(p) > 0 && p.atrPerWeek <= 0) warnings.push('warn.noRuns'); else if (usedRuns(t) + p.atrPerWeek > wk.runs * (1 - t.nextCar.focusPct / 100) + 0.5) warnings.push('warn.atrOver');
  const capAfterM = Math.round((t.finance.capLimitM - biz.projectedCapM(s, team) - costM - build) * 100) / 100;
  if (capAfterM < 0) warnings.push('warn.capOver');
  if (!biz.canSpend(s, team, costM, true)) warnings.push('warn.noCash');
  if (p.legalityRisk >= 0.6) warnings.push('warn.legality');
  if (p.rush) warnings.push('warn.rush');
  const lapGainS = lapValue(expected, { circuit: kitCircuit(p.trackType), race: true });
  if (!p.trackType && lapGainS < { minor: 0.012, major: 0.045, concept: 0.07 }[p.ambition] && (p.focus === 'peak' || p.focus === 'balanced')) warnings.push('warn.diminishing');
  if (!next && days > diffDays(s.date, `${s.year}-12-05`)) warnings.push('warn.tooLate');
  return { expected: roundStats(expected, 2), costM: Math.round(costM * 100) / 100, days, confidence, lapGainS: Math.round(lapGainS * 1000) / 1000, capAfterM, warnings };
}

export const activeProjects = (t: Team): DevProject[] => t.projects.filter(p => p.stage !== 'done' && !p.closedOn);
export const inDesign = (t: Team): DevProject[] => activeProjects(t).filter(p => p.stage !== 'manufacture');
/** Corridas por semana reservadas. Un proyecto que ya salió del túnel (etapa de diseño) no ocupa cupo aunque conserve su asignación. */
export const usedRuns = (t: Team): number => inDesign(t).reduce((a, p) => a + (p.stage === 'design' ? 0 : p.atrPerWeek), 0);
/** Ingenieros disponibles para piezas: los del auto que viene no cuentan. */
export const partEngineers = (t: Team): number => Math.round(t.engineers * (1 - t.nextCar.focusPct / 100));
export const freeEngineers = (t: Team): number => partEngineers(t) - inDesign(t).reduce((a, p) => a + p.engineers, 0);

// ───────────── Acciones ─────────────
export function startFor(s: GameState, team: TeamId, raw: ProjectInput, o: { qty?: number; targetRound?: number } = {}): ActionResult<Id> {
  const t = s.teams[team]!, p = cleanInput(raw);
  if (!PARTS[p.type]) return fail('No existe ese tipo de pieza.');
  if (biz.frozen(s, team)) return fail('El equipo está en administración: no se pueden abrir proyectos.');
  if (p.forYear !== s.year && p.forYear !== s.year + 1) return fail('Sólo se puede desarrollar para este año o el próximo.');
  if (p.trackType && !canBeTrackPart(p.type)) return fail(`No tiene sentido hacer una versión de circuito ${con('de', PART_NAME[p.type])}.`);
  const act = inDesign(t);
  if (act.length >= MAX_PROJECTS) return fail('La oficina técnica no puede llevar más proyectos a la vez.');
  if (act.some(x => x.type === p.type && x.forYear === p.forYear && x.trackType === p.trackType)) return fail(`Ya hay un proyecto en marcha para ${PART_NAME[p.type]}. Terminalo o cancelalo primero.`);
  if (p.engineers < 4) return fail('Hacen falta al menos 4 ingenieros.');
  if (p.engineers > freeEngineers(t)) return fail(`Sólo quedan ${Math.max(0, freeEngineers(t))} ingenieros libres.`);
  if (runsNeeded(p) > 0 && p.atrPerWeek <= 0) return fail('Esta pieza necesita horas de túnel: asignale corridas por semana.');
  const costM = projectCostM(s, t, p);
  if (!biz.canSpend(s, team, costM * 0.4, true)) return fail('No hay fondos para arrancar este proyecto.');
  const theo = theoreticalGain(s, t, p), pv = previewFor(s, team, p), pf = failProb(s, t, p), roll = rndRange(s, 0, 1);
  const corr: 'ok' | 'partial' | 'fail' = roll >= pf ? 'ok' : roll < pf * 0.4 ? 'fail' : 'partial';
  const mult = clamp(normal(s, 1, { minor: 0.09, major: 0.13, concept: 0.2 }[p.ambition]), 0.5, 1.5);
  const factor = corr === 'ok' ? normal(s, 1, 0.07) : corr === 'partial' ? rndRange(s, 0.3, 0.65) : rndRange(s, -0.35, 0.15);
  const val = (a: Area): number => Math.abs(lapValue({ [a]: theo[a] ?? 0 }, { race: true }));
  const pr: DevProject = {
    id: newId(s, 'p'), type: p.type, forYear: p.forYear, focus: p.focus, ambition: p.ambition, ...(p.trackType ? { trackType: p.trackType } : {}),
    targetAreas: AREAS.filter(a => a !== 'weightOver' && (theo[a] ?? 0) > 0).sort((a, b) => val(b) - val(a)).slice(0, 3),
    startedOn: s.date, stage: 'concept', progress: 0, workTotal: workNeeded(p), workDone: 0, atrPerWeek: p.atrPerWeek, engineers: p.engineers, costM, spentM: 0,
    expected: pv.expected, confidence: pv.confidence, eta: addDays(s.date, pv.days), rush: p.rush, runsUsed: 0, cfdUsed: 0, legalityRisk: p.legalityRisk, qty: o.qty ?? DEFAULT_QTY,
    hidden: { mult, corr, factor }, ...(o.targetRound ? { targetRound: o.targetRound } : {}),
  };
  t.projects.push(pr);
  return ok(pr.id);
}
export function updateFor(s: GameState, team: TeamId, id: Id, c: Partial<Pick<DevProject, 'atrPerWeek' | 'engineers' | 'rush'>>): ActionResult {
  const t = s.teams[team]!, p = t.projects.find(x => x.id === id);
  if (!p || p.closedOn) return fail('Ese proyecto ya no está activo.');
  if (p.stage === 'manufacture' || p.stage === 'done') return fail('El diseño ya está cerrado: ahora depende de la fábrica.');
  const eng = c.engineers === undefined ? p.engineers : Math.max(0, Math.round(c.engineers));
  if (eng > p.engineers + Math.max(0, freeEngineers(t))) return fail(`Sólo quedan ${Math.max(0, freeEngineers(t))} ingenieros libres.`);
  if (c.rush !== undefined && c.rush !== p.rush) {
    // apurar sube el costo de lo que falta y el riesgo; aflojar no borra el riesgo ya tomado
    const left = 1 - p.workDone / p.workTotal;
    p.costM = p.spentM + (p.costM - p.spentM) * (c.rush ? 1.35 : 1 / 1.35);
    if (c.rush && p.hidden?.corr === 'ok' && chance(s, 0.07 * left)) { p.hidden.corr = 'partial'; p.hidden.factor = rndRange(s, 0.4, 0.7); }
    p.confidence = clamp(p.confidence + (c.rush ? -0.07 : 0.03) * left, 0.2, 0.97); p.rush = c.rush;
  }
  p.engineers = eng;
  if (c.atrPerWeek !== undefined) p.atrPerWeek = Math.max(0, c.atrPerWeek);
  refreshEta(s, t, p);
  return ok();
}
export function cancelFor(s: GameState, team: TeamId, id: Id): ActionResult {
  const t = s.teams[team]!, p = t.projects.find(x => x.id === id);
  if (!p || p.closedOn || p.stage === 'done') return fail('Ese proyecto ya no está activo.');
  if (p.stage === 'manufacture') return fail('Las piezas ya están en fabricación: no se puede dar marcha atrás.');
  charge(s, t, p);
  addKnowledge(t, p, 0.4 * (p.workDone / p.workTotal)); // algo de lo investigado sirve para el auto siguiente
  p.closedOn = s.date; prune(t);
  return ok();
}
/** Lo aprendido en un proyecto alimenta el auto del año próximo. */
export function addKnowledge(t: Team, p: Pick<DevProject, 'type' | 'ambition'>, k: number): void {
  const g = { minor: 9, major: 24, concept: 38 }[p.ambition] * k;
  for (const a in SHARE[p.type]) { const x = a as Area, cur = t.nextCar.knowledge[x] ?? 0; t.nextCar.knowledge[x] = clamp(cur + g * SHARE[p.type][x]! * (1 - cur / 115), 0, 100); }
}
/** Se guardan los últimos 16 proyectos cerrados, para el historial. */
export function prune(t: Team): void {
  const old = t.projects.filter(p => p.closedOn || p.stage === 'done');
  if (old.length > 16) { const drop = new Set(old.slice(0, old.length - 16).map(p => p.id)); t.projects = t.projects.filter(p => !drop.has(p.id)); }
}

// ───────────── Avance diario ─────────────
export function refreshEta(s: GameState, t: Team, p: DevProject): void {
  if (p.stage === 'manufacture' || p.stage === 'done') return;
  const d = designDays(s, t, p, p.workDone) + (p.forYear > s.year ? 0 : unitDays(t, p.type, p.rush)) + (needsCrash(p) ? 9 : 0);
  p.eta = addDays(s.date, Math.ceil(Math.min(d, 700)));
}
export function projectsDay(s: GameState): void {
  if (isShutdown(s)) { for (const id of s.teamOrder) for (const p of inDesign(s.teams[id]!)) p.blocked = 'shutdown'; return; }
  for (const id of s.teamOrder) {
    const t = s.teams[id]!, act = inDesign(t);
    if (!act.length) continue;
    const have = partEngineers(t), asked = act.reduce((a, p) => a + p.engineers, 0), scale = asked > have ? have / asked : 1;
    const prod = productivity(s, t), noMoney = t.finance.cashM < -15 || biz.frozen(s, id);
    for (const p of act) {
      delete p.blocked;
      if (noMoney) { p.blocked = 'noMoney'; continue; }
      const runs = runsNeeded(p), frac = p.workDone / p.workTotal;
      let acc = 0, stage: (typeof STAGES)[number] = 'design';
      for (const st of STAGES) { acc += STAGE_FRAC[st]; if (frac < acc - 1e-9) { stage = st; break; } }
      const w = STAGE_FRAC[stage] * p.workTotal;
      if (p.stage !== stage) onStage(s, t, p, stage);
      let dw = (effectiveEngineers(p.engineers * scale, PARTS[p.type].optEng[p.ambition]) * prod * (p.rush ? 1.3 : 1)) / 7;
      if (runs > 0 && stage === 'tunnel') {
        const need = runs / runYield(t), day = Math.min(p.atrPerWeek / 7, t.atr.runsLeft);
        if (day <= 0.01) p.blocked = 'noRuns';
        dw = Math.min(dw, (day / need) * w);
        const use = (dw / w) * need; t.atr.runsLeft = Math.max(0, t.atr.runsLeft - use); p.runsUsed = (p.runsUsed ?? 0) + use;
      } else if (runs > 0 && stage === 'cfd') {
        const need = (runs * CFD_PER_RUN) / cfdYield(t), day = Math.min((p.atrPerWeek * CFD_PER_RUN) / 7, t.atr.cfdLeft);
        if (day <= 0.05) p.blocked = 'noCfd';
        dw = Math.min(dw, (day / need) * w);
        const use = (dw / w) * need; t.atr.cfdLeft = Math.max(0, t.atr.cfdLeft - use); p.cfdUsed = (p.cfdUsed ?? 0) + use;
      }
      p.workDone = Math.min(p.workTotal, p.workDone + dw); p.progress = clamp(p.workDone / p.workTotal, 0, 1);
      if (p.workDone >= p.workTotal - 1e-6) finishDesign(s, t, p);
    }
  }
}
/** Al cerrar cálculo y túnel la estimación se acerca a lo que de verdad da el modelo (que no es lo mismo que la pista). */
function onStage(s: GameState, t: Team, p: DevProject, st: DevProject['stage']): void {
  p.stage = st;
  const k = st === 'tunnel' ? 0.5 : st === 'design' ? 0.95 : 0;
  if (!k || p.trackType) return;
  const theo = theoreticalGain(s, t, { type: p.type, ambition: p.ambition, focus: p.focus, legalityRisk: p.legalityRisk ?? 0 }), m = p.hidden?.mult ?? 1;
  for (const a in theo) { const x = a as Area, goal = theo[x]! * (theo[x]! > 0 ? m : 1); p.expected[x] = Math.round(((p.expected[x] ?? 0) * (1 - k) + goal * k) * 1000) / 1000; }
  // las señales de alarma pueden aparecer antes de la pista, pero no siempre
  if (st === 'design' && p.hidden) {
    const smell = 0.25 + 0.05 * facLevel(t, 'windTunnel');
    p.confidence = clamp(p.confidence + (p.hidden.corr === 'ok' ? rndRange(s, -0.03, 0.1) : chance(s, smell) ? -rndRange(s, 0.1, 0.3) : rndRange(s, -0.02, 0.06)), 0.2, 0.97);
  }
}
function charge(s: GameState, t: Team, p: DevProject): void {
  const due = p.costM * (p.workDone / p.workTotal) - p.spentM;
  if (due <= 0.0005) return;
  addLedger(s, t.id, 'development', -due, { inCap: true, noteKey: 'led.development' }); p.spentM += due;
}
export function projectsWeek(s: GameState): void {
  for (const id of s.teamOrder) {
    const t = s.teams[id]!;
    for (const p of inDesign(t)) { charge(s, t, p); refreshEta(s, t, p); }
    const ym = s.date.slice(0, 7);
    if (t.isPlayer && s.flags['tech:noMoneyWarn'] !== ym && inDesign(t).some(p => p.blocked === 'noMoney')) { s.flags['tech:noMoneyWarn'] = ym; mail.noMoney(s, 'el desarrollo de esta semana'); }
  }
}

function finishDesign(s: GameState, t: Team, p: DevProject): void {
  charge(s, t, p);
  const h = p.hidden ?? { mult: 1, corr: 'ok' as const, factor: 1 };
  if (p.forYear > s.year) {
    addKnowledge(t, p, h.mult * (h.corr === 'ok' ? 1 : 0.6)); p.stage = 'done'; p.progress = 1; p.closedOn = s.date; prune(t);
    return;
  }
  const crashTest = needsCrash(p);
  if (crashTest) {
    addLedger(s, t.id, 'development', -0.12, { inCap: true, noteKey: 'led.crashTest' });
    if (chance(s, clamp(0.16 - 0.01 * facLevel(t, 'designOffice') + (p.focus === 'weight' ? 0.08 : 0) + (p.rush ? 0.05 : 0), 0.03, 0.4))) {
      const days = rndInt(s, 12, 20), extra = 0.25;
      p.workDone = clamp(p.workTotal - (days / 7) * Math.min(p.engineers, PARTS[p.type].optEng[p.ambition]), 0.7 * p.workTotal, 0.97 * p.workTotal);
      p.costM += extra; p.blocked = 'homologation'; refreshEta(s, t, p);
      if (t.isPlayer) mail.crashTestFailed(s, p, days, extra);
      return;
    }
  }
  const d = buildDesign(s, t, p), base = t.designs.find(x => x.id === d.baseId), qty = p.qty ?? DEFAULT_QTY;
  t.designs.push(d); p.designId = d.id; p.stage = 'manufacture'; p.progress = 1;
  p.eta = orderUnits(s, t, d, qty, p.rush, crashTest ? 9 : 0);
  const tech = t.tech!, li = tech.lessons.findIndex(l => l.type === p.type);
  if (li >= 0 && !p.trackType) tech.lessons.splice(li, 1);
  if (p.ambition === 'concept') {
    const k = h.corr === 'ok' ? 1 : h.corr === 'partial' ? 0.4 : 0;
    for (const a in SHARE[p.type]) { const x = a as Area; if (x !== 'weightOver') tech.ceiling[x] = Math.min(112, (tech.ceiling[x] ?? 90) + CONCEPT_CEILING * SHARE[p.type][x]! * 2 * k); }
  }
  addKnowledge(t, p, 0.15); // lo de este año también enseña para el que viene
  const gain = lapValue(p.expected, { race: true, circuit: kitCircuit(p.trackType) });
  if (t.isPlayer) mail.designDone(s, d, qty, p.eta, gain, p.confidence);
  const why: Explanation[] = [
    { key: facLevel(t, 'windTunnel') >= 7 ? 'dev.tunnel' : 'dev.cfd', weight: facLevel(t, 'windTunnel') >= 7 ? 1 : -1 },
    { key: t.atr.pct >= 100 ? 'dev.manyHours' : 'dev.fewHours', weight: t.atr.pct >= 100 ? 1 : -1, vars: { n: t.atr.pct } },
  ];
  if (p.rush) why.push({ key: 'dev.rushed', weight: -1 });
  if (p.ambition !== 'minor' && gain < 0.05) why.push({ key: 'dev.diminishing', weight: -1 });
  if (t.isPlayer) explain(s, `tech:${d.id}`, why);
  log(s, 'tech', `${t.id}: ${d.name} (${p.ambition}/${p.focus}) promete ${gain.toFixed(3)} s, real ${lapValue(addStats(d.stats, base?.stats ?? {}, -1), { race: true }).toFixed(3)} (${h.corr})`);
  prune(t);
}

function buildDesign(s: GameState, t: Team, p: DevProject): PartDesign {
  const base = bestDesign(t, p.type), h = p.hidden ?? { mult: 1, corr: 'ok' as const, factor: 1 };
  const theo = theoreticalGain(s, t, { type: p.type, ambition: p.ambition, focus: p.focus, legalityRisk: p.legalityRisk ?? 0, ...(p.trackType ? { trackType: p.trackType } : {}) });
  const real: PartStats = {}, prom: PartStats = {};
  for (const a in theo) {
    const x = a as Area, v = theo[x]!;
    prom[x] = p.trackType ? v : p.expected[x] ?? v;
    real[x] = x === 'weightOver' ? v * normal(s, 1, 0.15) : v > 0 ? v * h.mult * h.factor * normal(s, 1, 0.08) : v;
  }
  const n = t.designs.filter(d => d.type === p.type && d.year === s.year && d.trackType === p.trackType).reduce((m, d) => Math.max(m, d.version), 0) + 1;
  return {
    id: newId(s, 'd'), type: p.type, year: s.year, version: n, name: `${PART_SHORT[p.type]} ${p.trackType === 'low' ? 'de baja carga' : p.trackType === 'high' ? 'de alta carga' : `espec. ${n}`}`,
    stats: roundStats(addStats(base?.stats ?? {}, real)), expected: roundStats(addStats(base ? believed(base) : {}, prom)), correlated: h.corr === 'ok', verified: 0,
    weightKg: Math.round((PARTS[p.type].weightKg + (real.weightOver ?? 0)) * 10) / 10,
    reliability: Math.round(clamp((p.rush ? 70 : 80) + (p.focus === 'reliability' ? 8 : p.focus === 'peak' ? -5 : 0) + normal(s, 0, 3) + (facLevel(t, 'factory') - 6), 35, 98)),
    unitCostM: Math.round(unitCostM(s, t, p.type, false) * (p.ambition === 'concept' ? 1.2 : 1) * (p.focus === 'weight' ? 1.25 : 1) * 1000) / 1000, buildDays: PARTS[p.type].buildDays, createdOn: s.date,
    legality: Math.round(clamp(97 - 62 * (p.legalityRisk ?? 0) + normal(s, 0, 3), 5, 100)), ...(p.trackType ? { trackType: p.trackType } : {}), focus: p.focus, ambition: p.ambition,
    ...(base ? { baseId: base.id } : {}), ...(p.rush ? { rushed: true } : {}), ...(needsCrash(p) ? { homologatedOn: s.date } : {}),
  };
}
/** Diferencia lista para mostrar entre un diseño y otro (o su base), según lo que el equipo cree. */
export function designDelta(s: GameState, team: TeamId, id: Id, against?: Id): { delta: PartStats; lapS: number } {
  const t = s.teams[team]!, d = t.designs.find(x => x.id === id), b = t.designs.find(x => x.id === (against ?? d?.baseId));
  if (!d || !b) return { delta: {}, lapS: 0 };
  const delta = roundStats(addStats(believed(d), believed(b), -1), 2);
  return { delta, lapS: lapValue(delta, { race: true, circuit: kitCircuit(d.trackType) }) };
}
export function hireFor(s: GameState, team: TeamId, delta: number, capacity: number): ActionResult {
  const t = s.teams[team]!, d = Math.round(delta);
  if (!d) return fail('No hay cambios para aplicar.');
  // el personal de apoyo acompaña al plantel: si no, cada alta dejaba corto el presupuesto de sueldos y la gente se iba sola
  const plan = t.finance.budgetPlan, follow = (): void => { if (typeof plan.salStaff === 'number' && t.engineers > 0) plan.salStaff = Math.round(plan.salStaff * (1 + d / t.engineers) * 100) / 100; };
  if (d > 0) {
    if (biz.frozen(s, team)) return fail('El equipo está en administración: no se puede contratar.');
    if (t.engineers + d > capacity) return fail(`La sede no da para más de ${capacity} ingenieros. Hay que ampliarla.`);
    if (!biz.canSpend(s, team, d * 0.035, true)) return fail('No hay fondos para sumar gente.');
    addLedger(s, team, 'salEngineers', -d * 0.035, { inCap: true, noteKey: 'led.hiring' }); follow(); t.engineers += d;
    return ok();
  }
  if (t.engineers + d < 60) return fail('Con menos de 60 ingenieros no se puede sostener el auto.');
  addLedger(s, team, 'salEngineers', d * 0.05, { inCap: false, noteKey: 'led.severance' }); follow(); t.engineers += d;
  if (t.isPlayer && -d >= 15) s.climate.factoryMorale = clamp(s.climate.factoryMorale + d * 0.12, 0, 100);
  return ok();
}
