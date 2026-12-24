/**
 * Modelo de estrategia: arma tablas de tiempo por stint con el modelo real de neumáticos y busca la mejor secuencia de paradas
 * (programación dinámica por secuencia de compuestos). Lo usan el planificador previo, la IA en vivo y las predicciones del muro.
 * Trabaja con la goma tal como la ESTIMA el equipo (`belief`), no con la verdad.
 */
import type { Compound, RawCircuit, TyreSet } from '../types/data';
import type { PaceMode, SessionConfig, SessionEntry, SessionRules, StrategyPlan, TyreSetState } from '../types/session';
import { clamp } from '../util/math';
import { cleanLap, fuelPerLap, fuelTimePerKg, paceModeDelta, pitLoss } from './pace';
import { tyreCliffWear, tyrePace, tyreWearPerLap, warmupLoss } from './tyres';

export type Slick = 'S' | 'M' | 'H';
export const SLICKS: readonly Slick[] = ['S', 'M', 'H'];
export const isSlick = (k: TyreSet): k is Slick => k === 'S' || k === 'M' || k === 'H';
/** cuánto cree el equipo que se gasta cada goma respecto de lo real (1 = lo ve perfecto) */
export type Belief = Record<Slick, number>;
export const TRUE_BELIEF: Belief = { S: 1, M: 1, H: 1 };
export interface TyreNow { kind: TyreSet; compound?: Compound; wear: number; age: number; set?: string }
/** water = agua efectiva en la línea */
export interface Cond { track: number; air: number; water: number }

/** compuesto real de cada letra este fin de semana; `compounds` viene [duro, medio, blando] */
export const compoundOf = (cfg: Pick<SessionConfig, 'compounds'>, k: TyreSet): Compound | undefined => (k === 'H' ? cfg.compounds[0] : k === 'M' ? cfg.compounds[1] : k === 'S' ? cfg.compounds[2] : undefined);
export const tyreOf = (cfg: Pick<SessionConfig, 'compounds'>, s: Pick<TyreSetState, 'id' | 'kind' | 'compound' | 'wear' | 'ageLaps'>): TyreNow => {
  const c = s.compound ?? compoundOf(cfg, s.kind); return { kind: s.kind, ...(c ? { compound: c } : {}), wear: s.wear, age: s.ageLaps, set: s.id };
};

export class StratModel {
  readonly N: number; readonly circuit: RawCircuit; readonly rules: SessionRules; readonly fuelLap: number; readonly fuelSec: number;
  readonly loss: { green: number; vsc: number; sc: number };
  constructor(readonly cfg: SessionConfig, laps?: number) {
    this.N = laps ?? cfg.laps ?? cfg.circuit.laps; this.circuit = cfg.circuit; this.rules = cfg.rules; this.fuelLap = fuelPerLap(cfg); this.fuelSec = fuelTimePerKg(cfg);
    this.loss = { green: pitLoss(cfg, 'green'), vsc: pitLoss(cfg, 'vsc'), sc: pitLoss(cfg, 'sc') };
  }
  fuelAt(lap: number): number { return Math.max(1, (this.N - lap + 1) * this.fuelLap); }
  /** s/vuelta respecto de C3 nuevo en seco */
  pace(e: SessionEntry, t: TyreNow, c: Cond): number {
    return tyrePace({ kind: t.kind, ...(t.compound ? { compound: t.compound } : {}), wear: t.wear, ageLaps: t.age, trackTemp: c.track, wetness: c.water, dryLine: 0, entry: e, circuit: this.circuit });
  }
  wear(e: SessionEntry, t: TyreNow, c: Cond, lap: number, mode: PaceMode = 3): number {
    return tyreWearPerLap({ kind: t.kind, ...(t.compound ? { compound: t.compound } : {}), trackTemp: c.track, wetness: c.water, fuelKg: this.fuelAt(lap), pace: mode, entry: e, circuit: this.circuit });
  }
  cliff(k: TyreSet, comp?: Compound): number { return tyreCliffWear(k, comp); }
  warm(e: SessionEntry, k: TyreSet, comp: Compound | undefined, c: Cond): number { return warmupLoss({ kind: k, ...(comp ? { compound: comp } : {}), trackTemp: c.track, airTemp: c.air, entry: e }); }
  /** vuelta limpia media con goma C3 nueva */
  clean(e: SessionEntry, c: Cond, lap = Math.round(this.N / 2)): number { return cleanLap(this.cfg, e, { kind: 'M', compound: 'C3', wear: 0, trackTemp: c.track, wetness: 0, dryLine: 0, fuelKg: this.fuelAt(lap), rubber: 0.75 }); }
  modeDelta(m: PaceMode): { pace: number; wear: number; fuel: number } { return paceModeDelta[m]; }
  /** probabilidad de SC (o VSC, que vale menos) en una vuelta cualquiera */
  get neutralPerLap(): number { return (-Math.log(1 - clamp(this.circuit.scProb, 0, 0.95)) - 0.6 * Math.log(1 - clamp(this.circuit.vscProb, 0, 0.95))) / this.N; }
}

