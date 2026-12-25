/**
 * Cerebro de estrategia. Un muro por equipo, cada uno con su calidad, sus creencias y sus dudas.
 * Decide paradas (ventana, undercut, cubrir, SC/VSC, lluvia, daño), modos de ritmo y batería, y órdenes de equipo.
 * A los autos del jugador con auto=false les ejecuta el plan, les avisa y les pregunta (decisions.ts); nunca decide por encima.
 */
import type { Compound, TyreSet } from '../types/data';
import type { CommandResult, ErsMode, FightMode, Flag, PaceMode, SessionCommand, SimEvent, StrategyPlan, TyreSetState } from '../types/session';
import { clamp } from '../util/math';
import { Decisions, type DecSave } from './decisions';
import { insightOf, whatIf, type Insight, type WhatIf, type WhatIfQ } from './insight';
import type { CarState, EngineCtx, LapInfo, StrategyBrain } from './internal';
import type { SimStop } from './lapsim';
import { compoundOf, isSlick, lapsToCliff, optimise, optionValue, pickPlans, planLabel, planRisk, racePlans, stopRiskOf, TableCache, toPlan, tyreOf, type OptInput, type OptPlan, type TyreNow } from './stratmodel';
import { Wall } from './wall';
import { CROSS } from './weather';

/** M3: reglas internas entre compañeros que vienen firmadas de pretemporada */
export interface HouseView { pitPriority: 'ahead' | 'first' | 'alternate'; swapBackAfterBadStop: boolean; racing: 'free' | 'noContact' | 'holdAfterStops' }
export type Why = 'plan' | 'tyres' | 'undercut' | 'cover' | 'sc' | 'vsc' | 'rain' | 'dry' | 'damage' | 'puncture' | 'rules' | 'bluff' | 'oppose' | 'red';
export interface Eval { now: OptPlan | null; later: OptPlan | null; /** < 0 conviene parar ya */ delta: number; set: string | null; kind: TyreSet; why: Why; loss: number; pos: number }
export interface RainCall { kind: TyreSet; set: string; /** s que se ganan cambiando ya */ gain: number; toCross: number }
interface TeamSt { order: 'free' | 'hold' | 'swap'; front: number; back: number; until: number; owed: boolean; dummy: boolean; bluffs: number }
interface Save { wall: unknown; hes: number[]; hesRain: number[]; next: number[]; fear: number[]; hold: number[]; react: { car: number; at: number }[]; opp: number[]; manual: number[]; team: TeamSt[]; guest: string; asked: boolean; told: number[]; laps: number[]; sec: number; dec: DecSave; grid: boolean }

const MAN = { pace: 1, ers: 2, fight: 4, lift: 8, over: 16 } as const;
export const ruleOf = (ctx: EngineCtx, c: CarState): HouseView => {
  return { pitPriority: 'ahead', swapBackAfterBadStop: true, racing: 'noContact', ...ctx.cfg.houseRules?.[c.entry.teamId] };
};

export class Brain implements StrategyBrain {
  readonly wall: Wall; readonly dec: Decisions; private readonly caches: TableCache[]; private planCache = new Map<number, { lap: number; v: StrategyPlan[] }>();
  private st: Save;
  constructor(readonly ctx: EngineCtx) {
    this.wall = new Wall(ctx); this.dec = new Decisions(this); this.caches = ctx.cars.map((c) => new TableCache(this.wall.m, c.entry)); const z = (v = 0): number[] => ctx.cars.map(() => v);
    this.st = { wall: null, hes: z(), hesRain: z(), next: z(2), fear: z(-1), hold: z(-1), react: [], opp: z(-1), manual: z(), team: [], guest: '', asked: false, told: z(-1), laps: [], sec: 0, dec: this.dec.save(), grid: false };
    for (let k = 0; k < this.wall.nTeams; k++) this.st.team.push({ order: 'free', front: -1, back: -1, until: -1, owed: false, dummy: false, bluffs: 0 });
  }
  private r() { return this.ctx.rng('strategy'); }
  q(c: CarState): number { return this.wall.q[c.team]!; }
  mate(c: CarState): CarState | undefined { return this.ctx.cars.find((o) => o.team === c.team && o !== c && !o.retired && !o.finished); }
  /** el jugador maneja este auto (no está en automático) */
  mine(c: CarState): boolean { return c.entry.isPlayer && !c.auto; }

  // ───────────── Antes de largar ─────────────
  init(): void {
    if (!this.ctx.isRace) return; this.wall.init(); const r = this.r();
    for (const c of this.ctx.cars) {
      if (c.entry.isPlayer) c.auto = false; this.rehes(c);
      if (c.entry.plan && c.tyreSets.some((s) => s.id === c.entry.plan!.stints[0]?.set)) { c.plan = structuredClone(c.entry.plan); continue; }
      c.plan = this.firstPlan(c, r.float());
    }
    this.gridRain(); if (this.ctx.cars.some((c) => this.mine(c))) this.dec.grid();
  }
  private rehes(c: CarState): void { const q = this.q(c), r = this.r(); this.st.hes[c.idx] = r.normal(0, 0.35 + 2.1 * (1 - q)); this.st.hesRain[c.idx] = r.normal(0.8 + 2.6 * (1 - q), 0.6 + 2.8 * (1 - q)); }
  private firstPlan(c: CarState, u: number): StrategyPlan {
    const w = this.wall, ps = racePlans(this.ctx.cfg, c.entry, w.bel[c.team]!, { ...w.cond(), water: 0 }, w.m); const t = 0.9 + 2.4 * (1 - this.q(c)), t0 = ps[0]?.expectedTime ?? 0;
    // los que largan atrás buscan algo distinto a los de adelante
    const back = (c.entry.gridPos ?? 11) > 10 ? 1.5 : 1, ws = ps.map((p) => Math.exp(-(p.expectedTime! - t0 + 1.5 * p.risk!) / (t * back))), tot = ws.reduce((a, b) => a + b, 0); let x = u * tot;
    for (let i = 0; i < ps.length; i++) { x -= ws[i]!; if (x <= 0) return ps[i]!; }
    const s = c.tyreSets.find((x) => !x.returned && x.kind === 'M') ?? c.tyreSets[0]!; return ps[0] ?? { id: 'p1', label: planLabel([s.kind]), stints: [{ set: s.id, kind: s.kind, ...(s.compound ? { compound: s.compound } : {}), endLap: w.m.N, pace: 3 }] };
  }
  /** elige goma de agua para largar si la pista lo pide; se vuelve a mirar hasta que hay que tener las ruedas puestas */
  private gridRain(only?: (c: CarState) => boolean): void {
    for (const c of this.ctx.cars) {
      if (!c.plan || (only && !only(c)) || (c.entry.isPlayer && c.entry.plan && !only)) continue; const v = this.wall.rainView(c.team), avg = v.water.slice(0, 8).reduce((a, b) => a + b, 0) / Math.min(8, v.water.length) + 0.012 * this.st.hesRain[c.idx]! * (this.r().chance(0.5) ? 1 : -1);
      const k: TyreSet | null = avg > CROSS.wet ? 'W' : avg > CROSS.inter ? 'I' : null, cur = c.plan.stints[0]!.kind;
      if (k && cur !== k) { const s = this.wall.best(c.tyreSets, k); if (s) c.plan = this.wetPlan(c, k, s.id, Math.max(2, v.toSlick)); } else if (!k && !isSlick(cur)) c.plan = this.firstPlan(c, 0);
    }
  }
  private wetPlan(c: CarState, k: TyreSet, set: string, toSlick: number): StrategyPlan {
    const N = this.wall.m.N, m = this.wall.best(c.tyreSets, 'M') ?? this.wall.best(c.tyreSets, 'S'), comp = m ? compoundOf(this.ctx.cfg, m.kind) : undefined;
    if (toSlick >= N || !m) return { id: 'w1', label: planLabel([k]), stints: [{ set, kind: k, endLap: N, pace: 3 }], risk: 0.5 };
    return { id: 'w1', label: planLabel([k, m.kind]), stints: [{ set, kind: k, endLap: toSlick, pace: 3 }, { set: m.id, kind: m.kind, ...(comp ? { compound: comp } : {}), endLap: N, pace: 3 }], risk: 0.5 };
  }

