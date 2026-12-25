/**
 * Dirección de carrera y comisarios. Reglamento deportivo 2026 (B1.8-B1.9, B5.11-B5.16, B7.2) y guía de sanciones publicada por la FIA.
 * Un incidente genera primero amarilla; según gravedad y circuito puede subir a VSC, Safety Car o roja. Las probabilidades se despejan de
 * scProb/vscProb/redFlagProb del circuito y de cuántos incidentes «candidatos» suele haber, así el promedio por circuito sale solo de lo simulado.
 */
import type { Flag } from '../types/session';
import { clamp, clamp01, mod } from '../util/math';
import type { EngineCtx, Incident, PitServe, RaceControl, RedState } from './internal';
import { TUNE } from './tune';
import { CROSS, lineWater } from './weather';

export type Offence =
  | 'collision' | 'offTrackAdvantage' | 'trackLimits' | 'pitSpeeding' | 'jumpStart' | 'unsafeRelease' | 'scOvertake' | 'vscOvertake' | 'yellowOvertake' | 'blueFlags' | 'impeding' | 'tyreRule';
export type PenaltyKind = '5s' | '10s' | 'driveThrough' | 'stopGo';
type Need = 'none' | 'vsc' | 'sc' | 'red';
interface Hazard { id: number; car: number; s: number; level: 1 | 2; t0: number; clearAt: number; stopped: boolean; need: Need; needAt: number; cause: string; sev: number; told: boolean }
interface Pending { id: number; car: number; other: number; offence: Offence; noteAt: number; decideAt: number; noted: boolean; after: boolean; fault: number; sev: number; lap: number }
export interface PenaltyRec { id: number; car: number; kind: PenaltyKind; offence: Offence; t: number; crossings: number; served: boolean; late: boolean; points: number }
interface ScState { phase: 'leave' | 'pick' | 'lead' | 'in' | 'out'; t0: number; outAt: number; clearAt: number; laps: number; unlap: 0 | 1 | 2; unlapLap: number; reason: string; goS: number; s: number; v: number; on: boolean; crossed: number[] }
interface VscState { t0: number; clearAt: number; endAt: number }
interface RedInfo { state: RedState; order: number[]; standing: boolean; t0: number; resumeAt: number; reason: string }
interface State {
  flag: Flag; hazards: Hazard[]; pend: Pending[]; pens: PenaltyRec[]; strikes: number[]; blue: boolean[]; blueT: number[]; blueBy: number[]; dsq: Record<number, Offence>; points: number[];
  sc: ScState | null; vsc: VscState | null; red: RedInfo | null; counts: { sc: number; vsc: number; red: number }; nextId: number;
  overtake: boolean; overtakeArm: boolean; straight: boolean; straightOkAt: number; restartAt: number; startAt: number; suspendedS: number; timeUp: 0 | 1 | 2; over: boolean;
  raining: boolean; rainT: number; dryT: number; heavy: boolean; water: 'S' | 'I' | 'W'; waterT: number; badT: number; worstT: number; notResumed: boolean; /** ya salió el SC del simulacro */ drill?: boolean;
}

/** suma de pesos de incidentes candidatos que hay en una carrera típica; se calibra corriendo el motor (tools/balance) */
export const EXPECTED_WEIGHT = { sc: 2.9, vsc: 0.95 };
const SECONDS: Record<PenaltyKind, number> = { '5s': 5, '10s': 10, driveThrough: 20, stopGo: 30 };
const SLOW = 0.25;

/** probabilidad de neutralizar por un incidente de peso `w` para que la carrera entera dé `target` */
export const neutralProb = (target: number, w: number, expected: number): number => 1 - Math.exp((Math.log(1 - clamp(target, 0.01, 0.96)) * w) / expected);

export class Control implements RaceControl {
  private st: State; private acc = 0; private busy = false; private readonly L: number; private unlap = new Set<number>();
  readonly sc = { active: false, s: 0, v: 0, d: 0, ending: false, mayUnlap: this.unlap };
  private readonly secFlags: [Flag, Flag, Flag] = ['green', 'green', 'green'];

  constructor(private readonly ctx: EngineCtx) {
    this.L = ctx.track.L; const n = ctx.cfg.entries.length, z = (): number[] => new Array<number>(n).fill(0);
    this.st = {
      flag: 'green', hazards: [], pend: [], pens: [], strikes: z(), blue: new Array<boolean>(n).fill(false), blueT: z(), blueBy: new Array<number>(n).fill(-1), dsq: {}, points: z(), sc: null, vsc: null, red: null, counts: { sc: 0, vsc: 0, red: 0 }, nextId: 1,
      overtake: !ctx.isRace, overtakeArm: false, straight: true, straightOkAt: 0, restartAt: -99, startAt: -1, suspendedS: 0, timeUp: 0, over: false,
      raining: false, rainT: 0, dryT: 0, heavy: false, water: 'S', waterT: 0, badT: 0, worstT: 0, notResumed: false,
    };
  }

  get flag(): Flag { return this.st.flag; }
  get sectorFlags(): [Flag, Flag, Flag] { return this.secFlags; }
  get pitOpen(): boolean { return this.st.flag !== 'red'; }
  get raceOver(): boolean { return this.st.over; }
  get overtakeModeEnabled(): boolean { return this.st.overtake && !this.st.sc && !this.st.vsc && !this.st.red; }
  get straightModeEnabled(): boolean { return this.st.straight; }
  get redFlag(): { state: RedState; order: number[]; standing: boolean } | null { return this.st.red; }
  get counts(): { sc: number; vsc: number; red: number } { return this.st.counts; }
  /** la carrera se cortó y no se relanzó (puntos reducidos si no llegó al 75 %) */
  get notResumed(): boolean { return this.st.notResumed; }
  penalties(car: number): readonly PenaltyRec[] { return this.st.pens.filter((p) => p.car === car); }
  strikes(car: number): number { return this.st.strikes[car]!; }

