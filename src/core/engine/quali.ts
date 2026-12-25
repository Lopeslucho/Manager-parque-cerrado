/**
 * Clasificación (Q1-Q2-Q3) y clasificación sprint (SQ1-SQ2-SQ3), reglamento 2026 B2.4: 22 → 16 → 10.
 * Los muros rivales eligen cuándo salir (la pista mejora, pero al final hay tráfico y amarillas), cuántos blandos gastar,
 * si la vuelta alcanza para pasar y qué hacer con lluvia. El auto del jugador sale cuando él lo pide; si está en automático, lo maneja el ingeniero.
 */
import type { Compound, TyreSet } from '../types/data';
import type { CommandResult, SessionCommand, TyreSetState } from '../types/session';
import { clamp } from '../util/math';
import type { CarState, EngineCtx, LapInfo, RunOrder, RunPlanner } from './internal';
import { baseRaceLap, fuelPerLap } from './pace';
import type { Control } from './racecontrol';
import { compoundOf, isSlick } from './stratmodel';
import { warmupLoss } from './tyres';
import { TUNE } from './tune';
import { CROSS, evaporation, lineWater, projectLine } from './weather';

interface Seg { name: string; durationS: number; advance: number; compound?: 'M' | 'S' }
interface QCar { next: number; runs: number; tries: number; left: boolean; pushed: boolean; laps: number; setAt: number; newUsed: number; want: number; miss: number; cooled: number; skip: boolean; told: boolean; slow: number; slowBy: number }
interface QSave { endAt: number; brk: number; called: boolean; cars: QCar[]; out: number[]; last: number; danger: boolean; red: boolean; view: { t: number; w: number[] } }
const fresh = (): QCar => ({ next: 0, runs: 0, tries: 0, left: false, pushed: false, laps: 0, setAt: 1e9, newUsed: 0, want: 2, miss: 0, cooled: 0, skip: false, told: false, slow: 0, slowBy: -1 });

export class Quali implements RunPlanner {
  readonly segs: Seg[]; private readonly sprint: boolean; private st: QSave; private readonly fuelLap: number; private readonly q: number[]; private base: number[] = [];
  constructor(private readonly ctx: EngineCtx) {
    this.sprint = ctx.cfg.kind === 'SQ'; const r = ctx.cfg.rules; this.segs = this.sprint ? r.sprintQualiSegments : r.qualiSegments; this.fuelLap = fuelPerLap(ctx.cfg);
    this.q = ctx.cars.map((c) => { const v = clamp((0.6 * c.entry.strategist + 0.4 * c.entry.engineer - 35) / 60, 0, 1); return c.entry.isPlayer ? v : v * (0.6 + 0.4 * clamp(ctx.cfg.difficulty, 0, 1)); });
    this.st = { endAt: 0, brk: 0, called: false, cars: ctx.cars.map(fresh), out: [], last: 0, danger: false, red: false, view: { t: -999, w: [] } };
  }
  private r() { return this.ctx.rng('quali'); }
  private get lapT(): number { return this.ctx.track.lapRef * (1 + 0.12 * clamp(lineWater(this.ctx.weather) / 0.4, 0, 1.4)); }
  /** s desde el garaje hasta empezar la vuelta lanzada */
  private get outT(): number { return this.lapT * 1.2 + 22; }
  private seg(): Seg { return this.segs[Math.min(this.ctx.segment, this.segs.length - 1)]!; }
  private live(): CarState[] { return this.ctx.cars.filter((c) => !c.eliminated && !c.retired); }
  private bestOf(c: CarState, k = this.ctx.segment): number { return c.segBest[k] || 0; }
  /** cuántos quedan afuera del segmento con la tabla actual */
  private cut(): number { return this.seg().advance; }