  // ───────────── Evaluación ─────────────
  private input(c: CarState, extra: Partial<OptInput> = {}): OptInput {
    const w = this.wall, lap = clamp(c.lap, 1, w.m.N), left = c.plan ? c.plan.stints.length - 1 - c.stops : 1, used = new Set(c.usedCompounds); if (c.tyre.compound) used.add(c.tyre.compound);
    return { entry: c.entry, belief: w.bel[c.team]!, cond: w.cond(), lap, cur: w.tyre(c, c.team), sets: c.tyreSets, usedCompounds: used, rainUsed: c.usedKinds.has('I') || c.usedKinds.has('W'), stopsDone: c.stops, maxStops: lap > w.m.N * 0.72 ? 1 : clamp(left + 1, 1, 3), option: optionValue(w.m), stopRisk: stopRiskOf(c.entry), ...extra };
  }
  /** s extra por esperar detrás del compañero en el cajón */
  stackWait(c: CarState): number {
    const m = this.mate(c); if (!m || !(m.pitRequest || m.pitS >= 0)) return 0; const g = this.wall.gap(m, c), need = c.entry.crew.stopMean + 1.8; return g > 0 && g < need ? need - g : 0;
  }
  /** parar ahora contra seguir */
  evaluate(c: CarState): Eval {
    const w = this.wall, f = this.ctx.control.flag, neutral = f === 'sc' || f === 'vsc', base = this.input(c, f === 'sc' ? { lap: Math.min(w.m.N, c.lap + 2) } : {}), lap0 = base.lap, ov = this.ctx.cfg.circuit.overtaking;
    let loss = w.lossNow(); const wait = this.stackWait(c), pits = neutral ? (o: CarState): number => w.pitChance(o, c.team) : undefined, rj = w.rejoin(c, loss + wait, 0, pits);
    if (f === 'sc') { const lost = Math.max(0, rj.pos - this.livePos(c)); loss = Math.min(loss * 1.25, 4 + lost * (2.2 + 4.6 * (1 - ov / 100))); } // con el pelotón junto se pierden puestos, no segundos
    loss += wait;
    const tr = [neutral ? 0 : rj.cost]; if (!neutral) for (let i = 1; i <= 3; i++) tr.push(w.rejoin(c, w.m.loss.green, i).cost); const flat = 1.1 * (1 - ov / 110), traffic = (l: number): number => tr[l - lap0 - 1] ?? flat;
    const q = { ...base, lossNow: loss, traffic }, now = optimise(w.m, { ...q, first: 'now' }, this.caches[c.idx])[0] ?? null, later = optimise(w.m, { ...q, first: 'later' }, this.caches[c.idx])[0] ?? null;
    let delta = now && later ? now.cost - later.cost : now ? -99 : 99, why: Why = f === 'sc' ? 'sc' : f === 'vsc' ? 'vsc' : c.tyre.cliff > 0.25 ? 'tyres' : 'plan';
    // una parada de más con neutralización: la ventaja de goma se gasta en parte en volver a pasar gente
    if (neutral && now && later && now.stops > later.stops) delta = delta * (0.55 + 0.35 * (ov / 100)) + 3 + 5 * (1 - ov / 100);
    if (!neutral && now && later) { const b = this.positional(c, rj.pos); if (b.v > 0) { delta -= b.v; if (b.v > 1) why = b.why; } /* 1 s es más o menos 50 % de chance: por menos no es el motivo, ni vale una pregunta al jugador */ }
    const id = now?.sets[1] ?? null; return { now, later, delta, set: id, kind: now?.kinds[1] ?? 'M', why, loss, pos: rj.pos };
  }
  livePos(c: CarState): number { const t = this.wall.T(c); let p = 1; for (const o of this.ctx.cars) if (o !== c && !o.retired && !o.finished && this.wall.T(o) > t) p++; return p; }
  /** valor en segundos de ganar o proteger un puesto parando ahora */
  private positional(c: CarState, rejoinPos: number): { v: number; why: Why } {
    const w = this.wall, k = this.ctx.cfg.circuit, val = 1.4 + 3.4 * (1 - k.overtaking / 100); const lead = c.pos === 1 ? 1.7 : c.pos <= 3 ? 1.25 : 1; let v = 0, why: Why = 'plan'; // la punta se defiende más: con pista libre vale más que los segundos
    for (const o of this.ctx.cars) {
      if (o === c || o.team === c.team || o.retired || o.finished || Math.abs(o.pos - c.pos) > 2) continue; const g = w.gap(o, c), fresh = c.lap - (w.pitLap[o.idx] ?? -99) <= 2;
      if (g > 0 && g < 6 && o.pitS < 0 && !fresh && o.tyre.stintLaps > 6) { const x = val * (0.6 + 0.4 * this.q(c)) * clamp(2 * w.undercut(c, o, c.team, g).chance - 0.88, 0, 1); if (x > v) { v = x; why = 'undercut'; } }
      // el de atrás paró o amaga: cubrirlo si todavía alcanza
      if (g < 0) {
        const at = o.pitS >= 0 ? -g + w.m.loss.green * 0.5 : -g, still = at - w.m.loss.green;
        if (fresh && still > -1.2 && still < 3.5) { const x = val * 0.95 * lead; if (x > v) { v = x; why = 'cover'; } }
        else if (!fresh && -g < 6 && o.tyre.stintLaps > 6) { const x = val * lead * clamp(2 * w.undercut(o, c, c.team, -g).chance - 0.88, 0, 1) * (0.35 + (this.st.fear[c.idx]! >= c.lap ? 0.8 : 0)); if (x > v) { v = x; why = this.st.fear[c.idx]! >= c.lap ? 'bluff' : 'cover'; } }
      }
    }
    return rejoinPos > c.pos + 9 ? { v: v * 0.6, why } : { v, why };
  }
  /** cambio por agua o por secado: programación dinámica corta sobre el agua que se pronostica */
  rainCall(c: CarState, loss = this.wall.lossNow() + this.stackWait(c)): RainCall | null {
    const w = this.wall, v = w.rainView(c.team), cur = w.tyre(c, c.team), R = w.m.N - c.lap + 1; if (R < 2 || (v.peak < 0.045 && isSlick(cur.kind))) return null;
    const H = Math.min(R, v.water.length, 16), k = w.cond(), wetK: TyreSet[] = ['I', 'W'], opts: { kind: TyreSet; t: TyreNow; set: string }[] = [{ kind: cur.kind, t: cur, set: '' }];
    for (const x of wetK) { const s = w.best(c.tyreSets, x, c.tyre.set); if (s) opts.push({ kind: x, t: tyreOf(this.ctx.cfg, s), set: s.id }); }
    const dry = R <= H + 4 ? w.best(c.tyreSets, 'S', c.tyre.set) ?? w.best(c.tyreSets, 'M', c.tyre.set) : (() => { const p = optimise(w.m, { ...this.input(c), lap: Math.min(w.m.N, c.lap + 1), cur: undefined, rainUsed: true, maxStops: 1 })[0]; return c.tyreSets.find((s) => s.id === p?.sets[0]) ?? w.best(c.tyreSets, 'M', c.tyre.set); })();
    if (dry) opts.push({ kind: dry.kind, t: tyreOf(this.ctx.cfg, dry), set: dry.id });
    const n = opts.length, cost = (l: number, i: number): number => {
      const o = opts[i]!, water = v.water[l]!, t = i === 0 ? { ...o.t, wear: Math.min(1.1, o.t.wear + l * w.m.wear(c.entry, o.t, { ...k, water }, c.lap)) } : o.t;
      return w.m.pace(c.entry, t, { ...k, water }) + (isSlick(o.kind) && water > 0.05 ? (water - 0.05) * 22 : 0);
    };
    let V = new Array<number>(n).fill(0);
    if (R > H) { const e = opts.map((_, i) => cost(H - 1, i)), min = Math.min(...e); V = e.map((x) => Math.min(w.m.loss.green, (x - min) * (R - H))); }
    let first = 0, stay = 0, best = Infinity;
    for (let l = H - 1; l >= 0; l--) {
      const L = l === 0 ? loss : w.m.loss.green, U = new Array<number>(n); let sw = Infinity, si = 0;
      for (let j = 1; j < n; j++) { const x = V[j]! + L + w.m.warm(c.entry, opts[j]!.kind, opts[j]!.t.compound, k); if (x < sw) { sw = x; si = j; } }
      for (let i = 0; i < n; i++) U[i] = cost(l, i) + Math.min(V[i]!, sw);
      if (l === 0) { stay = cost(0, 0) + V[0]!; best = cost(0, 0) + sw; first = si; } V = U;
    }
    const o = opts[first]!; if (!first || (o.kind === cur.kind && !isSlick(o.kind) && cur.wear < 0.5)) return null;
    if (isSlick(o.kind) && isSlick(cur.kind)) return null; // seco por seco lo mira evaluate()
    return { kind: o.kind, set: o.set, gain: stay - best, toCross: isSlick(cur.kind) ? v.toInter : v.toSlick };
  }