  private r() { return this.ctx.rng('control'); }
  private get t(): number { return this.ctx.t; }
  private leader(): number { return this.ctx.order[0] ?? 0; }
  private lapS(): number { return this.ctx.track.lapRef; }
  private lapsLeft(): number { return Math.max(0, this.ctx.totalLaps - (this.ctx.cars[this.leader()]?.lap ?? 1) + 1); }
  private setFlag(f: Flag): void {
    const prev = this.st.flag; if (prev === f) return;
    this.st.flag = f; this.ctx.brain.onFlagChange(f, prev);
  }

  // ───────────── Bucle ─────────────
  step(dt: number): void {
    const sc = this.st.sc;
    if (sc) this.moveSc(sc, dt);
    this.acc += dt; if (this.acc < SLOW) return;
    const d = this.acc; this.acc = 0;
    const ph = this.ctx.phase;
    if (ph === 'running' || ph === 'suspended') this.slow(d);
  }

  private slow(dt: number): void {
    const st = this.st, t = this.t;
    if (st.startAt < 0) st.startAt = t;
    // peligros
    if (st.hazards.length) {
      for (const h of st.hazards) {
        const c = h.car >= 0 ? this.ctx.cars[h.car] : undefined;
        if (h.stopped && c && !c.retired && c.v > 9 && t > h.t0 + 3) { h.stopped = false; h.clearAt = Math.min(h.clearAt, t + 2.5); if (h.need !== 'none' && t < h.needAt) h.need = 'none'; }
        if (h.need !== 'none' && t >= h.needAt) { const n = h.need; h.need = 'none'; this.neutralise(n, h); }
        if (!h.told && t > h.t0 + 1.2) { h.told = true; this.ctx.emit('yellow', { car: h.car, weight: this.ctx.isRace ? 2 : 3, data: { sector: this.ctx.track.sectorOf(h.s) + 1, double: h.level === 2, cause: h.cause } }); }
      }
      const gone = st.hazards.filter((h) => t >= h.clearAt);
      if (gone.length) {
        st.hazards = st.hazards.filter((h) => t < h.clearAt);
        for (const h of gone) {
          const c = h.car >= 0 ? this.ctx.cars[h.car] : undefined; if (c?.retired) this.ctx.act.recover(h.car);
          const k = this.ctx.track.sectorOf(h.s); if (h.told && st.flag === 'green' && !st.hazards.some((x) => this.ctx.track.sectorOf(x.s) === k)) this.ctx.emit('green', { weight: 1, data: { sector: k + 1 } });
        }
      }
    }
    if (st.vsc) this.stepVsc(st.vsc);
    if (st.sc) this.stepSc(st.sc);
    if (st.red) this.stepRed(st.red, dt);
    this.paintSectors();
    if (st.pend.length) this.stepStewards();
    this.stepWeather(dt);
    if (this.ctx.isRace) { this.stepBlue(dt); this.stepOvertake(); this.stepTime(); }
    this.busy = st.flag !== 'green' || st.hazards.length > 0 || t < st.restartAt + 40;
  }

  private paintSectors(): void {
    const st = this.st, f = this.secFlags, base: Flag = st.flag === 'red' ? 'red' : 'green'; f[0] = f[1] = f[2] = base;
    if (base !== 'green') return;
    for (const h of st.hazards) { const k = this.ctx.track.sectorOf(h.s); if (h.level === 2) f[k] = 'doubleYellow'; else if (f[k] === 'green') f[k] = 'yellow'; }
  }

