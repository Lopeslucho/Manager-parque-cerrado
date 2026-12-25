/**
 * Decisiones del jugador en vivo. Pocas (4-7 en seco, hasta 10 con lluvia), nunca dos juntas, con vencimiento físico (la entrada de boxes),
 * puesto esperado, riesgo, recomendación con grado de seguridad y la respuesta que dejaste en el plan del domingo (I2).
 * Si vence, resuelve el ingeniero con la recomendación y queda anotado. Si elegís distinto, también (I3).
 */
import type { PlanTrigger, SessionCommand, SimEvent, StrategyPlan } from '../types/session';
import { clamp } from '../util/math';
import type { CommandResult } from '../types/session';
import type { CarState } from './internal';
import { expected, stopsFrom, wallError, widen, type WhatIfQ } from './insight';
import type { SimIn } from './lapsim';
import { compoundOf, isSlick, optimise } from './stratmodel';
import type { Brain } from './strategy';
import { CROSS } from './weather';

type Decision = NonNullable<SimEvent['decision']>; type Option = Decision['options'][number];
export type DecKind = 'sc' | 'vsc' | 'rain' | 'dry' | 'cover' | 'undercut' | 'extend' | 'tyres' | 'wing' | 'heat' | 'swap' | 'swapBack' | 'penalty' | 'red' | 'grid';
interface Item { d: Decision; kind: DecKind; car: number; other: number; prio: number; showAt: number; data: Record<string, number | string | boolean>; /** puesto medio esperado de cada opción */ mean: Record<string, number> }
interface Past { id: string; kind: DecKind; car: number; option: string; rec: string; expect: number; lap: number; by: 'player' | 'engineer' }
export interface DecSave { cur: Item | null; wait: Item[]; n: number; count: number; wetCount: number; lastAt: number; seen: Record<string, number>; past: Past[] }
const TRIGGER: Partial<Record<DecKind, PlanTrigger['when']>> = { sc: 'sc', vsc: 'vsc', rain: 'rain', cover: 'rivalPits', swap: 'mateFaster', tyres: 'tyreCliff' };
const GAP_S = 55;

export class Decisions {
  private st: DecSave = { cur: null, wait: [], n: 0, count: 0, wetCount: 0, lastAt: -999, seen: {}, past: [] };
  constructor(private readonly b: Brain) {}
  private get ctx() { return this.b.ctx; }
  private get wet(): boolean { return this.b.wall.cond().water > 0.05 || this.st.wetCount > 0; }
  get active(): Decision | null { return this.st.cur?.d ?? null; }