  // ───────────── Punto de decisión ─────────────
  onDecisionPoint(car: number): void {
    if (!this.ctx.isRace) return; const c = this.ctx.cars[car]!; if (c.retired || c.finished || c.pitS >= 0) return;
    if (this.oppose(c)) return;
    if (this.mine(c)) { this.runPlan(c); return; }
    if (c.pitRequest) return; this.think(c);
  }
  /** decisión completa de la IA; true si llamó a boxes */
  think(c: CarState): boolean {
    const R = this.wall.m.N - c.lap + 1, f = this.ctx.control.flag, i = c.idx; if (f === 'red' || this.ctx.totalLaps - c.lap < 1) return false;
    const forced = this.forced(c, R); if (forced) return this.pit(c, forced.set, forced.why, 'ai');
    const rain = this.rainCall(c); if (rain) { const thr = Math.max(-1, this.st.hesRain[i]! + (c.pos > 12 ? -1.2 : 0.4) + (R < 6 ? 2 : 0)); if (rain.gain > thr) return this.pit(c, rain.set, isSlick(rain.kind) ? 'dry' : 'rain', 'ai'); }
    if (!isSlick(c.tyre.kind) || R < 2) return false;
    const end = c.plan?.stints[c.stops]?.endLap ?? 99, neutral = f === 'sc' || f === 'vsc', cliff = c.tyre.cliff > 0.15;
    if (this.ctx.cfg.kind === 'SPRINT' && !neutral && !cliff) return false;
    if (!neutral && !cliff && c.lap < end - 6 && c.lap < this.st.next[i]! && this.st.fear[i]! < c.lap) return false;
    if (!neutral && c.lap <= (c.tyre.stintLaps < 5 ? c.lap : 3)) return false;
    const v = this.wall.rainView(c.team); if (!neutral && !cliff && v.toInter <= 8 && v.peak > CROSS.inter * 1.3) return false; // si se viene el agua, no quemar una parada
    this.st.next[i] = c.lap + 4; const e = this.evaluate(c), m = this.mate(c); let d = e.delta + this.st.hes[i]! * (neutral ? 1.3 : 1);
    // prioridad interna: el de atrás no le roba la vuelta al de adelante
    if (m && !neutral && !m.pitRequest && Math.abs(this.wall.gap(m, c)) < 4 && m.stops <= c.stops && m.tyre.stintLaps >= c.tyre.stintLaps - 3 && this.pitsFirst(m, c)) d += 1.6;
    // con SC, algunos hacen lo contrario del que tienen adelante
    if (neutral) { const a = this.ctx.cars[this.ctx.order[c.pos - 2] ?? -1]; if (a?.pitRequest && a.team !== c.team && Math.abs(d) < 3 && this.r().chance(0.3)) d += 1.5; }
    if (e.now && e.set && d < 0) return this.pit(c, e.set, e.why, 'ai');
    if (e.later) this.setPlan(c, e.later); return false;
  }
  /** regla de la casa: quién elige primero la vuelta de parada entre los dos autos */
  private pitsFirst(m: CarState, c: CarState): boolean {
    const p = ruleOf(this.ctx, c).pitPriority; return p === 'ahead' ? m.pos < c.pos : p === 'first' ? m.idx < c.idx : (this.ctx.cfg.round % 2 === 0) === (m.idx < c.idx);
  }
  /** paradas que no se discuten */
  forced(c: CarState, R: number): { set: string; why: Why } | null {
    const w = this.wall, wet = w.cond().water > CROSS.inter, pick = (): string | null => {
      if (wet) return (w.best(c.tyreSets, w.cond().water > CROSS.wet ? 'W' : 'I', c.tyre.set) ?? w.best(c.tyreSets, 'I', c.tyre.set))?.id ?? null;
      const p = optimise(w.m, { ...this.input(c), first: 'now' })[0]; return p?.sets[1] ?? (w.best(c.tyreSets, 'M', c.tyre.set) ?? w.best(c.tyreSets, 'S', c.tyre.set) ?? w.best(c.tyreSets, 'H', c.tyre.set))?.id ?? null;
    };
    if (c.tyre.puncture && R > 1) { const set = pick(); if (set) return { set, why: 'puncture' }; }
    if (c.damage.frontWing > 0.12 && c.frontWingSpares > 0 && c.damage.frontWing * 3.2 * (R - 1) > w.lossNow() + 8 * (c.damage.frontWing < 0.4 ? 1 : 0)) { const set = pick(); if (set) return { set, why: 'damage' }; }
    if (R <= 3 && R > 1 && w.compoundsMissing(c) > 0) { const set = pick(); if (set) return { set, why: 'rules' }; }
    return null;
  }
  pit(c: CarState, set: string, why: Why, by: 'ai' | 'player' | 'engineer'): boolean {
    const s = c.tyreSets.find((x) => x.id === set); if (!s) return false;
    const res = this.ctx.command({ type: 'pit', car: c.idx, set, repairWing: c.damage.frontWing > 0.1 && c.frontWingSpares > 0 }, by); if (!res.ok) return false;
    const w = this.wall, a = this.near(c, -1); this.ctx.emit('message', { car: c.idx, ...(a ? { other: a.idx } : {}), weight: c.entry.isPlayer ? 3 : 2, data: { textKey: 'radio.box', why, kind: s.kind, lap: c.lap, pos: c.pos, laps: w.m.N - c.lap, by } });
    if (!c.entry.isPlayer) this.leak(c, a); return true;
  }
  private near(c: CarState, d: 1 | -1): CarState | undefined { return this.ctx.cars[this.ctx.order[c.pos - 1 + d] ?? -1]; }
  /** la radio ajena se escucha: a veces es verdad y a veces es un amague */
  private leak(c: CarState, a?: CarState): void {
    const b = this.near(c, 1); for (const o of [a, b]) if (o?.entry.isPlayer && Math.abs(this.wall.gap(o, c)) < 4 && this.r().chance(0.55)) this.ctx.emit('message', { car: c.idx, other: o.idx, weight: 2, data: { textKey: 'radio.heard.box' } });
  }