  // ───────────── Incidentes ─────────────
  onIncident(i: Incident): void {
    const r = this.r(), st = this.st, t = this.t, race = this.ctx.isRace, c = this.ctx.cars[i.car]!, first = race && c.lap <= 1;
    if (st.flag === 'red') return;
    const stuck = i.stopped && !i.canContinue;
    if (i.kind === 'contact' || (i.kind === 'crash' && i.other !== undefined)) this.investigateContact(i, first);
    // peso como candidato a neutralización
    let w = 0;
    if (stuck) w = i.kind === 'crash' || i.kind === 'contact' ? 0.85 + 1.15 * i.severity : i.kind === 'mechanical' ? 0.62 + 0.3 * i.severity : 0.8;
    else if (i.kind === 'debris') w = 0.45 * i.severity;
    else if (i.kind === 'contact' && i.severity > 0.45) w = 0.25 * i.severity;
    else if (i.kind === 'puncture') w = 0.12;
    if (first) w *= 1.35;
    let level: 1 | 2 = 1, dur = r.range(6, 13), told = false;
    if (i.kind === 'spin' || i.kind === 'offTrack') { if (i.severity < 0.25 && !i.stopped) return; dur = i.stopped ? r.range(12, 26) : r.range(5, 10); }
    else if (stuck) { level = 2; dur = r.range(70, 170); }
    else if (i.kind === 'debris') dur = r.range(40, 120);
    else if (i.severity > 0.35) dur = r.range(12, 30); else told = true;
    if (told && w <= 0) return;
    const h: Hazard = { id: st.nextId++, car: i.car, s: i.s, level, t0: t, clearAt: t + dur, stopped: i.stopped, need: 'none', needAt: t, cause: i.kind, sev: i.severity, told };
    if (w > 0) {
      const cir = this.ctx.cfg.circuit;
      if (!race) {
        // clasificación y prácticas: un auto parado casi siempre es roja, salvo que quede en una abertura
        if (stuck && r.chance(i.kind === 'mechanical' ? 0.5 : 0.72 + 0.25 * i.severity)) { h.need = 'red'; h.needAt = t + r.range(6, 22); h.clearAt = h.needAt + 600; }
      } else if (r.chance(neutralProb(cir.scProb, w, EXPECTED_WEIGHT.sc))) {
        const redP = clamp((cir.redFlagProb / Math.max(0.08, cir.scProb)) * (i.kind === 'crash' ? 0.7 + 2.6 * i.severity : 0.25) * (first ? 1.5 : 1), 0, 0.85);
        h.need = r.chance(redP) ? 'red' : 'sc'; h.needAt = t + (h.need === 'red' ? r.range(14, 45) : r.range(7, 24)); h.clearAt = t + clamp(210 * Math.exp(r.normal(0, 0.4)) * (0.8 + 0.7 * i.severity), 110, 660);
      } else if (r.chance(neutralProb(cir.vscProb * (this.ctx.weather.wetness > 0.08 ? TUNE.wetVsc : 1), w, EXPECTED_WEIGHT.vsc))) {
        h.need = 'vsc'; h.needAt = t + r.range(10, 34); h.clearAt = h.needAt + clamp(115 * Math.exp(r.normal(0, 0.38)), 50, 270);
      }
    }
    st.hazards.push(h); this.busy = true;
  }

  private neutralise(n: Need, h: Hazard): void {
    const st = this.st;
    if (st.red) { st.red.resumeAt = Math.max(st.red.resumeAt, h.clearAt); return; }
    if (!this.ctx.isRace) { this.startRed(h.cause, this.t, this.r().range(4, 7) * 60 * (1 + 0.9 * h.sev), h.car); h.clearAt = st.red!.resumeAt; return; }
    if (n === 'red') { h.clearAt = this.t + 60; this.startRed(h.cause, this.t, clamp(20 * Math.exp(this.r().normal(0, 0.35)), 11, 48) * 60 * (0.8 + 0.4 * h.sev), h.car); return; }
    if (st.sc) { // ya hay SC: se alarga
      if (st.sc.phase === 'in' || st.sc.phase === 'out') { h.need = n; h.needAt = this.t + 8; } else st.sc.clearAt = Math.max(st.sc.clearAt, h.clearAt);
      return;
    }
    if (n === 'sc') this.deploySc(h.cause, h.clearAt, h.car); else if (st.vsc) st.vsc.clearAt = Math.max(st.vsc.clearAt, h.clearAt);
    else {
      st.vsc = { t0: this.t, clearAt: h.clearAt, endAt: 0 }; st.counts.vsc++;
      this.ctx.emit('vscStart', { ...(h.car >= 0 ? { car: h.car } : {}), weight: 4, data: { cause: h.cause, sector: this.ctx.track.sectorOf(h.s) + 1 } }); this.setFlag('vsc');
    }
  }

  // ───────────── VSC (B5.12) ─────────────
  private stepVsc(v: VscState): void {
    if (!v.endAt) { if (this.t >= v.clearAt) { v.endAt = this.t + this.r().range(10, 15); this.ctx.emit('message', { weight: 3, data: { textKey: 'rc.vscEnding' } }); } return; }
    if (this.t >= v.endAt) { this.st.vsc = null; this.st.restartAt = this.t; this.ctx.emit('vscEnd', { weight: 4, data: { duration: Math.round(this.t - v.t0) } }); this.setFlag('green'); }
  }

  // ───────────── Safety Car (B5.13) ─────────────
  private deploySc(reason: string, clearAt: number, car = -1): void {
    const st = this.st, r = this.r(); st.vsc = null; st.counts.sc++; st.overtake = false; st.overtakeArm = false;
    st.sc = { phase: 'leave', t0: this.t, outAt: this.t + r.range(9, 20), clearAt, laps: 0, unlap: 0, unlapLap: 0, reason, goS: this.L * r.range(0.86, 0.985), s: this.ctx.track.pitExitS, v: 0, on: false, crossed: this.ctx.cars.map(() => 0) };
    this.sc.ending = false; this.unlap.clear();
    this.ctx.emit('scStart', { ...(car >= 0 ? { car } : {}), weight: 5, data: { cause: reason, n: st.counts.sc } }); this.setFlag('sc');
  }
  private behind(car: number): number { return mod(this.sc.s - this.ctx.cars[car]!.s, this.L); }

  private moveSc(sc: ScState, dt: number): void {
    if (sc.phase === 'leave') { if (this.t < sc.outAt) return; sc.phase = 'pick'; sc.on = true; sc.v = 22; sc.s = this.ctx.track.pitExitS; }
    if (!sc.on) return;
    const wet = lineWater(this.ctx.weather), base = this.ctx.track.vRef(sc.s) * (1 - 0.35 * clamp01(wet * 1.2));
    let target = sc.phase === 'in' ? Math.min(62, base * 0.76) : Math.min(56, base * 0.63);
    if (sc.phase === 'pick') { // va más despacio hasta que lo alcanza el líder
      const g = this.behind(this.leader()); target = Math.min(target, g > 900 ? base * 0.42 : base * 0.52);
      if (g < 140) { sc.phase = 'lead'; this.unlap.clear(); }
    }
    sc.v += clamp(target - sc.v, -9 * dt, 5.5 * dt); const prev = sc.s; sc.s = mod(sc.s + sc.v * dt, this.L);
    if (sc.phase === 'in') { const e = this.ctx.track.pitEntryS, d = mod(e - prev, this.L); if (d < sc.v * dt + 0.5) { sc.on = false; sc.phase = 'out'; } }
    this.sc.active = sc.on; this.sc.s = sc.s; this.sc.v = sc.v; this.sc.d = 0;
  }

