/**
 * Lo que ve un muro de boxes: huecos, ritmos observados, desgaste propio medido y ajeno estimado, regreso a pista y proyección de agua.
 * Regla de honestidad: nada de acá lee el desgaste real de un rival, su plan, el clima futuro ni los sorteos del motor.
 */
import type { TyreSet, Compound } from '../types/data';
import type { SessionEntry, TyreSetState } from '../types/session';
import { clamp, mod } from '../util/math';
import type { CarState, EngineCtx, LapInfo } from './internal';
import { compoundOf, isSlick, StratModel, tyreOf, type Belief, type Cond, type Slick, type TyreNow } from './stratmodel';
import { CROSS, evaporation, lineWater, projectLine } from './weather';

export interface Rejoin { pos: number; ahead: number; behind: number; /** s que se esperan perder en tráfico */ cost: number; /** idx del que queda justo adelante, -1 si nadie */ aheadIdx: number }
export interface RainView { water: number[]; /** vueltas hasta que la línea cruza a otra goma; 99 = no se ve */ toInter: number; toSlick: number; peak: number }
interface WallSave { form: number[]; n: number[]; bel: Belief[]; pitLap: number[]; bias: number[] }

export class Wall {
  readonly m: StratModel; readonly q: number[] = []; readonly nTeams: number;
  /** s/vuelta de cada auto respecto del modelo de goma y nafta: se aprende mirando los tiempos */
  form: number[] = []; private n: number[] = [];
  bel: Belief[] = []; pitLap: number[] = [];
  /** optimismo del meteorólogo de cada equipo: -1 cree en lo seco, +1 en lo mojado */
  bias: number[] = [];
  private rain = new Map<string, { t: number; v: RainView }>(); private tab: Float64Array | null = null; private tabT = -99;

  constructor(readonly ctx: EngineCtx) {
    this.m = new StratModel(ctx.cfg, ctx.totalLaps || ctx.cfg.laps || ctx.cfg.circuit.laps);
    this.nTeams = Math.max(0, ...ctx.cars.map((c) => c.team)) + 1;
    for (let k = 0; k < this.nTeams; k++) this.q.push(this.quality(ctx.cars.find((c) => c.team === k)?.entry));
  }
  /** calidad 0-1 del muro; la dificultad sólo afecta a los rivales */
  private quality(e?: SessionEntry): number {
    if (!e) return 0.5; const raw = clamp((0.62 * e.strategist + 0.38 * e.engineer - 35) / 60, 0, 1);
    return e.isPlayer ? raw : raw * (0.6 + 0.4 * clamp(this.ctx.cfg.difficulty, 0, 1));
  }
  init(): void {
    const r = this.ctx.rng('strategy'), k = this.ctx.cfg.circuit.refPole / 85, c = this.cond();
    this.bel = this.q.map((q) => { const s = 0.13 - 0.09 * q; return { S: this.err(r.normal(0, s)), M: this.err(r.normal(0, s)), H: this.err(r.normal(0, s)) }; });
    this.bias = this.q.map((q) => clamp(r.normal(0.05, 0.55 * (1 - q)), -0.8, 0.8));
    // punto de partida: el ritmo que cada auto mostró en el fin de semana; la forma del domingo (±0,3 s) no se sabe y se aprende vuelta a vuelta
    this.form = this.ctx.cars.map((x) => this.m.clean(x.entry, { ...c, water: 0 }, this.m.N) - this.m.fuelSec * this.m.fuelAt(this.m.N) + 0.36 * k); this.n = this.ctx.cars.map(() => 0); this.pitLap = this.ctx.cars.map(() => -99);
  }
  private err(x: number): number { return clamp(1 + x, 0.75, 1.3); }