  // ───────────── Plan del auto propio ─────────────
  private runPlan(c: CarState): void {
    if (c.pitRequest || this.st.hold[c.idx]! >= c.lap || !c.plan) return; const st = c.plan.stints[c.stops], nx = c.plan.stints[c.stops + 1], R = this.wall.m.N - c.lap;
    const f = this.forced(c, R + 1); if (f && f.why !== 'damage') { this.pit(c, f.set, f.why, 'engineer'); return; }
    if (!st || !nx || c.lap < st.endLap || R < 1) return;
    // el plan se hizo con otro tiempo: el muro no monta secas con la pista mojada ni intermedias con la pista seca
    const water = this.wall.cond().water;
    if (isSlick(nx.kind) && water > CROSS.inter) { const x = isSlick(c.tyre.kind) ? this.wall.best(c.tyreSets, water > CROSS.wet ? 'W' : 'I', c.tyre.set) : undefined; if (x) this.pit(c, x.id, 'rain', 'engineer'); else st.endLap = c.lap + 1; return; }
    if (!isSlick(nx.kind) && isSlick(c.tyre.kind) && water < CROSS.inter * 0.5) { this.replan(c); return; }
    if (isSlick(nx.kind) && !isSlick(c.tyre.kind) && this.wall.rainView(c.team).toInter < 6) { st.endLap = c.lap + 1; return; } // se viene más agua: no se sacan las intermedias
    const s = c.tyreSets.find((x) => x.id === nx.set && x.id !== c.tyre.set) ?? this.wall.best(c.tyreSets, nx.kind, c.tyre.set); if (s) this.pit(c, s.id, 'plan', 'engineer');
  }
  /** reescribe el plan: tramos ya corridos + lo que queda */
  setPlan(c: CarState, p: OptPlan, id = 'live'): void {
    const past = (c.plan?.stints ?? []).slice(0, c.stops), old = c.plan?.stints[c.stops + 1], risk = planRisk(this.wall.m, c.entry, p, c.lap, this.wall.cond(), this.wall.bel[c.team]!, this.wall.tyre(c, c.team)), q = toPlan(p, id, risk, 0, this.ctx.cfg);
    q.stints[0] = { ...q.stints[0]!, set: c.tyre.set }; const next: StrategyPlan = { ...q, stints: [...past, ...q.stints], label: planLabel([...past, ...q.stints].map((s) => s.kind)), ...(c.plan?.triggers ? { triggers: c.plan.triggers } : {}) };
    const nw = next.stints[c.stops + 1]; c.plan = next;
    if (c.entry.isPlayer && (old?.kind !== nw?.kind)) this.ctx.emit('planChange', { car: c.idx, weight: 2, data: { textKey: 'plan.change', label: next.label, endLap: next.stints[c.stops]!.endLap } });
  }
  /** tras elegir parar por una decisión, el plan se rehace al salir de boxes (pitOut) */
  replanLater(c: CarState): void { this.planCache.delete(c.idx); this.st.hold[c.idx] = -1; }
  /** plan completo que arranca con un juego dado */
  startPlan(c: CarState, set: string): StrategyPlan {
    const s = c.tyreSets.find((x) => x.id === set)!; if (!isSlick(s.kind)) return this.wetPlan(c, s.kind, set, Math.max(2, this.dryIn(c)));
    const p = racePlans(this.ctx.cfg, { ...c.entry, startSet: set, tyreSets: c.tyreSets }, this.wall.bel[c.team], { ...this.wall.cond(), water: 0 }, this.wall.m)[0]; if (p) return { ...p, stints: [{ ...p.stints[0]!, set }, ...p.stints.slice(1)] };
    return { id: 'p1', label: planLabel([s.kind]), stints: [{ set, kind: s.kind, endLap: this.wall.m.N, pace: 3 }] };
  }
  /** vueltas hasta que se pueda volver a lisas. Si el agua todavía no llegó del todo, cuenta desde después de que cruce: el que pone intermedios antes de tiempo no las saca en la vuelta siguiente */
  private dryIn(c: CarState): number { const v = this.wall.rainView(c.team), from = v.toInter < 99 ? v.toInter + 2 : 1, i = v.water.findIndex((x, l) => l >= from && x < CROSS.inter); return i < 0 ? 99 : i; }
  replan(c: CarState): void {
    if (!isSlick(c.tyre.kind)) { c.plan = { ...this.wetPlan(c, c.tyre.kind, c.tyre.set, c.lap + this.dryIn(c)) }; c.plan.stints = [...Array.from({ length: c.stops }, () => c.plan!.stints[0]!), ...c.plan.stints]; return; }
    const p = optimise(this.wall.m, this.input(c), this.caches[c.idx])[0]; if (p) this.setPlan(c, p);
  }
  /** paradas que tiene previstas el propio equipo, para las simulaciones */
  ownStops(c: CarState): SimStop[] | null {
    if (!c.plan) return null; return c.plan.stints.slice(c.stops, -1).flatMap((s, i) => { const nx = c.plan!.stints[c.stops + 1 + i]!, set = c.tyreSets.find((x) => x.id === nx.set); return set ? [{ lap: Math.max(c.lap, s.endLap), tyre: tyreOf(this.ctx.cfg, set) }] : []; });
  }