  private stepSc(sc: ScState): void {
    // luz verde: los que quedaron entre el SC y el líder tienen que pasar y reunirse al fondo
    if (sc.phase === 'pick') { const lead = this.leader(), g = this.behind(lead); this.unlap.clear(); for (const c of this.ctx.cars) if (c.idx !== lead && !c.retired && c.pitS < 0 && this.behind(c.idx) < g) this.unlap.add(c.idx); }
    if (sc.unlap === 1) {
      const lead = this.ctx.cars[this.leader()]!;
      for (const i of [...this.unlap]) { const c = this.ctx.cars[i]!; if (c.retired || lead.dist - c.dist < this.L * 0.98) this.unlap.delete(i); }
    }
    // el líder entró a boxes o abandonó justo en la vuelta de relanzamiento: que no quede colgado
    if (sc.phase === 'out' && this.t > sc.outAt + 5400) this.endSc(sc);
  }

  private queued(): boolean {
    const g: number[] = []; for (const c of this.ctx.cars) if (!c.retired && c.pitS < 0 && c.status !== 'garage') g.push(this.behind(c.idx));
    g.sort((a, b) => a - b); let bad = 0; for (let i = 1; i < g.length; i++) if (g[i]! - g[i - 1]! > 160) bad++;
    return bad <= 1;
  }

  /** cruce de meta del líder con SC en pista */
  private scLeaderLap(sc: ScState): void {
    if (sc.phase === 'out') { this.endSc(sc); return; }
    if (sc.phase === 'in') { sc.on = false; this.sc.active = false; this.endSc(sc); return; }
    if (sc.phase !== 'lead') return;
    sc.laps++;
    const wet = lineWater(this.ctx.weather), left = this.lapsLeft(), clear = this.t >= sc.clearAt - this.lapS() * 0.5 && (sc.reason !== 'weather' || wet < 0.54) && !this.st.hazards.some((h) => h.level === 2 && h.clearAt > this.t + this.lapS());
    if (!clear) { if (sc.laps > 12 && sc.reason === 'weather') this.startRed('weather', this.t, 20 * 60); return; }
    if (!(this.queued() || sc.laps >= 4)) return;
    const lead = this.ctx.cars[this.leader()]!, lapped = this.ctx.cars.filter((c) => !c.retired && c.pitS < 0 && lead.dist - c.dist > this.L);
    if (sc.unlap === 0 && lapped.length && wet < 0.3 && left > 3) {
      sc.unlap = 1; sc.unlapLap = lead.lap; for (const c of lapped) this.unlap.add(c.idx);
      this.ctx.emit('message', { weight: 3, data: { textKey: 'rc.lappedMayOvertake', n: lapped.length } }); return;
    }
    // B5.13.5b: tras el desdoblamiento vuelve a boxes al final de la vuelta siguiente
    sc.phase = 'in'; this.sc.ending = true; this.unlap.clear(); this.ctx.emit('scIn', { weight: 4, data: { laps: sc.laps, left: left - 1 } });
  }
  private endSc(sc: ScState): void {
    this.st.sc = null; this.sc.active = false; this.sc.ending = false; this.unlap.clear(); this.st.restartAt = this.t; this.st.overtakeArm = false;
    this.ctx.emit('restart', { car: this.leader(), weight: 5, data: { from: 'sc', laps: sc.laps } }); this.setFlag('green');
  }

  // ───────────── Bandera roja (B5.14-B5.15) ─────────────
  private startRed(reason: string, at: number, dur: number, car = -1): void {
    const st = this.st; if (st.red) return;
    st.sc = null; st.vsc = null; this.sc.active = false; this.sc.ending = false; this.unlap.clear(); st.counts.red++; st.overtake = false; st.overtakeArm = false;
    st.red = { state: 'toPits', order: this.ctx.order.filter((i) => !this.ctx.cars[i]!.retired), standing: true, t0: at, resumeAt: at + dur, reason };
    this.ctx.emit('redFlag', { ...(car >= 0 ? { car } : {}), weight: 5, data: { cause: reason, minutes: Math.round(dur / 60) } }); this.setFlag('red');
  }
  private stepRed(red: RedInfo, dt: number): void {
    const race = this.ctx.isRace, st = this.st;
    if (red.state === 'toPits') {
      const all = this.ctx.cars.every((c) => c.retired || c.finished || c.v < 1 || c.status === 'garage');
      if ((all && this.t > red.t0 + 20) || this.t > red.t0 + this.lapS() * 3) { red.state = 'stopped'; if (race) { this.ctx.phase = 'suspended'; this.ctx.emit('message', { weight: 3, data: { textKey: 'rc.suspended', minutes: Math.max(1, Math.round((red.resumeAt - this.t) / 60)) } }); } }
    }
    if (race) st.suspendedS += dt;
    if (red.state !== 'stopped' || this.t < red.resumeAt) return;
    if (!race) { st.red = null; st.hazards = []; this.ctx.emit('restart', { weight: 3, data: { from: 'red' } }); this.setFlag('green'); return; }
    // ¿se puede correr? con la pista anegada se espera; pasada la ventana de 3 h o con una vuelta por delante, no se relanza
    const wet = lineWater(this.ctx.weather), now = this.t - st.startAt;
    if (wet > 0.62 && now < 3 * 3600 - 600) { red.resumeAt = this.t + 300; this.ctx.emit('message', { weight: 2, data: { textKey: 'rc.resumeDelayed', minutes: 5 } }); return; }
    if (now > 3 * 3600 - 300 || this.lapsLeft() <= 1 || wet > 0.62) { st.notResumed = true; st.red = null; this.ctx.emit('message', { weight: 5, data: { textKey: 'rc.notResumed' } }); this.setFlag('green'); st.over = true; this.ctx.act.finish(); return; }
    red.state = 'resume'; red.standing = wet < 0.4; const order = red.order.filter((i) => !this.ctx.cars[i]!.retired), standing = red.standing;
    st.red = null; st.hazards = []; st.restartAt = this.t; this.ctx.emit('restart', { ...(order[0] !== undefined ? { car: order[0] } : {}), weight: 5, data: { from: 'red', standing } });
    this.setFlag('green'); this.ctx.act.restartFromGrid(order);
    if (!standing) this.deploySc('weather', this.t + this.lapS() * 2.2);
  }