/** acumulado de s perdidos por goma en un stint que arranca en `fromLap`; índice = vueltas dadas */
export function stintTable(m: StratModel, e: SessionEntry, t: TyreNow, c: Cond, fromLap: number, laps: number, belief: Belief, mode: PaceMode = 3): Float64Array {
  const out = new Float64Array(laps + 1), b = isSlick(t.kind) ? belief[t.kind] : 1, x: TyreNow = { ...t }, w0 = m.wear(e, x, c, fromLap, mode), w1 = m.wear(e, x, c, Math.min(m.N, fromLap + laps), mode), lim = m.cliff(t.kind, t.compound) + 0.08;
  for (let i = 0; i < laps; i++) {
    out[i + 1] = out[i]! + m.pace(e, x, c) + Math.max(0, x.wear - lim) * 120; // ningún muro planifica correr en las lonas
    x.wear = Math.min(1.3, x.wear + b * (w0 + ((w1 - w0) * i) / Math.max(1, laps))); x.age++;
  }
  return out;
}
/** vueltas que le quedan a una goma hasta la caída */
export function lapsToCliff(m: StratModel, e: SessionEntry, t: TyreNow, c: Cond, lap: number, belief: Belief = TRUE_BELIEF, mode: PaceMode = 3): number {
  const lim = m.cliff(t.kind, t.compound), b = isSlick(t.kind) ? belief[t.kind] : 1, per = b * m.wear(e, t, c, Math.min(m.N, lap + 6), mode);
  return Math.max(0, Math.min(99, Math.floor((lim - t.wear) / Math.max(1e-4, per))));
}

export interface OptInput {
  entry: SessionEntry; belief: Belief; cond: Cond;
  /** vuelta que arranca (1 = largada); quedan N - lap + 1 */
  lap: number;
  /** goma puesta; sin ella (antes de largar) se elige también la primera */
  cur?: TyreNow;
  sets: readonly TyreSetState[]; usedCompounds: ReadonlySet<Compound>; rainUsed: boolean; stopsDone: number;
  maxStops: number;
  /** pérdida si entra YA (SC/VSC); si falta, vale la normal */
  lossNow?: number;
  /** s que cuesta volver al tráfico si para en esa vuelta */
  traffic?: (lap: number) => number;
  /** valor de seguir con una parada pendiente (chance de parar barato bajo SC), s por vuelta */
  option?: number;
  startOnly?: Slick;
  /** 'now' = la primera parada es esta vuelta sí o sí; 'later' = esta vuelta no se para */
  first?: 'now' | 'later';
  /** s extra por cada parada (riesgo de una mala parada) */
  stopRisk?: number;
}
export interface OptPlan { kinds: TyreSet[]; /** vuelta en que termina cada stint: la parada es al final de esa vuelta */ ends: number[]; sets: string[]; cost: number; stops: number; margin: number }

const BUCKETS = 5, INF = 1e9;
/** s que vale la goma de largada por agarre en los primeros metros */
const LAUNCH: Record<Slick, number> = { S: -1.1, M: 0, H: 1.3 };
/** guarda tablas por auto y condiciones para no recalcular el modelo de goma en cada consulta */
export class TableCache {
  private readonly map = new Map<string, Float64Array>(); private key = '';
  constructor(private readonly m: StratModel, private readonly e: SessionEntry) {}
  get(t: TyreNow, c: Cond, b: Belief, bucket: number): Float64Array {
    const k = `${Math.round(c.track / 4)}|${b.S.toFixed(1)}|${b.M.toFixed(1)}|${b.H.toFixed(1)}`; if (k !== this.key) { this.map.clear(); this.key = k; }
    const id = `${t.kind}|${Math.round(t.wear * 20)}|${bucket}`; let v = this.map.get(id);
    if (!v) this.map.set(id, (v = stintTable(this.m, this.e, t, { ...c, water: 0 }, 1 + Math.round((bucket * this.m.N) / BUCKETS), this.m.N, b)));
    return v;
  }
}