  // ───────────── Mecánica ─────────────
  /** `every` = vueltas mínimas entre dos preguntas iguales para el mismo auto; prio ≥ 3 salta el tope */
  private ask(c: CarState, kind: DecKind, opts: Option[], rec: string, conf: number, expiresAt: number, o: { prio: number; every?: number; other?: number; data?: Item['data']; mean?: Record<string, number> }): boolean {
    const st = this.st, key = `${kind}${c.idx}`, last = st.seen[key]; if (last !== undefined && c.lap - last < (o.every ?? 6)) return false;
    if (o.prio < 3 && (st.count >= (this.wet ? 10 : 7) || (st.count >= 5 && o.prio < 2 && !this.wet) || this.ctx.t - st.lastAt < GAP_S || st.cur || st.wait.length)) return false;
    if (st.cur?.car === c.idx && o.prio <= st.cur.prio) return false;
    const e = wallError(this.b, c), delay = 4 * clamp(this.ctx.cfg.wallDistrust ?? 0, 0, 1); if (expiresAt - this.ctx.t - delay < 5) return false;
    st.seen[key] = c.lap; const tr = TRIGGER[kind], pl = tr ? c.plan?.triggers?.find((t) => t.when === tr && c.lap >= t.fromLap && c.lap <= t.toLap) : undefined, planned = pl && opts.some((x) => x.id === pl.optionId) ? pl.optionId : undefined;
    const d: Decision = { id: `d${++st.n}`, textKey: `dec.${kind}`, options: opts, expiresAt, recommended: rec, confidence: clamp(conf * (1 - 0.55 * e), 0.15, 0.97), ...(planned ? { planned } : {}) };
    st.wait.push({ d, kind, car: c.idx, other: o.other ?? -1, prio: o.prio, showAt: this.ctx.t + delay, data: { kind, lap: c.lap, pos: c.pos, ...(o.data ?? {}) }, mean: o.mean ?? {} }); this.flush(); return true;
  }
  /** muestra la que sigue; si hay varias, primero la del auto mejor ubicado */
  private flush(): void {
    const st = this.st, t = this.ctx.t; if (st.cur) return; const ready = st.wait.filter((x) => t >= x.showAt).sort((a, b) => b.prio - a.prio || this.ctx.cars[a.car]!.pos - this.ctx.cars[b.car]!.pos), x = ready[0]; if (!x) return;
    st.wait = st.wait.filter((y) => y !== x); if (x.d.expiresAt - t < 3) { this.resolve(x, x.d.recommended!, 'engineer', true); return; }
    st.cur = x; st.count++; st.lastAt = t; if (x.kind === 'rain' || x.kind === 'dry') st.wetCount++;
    this.ctx.emit('decision', { car: x.car, ...(x.other >= 0 ? { other: x.other } : {}), weight: 5, data: { ...x.data, left: Math.round(x.d.expiresAt - t) }, decision: x.d });
  }
  tick(): void {
    const st = this.st, t = this.ctx.t, x = st.cur;
    if (x) { const c = this.ctx.cars[x.car]!; if (c.retired || c.finished || c.auto) st.cur = null; else if (t >= x.d.expiresAt || (x.kind === 'grid' && this.ctx.phase !== 'pre')) { st.cur = null; this.resolve(x, x.d.recommended!, 'engineer', true); } }
    const late = st.wait.filter((y) => t >= y.d.expiresAt - 1); if (late.length) { st.wait = st.wait.filter((y) => !late.includes(y)); for (const y of late) if (!this.ctx.cars[y.car]!.retired) this.resolve(y, y.d.recommended!, 'engineer', true); }
    this.flush();
  }
  decide(id: string, option: string, by: 'player' | 'engineer'): CommandResult {
    const x = this.st.cur; if (!x || x.d.id !== id) return { ok: false, reason: 'expired' }; if (!x.d.options.some((o) => o.id === option)) return { ok: false, reason: 'badOption' };
    this.st.cur = null; const r = this.resolve(x, option, by, false); this.flush(); return r;
  }
  private resolve(x: Item, option: string, by: 'player' | 'engineer', expired: boolean): CommandResult {
    const o = x.d.options.find((y) => y.id === option)!, c = this.ctx.cars[x.car]!, rec = x.d.recommended!; let res: CommandResult = { ok: true };
    if (o.command) res = this.run(c, o.command, by); this.apply(x, option, c);
    this.st.past.push({ id: x.d.id, kind: x.kind, car: x.car, option, rec, expect: x.mean[rec] ?? c.pos, lap: c.lap, by });
    this.ctx.emit('message', { car: x.car, ...(x.other >= 0 ? { other: x.other } : {}), weight: 2, data: { textKey: `dec.${x.kind}.${option}`, decision: x.d.id, option, recommended: rec, by, expired, overruled: by === 'player' && option !== rec } }); return res;
  }
  private run(c: CarState, cmd: SessionCommand, by: 'player' | 'engineer'): CommandResult { return cmd.type === 'plan' || cmd.type === 'teamOrder' || cmd.type === 'autoStrategy' ? this.b.onPlayerCommand(cmd) ?? { ok: true } : this.ctx.command(cmd, by); }
  /** efectos que no son un comando */
  private apply(x: Item, option: string, c: CarState): void {
    const b = this.b, lap = c.lap;
    if (option === 'stay') b.hold(c, lap); else if (option === 'stay2') b.hold(c, lap + 1); else if (option === 'extend') b.hold(c, lap + 3);
    if (option.startsWith('box') || option === 'inters' || option === 'wets' || option === 'slicks') b.replanLater(c);
    if ((x.kind === 'swap' || x.kind === 'swapBack') && option === 'swap') { const f = this.ctx.cars[x.other]!; b.orderSwap(f, c, x.kind === 'swapBack'); } else if (option === 'holdPos') b.onPlayerCommand({ type: 'teamOrder', order: 'hold' });
  }
  /** se decidió por otro lado (comando directo o automático) */
  settled(car: number): void { const st = this.st; if (st.cur?.car === car && st.cur.kind !== 'swap') st.cur = null; st.wait = st.wait.filter((x) => x.car !== car); }
  /** se fue la bandera: la pregunta ya no tiene sentido */
  flagGone(): void { const st = this.st, f = (x: Item | null): boolean => !!x && (x.kind === 'sc' || x.kind === 'vsc' || x.kind === 'red'); if (f(st.cur)) { this.ctx.emit('message', { car: st.cur!.car, weight: 1, data: { textKey: 'dec.gone', decision: st.cur!.d.id } }); st.cur = null; } st.wait = st.wait.filter((x) => !f(x)); }
  /** I3: al terminar, si cada decisión salió mejor o peor de lo que prometía la recomendación. Gestión lee el evento `decision` sin pregunta: `{choice, recommended, by, right?}` */
  outcome(c: CarState, out = false): void {
    for (const p of this.st.past) if (p.car === c.idx) {
      const d = c.pos - p.expect, right = out ? null : d < -0.4 ? true : d > 0.6 ? false : null;
      this.ctx.emit('decision', { car: c.idx, weight: 1, lap: p.lap, data: { choice: p.option, recommended: p.rec, by: p.by, kind: p.kind, id: p.id, ...(right === null ? {} : { right }) } });
    }
    if (!out) for (const p of this.st.past) if (p.car === c.idx) this.ctx.emit('message', { car: c.idx, weight: 1, data: { textKey: 'dec.outcome', decision: p.id, kind: p.kind, option: p.option, recommended: p.rec, by: p.by, overruled: p.by === 'player' && p.option !== p.rec, expected: Math.round(p.expect * 10) / 10, final: c.pos, good: c.pos <= p.expect + 0.6, lap: p.lap } }); this.st.past = this.st.past.filter((p) => p.car !== c.idx);
  }