  // ───────────── Clima y pista ─────────────
  private stepWeather(dt: number): void {
    const st = this.st, w = this.ctx.weather, rain = w.now.rain, water = lineWater(w), t = this.t;
    if (rain > 0.15) { st.rainT += dt; st.dryT = 0; } else { st.dryT += dt; st.rainT = 0; }
    if (!st.raining && st.rainT > 5) { st.raining = true; this.ctx.emit('rainStart', { weight: 4, data: { mm: rain } }); }
    if (st.raining && st.dryT > 150) { st.raining = false; st.heavy = false; this.ctx.emit('rainStop', { weight: 3 }); }
    if (st.raining && !st.heavy && rain > 7) { st.heavy = true; this.ctx.emit('rainHeavy', { weight: 4, data: { mm: rain } }); }
    // qué goma pide la pista, con histéresis para no marear
    const want = water > CROSS.wet * (st.water === 'W' ? 0.9 : 1.03) ? 'W' : water > CROSS.inter * (st.water === 'S' ? 1.05 : 0.85) ? 'I' : 'S';
    if (want !== st.water) { st.waterT += dt; if (st.waterT > 25) { st.water = want; st.waterT = 0; this.ctx.emit('crossover', { weight: 4, data: { to: want, water } }); } } else st.waterT = 0;
    // aero activa y modo adelantamiento fuera de servicio con poco agarre (B7.1.2b, B7.2.2d)
    const slick = water > (st.straight ? 0.075 : 0.045) || w.wetness > (st.straight ? 0.3 : 0.2);
    if (slick && st.straight) { st.straight = false; st.straightOkAt = 0; this.ctx.emit('message', { weight: 2, data: { textKey: 'rc.lowGrip' } }); }
    else if (!slick && !st.straight) { st.straightOkAt = st.straightOkAt || t + 100; if (t >= st.straightOkAt) { st.straight = true; this.ctx.emit('message', { weight: 2, data: { textKey: 'rc.normalGrip' } }); } } else if (slick) st.straightOkAt = 0;
    if (!this.ctx.isRace || st.red) return;
    st.badT = water > 0.64 ? st.badT + dt : 0; st.worstT = water > 0.72 || rain > 25 ? st.worstT + dt : 0;
    if (st.worstT > 80) { st.worstT = 0; this.startRed('weather', t, 25 * 60); } else if (st.badT > 35 && !st.sc) this.deploySc('weather', t + 240);
  }
  /** condiciones imposibles para largar detenido: conviene demorar o salir detrás del SC */
  get unsafeStart(): boolean { return lineWater(this.ctx.weather) > 0.58; }