  // ───────────── Condiciones ─────────────
  cond(): Cond { const w = this.ctx.weather; return { track: w.now.track, air: w.now.air, water: lineWater(w) }; }
  get lapS(): number { const f = this.ctx.control?.flag; return this.ctx.track.lapRef * (f === 'sc' ? 1.6 : f === 'vsc' ? 1.5 : 1) * (1 + 0.11 * clamp(lineWater(this.ctx.weather) / 0.4, 0, 1.3)); }
  /** agua prevista en la línea, por vuelta, según el pronóstico público y el sesgo del meteorólogo */
  rainView(team: number): RainView {
    const b = Math.round((this.bias[team] ?? 0) * 2.5) / 2.5, key = String(b), old = this.rain.get(key), w = this.ctx.weather;
    if (old && this.ctx.t - old.t < 45) return old.v;
    const n = this.ctx.cars.filter((c) => !c.retired && !c.finished && c.pitS < 0).length, ev = evaporation(w.now.track, w.now.wind, w.now.humidity), mins = 32;
    const min = projectLine(w.forecast(this.ctx.t), w.wetness, w.wetness * (1 - w.dryLine), ev, (n * 60) / this.ctx.track.lapRef, this.ctx.t, mins, b);
    const water: number[] = [], per = this.ctx.track.lapRef / 60; for (let l = 0; l * per < mins - 1; l++) water.push(min[Math.min(mins - 1, Math.round(l * per))]!);
    const now = lineWater(w); water[0] = now; const hi = water.findIndex((x) => x > CROSS.inter), lo = water.findIndex((x) => x < CROSS.inter);
    const v = { water, toInter: hi < 0 ? 99 : hi, toSlick: lo < 0 ? 99 : lo, peak: Math.max(...water) };
    this.rain.set(key, { t: this.ctx.t, v }); return v;
  }

  // ───────────── Gomas ─────────────
  /** goma de un auto vista desde un equipo: la propia se mide, la ajena se estima por edad y tiempos */
  tyre(c: CarState, viewer: number): TyreNow {
    const y = c.tyre, base: TyreNow = { kind: y.kind, ...(y.compound ? { compound: y.compound } : {}), wear: y.wear, age: y.age, set: y.set };
    if (c.team === viewer) return base;
    const per = this.m.wear(c.entry, { ...base, wear: 0, age: 0 }, this.cond(), Math.max(1, c.lap - Math.round(y.stintLaps / 2))), b = isSlick(y.kind) ? this.bel[viewer]![y.kind] : 1;
    return { ...base, wear: clamp(per * b * y.age, 0, 1.1) };
  }
  best(sets: readonly TyreSetState[], kind: TyreSet, not?: string): TyreSetState | undefined {
    let b: TyreSetState | undefined; for (const s of sets) if (s.kind === kind && !s.returned && s.id !== not && s.wear < 0.6 && (!b || s.wear < b.wear)) b = s; return b;
  }
  /** s/vuelta actuales de un auto según lo observado */
  pace(c: CarState, viewer: number, t = this.tyre(c, viewer), water = this.cond().water): number { const k = this.cond(); return this.form[c.idx]! + this.m.pace(c.entry, t, { ...k, water }) + this.m.fuelSec * this.m.fuelAt(c.lap); }
  /** s que se ganan en la primera vuelta completa con goma nueva respecto de seguir, ya descontado el calentamiento */
  undercutGain(c: CarState, viewer: number, kind?: Slick): number {
    const k = this.cond(), old = this.tyre(c, viewer), next = kind ?? (['H', 'M', 'S'] as const).find((x) => this.best(c.tyreSets, x, c.tyre.set)) ?? 'M', comp = compoundOf(this.ctx.cfg, next);
    const s = this.best(c.tyreSets, next, c.tyre.set), nw: TyreNow = s ? tyreOf(this.ctx.cfg, s) : { kind: next, ...(comp ? { compound: comp } : {}), wear: 0, age: 0 };
    return 1.35 * (this.m.pace(c.entry, old, k) - this.m.pace(c.entry, nw, k)) - 0.55 * this.m.warm(c.entry, next, comp, k);
  }
  /**
   * Parar antes que `o` (que viene `g` s adelante): margen en segundos y chance de quedarle adelante si contesta 1 a 4 vueltas después.
   * Ajustado con 625 intentos del motor completo (22 pistas, semillas 71-76 y 81-88, la mitad pedidos al azar para que no pese quién elige parar) y probado cruzado: dice 30 → sale 33, 51 → 49, 71 → 75, 88 → 90.
   * Con el rebufo y el modo adelantamiento de 2026 bien puestos hay más ida y vuelta: 321 intentos nuevos (semillas 401-406) daban 86 → 81 y 70 → 67, así que la curva es más tendida (0,48 → 0,36).
   * Pesan el hueco, lo que da la goma nueva, el ritmo de cada auto, cuántas vueltas más tiene la goma del otro y qué fácil es pasar en esa pista. Cuánto tráfico hay al volver no mostró peso propio.
   */
  undercut(c: CarState, o: CarState, viewer: number, g = this.gap(o, c), kind?: Slick): { margin: number; chance: number } {
    const k = this.ctx.cfg.circuit.refPole / 85, margin = 2.15 * this.undercutGain(c, viewer, kind) + 3.6 * clamp((this.form[o.idx]! - this.form[c.idx]!) / k, -1.5, 1.5) + 0.3 * clamp(o.tyre.age - c.tyre.age, -12, 12) + 2.85 * (this.ctx.cfg.circuit.overtaking / 100 - 0.5) - 0.7 - g;
    return { margin, chance: clamp(1 / (1 + Math.exp(-0.36 * margin)), 0.05, 0.92) };
  }