  // ───────────── Armado de opciones ─────────────
  /** puesto esperado y riesgo de cada camino, con las mismas semillas para que la comparación sea limpia */
  private score(c: CarState, q: { box: string } | { stay: number }): { expectedPos: [number, number]; risk: number; mean: number } {
    const edit = (s: SimIn): void => { const me = s.cars.find((x) => x.idx === c.idx)!; if ('box' in q) me.stops = stopsFrom(this.b, c, c.lap, q.box); else me.stops = me.stops.map((x) => ({ ...x, lap: Math.max(x.lap, c.lap + q.stay) })); };
    const s = expected(this.b, c, 24, edit); return { expectedPos: widen(this.b, c, s), risk: clamp((s.pos[1] - s.pos[0]) / 9 + s.all.filter((p) => p > c.pos + 2).length / s.all.length * 0.5, 0.03, 1), mean: s.mean };
  }
  private box(c: CarState, id: string, set: string, vars: Record<string, string | number> = {}): Option & { mean: number } {
    const s = c.tyreSets.find((x) => x.id === set)!, r = this.score(c, { box: set }); return { id, labelKey: `opt.${id}`, command: { type: 'pit', car: c.idx, set, repairWing: c.damage.frontWing > 0.1 && c.frontWingSpares > 0 }, vars: { kind: s.kind, set, age: s.ageLaps, ...vars }, expectedPos: r.expectedPos, risk: r.risk, mean: r.mean };
  }
  private stay(c: CarState, id: string, laps: number): Option & { mean: number } { const r = this.score(c, { stay: laps }); return { id, labelKey: `opt.${id}`, vars: { laps }, expectedPos: r.expectedPos, risk: r.risk, mean: r.mean }; }
  private send(c: CarState, kind: DecKind, os: (Option & { mean: number })[], rec: string, gapS: number, expires: number, o: { prio: number; every?: number; other?: number; data?: Item['data'] }): boolean {
    const mean = Object.fromEntries(os.map((x) => [x.id, x.mean])), ex = os.map(({ mean: _m, ...x }) => x); return this.ask(c, kind, ex, rec, 0.5 + 0.45 * clamp(Math.abs(gapS) / 6, 0, 1), expires, { ...o, mean });
  }
  /** hasta cuándo se puede llamar a boxes esta vuelta (o la próxima, si ya no da) */
  private entryIn(c: CarState): number { const e = this.b.wall.toEntry(c); return this.ctx.t + (e < 9 ? e + this.b.wall.lapS : e) - 1.5; }
  private altSet(c: CarState, not: string): string | null {
    const s0 = c.tyreSets.find((s) => s.id === not), p = optimise(this.b.wall.m, this.b.inputFor(c, { first: 'now' })).find((x) => x.kinds[1] !== s0?.kind && x.margin < 12); return p?.sets[1] ?? null;
  }