  private stepOvertake(): void {
    // B7.2.2: se habilita cuando el líder pisa la línea de detección por primera vez tras largar o relanzar
    const st = this.st; if (st.overtake || st.sc || st.vsc || st.red) return;
    const wet = !st.straight, l = this.ctx.cars[this.leader()]; if (wet || !l) return;
    const det = this.ctx.cfg.geom.overtakeDetect, d = mod(l.s - det, this.L);
    if (!st.overtakeArm) { if (d > this.L * 0.2 && this.t > st.restartAt + 5) st.overtakeArm = true; } else if (d < this.L * 0.1) { st.overtake = true; st.overtakeArm = false; if (l.lap <= 2 || this.t < st.restartAt + 2 * this.lapS()) this.ctx.emit('message', { weight: 1, data: { textKey: 'rc.overtakeEnabled' } }); }
  }
  private stepBlue(dt: number): void {
    const st = this.st, cars = this.ctx.cars; let far = -Infinity; for (const o of cars) if (!o.retired && o.dist > far) far = o.dist;
    for (const c of cars) {
      let b = false, by = -1, tapa = false;
      if (far - c.dist > this.L * 0.5 && !c.retired && c.pitS < 0 && c.lapsDown !== undefined && st.flag === 'green') {
        const reach = 18 + 1.3 * c.v;
        let near = reach; for (const o of cars) if (o !== c && o.dist - c.dist > this.L * 0.5 && o.pitS < 0 && !o.retired) { const g = mod(c.s - o.s, this.L); if (g < near) { b = true; near = g; by = o.idx; } }
        tapa = b && near < 8 + 0.55 * c.v; // con el que dobla a más de medio segundo no le está tapando nada
      }
      // la infracción es taparle el paso a uno mismo, no que lo doblen cinco seguidos
      if (b && by !== st.blueBy[c.idx]) { st.blueBy[c.idx] = by; if (st.blueT[c.idx]! > 0) st.blueT[c.idx] = 0; }
      st.blue[c.idx] = b;
      if (tapa) { const v = (st.blueT[c.idx]! += dt); if (v > 45) { st.blueT[c.idx] = -240; this.note(c.idx, -1, 'blueFlags', 0.8, 0.2); } } else if (st.blueT[c.idx]! > 0) st.blueT[c.idx] = Math.max(0, st.blueT[c.idx]! - 3 * dt); else st.blueT[c.idx] = Math.min(0, st.blueT[c.idx]! + dt);
    }
  }
  private stepTime(): void {
    // B2.5.3: a las 2 h (sin contar suspensiones, tope 3 h) termina la vuelta en curso y se corre una más
    const st = this.st; if (st.timeUp || st.red) return; const el = this.t - st.startAt, max = this.ctx.cfg.rules.maxRaceS || 7200;
    if (el - st.suspendedS > max || el > 3 * 3600) { st.timeUp = 1; this.ctx.emit('message', { weight: 4, data: { textKey: 'rc.timeLimit' } }); }
  }

  // ───────────── Comisarios ─────────────
  private note(car: number, other: number, offence: Offence, fault: number, sev: number, fast = false): void {
    const st = this.st, r = this.r(); if (st.pend.some((p) => p.car === car && p.offence === offence && p.other === other)) return;
    const n = this.t + (fast ? r.range(12, 40) : r.range(18, 70)); const after = !fast && this.ctx.isRace && r.chance(offence === 'collision' ? 0.1 : 0.04);
    st.pend.push({ id: st.nextId++, car, other, offence, noteAt: n, decideAt: after ? 1e9 : n + (fast ? r.range(25, 90) : r.range(90, 420)), noted: false, after, fault, sev, lap: this.ctx.cars[car]!.lap });
  }
  private investigateContact(i: Incident, first: boolean): void {
    if (i.other === undefined || !this.ctx.isRace || i.severity < 0.1) return;
    let f = i.fault ?? 0.5, car = i.car, other = i.other; if (f < 0.5) { f = 1 - f; [car, other] = [other, car]; }
    if (i.severity < 0.25 && f < 0.72) return; // roce de carrera: ni se anota
    this.note(car, other, 'collision', f - (first ? 0.15 : 0), i.severity);
  }
  private stepStewards(force = false): void {
    const st = this.st, t = this.t;
    for (const p of [...st.pend]) {
      if (!p.noted && (t >= p.noteAt || force)) { p.noted = true; this.ctx.emit('investigation', { car: p.car, ...(p.other >= 0 ? { other: p.other } : {}), weight: this.weightOf(p.car, 3), data: { offence: p.offence, afterRace: p.after, lap: p.lap } }); }
      if (t >= p.decideAt || force) { st.pend = st.pend.filter((x) => x !== p); this.rule(p); }
    }
  }
  private weightOf(car: number, w: number): number { const c = this.ctx.cars[car]!; return clamp(w + (c.entry.isPlayer ? 1 : 0) - (c.pos > 12 && !c.entry.isPlayer ? 1 : 0), 1, 5); }

