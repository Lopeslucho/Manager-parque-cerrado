/**
 * El auto del año próximo: porcentaje de foco, saber por área, filosofía (I7) y presentación.
 * La filosofía se elige entre julio y octubre con datos incompletos; fija el techo por área y sesga la correlación, y recién se sabe si salió bien
 * cuando el auto pisa los tests. Los once equipos juegan la misma lotería.
 */
import type { ActionResult, GameState, PartDesign, PartStats, Team } from '../../types/game';
import type { TechApi } from '../../types/api';
import { addDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { normal } from '../../util/rng';
import { addInbox, addLedger, addMoment, aiQuality, allTeams, fail, isShutdown, log, logDecision, ok, newId, staffOf } from '../common';
import { atrWeekly } from './atr';
import { activeProjects, addKnowledge, productivity, quality } from './develop';
import { facLevel } from './facilities';
import { ensureFit, unitCostM } from './factory';
import { biz } from './finance';
import { lapValue } from './lapgain';
import { puCarStats, puRatingsFor, specLevel, staffStats } from './level';
import { mail, news, PART_SHORT, topAreas } from './mails';
import { addStats, AREAS, PACE_AREAS, PART_TYPES, PARTS, roundStats, SHARE, type Area } from './parts';

export type ConceptId = 'bold' | 'balanced' | 'safe';
interface ConceptSpec {
  /** puntos de techo */ ceiling: number; /** desvío de la sorpresa, en puntos */ sd: number; /** media de la sorpresa */ mean: number;
  /** chance de que el concepto sea un callejón sin salida */ flop: number; costM: number; weeks: number;
  /** puntos por área que define la filosofía */ bias: PartStats; noteKeys: string[];
}
export const CONCEPTS: Record<ConceptId, ConceptSpec> = {
  bold: { ceiling: 3.6, sd: 1.4, mean: 0.7, flop: 0.35, costM: 3.2, weeks: 8, bias: { aeroMid: 1.2, aeroHigh: 1.6, following: -2.5, tyreWarm: -1.5, reliability: -3, cooling: -2 }, noteKeys: ['concept.bold.ceiling', 'concept.bold.window', 'concept.bold.correlation'] },
  balanced: { ceiling: 1, sd: 0.8, mean: 0.2, flop: 0.1, costM: 1.6, weeks: 5, bias: {}, noteKeys: ['concept.balanced.ceiling', 'concept.balanced.room'] },
  safe: { ceiling: -2.5, sd: 0.55, mean: 0.5, flop: 0.02, costM: 0.6, weeks: 3, bias: { reliability: 2.5, tyreDeg: 0.8, cooling: 1, aeroHigh: -0.8 }, noteKeys: ['concept.safe.ceiling', 'concept.safe.reliable', 'concept.safe.cheap'] },
};
const FLOP_POINTS = 2.8;
/** Nivel al que arranca, por área, el mejor auto del año anterior antes de sumar lo aprendido. */
const CARRY_TOP = 80;
/** Parte de la distancia al mejor que se recorta copiando en un invierno. */
const COPY = 0.4;
/** Con reglamento nuevo nadie sabe nada: las sorpresas son más grandes, pero el orden no se da vuelta (2009, 2014, 2022 y 2026: 3 saltos de 5 puestos o más en unos 40 equipos). 1 = reglamento estable. */
const wildness = (keep: number | undefined): number => 1 + 0.6 * Math.max(0, 1 - (keep ?? 1));
/** Riesgo de callejón sin salida según quién lo diseña y con qué herramientas. */
export function flopRisk(s: GameState, t: Team, id: ConceptId): number {
  const a = staffOf(s, t.id, 'headAero')?.attrs.aero ?? 55, inn = staffOf(s, t.id, 'technicalDirector')?.attrs.innovation ?? 55;
  return clamp(CONCEPTS[id].flop * (1 - 0.012 * (a - 76) - 0.008 * (inn - 74) - 0.05 * (facLevel(t, 'windTunnel') - 7)), 0.01, 0.5);
}
const switchable = (s: GameState): boolean => { const m = Number(s.date.slice(5, 7)); return m >= 7 && m <= 12; };
export function conceptOptionsFor(s: GameState, t: Team): ReturnType<TechApi['conceptOptions']> {
  if (!switchable(s)) return [];
  const cur = t.nextCar.concept, sw = cur && !cur.revealed ? cur : undefined;
  return (['bold', 'balanced', 'safe'] as ConceptId[]).map(id => {
    const c = CONCEPTS[id], extra = sw && sw.id !== id ? 1 : 0;
    return {
      id, titleKey: `concept.${id}.title`, upside: Math.round((lapValue(Object.fromEntries(PACE_AREAS.map(a => [a, 1])) as PartStats) * (c.mean + c.sd + Math.max(0, c.ceiling) * 0.45)) * 100) / 100,
      risk: Math.round(clamp(flopRisk(s, t, id) + (c.sd > 1.5 ? 0.12 : 0.03), 0, 1) * 100) / 100,
      costM: Math.round((c.costM + extra * (3.2 + 0.8 * (sw?.switched ?? 0))) * 10) / 10, weeks: extra ? 7 : c.weeks, noteKeys: extra ? [...c.noteKeys, 'concept.switch.cost'] : c.noteKeys,
    };
  });
}
export function chooseConceptFor(s: GameState, t: Team, id: ConceptId): ActionResult {
  if (!CONCEPTS[id]) return fail('Esa filosofía no existe.');
  if (!switchable(s)) return fail('La filosofía del auto nuevo se define entre julio y octubre.');
  const o = conceptOptionsFor(s, t).find(x => x.id === id)!, cur = t.nextCar.concept && !t.nextCar.concept.revealed ? t.nextCar.concept : undefined;
  if (cur?.id === id) return fail('Ya están trabajando con esa filosofía.');
  if (!biz.canSpend(s, t.id, o.costM, true)) return fail(`No hay fondos: cuesta ${o.costM.toFixed(1).replace('.', ',')} M.`);
  if (cur && Number(s.date.slice(5, 7)) === 12) return fail('En diciembre ya se están laminando las piezas: es tarde para cambiar de filosofía.');
  addLedger(s, t.id, 'development', -o.costM, { inCap: true, noteKey: cur ? 'led.conceptSwitch' : 'led.concept' });
  if (cur) for (const a in t.nextCar.knowledge) t.nextCar.knowledge[a as Area]! *= 0.8; // siete semanas de trabajo a la basura
  t.nextCar.concept = { id, chosenOn: s.date, switched: cur ? cur.switched + 1 : 0 };
  if (t.isPlayer) {
    for (const r of s.decisions) if (r.kind === 'concept' && !r.reviewed && r.actual === undefined) { r.reviewed = true; r.verdict = 'unknown'; }
    logDecision(s, { kind: 'concept', summaryKey: 'dec.concept', vars: { concepto: id, anio: s.year + 1, ref: `concept.${s.year + 1}` }, alternatives: (['bold', 'balanced', 'safe'] as const).filter(x => x !== id), expected: { metric: 'tech.launchS', value: 0, lo: id === 'bold' ? -0.4 : id === 'safe' ? -0.08 : -0.2, hi: o.upside }, reviewOn: `${s.year + 1}-03-01` });
  }
  return ok();
}

// ───────────── Trabajo semanal ─────────────
export function setFocusFor(s: GameState, t: Team, pct: number): ActionResult {
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) return fail('El foco va de 0 a 100 %.');
  const p = Math.round(pct), was = t.nextCar.focusPct; t.nextCar.focusPct = p;
  if (t.isPlayer && Math.abs(p - was) >= 20) logDecision(s, { kind: 'focus', summaryKey: 'dec.focus', vars: { antes: was, ahora: p, anio: s.year + 1 }, expected: { metric: 'standing.team', value: s.season.teams.find(r => r.id === t.id)?.pos || t.board.targetPos }, reviewOn: addDays(s.date, 75) });
  return ok();
}
export const knowledgeAvg = (t: Team): number => PACE_AREAS.reduce((a, k) => a + (t.nextCar.knowledge[k] ?? 0), 0) / PACE_AREAS.length;
export function nextCarWeek(s: GameState): void {
  if (isShutdown(s)) return;
  for (const t of allTeams(s)) {
    const f = t.nextCar.focusPct / 100; if (f <= 0 || biz.frozen(s, t.id) || t.finance.cashM < -15) continue;
    const wk = atrWeekly(s, t.id), runs = Math.min(wk.runs * f, t.atr.runsLeft), cfd = Math.min(wk.cfd * f, t.atr.cfdLeft);
    t.atr.runsLeft -= runs; t.atr.cfdLeft -= cfd;
    const prod = productivity(s, t), full = (0.55 * (t.engineers * f) / 72 + 0.45 * runs / 12) * prod;
    // sin margen en el tope se sigue con lo que hay en casa: sin modelos nuevos ni contratados
    const paid = biz.spare(s, t.id, 0.21 * full), effort = paid ? full : full * 0.45;
    addLedger(s, t.id, 'development', -(paid ? 0.21 : 0.07) * effort, { inCap: true, noteKey: 'led.nextCar' });
    for (const a of PACE_AREAS) {
      const k = t.nextCar.knowledge[a] ?? 0, q = a === 'mech' || a === 'reliability' || a === 'brakes' ? quality(s, t, 'suspension') : quality(s, t, 'floor');
      t.nextCar.knowledge[a] = clamp(k + 1.55 * effort * q * (1 - k / 112), 0, 100);
    }
    t.nextCar.knowledge.weightOver = clamp((t.nextCar.knowledge.weightOver ?? 0) + 1.3 * effort * (1 - (t.nextCar.knowledge.weightOver ?? 0) / 112), 0, 100);
  }
}
/** Julio: se abre la decisión. Fin de octubre: si nadie eligió, la toma el director técnico. */
export function conceptMonth(s: GameState): void {
  const m = Number(s.date.slice(5, 7)); if (m < 7) return;
  for (const t of allTeams(s)) {
    if (m === 7 && t.nextCar.concept?.revealed !== false && t.nextCar.concept && Number(t.nextCar.concept.chosenOn.slice(0, 4)) < s.year) delete t.nextCar.concept;
    if (t.nextCar.concept) continue;
    if (t.isPlayer) {
      const td = staffOf(s, t.id, 'technicalDirector');
      if (m === 7) addInbox(s, {
        kind: 'staff', from: td?.name ?? 'Dirección técnica', fromRole: 'Dirección técnica', subject: `Hay que definir la filosofía del auto ${s.year + 1}`,
        body: `Tenemos tres caminos sobre la mesa. Uno apunta alto, con una ventana de funcionamiento angosta: si sale, peleamos arriba; si no, el túnel nos va a mentir medio año. Otro evoluciona lo que ya entendemos. El tercero es barato y confiable, y tiene menos para crecer.\n\nLa puerta está abierta hasta fin de octubre. Cuanto antes lo definas, más semanas de trabajo útil. Hasta los tests no vamos a saber si acertamos.`,
        link: { screen: 'nextCar' },
      });
      if (m >= 11) { if (!chooseConceptFor(s, t, 'balanced').ok && !chooseConceptFor(s, t, 'safe').ok) inheritConcept(s, t); addInbox(s, { kind: 'staff', from: td?.name ?? 'Dirección técnica', fromRole: 'Dirección técnica', subject: `Definimos nosotros el concepto del auto ${s.year + 1}`, body: `No podíamos esperar más: los moldes se encargan ahora. ${t.nextCar.concept!.id === 'balanced' ? 'Fuimos por una evolución equilibrada de lo que tenemos.' : 'La caja no daba para más que un concepto conservador, sobre la base del auto actual.'}`, link: { screen: 'nextCar' } }); }
    } else if (m === 7 + ((t.tech?.style?.patience ?? t.aiProfile.patience) > 0.6 ? 2 : t.aiProfile.risk > 0.6 ? 0 : 1) || m >= 10) aiConcept(s, t);
  }
}
/** Lo que rinde en promedio una filosofía (puntos por área, contando el margen de crecimiento) y cuánto puede desviarse. */
export function conceptOdds(s: GameState, t: Team, id: ConceptId): { mean: number; sd: number } {
  const c = CONCEPTS[id], p = flopRisk(s, t, id), w = wildness(s.nextRegs.reset.aeroMid), hit = FLOP_POINTS * (id === 'bold' ? 1 : 0.6);
  return { mean: c.mean - p * hit + 0.3 * c.ceiling * (1 - 0.45 * p), sd: Math.sqrt((c.sd * w) ** 2 + p * (1 - p) * hit ** 2) };
}
/** Sin un peso se hereda el concepto viejo. */
const inheritConcept = (s: GameState, t: Team): void => { t.nextCar.concept = { id: 'safe', chosenOn: s.date, switched: 0 }; };
function aiConcept(s: GameState, t: Team): void {
  const pos = s.season.teams.find(r => r.id === t.id)?.pos || 6, reset = 1 - (s.nextRegs.reset.aeroMid ?? 1);
  // el que ya gana cuida lo que tiene; el que está lejos, o el que ve un reglamento nuevo, se anima más
  const fear = clamp(1.04 - 0.6 * t.aiProfile.risk + (pos <= 2 ? 0.14 : pos >= 7 ? -0.08 : 0) - reset * 0.4, 0.1, 1.2), noise = 0.45 * (1.4 - aiQuality(s));
  const best = (['bold', 'balanced', 'safe'] as ConceptId[]).map(id => { const o = conceptOdds(s, t, id); return { id, v: o.mean - fear * o.sd + normal(s, 0, noise) }; }).sort((a, b) => b.v - a.v)[0]!;
  if (!chooseConceptFor(s, t, best.id).ok && !chooseConceptFor(s, t, 'safe').ok) inheritConcept(s, t);
}