  init(): void {
    const r = this.r(), k = this.ctx.cfg.circuit.refPole / 85; this.base = this.ctx.cars.map((c) => baseRaceLap(this.ctx.cfg, c.entry) + r.normal(0, 0.16) * k); this.start(0);
  }
  /** puesto que cada equipo cree que puede lograr */
  private rank(c: CarState): number { const b = this.base[c.idx] ?? 0; let n = 1; for (let i = 0; i < this.base.length; i++) if (i !== c.idx && this.base[i]! < b) n++; return n; }
  private start(k: number): void {
    const st = this.st, r = this.r(); this.ctx.act.startSegment(k); st.endAt = this.ctx.t + this.segs[k]!.durationS; st.called = false; st.brk = 0; st.danger = false;
    for (const c of this.ctx.cars) {
      const s = (st.cars[c.idx] = fresh()); if (c.eliminated || c.retired) continue; s.want = this.runsFor(c, k); const wet = this.water(4);
      // los lentos salen primero a pista vacía; los rápidos esperan que mejore. Con agua en camino, todos al semáforo
      s.next = this.ctx.t + (this.closing() ? r.range(1, 25) : wet > CROSS.inter * 0.6 ? r.range(5, 90) : k === 0 ? 30 + (22 - this.rank(c)) * 6 + r.range(0, 110) : r.range(15, 150));
    }
    this.ctx.emit('message', { weight: 3, data: { textKey: 'quali.start', seg: this.segs[k]!.name, cars: this.live().length, cut: this.segs[k]!.advance, minutes: Math.round(this.segs[k]!.durationS / 60) } });
  }
  private runsFor(c: CarState, k: number): number { if (this.sprint) return k === 2 ? (this.ctx.cfg.circuit.refPole < 80 ? 2 : 1) : 2; const s = this.newSets(c, 'S').length, last = k === this.segs.length - 1; return last ? 2 : this.rank(c) <= 6 && k === 0 && s < 6 ? 1 : 2; }

  // ───────────── Clima y gomas ─────────────
  private view(): number[] {
    const w = this.ctx.weather, st = this.st; if (this.ctx.t - st.view.t < 40 && this.ctx.t >= st.view.t) return st.view.w;
    st.view = { t: this.ctx.t, w: projectLine(w.forecast(this.ctx.t), w.wetness, w.wetness * (1 - w.dryLine), evaporation(w.now.track, w.now.wind, w.now.humidity), 8, this.ctx.t, 20) }; return st.view.w;
  }
  private water(min = 0): number { return min <= 0 ? lineWater(this.ctx.weather) : this.view()[Math.min(19, min)] ?? 0; }
  /** la ventana seca se cierra: conviene salir ya */
  private closing(): boolean { const n = this.water(); return n < CROSS.inter * 0.7 && (this.water(6) > CROSS.inter || this.water(11) > CROSS.inter * 1.3); }
  /** se está secando: lo mejor llega al final */
  private drying(): boolean { return this.water() > 0.02 && this.water(6) < this.water() * 0.75; }
  private kindNow(): TyreSet { const w = Math.max(this.water(), 0.75 * this.water(3)); if (w > CROSS.wet) return 'W'; if (w > CROSS.inter) return 'I'; return this.sprint ? this.seg().compound ?? 'S' : 'S'; }
  private newSets(c: CarState, k: TyreSet): TyreSetState[] { return c.tyreSets.filter((s) => s.kind === k && !s.returned && !s.used && s.wear < 0.02); }
  private usedSet(c: CarState, k: TyreSet): TyreSetState | undefined { return c.tyreSets.filter((s) => s.kind === k && !s.returned && s.wear < 0.5).sort((a, b) => a.wear - b.wear)[0]; }
  /** qué juego pone: cuida blandos nuevos para los segmentos que espera correr */
  private pickSet(c: CarState, last: boolean): TyreSetState | undefined {
    const k = this.kindNow(), seg = this.ctx.segment, s = this.st.cars[c.idx]!, nw = this.newSets(c, k); if (!isSlick(k)) return nw[0] ?? this.usedSet(c, k) ?? this.usedSet(c, 'I');
    if (this.sprint) return s.newUsed < 1 && nw[0] ? nw[0] : this.usedSet(c, k) ?? nw[0]; // SQ1 y SQ2: un juego nuevo como máximo
    const rk = this.rank(c), later = seg === 0 ? (rk <= 11 ? 3 : rk <= 17 ? 1 : 0) : seg === 1 ? (rk <= 12 ? 2 : 0) : 0, danger = this.margin(c) < 0.15, spare = nw.length > later || (last && danger && nw.length > (seg === 2 ? 0 : 1)); if (spare && nw[0]) return nw[0];
    return this.usedSet(c, 'S') ?? this.newSets(c, 'M')[0] ?? this.usedSet(c, 'M') ?? nw[0];
  }