  private rule(p: Pending): void {
    const r = this.r(), f = p.fault + r.normal(0, 0.08), c = this.ctx.cars[p.car]!, o = p.other >= 0 ? this.ctx.cars[p.other]! : undefined;
    const none = (why: string): void => { this.ctx.emit('noAction', { car: p.car, ...(o ? { other: p.other } : {}), weight: this.weightOf(p.car, 2), data: { offence: p.offence, why } }); };
    switch (p.offence) {
      case 'collision': {
        if (f < 0.62) return none('racingIncident');
        const hurt = !!o && (o.retired || o.damage.frontWing + o.damage.floor + o.damage.suspension > 0.35 || p.sev > 0.55);
        if (!hurt && p.sev < 0.25) return none('noConsequence');
        if (f > 0.93 && hurt && p.sev > 0.7) return this.punish(p.car, 'driveThrough', p.offence, 3, p.other);
        return hurt && f > 0.7 ? this.punish(p.car, '10s', p.offence, f > 0.85 ? 3 : 2, p.other) : this.punish(p.car, '5s', p.offence, hurt ? 2 : 1, p.other);
      }
      case 'offTrackAdvantage': return f < 0.5 ? none('positionReturned') : this.punish(p.car, f > 0.68 ? '10s' : '5s', p.offence, 0, p.other);
      case 'unsafeRelease': return f < 0.4 ? none('safe') : this.punish(p.car, p.sev > 0.5 ? '10s' : '5s', p.offence, 0, p.other);
      case 'jumpStart': return p.sev < 0.05 ? none('withinTolerance') : this.punish(p.car, p.sev > 1.2 ? 'driveThrough' : p.sev > 0.35 ? '10s' : '5s', p.offence, 0);
      case 'pitSpeeding': return this.punish(p.car, p.sev > 15 ? 'stopGo' : p.sev >= 6 ? 'driveThrough' : '5s', p.offence, 0);
      case 'scOvertake': case 'vscOvertake': case 'yellowOvertake': return f < 0.5 ? none('positionReturned') : this.punish(p.car, '10s', p.offence, 2, p.other);
      case 'blueFlags': return c.retired || f < 0.7 ? none('noted') : this.punish(p.car, '5s', p.offence, 1);
      case 'impeding': { // B2.4.3a: 3 puestos de grilla; 5 si fue peligroso
        if (f < 0.55) return none('noImpediment'); const places = p.sev > 0.8 ? 5 : 3; if (p.sev > 0.8) this.st.points[p.car]! += 1;
        this.ctx.emit('penalty', { car: p.car, ...(o ? { other: p.other } : {}), weight: this.weightOf(p.car, 4), data: { kind: 'grid', places, offence: p.offence, points: p.sev > 0.8 ? 1 : 0 } }); return;
      }
      default: return none('noted');
    }
  }
  private punish(car: number, kind: PenaltyKind, offence: Offence, points: number, other = -1): void {
    const st = this.st, c = this.ctx.cars[car]!, late = this.lapsLeft() <= 3; st.points[car] = st.points[car]! + points;
    if (c.retired) { // B1.9.6e: si ya abandonó, paga en la grilla que viene
      const places = kind === '5s' ? 3 : kind === '10s' ? 5 : 10; this.ctx.emit('penalty', { car, ...(other >= 0 ? { other } : {}), weight: this.weightOf(car, 3), data: { kind: 'grid', places, offence, points } }); return;
    }
    st.pens.push({ id: st.nextId++, car, kind, offence, t: this.t, crossings: 0, served: false, late: late && (kind === 'driveThrough' || kind === 'stopGo'), points }); this.mirror(car);
    this.ctx.emit('penalty', { car, ...(other >= 0 ? { other } : {}), weight: this.weightOf(car, 3), data: { kind, seconds: kind === 'driveThrough' ? 0 : SECONDS[kind] === 30 ? 10 : SECONDS[kind], offence, points } });
  }
  private mirror(car: number): void { const c = this.ctx.cars[car]!; c.penaltyS = this.finalOf(car); c.warnings = this.st.strikes[car]!; }
  private finalOf(car: number): number { let s = 0; for (const p of this.st.pens) if (p.car === car && !p.served) s += SECONDS[p.kind]; return s; }

  onTrackLimit(car: number, s: number, gained: number): void {
    const st = this.st, c = this.ctx.cars[car]!;
    if (!this.ctx.isRace) { this.ctx.act.invalidateLap(car); this.ctx.emit('trackLimits', { car, weight: this.weightOf(car, 2), data: { deleted: true, sector: this.ctx.track.sectorOf(s) + 1 } }); return; }
    if (gained > 0.35 && c.battleWith >= 0) this.note(car, c.battleWith, 'offTrackAdvantage', clamp(0.4 + gained * 0.35, 0, 0.95), gained);
    const n = (st.strikes[car] = st.strikes[car]! + 1); c.warnings = n;
    if (n <= 2) this.ctx.emit('trackLimits', { car, weight: 1, data: { n, deleted: false } });
    else if (n === 3) this.ctx.emit('blackWhite', { car, weight: this.weightOf(car, 2), data: { n } });
    else this.punish(car, '5s', 'trackLimits', 0);
  }
  onPitSpeeding(car: number, kmhOver: number): void {
    if (this.ctx.isRace) this.note(car, -1, 'pitSpeeding', 1, kmhOver, true);
    else this.ctx.emit('penalty', { car, weight: 1, data: { kind: 'fine', offence: 'pitSpeeding', euros: Math.min(1000, Math.ceil(kmhOver) * 100), points: 0 } });
  }
  onJumpStart(car: number, metres: number): void { this.note(car, -1, 'jumpStart', 1, metres, true); this.ctx.emit('jumpStart', { car, weight: this.weightOf(car, 3), data: { metres } }); }
  /** clasificación: `car` le arruinó la vuelta a `other` (s perdidos) */
  onImpeding(car: number, other: number, lost: number): void { const r = this.r(); this.note(car, other, 'impeding', clamp(0.35 + lost * 0.22 + r.normal(0, 0.12), 0, 1), clamp(lost / 4 + r.normal(0, 0.1), 0, 1)); }
  onUnsafeRelease(car: number, other: number): void {
    if (this.ctx.isRace) this.note(car, other, 'unsafeRelease', this.r().range(0.25, 1), this.r().float(), true);
    else this.ctx.emit('penalty', { car, other, weight: 1, data: { kind: 'fine', offence: 'unsafeRelease', euros: 5000, points: 0 } });
  }
  onOvertakeUnder(car: number, other: number, flag: Flag): void { this.note(car, other, flag === 'vsc' ? 'vscOvertake' : flag === 'sc' ? 'scOvertake' : 'yellowOvertake', this.r().range(0.2, 0.9), 0.3, true); }
  onPitEntry(_car: number): void { /* sin reglas propias a la entrada: la velocidad la avisa el motor */ }
  onPitExit(_car: number): void { /* ídem */ }