/** Mejores planes en seco desde el estado dado, uno por secuencia de compuestos, ordenados por costo. */
export function optimise(m: StratModel, q: OptInput, cache = new TableCache(m, q.entry)): OptPlan[] {
  const R = m.N - q.lap + 1; if (R < 1) return [];
  const c: Cond = { ...q.cond, water: 0 }, avail: Record<Slick, TyreSetState[]> = { S: [], M: [], H: [] };
  for (const s of q.sets) if (!s.returned && isSlick(s.kind) && s.wear < 0.45 && s.id !== q.cur?.set) avail[s.kind].push(s);
  for (const k of SLICKS) avail[k].sort((a, b) => a.wear - b.wear || a.ageLaps - b.ageLaps);
  const race = m.cfg.kind === 'RACE', need = race && !q.rainUsed && !(q.cur && !isSlick(q.cur.kind)) ? m.rules.mandatoryCompounds : 1, minStops = race ? Math.max(0, m.rules.minStops - q.stopsDone) : 0;
  const warm: Record<Slick, number> = { S: 0, M: 0, H: 0 }; for (const k of SLICKS) if (avail[k].length) warm[k] = m.warm(q.entry, k, compoundOf(m.cfg, k), c);
  const tabCur = q.cur ? stintTable(m, q.entry, q.cur, c, q.lap, R, q.belief) : null, option = q.option ?? 0, extra = q.stopRisk ?? 0, out: OptPlan[] = [];
  const minLen = R < 14 ? 1 : Math.max(4, Math.round(m.N * 0.09));
  const solve = (kinds: TyreSet[]): void => {
    const J = kinds.length; if (J - 1 < minStops || (J === 1 && q.first === 'now')) return;
    const comps = new Set(q.usedCompounds); for (const k of kinds) { const x = compoundOf(m.cfg, k); if (x) comps.add(x); }
    if (comps.size < need) return;
    const sets: string[] = [], tabs: Float64Array[][] = [], seen: Record<string, number> = {};
    for (let j = 0; j < J; j++) {
      if (j === 0 && q.cur) { sets.push(q.cur.set ?? ''); tabs.push([]); continue; }
      const k = kinds[j] as Slick, n = seen[k] ?? 0, s = avail[k][n]; if (!s) return; seen[k] = n + 1; sets.push(s.id);
      const t = tyreOf(m.cfg, s), ts: Float64Array[] = []; for (let b = 0; b < BUCKETS; b++) ts.push(cache.get(t, c, q.belief, b)); tabs.push(ts);
    }
    // f[j][l]: costo mínimo de haber cerrado el stint j a las l vueltas
    let prev = new Float64Array(0); const from: Int16Array[] = [], first = q.cur ? (q.first === 'later' ? 2 : 1) : minLen, lastFirst = q.first === 'now' ? 1 : R - 1;
    for (let j = 0; j < J; j++) {
      const f = new Float64Array(R + 1).fill(INF), bk = new Int16Array(R + 1), last = j === J - 1;
      if (j === 0) { const T = tabCur ?? tabs[0]![0]!; for (let l = last ? R : first; l <= (last ? R : lastFirst); l++) f[l] = T[l]! - (last ? 0 : option * l) + (q.cur ? 0 : LAUNCH[kinds[0] as Slick]); }
      else for (let l0 = 1; l0 < R; l0++) {
        const p = prev[l0]!; if (p >= INF) continue;
        const lap = q.lap + l0, tab = tabs[j]![Math.min(BUCKETS - 1, Math.round(((lap - 1) * BUCKETS) / m.N))]!, k = kinds[j] as Slick;
        const stop = p + (q.lossNow !== undefined && l0 === 1 ? q.lossNow : m.loss.green) + extra + warm[k] + (q.traffic ? q.traffic(lap) : 0);
        for (let l = last ? R : l0 + minLen; l <= (last ? R : R - 1); l++) { const v = stop + tab[l - l0]! - (last ? 0 : option * (l - l0)); if (v < f[l]!) { f[l] = v; bk[l] = l0; } }
      }
      prev = f; from.push(bk);
    }
    const cost = prev[R]!; if (cost >= INF) return;
    const ends = new Array<number>(J); let l = R; for (let j = J - 1; j >= 0; j--) { ends[j] = q.lap + l - 1; l = from[j]![l]!; }
    out.push({ kinds, ends, sets, cost, stops: J - 1, margin: 0 });
  };
  const grow = (kinds: TyreSet[]): void => { solve(kinds); if (kinds.length - 1 < q.maxStops) for (const k of SLICKS) if (avail[k].length) grow([...kinds, k]); };
  if (q.cur) grow([q.cur.kind]); else for (const k of SLICKS) if (avail[k].length && (!q.startOnly || q.startOnly === k)) grow([k]);
  out.sort((a, b) => a.cost - b.cost);
  const best = out[0]?.cost ?? 0; for (const p of out) p.margin = p.cost - best;
  return out;
}