  // ───────────── Banderas, eventos y vueltas ─────────────
  onFlagChange(flag: Flag, prev: Flag): void {
    if (!this.ctx.isRace) return;
    if (flag === 'sc' || (flag === 'vsc' && prev !== 'sc')) for (const c of this.wall.racing()) this.st.react.push({ car: c.idx, at: this.ctx.t + (this.mine(c) ? 1.5 : 2 + 7 * (1 - this.q(c)) * this.r().float()) });
    if (flag === 'green') { this.st.react = []; this.dec.flagGone(); }
    if (flag === 'red') { this.st.react = []; this.dec.flagGone(); for (const c of this.wall.racing()) this.redTyres(c); }
  }
  /** bandera roja: cambio de gomas gratis en la calle de boxes */
  private redTyres(c: CarState): void {
    const w = this.wall, R = w.m.N - c.lap; if (R < 1 || (c.tyre.stintLaps < 3 && w.compoundsMissing(c) === 0 && isSlick(c.tyre.kind) && w.cond().water < CROSS.inter)) return; const v = w.rainView(c.team), wet = v.water[Math.min(4, v.water.length - 1)]!; let id: string | undefined;
    if (wet > CROSS.inter) id = w.best(c.tyreSets, wet > CROSS.wet ? 'W' : 'I', c.tyre.set)?.id; else { const p = optimise(w.m, { ...this.input(c, { lap: Math.min(w.m.N, c.lap + 1), sets: c.tyreSets.filter((s) => s.id !== c.tyre.set) }), cur: undefined, maxStops: R > 25 ? 2 : 1 })[0]; id = p?.sets[0]; }
    if (!id) return; if (this.mine(c)) this.dec.red(c, id); else this.pit(c, id, 'red', 'ai');
  }
  onEvent(ev: SimEvent): void {
    if (!this.ctx.isRace || ev.car === undefined) {
      if (ev.type === 'rainStart' || ev.type === 'rainHeavy') this.wall.rebias();
      // tras la roja, el que cambió de goma en la calle ya no puede seguir el plan de antes
      else if (ev.type === 'restart' && this.ctx.isRace) for (const c of this.wall.racing()) if (c.plan?.stints[c.stops]?.set !== c.tyre.set) this.replan(c);
      return;
    }
    const c = this.ctx.cars[ev.car]; if (!c) return;
    if (ev.type === 'pitIn') { this.wall.pitLap[c.idx] = c.lap; const s = c.plan?.stints[c.stops]; if (s) s.endLap = c.lap; }
    else if (ev.type === 'pitOut') {
      this.st.next[c.idx] = c.lap + 5; this.st.fear[c.idx] = -1; this.rehes(c); const want = c.plan?.stints[c.stops]; if (!want || want.set !== c.tyre.set || !this.mine(c)) this.replan(c);
    } else if (ev.type === 'pitError' && Number(ev.data?.lost ?? 0) > 2) { const m = this.mate(c); if (m && ruleOf(this.ctx, c).swapBackAfterBadStop) this.st.team[c.team]!.owed = true; }
    else if (ev.type === 'damage' && this.mine(c)) this.dec.wing(c);
    else if (ev.type === 'finish' && c.entry.isPlayer) this.dec.outcome(c); else if (ev.type === 'retire' && c.entry.isPlayer) this.dec.outcome(c, true);
    else if (ev.type === 'penalty' && this.mine(c)) this.dec.penalty(c, String(ev.data?.kind ?? ''));
  }
  onLapDone(car: number, info: LapInfo): void {
    if (!this.ctx.isRace) return; const c = this.ctx.cars[car]!; this.wall.onLap(c, info); if (c.retired || c.finished) return;
    this.st.laps.push(car); // se atiende en el próximo segundo, ya con la vuelta nueva en curso
  }
  private newLap(c: CarState): void {
    const car = c.idx; if (c.retired || c.finished || c.pitS >= 0) return;
    if (this.mine(c)) {
      const s = c.plan?.stints[c.stops]; if (s && s.endLap === c.lap && c.plan!.stints.length > c.stops + 1 && !c.pitRequest && this.st.hold[car]! < c.lap && this.st.told[car] !== s.endLap) { this.st.told[car] = s.endLap; this.ctx.emit('message', { car, weight: 2, data: { textKey: 'radio.box.thisLap', kind: c.plan!.stints[c.stops + 1]!.kind, lap: s.endLap } }); }
      this.dec.onLap(c);
    }
    this.teamwork(c); this.bluff(c);
    if (c.pos === 1 && c.lap >= this.ctx.totalLaps && c.entry.isPlayer && !this.st.asked && c.gapBehind > 1) { this.st.asked = true; this.ctx.emit('message', { car, weight: 4, data: { textKey: 'podium.guest.ask' } }); }
  }