  // ───────────── Marcha ─────────────
  /** s de ventaja sobre el corte (negativo = afuera); sin vuelta = -9 */
  private margin(c: CarState): number {
    const n = this.cut(), mine = this.bestOf(c); if (!mine) return -9; if (!n) return 0; const ts = this.live().map((x) => this.bestOf(x)).filter((x) => x > 0).sort((a, b) => a - b), pos = ts.findIndex((x) => x >= mine) + 1, edge = ts[n] ?? null; // primer eliminado
    return edge === null ? (pos <= n ? 0.6 : -0.2) : edge - mine;
  }
  step(): void {
    const ctx = this.ctx, st = this.st, t = ctx.t; if (st.brk > 0) { ctx.timeLeft = Math.max(0, st.brk - t); if (t >= st.brk) this.start(ctx.segment + 1); return; }
    const red = ctx.control.redFlag !== null; if (red && !st.called) st.endAt += 1; // con roja el reloj se para
    if (st.red && !red) { for (const c of this.live()) { const s = st.cars[c.idx]!; if (c.status === 'garage') s.next = Math.min(s.next, t + this.r().range(1, 40)); if (s.want <= s.runs && this.margin(c) < 0.8) s.want = s.runs + 1; } } st.red = red;
    ctx.timeLeft = Math.max(0, st.endAt - t);
    if (red && ctx.timeLeft < this.outT) { st.endAt = t; ctx.timeLeft = 0; } // no da para una vuelta más: no se reanuda
    if (!st.called && ctx.timeLeft <= 0) { st.called = true; ctx.act.chequered(); }
    if (st.called) { if (this.live().every((c) => c.status === 'garage' || c.status === 'inLap' || c.status === 'stopped')) this.endSegment(); return; }
    if (!st.danger && ctx.timeLeft < 330 && this.cut()) { st.danger = true; const o = this.order(), b = o[this.cut() - 1], f = o[this.cut()]; if (b !== undefined && f !== undefined) ctx.emit('message', { car: b, other: f, weight: 3, data: { textKey: 'quali.danger', cut: this.cut(), left: Math.round(ctx.timeLeft) } }); }
    if (red) return; this.watchSlow();
    for (const c of ctx.cars) if (c.status === 'garage' && !c.eliminated && !c.retired) { if (c.auto) this.consider(c); else this.remind(c); }
  }
  private consider(c: CarState): void {
    const s = this.st.cars[c.idx]!, left = this.ctx.timeLeft, t = this.ctx.t, need = this.outT + 5; if (left < need || t < s.next) return;
    const final = s.runs >= s.want - 1 && s.runs > 0, m = this.margin(c), n = this.cut();
    // ¿alcanza con lo hecho? El muro calcula cuánto va a mejorar la pista y puede equivocarse
    if (n && s.runs > 0 && m > -8 && !this.drying()) { const gain = (0.16 + 0.55 * (1 - this.ctx.weather.rubber)) * (left / 700) * (this.ctx.cfg.circuit.refPole / 85), safe = (0.42 + gain * 1.5) * (1 - 0.3 * (1 - this.q[c.idx]!) * (this.st.cars[c.idx]!.setAt % 1)); /* el muro flojo se confía */ if (m > safe) { if (!s.skip) { s.skip = true; this.ctx.emit('message', { car: c.idx, weight: 1, data: { textKey: 'quali.stayIn', margin: Math.round(m * 1000) / 1000 } }); } s.next = t + 25; return; } }
    if (s.runs >= s.want && m > 0.05 && n) { s.next = t + 30; return; } if (s.runs >= s.want + 1 || (!n && s.runs >= s.want)) return;
    const set = this.pickSet(c, final); if (!set) { s.next = 1e9; return; } const lap = this.lapT, wet = !isSlick(set.kind) || this.drying(), room = Math.floor((left - this.outT) / lap) + 1, laps = wet ? clamp(room, 1, 5) : s.runs === 0 && set.kind !== 'S' && room >= 4 ? 2 : 1;
    c.hold = this.holdBack(c); this.ctx.act.sendOut(c.idx, this.run(set.id, laps));
  }
  /** margen que deja el piloto (% de vuelta) cuando con menos alcanza: en Q1 y Q2 los de adelante no arriesgan. En 2026 los cinco primeros mejoran 1,2 % de Q1 a Q3 y los del 11.º al 16.º, 0,3 de Q1 a Q2 */
  private holdBack(c: CarState): number {
    const n = this.cut(); if (!n) return 0; const live = this.live().map((x) => this.base[x.idx]!).sort((a, b) => a - b), edge = live[Math.min(n, live.length - 1)]!, room = (edge / this.base[c.idx]! - 1) * 100, tried = this.st.cars[c.idx]!.runs > 0 && this.margin(c) < 0.25;
    return tried ? 0 : clamp((room - 0.25) * TUNE.qHold, 0, 0.75);
  }
  private run(set: string, laps: number): RunOrder { return { program: 'qualiSim', set, laps, fuelKg: this.fuelLap * (1.75 + laps * 1.05), push: true }; }
  /** al jugador: el ingeniero avisa la última hora razonable de salida */
  private remind(c: CarState): void {
    const s = this.st.cars[c.idx]!, left = this.ctx.timeLeft; if (s.told || left > this.outT + 55 || left < this.outT) return; s.told = true; const m = this.margin(c); if (this.cut() && m > 1.2) return;
    this.ctx.emit('message', { car: c.idx, weight: 4, data: { textKey: 'radio.quali.goNow', left: Math.round(left - this.outT), margin: m < -8 ? 0 : Math.round(m * 1000) / 1000, noTime: m < -8 } });
    if (this.ctx.cfg.assistPlayer) { const set = this.pickSet(c, true); if (set) this.ctx.act.sendOut(c.idx, this.run(set.id, 1)); }
  }
  /** autos lentos que le tapan la vuelta a uno lanzado */
  private watchSlow(): void {
    const cs = this.ctx.cars, L = this.ctx.track.L; for (const c of cars(cs)) {
      if (c.lapType !== 'push' || c.status === 'garage') continue; const s = this.st.cars[c.idx]!; if (!(c.gapAhead > 0 && c.gapAhead < 0.55)) { s.slow = 0; continue; }
      let b = -1, d = 40; for (const o of cs) { if (o === c || o.pitS >= 0 || o.status === 'garage' || o.lapType === 'push' || o.retired || Math.abs(o.d - c.d) > 1.7) continue; const g = (((o.s - c.s) % L) + L) % L; if (g < d) { d = g; b = o.idx; } } if (b < 0 || cs[b]!.team === c.team) { if (b < 0) s.slow = 0; continue; }
      s.slow++; s.slowBy = b; if (s.slow === 2 && this.r().chance(0.07)) { (this.ctx.control as Partial<Control> & typeof this.ctx.control).onImpeding?.(b, c.idx, 1.2 + this.r().range(0, 2)); }
    }
  }