const NAME: Record<TyreSet, string> = { S: 'blando', M: 'medio', H: 'duro', I: 'intermedio', W: 'lluvia' };
export const planLabel = (kinds: readonly TyreSet[]): string => { const n = kinds.length - 1; return `${n === 0 ? 'Sin parar' : n === 1 ? '1 parada' : `${n} paradas`}: ${kinds.map((k) => NAME[k]).join(' – ')}`; };

/** riesgo 0-1: qué tan cerca de la caída llega cada stint si la goma dura un 15 % menos, más el de cada parada y el de quedar en tráfico */
export function planRisk(m: StratModel, e: SessionEntry, p: Pick<OptPlan, 'kinds' | 'ends' | 'stops'>, lap: number, c: Cond, belief: Belief, cur?: TyreNow): number {
  let r = 0, from = lap; const worse: Belief = { S: belief.S * 1.15, M: belief.M * 1.15, H: belief.H * 1.15 };
  p.kinds.forEach((k, j) => {
    const comp = compoundOf(m.cfg, k), t: TyreNow = j === 0 && cur ? cur : { kind: k, ...(comp ? { compound: comp } : {}), wear: 0, age: 0 }, life = lapsToCliff(m, e, t, { ...c, water: 0 }, from, worse);
    r = Math.max(r, clamp((p.ends[j]! - from + 1 - life * 0.85) / Math.max(3, life * 0.35), 0, 1)); from = p.ends[j]! + 1;
  });
  return clamp(0.08 + 0.7 * r + 0.05 * p.stops + clamp((40 - m.circuit.overtaking) / 80, 0, 0.4) * Math.max(0, p.stops - 1), 0.02, 1);
}
export const toPlan = (p: OptPlan, id: string, risk: number, expected: number, cfg: Pick<SessionConfig, 'compounds'>, pace: PaceMode = 3): StrategyPlan => ({
  id, label: planLabel(p.kinds), expectedTime: expected, risk,
  stints: p.kinds.map((k, j) => { const comp = compoundOf(cfg, k); return { set: p.sets[j]!, kind: k, ...(comp ? { compound: comp } : {}), endLap: p.ends[j]!, pace }; }),
});
/** tráfico previsto si se para temprano, antes de que el pelotón se estire */
export const preTraffic = (m: StratModel) => (lap: number): number => 4.2 * (1 - m.circuit.overtaking / 115) * Math.max(0, 1 - lap / (0.42 * m.N));
/** s por vuelta que vale demorar la parada por si sale un SC */
export const optionValue = (m: StratModel): number => m.neutralPerLap * (m.loss.green - m.loss.sc) * 0.55;
/** s esperados que se pierden por paradas malas */
export const stopRiskOf = (e: SessionEntry): number => e.crew.errorProb * 7 + e.crew.stopSigma * 0.4;

/** 3-5 planes distintos y razonables, del mejor al peor */
export function pickPlans(all: readonly OptPlan[], n = 5, maxMargin = 22): OptPlan[] {
  const out: OptPlan[] = [], sig = (p: OptPlan): string => p.kinds.join(''), fam = (p: OptPlan): string => p.kinds[0]! + [...p.kinds].sort().join('');
  const push = (p?: OptPlan): void => { if (p && out.length < n && !out.some((x) => sig(x) === sig(p))) out.push(p); };
  push(all[0]);
  for (const s of [1, 2, 3, 0]) push(all.find((p) => p.stops === s && p.margin < (s === 0 ? 8 : maxMargin)));
  for (const k of SLICKS) push(all.find((p) => p.kinds[0] === k && p.margin < maxMargin * 0.7));
  for (const p of all) { if (p.margin > maxMargin) break; if (!out.some((x) => fam(x) === fam(p))) push(p); }
  return out.sort((a, b) => a.cost - b.cost);
}

/** Planes antes de largar (pantalla de estrategia y motor). `belief` = lo que el equipo cree del desgaste. */
export function racePlans(cfg: SessionConfig, e: SessionEntry, belief: Belief = TRUE_BELIEF, cond: Cond = { track: 35, air: 23, water: 0 }, m = new StratModel(cfg)): StrategyPlan[] {
  const start = e.startSet ? e.tyreSets.find((s) => s.id === e.startSet) : undefined, base = m.clean(e, cond) * m.N;
  const all = optimise(m, { entry: e, belief, cond, lap: 1, sets: e.tyreSets, usedCompounds: new Set(), rainUsed: false, stopsDone: 0, maxStops: cfg.kind === 'SPRINT' ? 1 : 3, traffic: preTraffic(m), option: optionValue(m), stopRisk: stopRiskOf(e), ...(start && isSlick(start.kind) ? { startOnly: start.kind } : {}) });
  return pickPlans(all).map((p, i) => toPlan(p, `p${i + 1}`, planRisk(m, e, p, 1, cond, belief), base + p.cost, cfg));
}