  // ───────────── Compañeros ─────────────
  /** chance 0-1 de que el piloto no acepte dejar pasar */
  refusal(c: CarState): number {
    const t = c.entry.traits, has = (x: string): number => (t.includes(x) ? 1 : 0), R = this.wall.m.N - c.lap;
    return clamp(0.06 + (55 - c.entry.morale) * 0.004 + 0.32 * has('egoist') + 0.18 * has('hothead') + 0.08 * has('politician') - 0.2 * has('teamPlayer') - 0.15 * has('loyal') + (c.pos === 1 ? 0.14 : 0) + (R < 8 ? 0.08 : 0), 0.01, 0.8);
  }
  /** orden de cambiar posiciones entre compañeros; devuelve si el de adelante aceptó */
  orderSwap(front: CarState, back: CarState, owed = false): boolean {
    const ts = this.st.team[front.team]!, no = this.r().chance(this.refusal(front) * (owed ? 0.6 : 1)); this.ctx.emit(no ? 'teamOrderRefused' : 'message', { // el motor emite teamOrderObeyed cuando el cambio se concreta
      car: front.idx, other: back.idx, weight: front.entry.isPlayer ? 4 : 3, data: { order: 'swap', textKey: no ? 'radio.order.refused' : 'radio.order.obeyed', owed, reason: owed ? 'badStop' : 'pace' } });
    if (no) { ts.order = 'free'; ts.until = front.lap + 6; return false; }
    Object.assign(ts, { order: 'swap', front: front.idx, back: back.idx, until: front.lap + 3, owed: false }); this.engineSwap(front, back.idx); return true;
  }
  /** aviso al bucle: la cesión se ejecuta en una recta y sin pelea */
  private engineSwap(front: CarState, to: number): void { const x = front as CarState & { swapTo?: number }; if (x.swapTo !== undefined) x.swapTo = to; }
  private teamwork(c: CarState): void {
    const m = this.mate(c); if (!m || m.pos !== c.pos - 1) return; const ts = this.st.team[c.team]!, g = this.wall.gap(m, c); // c viene detrás de m
    if (ts.order === 'swap' || c.lap < ts.until || c.lap < this.wall.m.N * 0.2 || this.ctx.control.flag !== 'green') return;
    const d = this.wall.form[m.idx]! + this.wall.m.pace(m.entry, this.wall.tyre(m, m.team), this.wall.cond()) - this.wall.form[c.idx]! - this.wall.m.pace(c.entry, this.wall.tyre(c, c.team), this.wall.cond()), k = this.ctx.cfg.circuit.refPole / 85;
    const badStop = ts.owed && g < 3 && ruleOf(this.ctx, c).swapBackAfterBadStop; if (!badStop && (g > 1.4 || d < (c.entry.isPlayer ? 0.35 : 0.5) * k)) return;
    if (c.entry.isPlayer) { if (!c.auto) this.dec.swap(m, c, d, badStop); return; }
    if (badStop || this.r().chance(0.006 + 0.012 * this.q(c))) this.orderSwap(m, c, badStop);
  }
  private oppose(c: CarState): boolean {
    const i = this.st.opp[c.idx]!; if (i < 0) return false; const o = this.ctx.cars[i]!, w = this.wall; if (o.retired || o.finished || this.ctx.totalLaps - c.lap < 2) { this.st.opp[c.idx] = -1; return false; }
    const inPit = o.pitS >= 0 || w.pitLap[i] === c.lap || (w.pitLap[i] === c.lap - 1 && w.gap(o, c) > 0 && c.lap === o.lap);
    if (inPit) { this.st.opp[c.idx] = -1; this.st.hold[c.idx] = c.lap; if (c.pitRequest) this.ctx.command({ type: 'cancelPit', car: c.idx }, 'engineer'); this.ctx.emit('message', { car: c.idx, other: i, weight: 3, data: { textKey: 'radio.oppose.stay' } }); return true; }
    if (w.gap(o, c) <= 0 || w.toEntry(o) < w.lapS * 0.9) return false; // todavía no pasó la entrada
    const e = this.evaluate(c); if (!e.set || e.delta > 7) return false;
    this.st.opp[c.idx] = -1; this.ctx.emit('message', { car: c.idx, other: i, weight: 3, data: { textKey: 'radio.oppose.box' } }); return this.pit(c, e.set, 'oppose', 'engineer');
  }
  /** amague del jugador: cada muro vecino decide si se lo cree */
  private dummy(c: CarState): CommandResult {
    const ts = this.st.team[c.team]!; if (ts.dummy) return { ok: false, reason: 'dummyUsed' }; if (c.pitS >= 0 || this.ctx.control.flag !== 'green') return { ok: false, reason: 'notNow' }; ts.dummy = true;
    this.ctx.emit('message', { car: c.idx, weight: 3, data: { textKey: 'radio.dummy' } }); let n = 0, w = -1;
    for (const o of this.wall.racing()) { if (o.team === c.team || Math.abs(this.wall.gap(o, c)) > 4) continue; if (this.r().chance(0.62 - 0.45 * this.q(o) - 0.15 * ts.bluffs)) { this.st.fear[o.idx] = c.lap + 1; n++; w = o.idx; } }
    ts.bluffs++; if (n) this.st.react.push({ car: w, at: this.ctx.t + 3 }); return { ok: true };
  }
  /** los rivales también amagan, una vez por carrera y sólo los muros buenos */
  private bluff(c: CarState): void {
    const ts = this.st.team[c.team]!; if (c.entry.isPlayer || ts.dummy || this.ctx.control.flag !== 'green' || c.tyre.stintLaps < 9 || c.pitRequest) return; const a = this.near(c, -1); if (!a?.entry.isPlayer || a.stops > c.stops) return; const g = this.wall.gap(a, c);
    if (g < 2.2 && this.wall.m.N - c.lap > 12 && this.r().chance(0.03 * this.q(c))) { ts.dummy = true; this.ctx.emit('message', { car: c.idx, other: a.idx, weight: 2, data: { textKey: 'radio.heard.box' } }); }
  }