  // ───────────── Huecos ─────────────
  /** posición en segundos de carrera: más alto = más adelante */
  T(c: CarState): number { const L = this.ctx.track.L, n = Math.floor(c.dist / L), s = mod(c.dist, L); return n * this.ctx.track.lapRef + this.ctx.track.tRef(s); }
  gap(a: CarState, b: CarState): number { return (this.T(a) - this.T(b)) * (this.lapS / this.ctx.track.lapRef); }
  racing(): CarState[] { return this.ctx.cars.filter((c) => !c.retired && !c.finished); }
  /** s hasta la entrada de boxes; infinito si ya entró */
  toEntry(c: CarState): number {
    if (c.pitS >= 0) return Infinity; const k = this.ctx.track, d = k.tRef(k.pitEntryS) - k.tRef(c.s); return (d > 0 ? d : d + k.lapRef) * (this.lapS / k.lapRef);
  }
  lossNow(): number { const f = this.ctx.control.flag; return f === 'sc' ? this.m.loss.sc : f === 'vsc' ? this.m.loss.vsc : this.m.loss.green; }
  /** ritmo público estimado de todos, refrescado cada 8 s */
  private paces(): Float64Array {
    if (!this.tab || this.ctx.t - this.tabT > 8 || this.ctx.t < this.tabT) { this.tabT = this.ctx.t; this.tab ??= new Float64Array(this.ctx.cars.length); for (const c of this.ctx.cars) this.tab[c.idx] = c.retired || c.finished ? 0 : this.pace(c, c.team === 0 ? 1 % this.nTeams : 0); }
    return this.tab;
  }
  /** dónde vuelve a pista si para en `after` vueltas, y cuánto le cuesta el tráfico */
  rejoin(c: CarState, loss: number, after = 0, pits?: (o: CarState) => number): Rejoin {
    const k = this.lapS / this.ctx.track.lapRef, me = this.T(c) - loss / k, v = c.team, P = this.paces(), mine = P[c.idx]!, L = this.ctx.track.lapRef, fresh = mine - Math.max(0, this.undercutGain(c, v) / 1.35);
    let pos = 1, ahead = Infinity, behind = Infinity, ai = -1;
    for (const o of this.ctx.cars) {
      if (o === c || o.retired || o.finished) continue;
      const p = pits ? pits(o) : 0; let t = this.T(o); if (o.pitS >= 0) t -= this.m.loss.green * 0.5; if (after) t += (mine - P[o.idx]!) * after; t -= (p * loss) / k;
      if (t > me) pos++;
      // tráfico físico: importan también los que están a una vuelta, pero ésos tienen bandera azul
      const x = (t - me) * k; if (Math.abs(t - me) > L * 0.75) continue; if (x > 0 && x < ahead) { ahead = x; ai = o.idx; } if (x < 0 && -x < behind) behind = -x;
    }
    let cost = 0; if (ai >= 0 && ahead < 5) { const d = P[ai]! - fresh, stuck = 1.5 + 7 * (1 - this.ctx.cfg.circuit.overtaking / 100); if (d > 0) cost = d * clamp(stuck - ahead / Math.max(0.2, d), 0, 9) + (ahead < 2 ? 0.35 : 0); }
    return { pos, ahead, behind, cost, aheadIdx: ai };
  }
  /** chance 0-1 de que un rival pare esta vuelta con SC/VSC, por la edad de su goma */
  pitChance(o: CarState, viewer: number): number {
    if (o.pitRequest && o.team === viewer) return 1; const R = this.ctx.totalLaps - o.lap; if (R < 4) return 0.05;
    const y = this.tyre(o, viewer), lim = this.m.cliff(y.kind, y.compound), used = y.wear / lim, need = o.stops === 0 && this.ctx.cfg.kind === 'RACE' && !o.usedKinds.has('I') && !o.usedKinds.has('W');
    return clamp((used - 0.3) * (need ? 2 : 1.3), need ? 0.08 : 0.02, 0.9);
  }