  /** SC o VSC */
  neutral(c: CarState): void {
    const f = this.ctx.control.flag; if ((f !== 'sc' && f !== 'vsc') || c.pitRequest || c.pitS >= 0) return; const R = this.b.wall.m.N - c.lap; if (R < 2) return;
    if (!isSlick(c.tyre.kind) || this.b.wall.cond().water > CROSS.inter * 0.8) { this.rain(c, 3); return; }
    const e = this.b.evaluate(c), w = this.b.wall; if (!e.set || e.delta > 9) { this.ctx.emit('message', { car: c.idx, weight: 2, data: { textKey: 'radio.sc.stay', flag: f } }); return; }
    const os = [this.box(c, 'box', e.set)], alt = this.altSet(c, e.set); if (alt && Math.abs(e.delta) < 14) os.push(this.box(c, 'boxAlt', alt)); os.push(this.stay(c, 'stay', 1));
    this.send(c, f, os, e.delta < 0 ? 'box' : 'stay', e.delta, this.entryIn(c), { prio: 4, every: 2, data: { loss: Math.round(w.lossNow() * 10) / 10, rejoin: e.pos, mate: w.ctx.cars.some((o) => o.team === c.team && !!o.pitRequest), age: c.tyre.age } });
  }
  private rain(c: CarState, prio = 3): boolean {
    const w = this.b.wall, r = this.b.rainCall(c), v = w.rainView(c.team); if (!r) return false; const toSlick = isSlick(r.kind); if (r.gain < -5 || (r.gain < -1.5 && r.toCross > 3)) return false;
    const os: (Option & { mean: number })[] = [this.box(c, r.kind === 'I' ? 'inters' : r.kind === 'W' ? 'wets' : 'slicks', r.set)];
    if (r.kind === 'W') { const i = w.best(c.tyreSets, 'I', c.tyre.set); if (i && c.tyre.kind !== 'I') os.push(this.box(c, 'inters', i.id)); } else if (r.kind === 'I' && v.peak > CROSS.wet * 0.9) { const i = w.best(c.tyreSets, 'W', c.tyre.set); if (i) os.push(this.box(c, 'wets', i.id)); }
    os.push(this.stay(c, 'stay', 1)); if (os.length < 3) os.push(this.stay(c, 'stay2', 2));
    return this.send(c, toSlick ? 'dry' : 'rain', os, r.gain > 0 ? os[0]!.id : 'stay', r.gain, this.entryIn(c), { prio, every: 2, data: { toCross: Math.min(99, r.toCross), water: Math.round(w.cond().water * 100) / 100, peak: Math.round(v.peak * 100) / 100, loss: Math.round(w.lossNow() * 10) / 10 } });
  }
  /** al empezar cada vuelta: lluvia, rival que para o amenaza, plan que envejece */
  onLap(c: CarState): void {
    const w = this.b.wall, N = w.m.N, f = this.ctx.control.flag; if (c.pitRequest || f !== 'green' || this.ctx.phase !== 'running' || c.lap < 3 || N - c.lap < 3) return;
    if (this.rain(c) || !isSlick(c.tyre.kind) || w.rainView(c.team).toInter < 8 || !c.plan) return;
    const st = c.plan.stints[c.stops], end = st?.endLap ?? N, hasStop = c.plan.stints.length > c.stops + 1; if (this.ctx.cfg.kind === 'SPRINT') return;
    // la goma no llega a lo previsto
    const cliff = this.b.cliffLap(c); if (c.tyre.stintLaps > 5 && cliff < end - 3 && end - c.lap > 2) {
      const e = this.b.evaluate(c), p = e.delta < 0 ? e.now : e.later; if (p && e.set && this.send(c, 'tyres', [this.box(c, 'box', e.set), this.planOpt(c, 'replan', e.later ?? p), this.stay(c, 'stay', 1)], e.delta < 0 ? 'box' : 'replan', e.delta, this.entryIn(c), { prio: 2, every: 10, data: { cliff, end } })) return;
    }
    if (!hasStop && c.tyre.stintLaps < 10) return; if (c.lap < end - 8 && c.lap < 0.18 * N) return;
    const e = this.b.evaluate(c); if (!e.set) return; const early = end - c.lap;
    if ((e.why === 'cover' || e.why === 'undercut' || e.why === 'bluff') && early > 0 && e.delta < 1.8) {
      const cover = e.why !== 'undercut', o = this.ctx.cars[this.ctx.order[c.pos - 1 + (cover ? 1 : -1)] ?? -1]; if (!o) return;
      this.send(c, cover ? 'cover' : 'undercut', [this.box(c, 'box', e.set), this.stay(c, 'stay', 1), this.stay(c, 'extend', 4)], e.delta < 0 ? 'box' : 'stay', e.delta, this.entryIn(c), { prio: 2, every: 7, other: o.idx, data: { rival: o.entry.code, gap: Math.round(Math.abs(w.gap(o, c)) * 10) / 10, gain: Math.round(w.undercutGain(c, c.team) * 10) / 10, early } }); return;
    }
    if (early === 1 && (e.delta > 2.2 || w.rejoin(c, w.m.loss.green).cost > 1.6)) { const rj = w.rejoin(c, w.m.loss.green), a = this.ctx.cars[rj.aheadIdx]; this.send(c, 'extend', [this.box(c, 'box', e.set), this.stay(c, 'extend', 4)], e.delta > 0 ? 'extend' : 'box', e.delta, this.entryIn(c), { prio: 1, every: 12, ...(a ? { other: a.idx } : {}), data: { rejoin: rj.pos, rival: a?.entry.code ?? '', lossTraffic: Math.round(rj.cost * 10) / 10 } }); }
  }
  private planOpt(c: CarState, id: string, p: NonNullable<ReturnType<Brain['evaluate']>['later']>): Option & { mean: number } {
    const r = this.score(c, { stay: Math.max(1, p.ends[0]! - c.lap) }), past = (c.plan?.stints ?? []).slice(0, c.stops); const plan: StrategyPlan = { id: 'adj', label: c.plan?.label ?? '', stints: [...past, ...p.kinds.map((k, j) => { const comp = compoundOf(this.ctx.cfg, k); return { set: j ? p.sets[j]! : c.tyre.set, kind: k, ...(comp ? { compound: comp } : {}), endLap: p.ends[j]!, pace: 3 as const }; })], ...(c.plan?.triggers ? { triggers: c.plan.triggers } : {}) };
    return { id, labelKey: `opt.${id}`, command: { type: 'plan', car: c.idx, plan }, vars: { lap: p.ends[0]!, stops: p.stops }, expectedPos: r.expectedPos, risk: r.risk, mean: r.mean };
  }
  /** alerón tocado: reparar ya, en la próxima parada o seguir así */
  wing(c: CarState): void {
    const d = c.damage.frontWing, R = this.b.wall.m.N - c.lap; if (d < 0.12 || R < 2 || c.pitRequest || c.frontWingSpares < 1) return; const perLap = d * 3.2, next = c.plan?.stints[c.stops]?.endLap ?? 99, wait = Math.max(0, next - c.lap), e = this.b.evaluate(c); if (!e.set) return;
    const now = this.b.wall.lossNow() + 7, later = c.plan && c.plan.stints.length > c.stops + 1 ? perLap * wait + 7 : perLap * R, rec = now < later ? 'boxRepair' : 'stay';
    this.send(c, 'wing', [this.box(c, 'boxRepair', e.set), this.stay(c, 'stay', 0)], rec, now - later, this.entryIn(c), { prio: 3, every: 4, data: { perLap: Math.round(perLap * 10) / 10, wait, damage: Math.round(d * 100) } });
  }
  heat(c: CarState): void {
    if (c.engineTemp < 126 || this.ctx.control.flag !== 'green' || c.liftCoast >= 2) return; const R = this.b.wall.m.N - c.lap; if (R < 2) return;
    this.ask(c, 'heat', [{ id: 'lift', labelKey: 'opt.lift', command: { type: 'liftCoast', car: c.idx, level: 2 }, vars: { perLap: 0.4 }, risk: 0.1 }, { id: 'cool', labelKey: 'opt.cool', command: { type: 'pace', car: c.idx, mode: 2 }, vars: { perLap: 0.55 }, risk: 0.08 }, { id: 'go', labelKey: 'opt.go', risk: clamp((c.engineTemp - 120) / 18, 0.2, 0.9) }], 'lift', 0.75, this.ctx.t + 40, { prio: 2, every: 10, data: { temp: Math.round(c.engineTemp), gapBehind: Math.round(c.gapBehind * 10) / 10 } });
  }
  /** c viene detrás de `front` y es más rápido, o le quedaron debiendo el puesto */
  swap(front: CarState, c: CarState, perLap: number, badStop: boolean): void {
    this.ask(c, badStop ? 'swapBack' : 'swap', [{ id: 'swap', labelKey: 'opt.swap', vars: { front: front.entry.code, back: c.entry.code }, risk: clamp(this.b.refusal(front), 0.03, 0.9) }, { id: 'holdPos', labelKey: 'opt.holdPos', risk: 0.15 }, { id: 'free', labelKey: 'opt.free', command: { type: 'teamOrder', order: 'free' }, risk: clamp(0.15 + (c.entry.aggression + front.entry.aggression) / 400, 0, 0.7) }],
      badStop || perLap > 0.5 ? 'swap' : 'free', badStop ? 0.8 : clamp(0.45 + perLap * 0.3, 0.4, 0.9), this.ctx.t + 45, { prio: badStop ? 3 : 2, every: 12, other: front.idx, data: { perLap: Math.round(perLap * 100) / 100, gap: Math.round(this.b.wall.gap(front, c) * 10) / 10, front: front.entry.code, back: c.entry.code, rule: badStop } });
  }
  /** pasar por boxes o stop & go: elegir la vuelta (máximo dos cruces de meta) */
  penalty(c: CarState, kind: string): void {
    if (kind !== 'driveThrough' && kind !== 'stopGo') return; const rj = this.b.wall.rejoin(c, this.b.wall.m.loss.green * 0.75), nx = this.b.wall.rejoin(c, this.b.wall.m.loss.green * 0.75, 1), set = c.tyre.set;
    this.ask(c, 'penalty', [{ id: 'serve', labelKey: 'opt.serve', command: { type: 'pit', car: c.idx, set }, vars: { pos: rj.pos }, expectedPos: [rj.pos, rj.pos + 1], risk: 0.2 }, { id: 'stay', labelKey: 'opt.serveNext', vars: { pos: nx.pos }, expectedPos: [nx.pos, nx.pos + 1], risk: 0.35 }], rj.cost <= nx.cost + 0.3 ? 'serve' : 'stay', 0.7, this.entryIn(c), { prio: 4, every: 1, data: { penalty: kind } });
  }
  /** bandera roja: goma para la relargada */
  red(c: CarState, best: string): void {
    const kinds = new Set<string>(), os: Option[] = []; const add = (id: string): void => { const s = c.tyreSets.find((x) => x.id === id); if (!s || kinds.has(s.kind) || os.length > 2) return; kinds.add(s.kind); os.push({ id: `box${s.kind}`, labelKey: 'opt.fit', command: { type: 'pit', car: c.idx, set: id }, vars: { kind: s.kind, set: id, age: s.ageLaps } }); };
    add(best); for (const k of ['S', 'M', 'H', 'I'] as const) { const s = this.b.wall.best(c.tyreSets, k, c.tyre.set); if (s && (k !== 'I' || this.b.wall.cond().water > 0.04)) add(s.id); } if (!os.length) return;
    this.ask(c, 'red', os, os[0]!.id, 0.75, this.ctx.t + 150, { prio: 4, every: 0, data: { lapsLeft: this.b.wall.m.N - c.lap } });
  }
  /** M9: última chance de cambiar de goma en la grilla */
  grid(): void {
    for (const c of this.ctx.cars) {
      if (!this.b.mine(c) || !c.plan) continue; const v = this.b.wall.rainView(c.team), doubt = v.water.slice(0, 7).some((x) => x > 0.04), first = c.plan.stints[0]!; if (!doubt) continue;
      const ks = (['I', 'M', 'S', 'W'] as const).filter((k) => (k !== 'W' || v.peak > CROSS.wet * 0.8) && this.b.wall.best(c.tyreSets, k)), avg = v.water.slice(0, 8).reduce((a, x) => a + x, 0) / Math.min(8, v.water.length), rec = avg > CROSS.wet && ks.includes('W') ? 'W' : avg > CROSS.inter && ks.includes('I') ? 'I' : isSlick(first.kind) ? first.kind : 'M';
      const pick: string[] = [rec, ...ks.filter((k) => k !== rec)].slice(0, 3), os: Option[] = pick.map((k) => { const s = c.tyreSets.find((x) => x.id === first.set && x.kind === k) ?? this.b.wall.best(c.tyreSets, k as 'M')!; return { id: `fit${k}`, labelKey: 'opt.fit', command: { type: 'plan', car: c.idx, plan: this.b.startPlan(c, s.id) }, vars: { kind: k, set: s.id, age: s.ageLaps } }; });
      this.ask(c, 'grid', os, `fit${rec}`, 0.5 + 0.4 * clamp(Math.abs(avg - CROSS.inter) / CROSS.inter, 0, 1), this.ctx.t + 240, { prio: 4, data: { water: Math.round(v.water[0]! * 100) / 100, toInter: Math.min(99, v.toInter) } });
    }
  }
  save(): DecSave { return structuredClone(this.st); }
  load(d: DecSave): void { this.st = structuredClone(d); }
}
export type { WhatIfQ };