  // ───────────── Cada segundo ─────────────
  step(): void {
    if (!this.ctx.isRace) return; const st = this.st, ph = this.ctx.phase; st.sec++;
    if (ph === 'pre') { if (st.sec % 20 === 0) this.gridRain((c) => !c.entry.isPlayer); this.dec.tick(); return; }
    if (!st.grid) { st.grid = true; const n: Record<string, number> = {}; for (const c of this.ctx.cars) n[c.tyre.kind] = (n[c.tyre.kind] ?? 0) + 1; this.ctx.emit('message', { weight: 2, data: { textKey: 'grid.tyres', ...n } }); }
    this.dec.tick(); if (ph !== 'running') return;
    if (st.laps.length) { const l = st.laps; st.laps = []; for (const i of l) this.newLap(this.ctx.cars[i]!); }
    if (st.react.length) {
      const due = st.react.filter((x) => this.ctx.t >= x.at); st.react = st.react.filter((x) => this.ctx.t < x.at);
      for (const x of due) { const c = this.ctx.cars[x.car]!; if (c.retired || c.finished) continue; if (this.mine(c)) this.dec.neutral(c); else { const e = this.wall.toEntry(c); if (e > 2.5 && e < 11 && !c.pitRequest) this.think(c); } }
    }
    for (const ts of st.team) if (ts.order === 'swap') { const f = this.ctx.cars[ts.front]!, b = this.ctx.cars[ts.back]!; if (b.pos < f.pos || f.lap > ts.until || f.retired || b.retired) { ts.order = 'free'; ts.until = f.lap + 8; this.engineSwap(f, -1); } }
    for (const c of this.ctx.cars) if (c.idx % 5 === st.sec % 5 && !c.retired && !c.finished && c.pitS < 0) this.modes(c);
  }
  /** ritmo, batería, pelea y levantar-y-rodar */
  private modes(c: CarState): void {
    const man = c.auto ? 0 : this.st.manual[c.idx]!, w = this.wall, k = w.m, f = this.ctx.control.flag, ts = this.st.team[c.team]!, end = Math.min(k.N, c.plan?.stints[c.stops]?.endLap ?? k.N), left = Math.max(0, end - c.lap + 1), R = k.N - c.lap + 1, t = c.tyre, m = this.mate(c);
    const ahead = c.gapAhead, behind = c.gapBehind, chase = c.pos > 1 && ahead > 0 && ahead < 1.6, hunted = behind > 0 && behind < 1.3, withMate = c.battleWith >= 0 && this.ctx.cars[c.battleWith]?.team === c.team, neutral = f === 'sc' || f === 'vsc' || f === 'red';
    let pace: PaceMode = 3, ers: ErsMode = 'balanced', fight: FightMode = 'normal', lift: 0 | 1 | 2 | 3 = 0;
    // desgaste al final del tramo contra la caída
    const sp = isSlick(t.kind) ? w.bel[c.team]![t.kind] : 1, wEnd = t.wear + left * sp * k.wear(c.entry, w.tyre(c, c.team), w.cond(), Math.min(k.N, c.lap + 3)), room = k.cliff(t.kind, t.compound) - wEnd;
    if (room < -0.14) pace = 1; else if (room < -0.02) pace = 2; else if (room > 0.13 && (chase || hunted)) pace = 4;
    if (!chase && !hunted && pace === 3 && c.lap > 6 && ahead > 5 && behind > 5) pace = 2; // sin nadie cerca se cuida motor y goma
    if (R <= 3 && (chase || hunted) && t.cliff < 0.5) pace = 5; else if (c.pitRequest && t.cliff < 0.5) pace = 5; // vuelta de entrada a fondo
    if (c.damage.engine > 0.3 || c.damage.suspension > 0.3) pace = Math.min(pace, 2) as PaceMode;
    if (neutral) { pace = 2; ers = 'recharge'; } else if (chase && (c.overtakeArmed || ahead < 1) && c.charge > (c.ersMode === 'attack' ? 0.08 : 0.4)) ers = 'attack'; else if (hunted && behind < 1 && c.charge > 0.15) ers = 'defend'; else if (R <= 2 && c.charge > 0.1) ers = R < 2 ? 'attack' : 'push'; else if (!chase && !hunted && c.charge < 0.3) ers = 'recharge'; else if (c.charge > 0.85) ers = 'push';
    if (c.entry.aggression > 72 && (chase || hunted)) fight = 'aggressive'; else if (c.entry.aggression < 35 || c.damage.frontWing > 0.2) fight = 'safe';
    if (withMate || (m && Math.abs(m.pos - c.pos) === 1 && Math.abs(w.gap(m, c)) < 1.2)) { const h = ruleOf(this.ctx, c); if (h.racing !== 'free' || ts.order === 'hold') fight = 'safe'; if ((ts.order === 'hold' || (h.racing === 'holdAfterStops' && (c.plan?.stints.length ?? 1) - 1 <= c.stops)) && m && m.pos < c.pos) { pace = Math.min(pace, 2) as PaceMode; ers = 'balanced'; } }
    (c as CarState & { noMate?: boolean }).noMate = !!m && (ts.order === 'hold' || (ts.order !== 'swap' && ruleOf(this.ctx, c).racing === 'holdAfterStops' && (c.plan?.stints.length ?? 1) - 1 <= c.stops && c.stops > 0));
    if (ts.order === 'swap') { if (c.idx === ts.front) { pace = 1; fight = 'safe'; ers = 'recharge'; } else if (c.idx === ts.back) { pace = 4; ers = 'attack'; fight = 'normal'; } }
    const fd = c.fuelDelta - (R < 12 ? 0.12 : 0); if (fd < -0.5) lift = 3; else if (fd < -0.25) lift = 2; else if (fd < -0.05) lift = 1; if (fd < -0.2 && pace > 2) pace = 2; if (c.engineTemp > 128) lift = Math.max(lift, 2) as 2 | 3; else if (c.engineTemp > 121) lift = Math.max(lift, 1) as 1 | 2 | 3;
    const by = c.entry.isPlayer ? 'engineer' : 'ai', go = (cmd: SessionCommand): void => { this.ctx.command(cmd, by); };
    if (!(man & MAN.pace) && c.paceMode !== pace) go({ type: 'pace', car: c.idx, mode: pace });
    if (!(man & MAN.ers) && c.ersMode !== ers) go({ type: 'ers', car: c.idx, mode: ers });
    if (!(man & MAN.fight) && c.fight !== fight) go({ type: 'fight', car: c.idx, mode: fight });
    if (!(man & MAN.lift) && c.liftCoast !== lift) go({ type: 'liftCoast', car: c.idx, level: lift });
    if (this.mine(c)) this.dec.heat(c);
  }

  // ───────────── Interfaz ─────────────
  plans(car: number): StrategyPlan[] {
    const c = this.ctx.cars[car]!; if (!this.ctx.isRace) return []; const old = this.planCache.get(car); if (old && old.lap === c.lap && c.lap > 0) return old.v; let v: StrategyPlan[];
    const wet = this.wetPlans(c); if (wet.length) v = wet;
    else if (this.ctx.phase === 'pre' || c.lap < 1) v = racePlans(this.ctx.cfg, c.entry, this.wall.bel[c.team], { ...this.wall.cond(), water: 0 }, this.wall.m);
    else if (!isSlick(c.tyre.kind)) v = c.plan ? [c.plan] : [];
    else {
      const base = this.wall.pace(c, c.team) * (this.wall.m.N - c.lap + 1), past = (c.plan?.stints ?? []).slice(0, c.stops), all = optimise(this.wall.m, this.input(c, { maxStops: c.lap > this.wall.m.N * 0.6 ? 2 : 3 }), this.caches[car]);
      v = pickPlans(all, 5, 18).map((p, i) => { const q = toPlan(p, `v${c.lap}-${i + 1}`, planRisk(this.wall.m, c.entry, p, c.lap, this.wall.cond(), this.wall.bel[c.team]!, this.wall.tyre(c, c.team)), base + p.cost, this.ctx.cfg); q.stints[0]!.set = c.tyre.set; return { ...q, stints: [...past, ...q.stints], label: planLabel(p.kinds) }; });
    }
    this.planCache.set(car, { lap: c.lap, v }); return v;
  }
  /** con agua en la línea (o por llegar en las próximas vueltas) los caminos son otros: qué goma de agua y hasta cuándo, según lo que ve el meteorólogo */
  private wetPlans(c: CarState): StrategyPlan[] {
    const w = this.wall, m = w.m, v = w.rainView(c.team), now = v.water[0]!, pre = this.ctx.phase === 'pre' || c.lap < 1, lap = pre ? 1 : c.lap, k = w.cond(); if (now < CROSS.inter && (isSlick(c.tyre.kind) || pre) && v.toInter > 6) return [];
    const past = (c.plan?.stints ?? []).slice(0, pre ? 0 : c.stops), base = w.pace(c, c.team, { kind: 'M', ...(compoundOf(this.ctx.cfg, 'M') ? { compound: compoundOf(this.ctx.cfg, 'M')! } : {}), wear: 0.15, age: 8 }, 0), dry = w.best(c.tyreSets, 'M', c.tyre.set) ?? w.best(c.tyreSets, 'S', c.tyre.set) ?? w.best(c.tyreSets, 'H', c.tyre.set), out: StrategyPlan[] = [];
    const at = (l: number): number => v.water[Math.min(v.water.length - 1, l - lap)]!, drys = v.water.findIndex((x, i) => i >= Math.max(0, v.toInter < 99 ? v.toInter + 2 : 0) && x < CROSS.inter), toDry = drys < 0 ? 99 : lap + drys;
    /** segundos de la secuencia, con el agua prevista vuelta a vuelta */
    const time = (seq: { kind: TyreSet; compound?: Compound; end: number }[]): number => { let t = 0, l = lap; seq.forEach((s, j) => { if (j) t += m.loss.green + m.warm(c.entry, s.kind, s.compound, k); for (let age = j || pre ? 0 : c.tyre.age; l <= s.end; l++, age++) t += base + m.pace(c.entry, { kind: s.kind, ...(s.compound ? { compound: s.compound } : {}), wear: Math.min(1, age * 0.012), age }, { ...k, water: at(l) }) + (isSlick(s.kind) && at(l) > 0.05 ? (at(l) - 0.05) * 22 : 0); }); return t; };
    const add = (first: TyreSetState | null, from: number, risk: number): void => { // first = null: sigue con lo puesto
      const seq: { kind: TyreSet; compound?: Compound; end: number; set: string }[] = [], st = (s: TyreSetState | null, end: number): void => { const kind = s?.kind ?? c.tyre.kind, comp = s ? s.compound ?? compoundOf(this.ctx.cfg, s.kind) : c.tyre.compound; seq.push({ kind, ...(comp ? { compound: comp } : {}), end, set: s?.id ?? c.tyre.set }); };
      if (!pre && first) st(null, Math.min(m.N, from)); const cur = first ? first.kind : c.tyre.kind; if (first && (pre || from < m.N)) st(first, m.N); else if (!first) st(null, m.N);
      if (!isSlick(cur) && dry && toDry < m.N - 1 && toDry > (pre ? 1 : from)) { seq[seq.length - 1]!.end = toDry; st(dry, m.N); }
      const lb = planLabel(seq.map((s) => s.kind)); if (out.some((p) => p.label === lb)) return;
      out.push({ id: `w${c.lap}-${out.length + 1}`, label: lb, risk, expectedTime: time(seq), stints: [...past, ...seq.map((s) => ({ set: s.set, kind: s.kind, ...(s.compound ? { compound: s.compound } : {}), endLap: s.end, pace: 3 as const }))] });
    };
    const I = w.best(c.tyreSets, 'I', c.tyre.set), W = w.best(c.tyreSets, 'W', c.tyre.set), when = now > CROSS.inter ? lap : Math.min(m.N, lap + Math.min(v.toInter, 40));
    if (!pre) add(null, lap, isSlick(c.tyre.kind) ? 0.85 : 0.4); if (I && (pre || c.tyre.kind !== 'I')) add(I, when, 0.4); if (W && v.peak > CROSS.wet * 0.7 && (pre || c.tyre.kind !== 'W')) add(W, when, v.peak > CROSS.wet ? 0.35 : 0.6); if (pre && dry) add(dry, lap, 0.85); if (!pre && c.tyre.kind === 'I' && I && c.tyre.wear > 0.35) add(I, lap, 0.45);
    return out.sort((a, b) => a.expectedTime! - b.expectedTime!);
  }
  insight(car: number): Insight { return insightOf(this, this.ctx.cars[car]!); }
  whatIf(car: number, q: WhatIfQ): WhatIf { return whatIf(this, this.ctx.cars[car]!, q); }
  cliffLap(c: CarState): number { return c.lap + lapsToCliff(this.wall.m, c.entry, this.wall.tyre(c, c.team), this.wall.cond(), c.lap, isSlick(c.tyre.kind) ? this.wall.bel[c.team]! : undefined, c.paceMode); }
  inputFor(c: CarState, x: Partial<OptInput> = {}): OptInput { return this.input(c, x); }
  cacheOf(c: CarState): TableCache { return this.caches[c.idx]!; }
  decide(id: string, option: string): CommandResult { return this.dec.decide(id, option, 'player'); }
  hold(c: CarState, untilLap: number): void { this.st.hold[c.idx] = Math.max(this.st.hold[c.idx]!, untilLap); const s = c.plan?.stints[c.stops]; if (s && c.plan!.stints.length > c.stops + 1 && s.endLap <= untilLap) s.endLap = untilLap + 1; }