// ───────────── Auto nuevo ─────────────
/** Margen de crecimiento del concepto según cuánto se sabe del reglamento. */
export const headroom = (v: number): number => 4.5 + 0.34 * Math.max(0, 101 - v);
/**
 * Lo mismo para los autos que nacen dentro de la partida: el atrasado tiene más para encontrar, pero no tanto, y quien tiene mejor gente y túnel encuentra más.
 * Con la cuenta de 2026 repetida cada invierno la parrilla se apretaba hasta que cualquier cambio movía cinco puestos (2033-35: 6,7 % de los equipos por año; en la F1 real de 2010 a 2026, 1 a 2 %).
 */
const roomNext = (v: number, q: number): number => (7.7 + 0.2 * Math.max(0, 101 - v)) * (0.4 + 0.6 * q);

/** Reparte un nivel de auto entre las ocho piezas, descontando motor y plantel, y fabrica las unidades iniciales. */
export function installCar(s: GameState, t: Team, real: PartStats, promised: PartStats, o: { verified: boolean; chargeM?: boolean }): void {
  const fixed = addStats(staffStats(s, t.id), puCarStats(puRatingsFor(s, t.id)));
  t.designs = []; t.units = []; for (const c of t.cars) c.fitted = {};
  for (const type of PART_TYPES) {
    const st: PartStats = {}, ex: PartStats = {};
    for (const a in SHARE[type]) { const x = a as Area, k = SHARE[type][x]!; st[x] = k * ((real[x] ?? 0) - (fixed[x] ?? 0)); ex[x] = k * ((promised[x] ?? 0) - (fixed[x] ?? 0)); }
    const d: PartDesign = {
      id: newId(s, 'd'), type, year: s.year, version: 1, name: `${PART_SHORT[type]} ${s.year}`, stats: st, expected: ex, correlated: true, verified: o.verified ? 1 : 0,
      weightKg: Math.round((PARTS[type].weightKg + Math.max(0, st.weightOver ?? 0)) * 10) / 10, reliability: 80, unitCostM: Math.round(unitCostM(s, t, type, false) * 1000) / 1000, buildDays: PARTS[type].buildDays,
      createdOn: s.date, legality: Math.round(clamp(normal(s, 90 - 14 * t.aiProfile.risk, 5), 45, 100)), focus: 'balanced', ambition: 'major', homologatedOn: s.date, introducedRound: 1, ...(o.verified ? { verdict: 'ok' as const, measured: { ...st } } : {}),
    };
    t.designs.push(d);
    const n = 2 + PARTS[type].spares;
    for (let i = 0; i < n; i++) t.units.push({ id: newId(s, 'u'), designId: d.id, condition: 100, km: 0 });
    if (o.chargeM) addLedger(s, t.id, 'manufacture', -d.unitCostM * n, { inCap: true, noteKey: 'led.newCar' });
  }
  for (const c of [0, 1] as const) for (const type of PART_TYPES) { const d = t.designs.find(x => x.type === type)!, u = t.units.filter(x => x.designId === d.id)[c]!; t.cars[c].fitted[type] = u.id; u.fittedTo = c; }
  ensureFit(s, t);
}
/** Suma de aportes de las piezas del auto, para comparar contra ella durante el año. */
export const partsTotal = (t: Team): PartStats => t.designs.reduce<PartStats>((a, d) => addStats(a, d.measured ?? d.expected), {});