  onLapDone(car: number): void {
    const st = this.st, lead = car === this.leader();
    if (st.sc) { st.sc.crossed[car] = (st.sc.crossed[car] ?? 0) + 1; if (lead) this.scLeaderLap(st.sc); }
    else if (!st.vsc && !st.red) for (const p of st.pens) if (p.car === car && !p.served && (p.kind === 'driveThrough' || p.kind === 'stopGo')) p.crossings++;
    // simulacro de muro: el Safety Car del guion
    const fsc = this.ctx.cfg.drill?.forceScLap; if (lead && fsc && !st.drill && this.ctx.cars[car]!.lapTimes.length >= fsc - 1) { st.drill = true; if (!st.sc && !st.red) this.deploySc('debris', this.t + this.r().range(130, 190)); }
    if (lead && st.timeUp === 1) { st.timeUp = 2; this.ctx.totalLaps = Math.min(this.ctx.totalLaps, this.ctx.cars[car]!.lap); }
    if (lead && this.ctx.isRace && this.ctx.cars[car]!.lapTimes.length >= this.ctx.totalLaps) st.over = true;
  }

  // ───────────── Consultas del motor ─────────────
  speedCap(car: number, s: number): number {
    if (!this.busy) return 1;
    const st = this.st; let k = 1;
    if (st.red) k = 0.5;
    else if (st.vsc) k = 0.745; // vuelta con VSC: 1,345 veces la verde (real 2019-26)
    else if (st.sc) {
      const sc = st.sc;
      if (sc.phase === 'in' || sc.phase === 'out') { if (car === this.leader()) k = s > sc.goS || s < this.L * 0.3 && sc.phase === 'out' ? 1 : 0.58; }
      else if (this.unlap.has(car)) k = 0.9;
      else k = sc.crossed[car]! < 1 ? 0.7 : 0.82; // hasta el segundo cruce rige el delta de la centralita; después se cierra la fila
    }
    for (const h of st.hazards) { const d = mod(h.s - s, this.L); if (d < 280 || d > this.L - 40) k = Math.min(k, h.level === 2 ? 0.74 : 0.9); }
    return k;
  }
  noOvertake(s: number): boolean {
    if (!this.busy) return false;
    const st = this.st; if (st.sc || st.vsc || st.red) return true;
    if (this.t < st.restartAt + 25 && s > this.L * 0.8 && st.counts.sc > 0) return true; // recién al pasar por meta
    for (const h of st.hazards) { const d = mod(h.s - s, this.L); if (d < 260 || d > this.L - 40) return true; }
    return false;
  }
  blueFlag(car: number): boolean { return this.st.blue[car]!; }
  /** qué va a cumplir en la próxima parada, sin darlo por cumplido */
  peekServe(car: number): PitServe | null {
    const p = this.st.pens.filter((x) => x.car === car && !x.served && !x.late); if (!p.length) return null; const neutral = this.st.sc || this.st.vsc;
    const hard = neutral ? undefined : p.find((x) => x.kind === 'stopGo') ?? p.find((x) => x.kind === 'driveThrough');
    if (hard) return { addS: hard.kind === 'stopGo' ? 10 : 0, kind: hard.kind === 'stopGo' ? 'stopGo' : 'driveThrough' };
    const s = p.reduce((a, x) => a + (x.kind === '5s' ? 5 : x.kind === '10s' ? 10 : 0), 0); return s > 0 ? { addS: s, kind: 'time' } : null;
  }
  pitServe(car: number): PitServe | null {
    const v = this.peekServe(car); if (!v) return null;
    for (const p of this.st.pens) if (p.car === car && !p.served && !p.late) {
      if (v.kind === 'time' ? p.kind === '5s' || p.kind === '10s' : p.kind === v.kind) { p.served = true; if (v.kind !== 'time') break; }
    }
    this.mirror(car); return v;
  }
  mustPit(car: number): boolean {
    const st = this.st; if (!st.pens.length || st.sc || st.vsc || st.red) return false;
    // la IA cumple enseguida; al jugador se le deja elegir la vuelta hasta el último cruce permitido
    return st.pens.some((p) => p.car === car && !p.served && !p.late && (p.kind === 'driveThrough' || p.kind === 'stopGo') && (p.crossings >= 1 || this.ctx.cars[car]!.auto));
  }
  private closeBooks(): void {
    if (this.st.pend.length) this.stepStewards(true);
  }
  finalTimePenalty(car: number): number {
    this.closeBooks(); let s = this.finalOf(car); const c = this.ctx.cars[car]!, need = this.ctx.cfg.rules.mandatoryCompounds;
    if (this.st.notResumed && this.ctx.cfg.kind === 'RACE' && !c.usedKinds.has('I') && !c.usedKinds.has('W') && c.usedCompounds.size < need) s += 30;
    return s;
  }
  newPenaltyPoints(car: number): number { this.closeBooks(); return this.st.points[car]!; }
  disqualified(car: number): boolean {
    this.closeBooks(); if (this.st.dsq[car]) return true; const c = this.ctx.cars[car]!;
    return this.ctx.cfg.kind === 'RACE' && c.finished && !this.st.notResumed && !c.usedKinds.has('I') && !c.usedKinds.has('W') && c.usedCompounds.size < this.ctx.cfg.rules.mandatoryCompounds;
  }

  save(): unknown { return { st: structuredClone(this.st), acc: this.acc, unlap: [...this.unlap], sc: { active: this.sc.active, s: this.sc.s, v: this.sc.v, ending: this.sc.ending } }; }
  load(d: unknown): void {
    const x = d as { st: State; acc: number; unlap: number[]; sc: { active: boolean; s: number; v: number; ending: boolean } };
    this.st = structuredClone(x.st); this.acc = x.acc; this.unlap.clear(); for (const i of x.unlap) this.unlap.add(i); Object.assign(this.sc, x.sc); this.busy = true; this.paintSectors();
  }
}
export const createRaceControl = (ctx: EngineCtx): RaceControl => new Control(ctx);