  onPlayerCommand(cmd: SessionCommand): CommandResult | null {
    if (!this.ctx.isRace) return null; const c = 'car' in cmd ? this.ctx.cars[cmd.car] : undefined; if ('car' in cmd && (!c || !c.entry.isPlayer)) return { ok: false, reason: 'notYours' };
    switch (cmd.type) {
      case 'pace': this.st.manual[cmd.car]! |= MAN.pace; return null;
      case 'ers': this.st.manual[cmd.car]! |= MAN.ers; return null;
      case 'fight': this.st.manual[cmd.car]! |= MAN.fight; return null;
      case 'liftCoast': this.st.manual[cmd.car]! |= MAN.lift; return null;
      case 'pit': this.st.hold[cmd.car] = -1; this.dec.settled(cmd.car); return null;
      case 'cancelPit': this.hold(c!, c!.lap); return null;
      case 'autoStrategy': c!.auto = cmd.on; if (cmd.on) { this.st.manual[cmd.car] = 0; this.dec.settled(cmd.car); this.replan(c!); } return { ok: true };
      case 'plan': {
        const p = structuredClone(cmd.plan), racing = this.ctx.phase !== 'pre'; if (!p.stints.length || p.stints.some((s) => !c!.tyreSets.some((x) => x.id === s.set && !x.returned))) return { ok: false, reason: 'badPlan' };
        if (racing && p.stints[c!.stops]?.set !== c!.tyre.set) return { ok: false, reason: 'badPlan' }; p.stints[p.stints.length - 1]!.endLap = this.wall.m.N; c!.plan = p; this.planCache.delete(cmd.car);
        this.ctx.emit('planChange', { car: cmd.car, weight: 2, data: { textKey: 'plan.player', label: p.label, endLap: p.stints[c!.stops]?.endLap ?? 0 } }); return { ok: true };
      }
      case 'teamOrder': {
        const mine = this.wall.racing().filter((x) => x.entry.isPlayer).sort((a, b) => a.pos - b.pos), [f, b] = mine; if (!f || !b) return { ok: false, reason: 'oneCar' }; const ts = this.st.team[f.team]!;
        if (cmd.order === 'swap') { if (this.wall.gap(f, b) > 6) return { ok: false, reason: 'tooFar' }; this.orderSwap(f, b); return { ok: true }; }
        this.engineSwap(f, -1); Object.assign(ts, { order: cmd.order, front: f.idx, back: b.idx, until: f.lap }); this.ctx.emit('message', { car: b.idx, other: f.idx, weight: 3, data: { textKey: cmd.order === 'hold' ? 'radio.order.hold' : 'radio.order.free' } }); return { ok: true };
      }
      case 'oppose': { const o = this.ctx.cars[cmd.rival]; if (!o || o.retired || o.team === c!.team) return { ok: false, reason: 'badRival' }; this.st.opp[cmd.car] = cmd.rival; this.ctx.emit('message', { car: cmd.car, other: cmd.rival, weight: 3, data: { textKey: 'radio.oppose' } }); return { ok: true }; }
      case 'dummyCall': return this.dummy(c!);
      case 'podiumGuest': this.st.guest = cmd.staffId; this.ctx.emit('message', { weight: 3, data: { textKey: 'podium.guest', staffId: cmd.staffId, podiumGuest: cmd.staffId } }); return { ok: true };
      default: return null;
    }
  }
  save(): unknown { return structuredClone({ ...this.st, wall: this.wall.save(), dec: this.dec.save() }); }
  load(d: unknown): void { const s = structuredClone(d) as Save; this.st = s; this.wall.load(s.wall as Parameters<Wall['load']>[0]); this.dec.load(s.dec); this.planCache.clear(); }
}
export const createBrain = (ctx: EngineCtx): StrategyBrain => new Brain(ctx);