  // ───────────── Aprendizaje ─────────────
  onLap(c: CarState, i: LapInfo): void {
    if (i.type !== 'race' || !i.valid && i.time <= 0) return;
    const ctl = this.ctx.control; if (ctl.flag !== 'green' || i.lap <= 1 || i.time > this.ctx.track.lapRef * 1.35) return;
    const k = this.cond(), u = this.ctx.cfg.circuit.refPole / 85, t: TyreNow = { kind: i.kind, ...(i.compound ? { compound: i.compound } : {}), wear: this.tyre(c, c.team === 0 ? 1 % this.nTeams : 0).wear, age: i.tyreAge };
    // el tráfico que cuenta el motor exagera en los trenes: medido en 22.000 vueltas, sólo un 12-24 % de esos segundos se pierde de verdad
    const x = i.time - 0.12 * i.traffic + 0.65 * (i.mode - 3) * u - this.m.pace(c.entry, t, k) - this.m.fuelSec * this.m.fuelAt(i.lap), cur = this.form[c.idx]!, d = x - cur;
    if (i.tyreAge < 1 || Math.abs(d) > 2.5 * u) return; // salida de boxes, error o daño: no dice nada del ritmo
    // una vuelta lenta detrás de otro dice poco: puede estar frenado. Con cada vuelta limpia la estimación se afirma
    const w = d > 0 && i.traffic > 0.6 * u ? 0.33 : 1, n = (this.n[c.idx] = (this.n[c.idx] ?? 0) + w); this.form[c.idx] = cur + d * Math.max(0.02, w / (5.4 + n));
    // desgaste propio: cada equipo corrige su creencia con lo que mide
    if (isSlick(i.kind) && c.tyre.stintLaps >= 4 && k.water < 0.02) {
      const per = this.m.wear(c.entry, { ...t, wear: 0 }, k, i.lap), seen = clamp(c.tyre.wear / Math.max(1e-3, per * c.tyre.age), 0.6, 1.7), b = this.bel[c.team]!, g = 0.1 + 0.12 * this.q[c.team]!, f = b[i.kind], d = (seen - f) * g;
      b[i.kind] = f + d; for (const o of ['S', 'M', 'H'] as const) if (o !== i.kind) b[o] += d * 0.35; // si una goma dura menos, seguramente las otras también
    }
  }
  /** al cambiar el tiempo, el meteorólogo vuelve a opinar */
  rebias(): void { const r = this.ctx.rng('strategy'); this.bias = this.bias.map((b, k) => clamp(b * 0.4 + r.normal(0, 0.5 * (1 - this.q[k]!)), -0.8, 0.8)); this.rain.clear(); }

  compoundsMissing(c: CarState): number {
    if (this.ctx.cfg.kind !== 'RACE' || c.usedKinds.has('I') || c.usedKinds.has('W') || !isSlick(c.tyre.kind)) return 0;
    const s = new Set<Compound>(c.usedCompounds); if (c.tyre.compound) s.add(c.tyre.compound); return Math.max(0, this.ctx.cfg.rules.mandatoryCompounds - s.size);
  }
  save(): WallSave { return { form: [...this.form], n: [...this.n], bel: this.bel.map((b) => ({ ...b })), pitLap: [...this.pitLap], bias: [...this.bias] }; }
  load(d: WallSave): void { this.form = d.form; this.n = d.n; this.bel = d.bel; this.pitLap = d.pitLap; this.bias = d.bias; this.rain.clear(); }
}