  // ───────────── Vueltas ─────────────
  onRunLap(car: number, info: LapInfo): 'push' | 'cool' | 'in' {
    const c = this.ctx.cars[car]!, s = this.st.cars[car]!, left = this.st.endAt - this.ctx.t, lap = this.lapT; s.left = true; if (this.st.called || this.ctx.control.redFlag) return 'in';
    if (info.type === 'out') {
      s.runs++; if (left <= 0) return 'in'; const run = c.tyreSets.find((x) => x.id === c.tyre.set); if (run && !run.wear) s.newUsed++;
      // goma dura o pista fría: una vuelta más de preparación; también para despegarse del de adelante
      const cold = warmupLoss({ kind: c.tyre.kind, ...(c.tyre.compound ? { compound: c.tyre.compound as Compound } : {}), trackTemp: this.ctx.weather.now.track, entry: c.entry }) > 1.75, jam = c.gapAhead > 0 && c.gapAhead < 1.7 && this.r().chance(0.35 + 0.5 * this.q[car]!);
      if ((cold || jam) && s.cooled < 1 && left > lap * 1.5) { s.cooled++; return 'cool'; } s.tries++; s.pushed = true; return 'push';
    }
    if (info.type === 'cool') { if (left <= 0) return 'in'; s.tries++; s.pushed = true; return 'push'; }
    if (info.type !== 'push') return 'in'; s.cooled = 0; s.laps++; if (info.valid && this.bestOf(c) === info.time) s.setAt = this.ctx.t;
    if (left < 6) return 'in'; const wet = !isSlick(c.tyre.kind) || this.drying(); if (c.runLapsLeft > 0) return wet ? 'push' : left > lap * 1.4 ? 'cool' : 'in';
    // vuelta anulada o arruinada: si hay tiempo y goma, otra más
    if ((!info.valid || info.traffic > 0.7) && s.miss < 1 && left > lap * 1.35 && c.tyre.wear < 0.45) { s.miss++; return c.auto || info.valid === false ? 'cool' : 'in'; } return 'in';
  }
  onRunDone(car: number): void {
    const s = this.st.cars[car]!, t = this.ctx.t, r = this.r(); s.cooled = 0; s.miss = 0; if (this.st.called || s.runs === 0) return; const service = r.range(75, 130), q = this.q[car]!;
    // última salida: apurar la goma en la pista sin quedar atrás del tráfico; los mejores muros afinan más
    const spread = this.ctx.cfg.circuit.lengthM > 6000 ? 1.4 : 1, at = this.st.endAt - this.outT - clamp(r.normal(62 - 14 * q, 34 - 14 * q), 9, 170) * spread; const late = this.st.endAt - this.outT - 10; s.next = this.closing() || !this.bestOf(this.ctx.cars[car]!) ? t + service : Math.max(t + service, at); if (s.next > late && late > t + 40) s.next = late;
  }