/** Fin de temporada: se guarda lo que se sabe del auto actual, que es la base del siguiente. */
export function closeCar(s: GameState): void {
  for (const t of allTeams(s)) s.flags[`tech:prev.${t.id}`] = JSON.stringify(roundStats(specLevel(s, t.id, 'real')));
}
export type Yardstick = { top: PartStats; mean: PartStats };
/**
 * Referencia de la parrilla al cierre del año: lo mejor en cada área (lo que todos fotografiaron) y el promedio.
 * Un 100 siempre es «lo máximo que admite ESTE reglamento»: cuando la parrilla se acerca, la FIA recorta (fondos, bordes, gomas) y la vara se corre
 * igual para todos. Por eso con reglamento estable no se llega al techo en dos años.
 */
export function yardstick(s: GameState): Yardstick {
  const all = allTeams(s).map(t => { const v = s.flags[`tech:prev.${t.id}`]; return typeof v === 'string' ? (JSON.parse(v) as PartStats) : specLevel(s, t.id, 'real'); });
  const top: PartStats = {}, mean: PartStats = {};
  for (const a of AREAS) { const l = all.map(x => x[a] ?? 55).sort((x, y) => (a === 'weightOver' ? x - y : y - x)); top[a] = (l[0]! + (l[1] ?? l[0]!)) / 2; mean[a] = l.reduce((x, y) => x + y, 0) / l.length; }
  return { top, mean };
}
/** 1 de enero: nace el auto nuevo. */
export function buildNextCar(s: GameState, t: Team, grid: Yardstick): void {
  // lo que quedó a medio hacer todavía sirve como estudio
  for (const p of activeProjects(t)) addKnowledge(t, p, 0.6 * (p.workDone / p.workTotal));
  const saved = s.flags[`tech:prev.${t.id}`], prev = typeof saved === 'string' ? (JSON.parse(saved) as PartStats) : specLevel(s, t.id, 'real'); delete s.flags[`tech:prev.${t.id}`];
  const id: ConceptId = t.nextCar.concept?.id ?? 'balanced', c = CONCEPTS[id], reset = s.regs.reset, k = t.nextCar.knowledge, tech = t.tech!;
  const wild = wildness(reset.aeroMid), flop = normal(s, 0, 1), bad = flop < invNorm(flopRisk(s, t, id));
  // tope: ni el peor fracaso ni la mejor idea valen más de ~0,8 s por vuelta
  const common = clamp(c.mean + normal(s, 0, c.sd * wild) - (bad ? FLOP_POINTS * (id === 'bold' ? 1 : 0.6) : 0), -6.5, 6.5);
  const promised: PartStats = {}, real: PartStats = {}, surprise: PartStats = {}, ceiling: PartStats = {}, qa = quality(s, t, 'floor'), qm = quality(s, t, 'suspension');
  for (const a of AREAS) {
    const p = prev[a] ?? 55;
    if (a === 'weightOver') { const w = p * (1 - 0.62 * (k.weightOver ?? 0) / 100) + (Object.keys(reset).length >= 6 ? 6 : 0.8); promised[a] = Math.max(-2, w - 0.5); real[a] = Math.max(-2, w + normal(s, id === 'bold' ? 1.2 : 0, 1.3)); surprise[a] = real[a]! - promised[a]!; continue; }
    const r = clamp(reset[a] ?? 1, 0.3, 1.1), drift = Math.max(0, grid.top[a]! * r - CARRY_TOP), kept = p * r - drift, best = grid.top[a]! * r - drift, kn = (k[a] ?? 0) / 100, q = a === 'mech' || a === 'brakes' || a === 'reliability' ? qm : qa;
    // lo aprendido cierra una parte de la distancia al ideal; con reglamento nuevo pesa mucho más
    const gap = Math.max(0, 99 - kept), phi = kn * (0.20 + 1.15 * (1 - r)) * (0.6 + 0.4 * q);
    // copiar lo que ya se vio funcionar cuesta menos que inventarlo: así se aprieta la parrilla con reglas estables
    const copy = Math.max(0, best - kept) * COPY * (0.35 + 0.65 * kn) * r;
    const base = kept + gap * phi + copy + (c.bias[a] ?? 0);
    const s1 = (a === 'reliability' ? 0.5 : 1) * common + normal(s, 0, a === 'reliability' ? 2.5 : 1.1);
    promised[a] = clamp(base + c.mean, 5, 104); real[a] = clamp(base + s1, 5, 108); surprise[a] = real[a]! - promised[a]!;
    ceiling[a] = Math.min(108, real[a]! + (roomNext(real[a]!, q) + c.ceiling) * (bad ? 0.72 : 1) * clamp(normal(s, 1, 0.12), 0.7, 1.35));
  }
  tech.ceiling = roundStats(ceiling, 2); tech.concept = Math.round((bad ? 0.55 : 1 + 0.05 * common) * 100) / 100; tech.lessons = []; tech.plan = [];
  tech.launch = { year: s.year, surprise: roundStats(surprise, 2), lapS: Math.round(lapValue(surprise, { race: true }) * 1000) / 1000, revealed: false };
  t.projects = [];
  installCar(s, t, roundStats(real), roundStats(promised), { verified: false, chargeM: true });
  tech.seasonStart = partsTotal(t);
  t.nextCar = { focusPct: t.isPlayer ? 10 : t.nextCar.focusPct > 40 ? 8 : 10, knowledge: Object.fromEntries(AREAS.map(a => [a, 0])) as PartStats, launched: true, ...(t.nextCar.concept ? { concept: { ...t.nextCar.concept, revealed: false } } : { concept: { id, chosenOn: s.date, switched: 0, revealed: false } }) };
  log(s, 'tech', `${t.id}: auto ${s.year} (${id}${bad ? ', concepto fallido' : ''}) sorpresa ${tech.launch.lapS.toFixed(2)} s`);
}
/** Cuantil normal aproximado (Acklam corto): alcanza para convertir una probabilidad en umbral. */
function invNorm(p: number): number { const t = Math.sqrt(-2 * Math.log(Math.min(p, 1 - p))), x = t - (2.30753 + 0.27061 * t) / (1 + 0.99229 * t + 0.04481 * t * t); return p < 0.5 ? -x : x; }

/** Último día de tests: el auto muestra lo que es. */
export function revealCars(s: GameState): void {
  for (const t of allTeams(s)) {
    const L = t.tech?.launch; if (!L || L.year !== s.year || L.revealed) continue;
    L.revealed = true; if (t.nextCar.concept) t.nextCar.concept.revealed = true;
    for (const d of t.designs) if (d.version === 1 && d.year === s.year) { d.verified = 1; d.measured = { ...d.stats }; d.verdict = 'ok'; }
    if (t.tech) t.tech.seasonStart = partsTotal(t);
    if (!t.isPlayer) { if (Math.abs(L.lapS) > 0.25) news(s, L.lapS > 0 ? 'testing.form' : 'testing.trouble', { equipo: t.name }, [t.id]); continue; }
    const up: PartStats = {}, down: PartStats = {}; for (const a of PACE_AREAS) { const v = L.surprise[a] ?? 0; if (v > 0.9) up[a] = v; else if (v < -0.9) down[a] = v; }
    mail.launch(s, t.chassis, Object.keys(up).length ? topAreas(up) : '', Object.keys(down).length ? topAreas(down) : '', L.lapS);
    const rec = s.decisions.find(x => x.kind === 'concept' && x.vars.ref === `concept.${s.year}` && x.actual === undefined); if (rec) { rec.actual = L.lapS; rec.causeKey = L.lapS >= 0 ? 'dev.breakthrough' : 'dev.notCorrelated'; }
    if (Math.abs(L.lapS) > 0.25) addMoment(s, 7, L.lapS > 0 ? 'moment.carHit' : 'moment.carFlop', { chasis: t.chassis, anio: s.year });
  }
}
export const testingOver = (s: GameState): boolean => { const d = s.season.testing.days; return d.length > 0 && d[d.length - 1]!.date <= s.date; };