  // ───────────── Cierre y orden ─────────────
  private endSegment(): void {
    const ctx = this.ctx, st = this.st, k = ctx.segment, seg = this.seg(), o = this.order(), last = k >= this.segs.length - 1, p1 = o[0]!; ctx.emit('segmentEnd', { car: p1, weight: 4, data: { seg: seg.name, time: this.bestOf(ctx.cars[p1]!), last } });
    if (k === 0 && ctx.weather.wetness < 0.05) { const top = this.bestOf(ctx.cars[p1]!); for (const c of ctx.cars) { const b = this.bestOf(c); if (top && (!b || b > top * 1.07)) ctx.emit('message', { car: c.idx, weight: 2, data: { textKey: 'quali.107', time: b } }); } } // B2.4.4
    if (last) { ctx.act.finish(); return; }
    const out = o.filter((i) => !ctx.cars[i]!.eliminated).slice(seg.advance); st.out = [...out, ...st.out]; const edge = this.bestOf(ctx.cars[o[seg.advance - 1]!]!);
    for (const i of out) { const c = ctx.cars[i]!; c.eliminated = true; const b = this.bestOf(c); ctx.emit('eliminated', { car: i, weight: c.entry.isPlayer ? 5 : this.rank(c) <= seg.advance - 4 ? 4 : 2, data: { seg: seg.name, pos: o.indexOf(i) + 1, by: b && edge ? Math.round((b - edge) * 1000) / 1000 : 0, surprise: this.rank(c) <= seg.advance - 4 } }); }
    ctx.phase = 'segmentBreak'; const x = Number(ctx.cfg.rules.extra?.breakBetweenSegmentsS ?? 420); st.brk = ctx.t + (k === 1 ? x + 60 : x);
  }
  order(): number[] {
    const k = this.ctx.segment, cs = this.ctx.cars, st = this.st, key = (c: CarState): number => { const b = this.bestOf(c, k); if (b) return b; const s = st.cars[c.idx]!; return 1e5 + (s.pushed ? 0 : s.left ? 1e4 : 2e4) + (k > 0 ? this.bestOf(c, k - 1) : 100 + c.idx); };
    const on = cs.filter((c) => !c.eliminated).sort((a, b) => key(a) - key(b) || st.cars[a.idx]!.setAt - st.cars[b.idx]!.setAt).map((c) => c.idx); return [...on, ...st.out];
  }
  practice(): undefined { return undefined; }
  onPlayerCommand(cmd: SessionCommand): CommandResult | null {
    if (cmd.type !== 'run') return null; const c = this.ctx.cars[cmd.car], no = (reason: string): CommandResult => ({ ok: false, reason }); if (!c?.entry.isPlayer) return no('notYours'); if (c.eliminated) return no('eliminated'); if (this.st.brk > 0) return no('segmentBreak'); if (this.st.called || this.ctx.timeLeft < 8) return no('noTime');
    if (cmd.setup && Object.keys(cmd.setup).length) return no('parcFerme'); const s = c.tyreSets.find((x) => x.id === cmd.set); if (!s || s.returned) return no('noSet');
    if (this.sprint && isSlick(s.kind)) { const must = this.seg().compound ?? 'S'; if (s.kind !== must) return no('wrongCompound'); if (!s.used && this.st.cars[c.idx]!.newUsed >= 1 && this.ctx.segment < 2) return no('oneNewSet'); }
    c.hold = this.holdBack(c); return this.ctx.act.sendOut(c.idx, { program: 'qualiSim', set: cmd.set, laps: clamp(cmd.laps || 1, 1, 6), fuelKg: cmd.fuelKg ?? this.fuelLap * (1.75 + 1.05 * (cmd.laps || 1)), push: cmd.push ?? true });
  }
  save(): unknown { return { st: structuredClone(this.st), base: [...this.base] }; }
  load(d: unknown): void { const x = structuredClone(d) as { st: QSave; base: number[] }; this.st = x.st; this.base = x.base; }
}
const cars = (cs: CarState[]): CarState[] => cs.filter((c) => !c.eliminated && !c.retired && c.pitS < 0);
export { compoundOf };
