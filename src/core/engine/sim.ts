/**
 * Núcleo del motor: bucle de tick fijo (0,1 s) para todos los autos. Implementa EngineCtx (lo que ven los módulos).
 * Orden por tick: módulos lentos (1 Hz) → dirección de carrera → fase → anillo por posición en pista → autos (de adelante hacia atrás) → puestos.
 * Peleas en fight.ts, errores y averías en incidents.ts, calle de boxes en pits.ts.
 */
import type { CommandResult, SessionCommand, SessionConfig, SessionFrame, SimEvent, SimEventType } from '../types/session';
import { hashSeed, Rng } from '../util/rng';
import { CAR_LEN, CAR_W, Car, ERR, Z } from './car';
import { netTarget, reserve, reserveMJ, thetaFor } from './energy';
import { attackStep, endAttack, fight, headway, markLogic, modeOvertake, timeGap } from './fight';
import { bestSet, checkFail, newCorner, rub, stepError, stopCar } from './incidents';
import type { EmitOpts, EngineActions, EngineCtx, EngineModules, LapInfo, Phase, RaceControl, RngStream, RunOrder, RunPlanner, SetupModel, StrategyBrain, WeatherModel } from './internal';
import { CLIP_BAND, FUEL_J, G_MIN, G_N, G_STEP, M_HI, QUALI_NET, QUALI_TRIM, RACE_G, buildSpeedTable, energyRules, forwardLap, type CircuitCal, type EnergyRules } from './laptime';
import { driverGrip, engineTables, paceModeDelta, rubberLoss } from './pace';
import { BASE, G, V_HIGH, V_LOW, V_MID, carPhys } from './physics';
import { drivePit, pitApproach, pitMap, toGarage, tryPitEntry } from './pits';
import type { TrackTables } from './track';
import { PASS_FIT, TUNE } from './tune';
import { PACE_WEAR, QUALI_PACE, axleGrip, carWear, circuitWear, condWear, mountTyre, softShift, specOf, stepTyre, type TyreStep } from './tyres';

export const DT = 0.1;
export const MARKS = 100;           // marcas de paso por vuelta para medir diferencias
export const PASS = MARKS * 3;      // memoria de 3 vueltas
export const GEAR = [0, 126, 92, 72, 59, 49.5, 43, 38.2, 34.2]; // rpm por km/h
const W0 = 800 * G;
/** segundos en la grilla antes de la vuelta de formación, sólo con autos del jugador */
export const PRE_S = 90;
const STREAMS: RngStream[] = ['weather', 'control', 'strategy', 'quali', 'setup', 'phys', 'fight', 'incident', 'pit'];

export class Sim implements EngineCtx {
  readonly track: TrackTables; readonly cal: CircuitCal; readonly er: EnergyRules; readonly isRace: boolean;
  t = 0; tick = 0; phase: Phase = 'pre'; segment = 0; timeLeft = 0; lap = 0; totalLaps = 0; lights = 0;
  cars: Car[] = []; order: number[] = []; frame: SessionFrame = null as unknown as SessionFrame;
  weather!: WeatherModel; control!: RaceControl; brain!: StrategyBrain; planner!: RunPlanner; setup!: SetupModel;
  /** copia con otro azar; la pone session.ts */
  fork: ((salt: number) => { sim: Sim; runToEnd(): void }) | null = null;
  readonly act: EngineActions; readonly streams: Record<RngStream, Rng>;
  events: SimEvent[] = []; drained = 0; nextEv = 1;
  ring: Int32Array; nRing = 0; pass: Float64Array; readonly markLen: number;
  /** hay alguna bandera o SC: habilita las consultas por tick a dirección de carrera */
  busy = false;
  phaseT = 0; lightsHold = 0; raceStart = 0; chequeredAt = -1; finishers = 0; done = false;
  fastest: { idx: number; time: number; lap: number } | null = null; bestSec: [number, number, number] = [0, 0, 0];
  leaders: { idx: number; from: number; to: number }[] = [];
  readonly teams: string[]; boxBusy: number[]; teamOrder: 'free' | 'hold' | 'swap' = 'free'; redQueue = 0; private lastRed: string | null = null;
  readonly ovF: number; /** cuánto cuesta devolver un pase enseguida: con poca ala y rectas largas (Monza, Las Vegas) se lo devuelven en la siguiente; en 2026, un tercio de los pases ahí */ readonly repass: number; /** ventaja de ritmo (s/vuelta) que llega a servir: en Mónaco ni tres segundos alcanzan */ readonly advMax: number; readonly superJ: number; readonly pitSpan: number; readonly vPit: number; readonly decS: number;
  private readonly wearC: number; private readonly eRefLat: number; private readonly eRefLon: number; private readonly k: TyreStep; private readonly clipW: number; private readonly fuelBurn = 1 / (BASE.pEff * FUEL_J); private airRef = -99;

  constructor(readonly cfg: SessionConfig, mods: EngineModules, restoring = false) {
    const T = engineTables(cfg); const tr = T.track; const L = tr.L; this.track = tr; this.cal = T.cal; this.er = energyRules(cfg.rules); this.superJ = cfg.rules.overtakeExtraMJ * 1e6; this.clipW = Math.min(this.er.superclipW, 350e3);
    this.isRace = cfg.kind === 'RACE' || cfg.kind === 'SPRINT'; this.totalLaps = cfg.laps ?? cfg.circuit.laps;
    this.streams = {} as Record<RngStream, Rng>; for (const s of STREAMS) this.streams[s] = new Rng(hashSeed(cfg.seed, s, cfg.kind));
    this.teams = [...new Set(cfg.entries.map((e) => e.teamId))]; this.boxBusy = this.teams.map(() => -1);
    this.cars = cfg.entries.map((e, i) => { if (e.idx !== i) throw new Error('entries deben venir ordenadas por idx'); return new Car(e, this.teams.indexOf(e.teamId)); });
    const n = this.cars.length; this.ring = new Int32Array(n); this.pass = new Float64Array(n * PASS).fill(-1); this.markLen = L / MARKS; this.order = this.cars.map((c) => c.idx);
    this.wearC = circuitWear(cfg.circuit); this.pitSpan = (((tr.pitExitS - tr.pitEntryS) % L) + L) % L; this.vPit = (cfg.circuit.pitSpeedLimit || cfg.rules.pitSpeedKmh) / 3.6;
    // energía de deslizamiento media de la vuelta de referencia de carrera
    let eL = 0; let eX = 0; let tt = 0;
    for (let i = 0; i < tr.n; i++) { const v = tr.vref[i]!; const nx = tr.vref[(i + 1) % tr.n]!; const h = tr.ds / v; const ay = v * v * tr.kr[i]!; const ax = (nx * nx - v * v) / (2 * tr.ds); eL += ay * ay * h; eX += ax * ax * h; tt += h; }
    this.eRefLat = eL / tt; this.eRefLon = eX / tt;
    const fit = PASS_FIT[cfg.circuit.id] ?? 1; this.repass = Math.max(0.35, Math.min(1.2, 0.45 * (1 + (60 - cfg.circuit.downforce) / 24))); this.advMax = 0.8 + 3.2 * Math.min(1, (cfg.circuit.overtaking * fit) / 42); this.ovF = (Math.pow((cfg.circuit.overtaking * fit) / 50, 1.15) + 0.02) / Math.max(0.3, tr.corners.reduce((a, c) => a + c.opp, 0));
    let s = tr.pitEntryS; const pe = tr.tRef(s); for (let q = 0; q < tr.n; q++) { s = (s - tr.ds + L) % L; if ((((pe - tr.tRef(s)) % tr.lapRef) + tr.lapRef) % tr.lapRef >= 9) break; } this.decS = s;
    this.k = { dt: 0.5, eLat: 1, eLon: 1, side: 0, v: 50, trackTemp: 35, airTemp: 25, water: 0, thermal: (cfg.circuit.tyreThermal - 50) * 0.16, warmMul: 1, wearLap: 0.03, lapRef: this.cal.refLap, dirty: 0, balance: 0, sens: this.cal.sens, braking: 0, paceMul: 1, shift: softShift(cfg.compounds[2]) };
    this.act = this.actions();
    this.weather = mods.weather(this); this.setup = mods.setup(this); this.control = mods.control(this); this.planner = mods.planner(this); this.brain = mods.brain(this);
    if (!restoring) { for (const c of this.cars) this.rebuild(c); this.init(); }
  }

  // ───────────────────────── utilidades de contexto ─────────────────────────
  rng(s: RngStream): Rng { return this.streams[s]; }
  emit(type: SimEventType, o: EmitOpts): SimEvent {
    const ev: SimEvent = { id: this.nextEv++, t: this.t, lap: o.lap ?? (o.car !== undefined ? this.cars[o.car]!.lap : this.lap), type, weight: o.weight };
    if (o.car !== undefined) ev.car = o.car; if (o.other !== undefined) ev.other = o.other; if (o.data) ev.data = o.data; if (o.decision) ev.decision = o.decision;
    this.events.push(ev); if (type !== 'lapDone') this.brain?.onEvent(ev); return ev;
  }
  wrap(d: number): number { const L = this.track.L; const s = d % L; return s < 0 ? s + L : s; }
  rlAt(s: number): number { const T = this.track; const u = s / T.ds; const i = u | 0; const f = u - i; const a = T.rl[i % T.n]!; return a + (T.rl[(i + 1) % T.n]! - a) * f; }
  cornerAt(s: number): number { return this.track.corner[Math.min(this.track.n - 1, (s / this.track.ds) | 0)]!; }
  private puWear(c: Car): number { const el = c.entry.pu.elements; return el.length ? el.reduce((a, x) => a + x.wear * x.wear, 0) / el.length : 0; }
  /** recalcula física y tablas de un auto (al crear, cambiar puesta a punto o condiciones) */
  rebuild(c: Car): void {
    const w = this.weather.now; const e = c.entry;
    c.setupFx = this.setup.effect(e, c.setup, { trackTemp: w.track, airTemp: w.air, wetness: this.weather.wetness, wind: w.wind, rubber: this.weather.rubber, fuelKg: c.fuelKg });
    this.tables(c, w.air); c.ghost = forwardLap(this.track, c.p, c.tab, this.cal.grip * RACE_G, 50, this.ownTheta(c, 0), this.er).time;
  }
  private tables(c: Car, air: number): void {
    c.p = carPhys(c.entry.car, c.entry.pu, this.cfg.circuit, this.cfg.rules, air, c.setupFx, c.entry.pu.mode, this.puWear(c)); c.tab = buildSpeedTable(this.track, c.p, this.track.kr, c.tab);
    // el que recupera o gasta mejor que la referencia reparte de otra manera: si no, terminaría la vuelta con batería sin usar
    const net = (x: number): number => { const o = forwardLap(this.track, c.p, c.tab, this.cal.grip * RACE_G, 50, thetaFor(this.cal, x), this.er); return (o.deployed - Math.min(this.er.harvestJ, o.harvested)) / 1e6; };
    c.eB = net(0); c.eA = Math.max(0.4, (net(2) - c.eB) / 2);
  }
  private ownTheta(c: Car, net: number): number { return thetaFor(this.cal, (net - c.eB) / c.eA); }
  mount(c: Car, id: string, lap: number): void {
    const s = c.tyreSets.find((x) => x.id === id) ?? c.tyreSets.find((x) => !x.used) ?? c.tyreSets[0]!; const old = c.tyreSets.find((x) => x.id === c.tyre.set); if (old) { old.wear = c.tyre.wear; old.ageLaps = c.tyre.age; }
    mountTyre(c.tyre, s, this.weather.now.air); s.used = true; c.usedKinds.add(s.kind); if (c.tyre.compound) c.usedCompounds.add(c.tyre.compound);
    const last = c.stints[c.stints.length - 1]; if (last) last.to = Math.max(last.from, lap - 1); const st: Car['stints'][0] = { kind: s.kind, from: lap, to: lap }; if (c.tyre.compound) st.compound = c.tyre.compound; c.stints.push(st);
  }

  // ───────────────────────── inicio ─────────────────────────
  private init(): void {
    const cfg = this.cfg; const L = this.track.L; const r = this.streams.phys; const inc = this.streams.incident;
    for (const c of this.cars) { c.noise = 1.5 - c.entry.attrs.consistency / 125; c.lapForm = r.normal(0, TUNE.lapNoise * c.noise);
      // el asfalto y la ventana de goma no le caen igual a todos cada fin de semana: misma tirada que mgmt/quickResult (equipo) más el día del piloto
      const day = new Rng(hashSeed(cfg.weatherSeed, 'form', c.entry.teamId)).normal(0, TUNE.dayTeam) + new Rng(hashSeed(cfg.weatherSeed, 'form', c.entry.driverId)).normal(0, TUNE.dayDriver); c.dayForm = -day / 100 / this.cal.sens; }
    if (!this.isRace) { for (const c of this.cars) { c.zone = Z.garage; c.status = 'garage'; c.auto = !c.entry.isPlayer; } this.phase = 'running'; this.planner.init(); return; }
    const slot0 = this.slot0(); const start = Math.max(1, cfg.drill?.startLap ?? 1); const place = (c: Car): number => (c.entry.pitLaneStart ? 100 : 0) + (c.entry.gridPos ?? 50 + c.idx);
    const grid = [...this.cars].sort((a, b) => place(a) - place(b)); this.order = grid.map((c) => c.idx); const dist = this.totalLaps * L; const share = (this.totalLaps - start + 1) / (cfg.circuit.laps || 57);
    const fuel = Math.min(cfg.rules.fuelMaxKg, this.cal.fuelLap * 1.022 * (this.totalLaps - start + 1 + (cfg.drill || !cfg.rules.formationLaps ? 0.5 : 1.15)));
    grid.forEach((c, k) => {
      c.pos = k + 1; c.gridDist = slot0 - k * cfg.geom.grid.spacing + (start - 1) * L; c.lap = start; c.fuelKg = fuel; c.lapType = 'race'; c.soc = 0.9; for (let q = 1; q < start; q++) { c.lapTimes.push(this.cal.refLap); c.positions.push(k + 1); }
      // fallas: probabilidad por carrera según confiabilidad y desgaste de la unidad; reparto uniforme en distancia
      const el = c.entry.pu.elements; const mw = el.length ? Math.max(...el.map((x) => x.wear)) : 0.3;
      const pF = Math.min(0.6, 0.036 * Math.exp((82 - c.entry.car.reliability) * 0.062)) * TUNE.mechRate * (0.75 + 1.1 * mw ** 3 + (c.entry.gearboxWear > 0.8 ? 0.3 : 0)) * share;
      const hit = inc.float(); const where = inc.range(0.02, 1); c.failKind = inc.int(0, 99); const d0 = (start - 1) * L; if (hit < pF) c.failAt = d0 + where * (dist - d0); if (inc.chance(0.012 * share)) c.puncAt = d0 + inc.range(0.05, 1) * (dist - d0);
    });
    this.ranksFromOrder(); this.leaders = [{ idx: this.order[0]!, from: start, to: start }]; this.lap = start;
    this.brain.init();
    const walk = cfg.rules.formationLaps > 0 && !cfg.drill; this.toGrid(walk ? 'formation' : 'grid');
    // con autos del jugador hay un rato en la grilla para cambiar de goma antes de la vuelta de formación
    if (walk && this.cars.some((c) => c.entry.isPlayer)) { this.phase = 'pre'; for (const c of this.cars) mountTyre(c.tyre, this.startSet(c), this.weather.now.air); } else this.mountStart();
  }
  private startSet(c: Car): Car['tyreSets'][0] { const want = c.entry.startSet ?? c.plan?.stints[0]?.set; return c.tyreSets.find((s) => s.id === want) ?? c.tyreSets.find((s) => s.kind === 'M' && s.wear < 0.05) ?? c.tyreSets[0]!; }
  private mountStart(): void { const start = this.lap; for (const c of this.cars) { this.mount(c, this.startSet(c).id, start); if (start > 1 && c.tyre.wear < 0.05) { c.tyre.wear = 0.25; c.tyre.wheelWear.fill(0.25); } } }
  /** corta la espera en la grilla (el jugador ya decidió, o se corre hasta el final) */
  skipPre(): void { if (this.phase === 'pre' && this.isRace) this.phaseT = -1e9; }
  private slot0(): number { const s = this.cfg.geom.grid.slot0; return s > this.track.L / 2 ? s - this.track.L : s; }
  private ranksFromOrder(): void { this.order.forEach((i, k) => { this.cars[i]!.pos = k + 1; }); }
  /** coloca a todos en su cajón de grilla (o una vuelta antes, para la formación) */
  private toGrid(phase: 'formation' | 'grid'): void {
    const T = this.track; const side = this.cfg.geom.grid.poleSide === 'L' ? 1 : -1;
    this.order.forEach((i, k) => {
      const c = this.cars[i]!; if (c.retired) return; c.zone = Z.grid; c.status = 'grid'; c.pitS = -1; c.v = 0; c.yaw = 0; c.dist = c.gridDist - (phase === 'formation' ? T.L : 0); c.s = this.wrap(c.dist); c.mark = Math.floor(c.dist / this.markLen);
      const ni = Math.min(T.n - 1, (c.s / T.ds) | 0); c.d = (k % 2 === 0 ? side : -side) * Math.min(3.6, (T.wl[ni]! + T.wr[ni]!) * 0.24); c.gridD = c.d; c.off = c.d - this.rlAt(c.s); c.offT = c.off; c.offV = 0; c.launchT = -1; c.launch = 1; c.cornerI = this.cornerAt(c.s); c.secI = T.sectorOf(c.s);
      if (c.entry.pitLaneStart && c.lapTimes.length === 0) this.toPitStart(c);
    });
    this.phase = phase; this.phaseT = this.t; this.lights = 0;
  }
  private toPitStart(c: Car): void { const p = this.track.geom.pit; c.zone = Z.pit; c.status = 'pitBox'; c.pitPhase = 5; c.pitS = p.limitS1 - 4; c.entryDist = this.track.pitEntryS - this.track.L; c.v = 0; c.dist = c.entryDist + (c.pitS / p.lengthM) * this.pitSpan; c.s = this.wrap(c.dist); c.mark = Math.floor(c.dist / this.markLen); }

  // ───────────────────────── tick ─────────────────────────
  step(): void {
    if (this.done) return; this.tick++; this.t = this.tick / 10; const cars = this.cars;
    if (this.tick % 10 === 0) {
      let on = 0; for (const c of cars) if (c.zone === Z.track && c.v > 25) on++; this.weather.step(this.t, 1, on);
      if (!this.isRace) { this.planner.step(); if (this.done) return; } else if (this.phase === 'running' || this.phase === 'suspended' || this.phase === 'pre') this.brain.step();
      if (this.tick % 600 === 0) this.checkAir();
    }
    const live = this.phase === 'running' || this.phase === 'suspended' || this.phase === 'segmentBreak';
    if (live) {
      if (this.busy) this.control.step(DT); else if (this.tick % 5 === 0) this.control.step(0.5); const f = this.control.flag; const sf = this.control.sectorFlags;
      this.busy = (f !== 'green' && f !== 'chequered') || sf[0] !== 'green' || sf[1] !== 'green' || sf[2] !== 'green' || this.control.sc.active || this.control.redFlag !== null; this.stepRed();
    }
    if (this.isRace) this.stepPhase(); this.sortRing(); const slot = this.tick % 5;
    // de adelante hacia atrás para que cada uno vea al de adelante ya actualizado
    for (let q = this.nRing - 1; q >= 0; q--) { const c = cars[this.ring[q]!]!; if (c.idx % 5 === slot) this.slow(c, q); this.drive(c, q); }
    for (let i = 0; i < cars.length; i++) { const c = cars[i]!; if (c.zone === Z.pit) { if (i % 5 === slot) this.slowPit(c); drivePit(this, c); } }
    this.separate(); if (this.isRace) this.rank();
  }
  private stepPhase(): void {
    const dt = this.t - this.phaseT;
    if (this.phase === 'pre') { if (dt >= PRE_S) { this.phase = 'formation'; this.phaseT = this.t; this.brain.step(); this.mountStart(); } }
    else if (this.phase === 'formation') {
      for (const c of this.cars) if (!c.retired && !c.entry.pitLaneStart && !(c.zone === Z.grid && c.dist > c.gridDist - 1)) return;
      this.phase = 'grid'; this.phaseT = this.t;
    } else if (this.phase === 'grid') { if (dt > 4) { this.phase = 'lights'; this.phaseT = this.t; this.lightsHold = this.streams.phys.range(0.4, 2.8); } }
    else if (this.phase === 'lights') { this.lights = Math.min(5, Math.floor(dt)); if (dt >= 5 + this.lightsHold) this.lightsOut(); }
    else if (this.phase === 'running' && this.tick % 10 === 0 && this.cars.every((c) => c.retired || c.finished)) this.endRace();
    else if (this.phase === 'running' && this.chequeredAt >= 0) { if (this.t < this.chequeredAt + 260) for (const c of this.cars) if (!c.retired && !c.finished) return; this.endRace(); }
  }
  private lightsOut(): void {
    const r = this.streams.phys; this.lights = 0; this.phase = 'running'; this.phaseT = this.t; if (!this.raceStart) this.raceStart = this.t; this.emit('lightsOut', { weight: 5 });
    for (const c of this.cars) {
      if (c.retired || c.zone !== Z.grid) continue; const a = c.entry.attrs; const pu = c.entry.pu; const pl = c.entry.isPlayer;
      c.react = Math.max(0.13, r.normal(0.245 - (a.starts - 78) * 0.0022, TUNE.launchReact)); c.launchT = this.t + c.react;
      // 2026: sin MGU-H el turbo tarda en cargar; la largada mala es más probable y más cara
      let q = r.normal(1 + (a.starts - 78) * 0.0028 + (pu.driveability - 74) * 0.0022, TUNE.launchGrip); const bad = TUNE.launchBad + Math.max(0, 74 - pu.driveability) * 0.0035 + Math.max(0, 80 - a.starts) * 0.0015 + this.weather.wetness * 0.05;
      if (this.order.indexOf(c.idx) % 2) q -= TUNE.dirtySide; // lado sucio de la grilla
      if (c.entry.traits.includes('slowStarter')) q -= 0.03; if (c.entry.traits.includes('rocketStart')) q += 0.03;
      if (r.chance(bad)) { q -= r.range(0.15, 0.42); this.emit('message', { car: c.idx, weight: pl ? 4 : 2, data: { textKey: 'start.turboLag' } }); }
      if (r.chance(0.0012)) { c.launchT = this.t - 0.1; this.control.onJumpStart(c.idx, r.range(0.2, 0.7)); this.emit('jumpStart', { car: c.idx, weight: 4 }); }
      c.launch = Math.max(0.5, Math.min(1.14, q)); if (!c.lapStart) c.lapStart = this.raceStart; c.secT = this.t; c.secI = this.track.sectorOf(c.s);
    }
  }
  private endRace(): void {
    for (const i of this.order) { const c = this.cars[i]!; if (!c.retired && !c.finished) { c.finished = true; c.finishT = this.t; c.finPos = ++this.finishers; } }
    for (const c of this.cars) { const l = c.stints[c.stints.length - 1]; if (l && !c.retired) l.to = Math.max(l.from, c.lapTimes.length); }
    this.phase = 'finished'; this.done = true;
  }

  // ───────────────────────── anillo y puestos ─────────────────────────
  private sortRing(): void {
    const cars = this.cars; const r = this.ring; let n = 0;
    for (let q = 0; q < this.nRing; q++) { const i = r[q]!; const z = cars[i]!.zone; if (z === Z.track || z === Z.grid) r[n++] = i; else cars[i]!.inRing = 0; }
    for (let i = 0; i < cars.length; i++) { const c = cars[i]!; if (!c.inRing && (c.zone === Z.track || c.zone === Z.grid)) { r[n++] = i; c.inRing = 1; } } this.nRing = n;
    for (let a = 1; a < n; a++) { const i = r[a]!; const s = cars[i]!.s; let b = a - 1; while (b >= 0 && cars[r[b]!]!.s > s) { r[b + 1] = r[b]!; b--; } r[b + 1] = i; }
  }
  private rank(): void {
    const o = this.order; const cars = this.cars; const over = this.chequeredAt >= 0;
    // con la bandera a cuadros mandan las vueltas completas: un rezagado que cruza antes no queda adelante
    const full = (c: Car): number => c.lapTimes.length + (c.finished ? 0 : 1);
    for (let k = o.length - 1; k > 0; k--) {
      const a = cars[o[k - 1]!]!; const b = cars[o[k]!]!; let sw: boolean;
      if (a.retired) sw = !b.retired; else if (b.retired) sw = false; else if (over && (a.finished || b.finished)) { const d = full(b) - full(a); sw = d > 0 || (d === 0 && b.finished && (!a.finished || b.finPos < a.finPos)); } else sw = b.dist > a.dist + 3.2;
      if (!sw) continue; o[k - 1] = b.idx; o[k] = a.idx; b.pos = k; a.pos = k + 1;
      if (this.phase !== 'running' || a.retired || a.finished || b.finished || a.zone !== Z.track || b.zone !== Z.track || a.slow || a.errKind >= ERR.spin || a.failing) continue;
      b.overtakes++; a.overtaken++; a.lostTo = b.idx; a.lostT = this.t; const w = Math.min(5, (k <= 3 ? 4 : k <= 10 ? 3 : 2) + (a.entry.isPlayer || b.entry.isPlayer ? 1 : 0));
      this.emit('overtake', { car: b.idx, other: a.idx, weight: this.t - this.raceStart < 25 ? 1 : w, data: { pos: k } });
      if (a.swapTo === b.idx) { a.swapTo = -1; this.emit('teamOrderObeyed', { car: a.idx, other: b.idx, weight: 4 }); }
      if (this.busy && this.control.noOvertake(b.s) && !this.control.sc.mayUnlap.has(b.idx)) this.control.onOvertakeUnder(b.idx, a.idx, this.control.flag);
    }
  }

  // ───────────────────────── actualización lenta (2 Hz por auto) ─────────────────────────
  private slow(c: Car, q: number): void {
    const T = this.track; const w = this.weather; const now = w.now; const dt = 0.5; const race = this.isRace; const cars = this.cars; const e = c.entry;
    // aire sucio y rebufo de los dos autos de adelante
    let aero = 0; let slip = 0; let near = 1e9;
    for (let h = 1; h <= 2 && h < this.nRing; h++) {
      const o = cars[this.ring[(q + h) % this.nRing]!]!; let g = o.s - c.s; if (g < 0) g += T.L; if (g > 260) break; if (h === 1) near = g;
      const gt = g / Math.max(12, c.v); const lat = Math.max(0, 1 - Math.abs(o.d - c.d) / 4); aero += (TUNE.dirty * Math.exp(-gt / TUNE.dirtyTau) * (0.5 + 0.5 * lat)) / h; slip += (TUNE.slip * Math.exp(-gt / TUNE.slipTau) * lat) / h;
    }
    c.aeroLoss += (aero * (1 - (e.car.following - 62) * 0.008) - c.aeroLoss) * 0.5; c.slip += (Math.min(0.32, slip) - c.slip) * 0.6;
    // neumático
    const water = w.wetness > 0.004 ? w.wetAt(c.s) : 0; const k = this.k; const ty = c.tyre; const eT = c.eT || 0.1; const quali = !race && c.lapType === 'push' && c.run?.program !== 'longRun' && c.run?.program !== 'tyreTest'; const pm = paceModeDelta[c.paceMode]; c.modeSum += c.paceMode; c.modeN++;
    k.eLat = c.eLat / eT / this.eRefLat; k.eLon = c.eLon / eT / this.eRefLon; k.side = c.eLat > 0 ? c.eSide / c.eLat : 0; k.v = c.v; k.trackTemp = now.track; k.airTemp = now.air; k.water = water; k.warmMul = 1 + (e.car.tyreWarm - 70) * 0.0022; k.dirty = c.aeroLoss / 0.08; k.balance = c.setupFx.balance; k.paceMul = quali ? QUALI_PACE : 1;
    k.wearLap = specOf(ty.kind, ty.compound).wear * this.wearC * carWear(e.car, e.attrs) * condWear(ty.kind, now.track, water, c.fuelKg) * (quali ? 1.9 : PACE_WEAR[c.paceMode]) * c.setupFx.wearMult * (1 + 1.5 * c.aeroLoss);
    stepTyre(ty, k); c.eLat = c.eLon = c.eSide = c.eT = 0;
    // agarre de fondo
    const mode = quali ? 1 + (QUALI_TRIM - c.hold) / 100 / this.cal.sens : race || c.lapType === 'push' ? RACE_G * pm.grip : 0.86; const tg = axleGrip(ty); const D = c.damage; const dmg = 0.017 * D.frontWing + 0.02 * D.floor + 0.012 * D.suspension;
    c.gSlow = this.cal.grip * mode * driverGrip(e, !quali, water) * tg * (1 - rubberLoss(w.rubber) / this.cal.sens) * (1 + c.lapForm + c.dayForm) * Math.exp(-dmg / this.cal.sens);
    c.estPace = c.ghost * (1 - this.cal.sens * Math.log(c.gSlow / (this.cal.grip * RACE_G * (1 + c.lapForm)))) + (c.fuelKg - 50) * this.cal.perKg;
    // energía
    c.head = headway(this, c); const cap = this.cfg.rules.esUsableMJ; c.charge = reserve(this.cal, Math.min(T.n - 1, (c.s / T.ds) | 0), c.soc, cap); c.net = race ? netTarget(c.ersMode, c.charge, reserveMJ(this.cal, cap)) : c.lapType === 'push' ? QUALI_NET * cap : -2.8; c.theta = this.ownTheta(c, c.net); if (!race && c.lapType !== 'push') c.soc = Math.min(1, c.soc + dt / 75);
    if (!race) this.manners(c, q);
    // temperaturas y potencia
    const tEng = 101 + (now.air - 25) * 0.45 - (e.car.cooling - 65) * 0.12 * c.setupFx.coolingMult + c.aeroLoss * 70 + (e.pu.mode - 1) * 1.2 + (c.v < 20 ? 6 : 0); c.engineTemp += (tEng - c.engineTemp) * 0.02;
    c.pwrMul = c.failing === 2 ? 0.55 : c.failing === 1 ? 0 : (1 - 0.1 * D.engine) * (c.engineTemp > 112 ? 1 - (c.engineTemp - 112) * 0.004 : 1);
    const bt = 260 + c.brkE * 0.9; c.brkE *= 0.75; for (let z = 0; z < 4; z++) c.brkT[z] = c.brkT[z]! + ((z < 2 ? bt * 1.12 : bt * 0.86) - c.brkT[z]!) * 0.22;
    if (race && this.phase === 'running' && c.zone === Z.track && !c.finished) {
      c.cTyres += -Math.log(Math.max(0.2, tg)) * this.cal.sens * dt; c.cDamage += dmg * dt; if (this.busy) c.cSc += (1 - Math.min(1, c.v / Math.max(10, T.vRef(c.s)))) * dt; modeOvertake(this, c); checkFail(this, c);
      if (c.lap <= 1) c.cStart = (e.gridPos ?? c.pos) - c.pos;
    }
    c.inTraffic += ((c.lapTraffic * this.cal.refLap) / Math.max(20, this.t - c.lapStart) - c.inTraffic) * 0.03; this.gaps(c, near);
    c.fuelDelta = c.fuelKg / (this.cal.fuelLap * 1.015) - (race ? this.totalLaps - c.dist / T.L : 0);
  }
  /** clasificación y ensayos: el que va lento se corre de la línea y, antes de lanzarse, deja unos segundos con el de adelante */
  private manners(c: Car, q: number): void {
    const T = this.track; const L = T.L; const nr = this.nRing; c.space = 1; const slow = c.lapType !== 'push' && c.errKind === 0 && c.failing !== 1; let give = false; let meet = 0;
    if (slow) for (let e = 1; e < nr && e < 5; e++) { const o = this.cars[this.ring[(q - e + nr) % nr]!]!; let g = c.s - o.s; if (g < 0) g += L; if (g > 40 + o.v * 3) break; if (o.lapType === 'push') { give = true; meet = g > 60 || !c.giveWay ? c.s + c.v * Math.min(6, g / Math.max(9, o.v - c.v)) : -1; break; } }
    if (give) { // elige el lado mirando por dónde va a pasar la línea cuando lo alcancen, y ahí se queda
      if (meet >= 0) c.giveSide = this.rlAt(this.wrap(meet)) > 0 ? -1 : 1; const i = Math.min(T.n - 1, (c.s / T.ds) | 0); c.offT = (c.giveSide > 0 ? T.wl[i]! - 1.2 : 1.2 - T.wr[i]!) - T.rl[i]!; c.giveWay = true; c.space = 0.8; } else if (c.giveWay) { c.giveWay = false; if (c.atk < 0) c.offT = 0; }
    if (!slow || c.lapType === 'in' || c.wantIn || c.s < 0.5 * L || nr < 2) return;
    const eta = (T.lapRef - T.tRef(c.s)) / 0.8; if (this.timeLeft > 0 && eta > this.timeLeft - 9) return; // si afloja no llega antes de la bandera
    const o = this.cars[this.ring[(q + 1) % nr]!]!; if (o.lapType === 'in' || o.zone !== Z.track) return; let g = T.tRef(o.s) - T.tRef(c.s); if (g < 0) g += T.lapRef; const want = 5.5; if (g < want * 1.5) c.space = Math.min(c.space, g < want * 0.6 ? 0.6 : g < want ? 0.75 : 0.9);
  }
  private slowPit(c: Car): void {
    const ty = c.tyre; const a = this.weather.now.air; for (let w = 0; w < 4; w++) { ty.surf[w] = ty.surf[w]! + (a + 40 - ty.surf[w]!) * 0.004; ty.core[w] = ty.core[w]! + (ty.surf[w]! - ty.core[w]!) * 0.006; } this.gaps(c, 1e9);
  }
  /** hora en la que el auto j pasó por la marca absoluta m, o -1 */
  passAt(j: number, m: number): number { const k = this.cars[j]!.mark; return m > k || m <= k - PASS || m < 0 ? -1 : this.pass[j * PASS + (m % PASS)]!; }
  private gaps(c: Car, near: number): void {
    if (!this.isRace) { c.gapAhead = near < 1e8 ? near / Math.max(10, c.v) : 0; return; }
    const lead = this.cars[this.order[0]!]!; c.lapsDown = Math.max(0, Math.floor((lead.dist - c.dist) / this.track.L));
    if (c.pos === 1) { c.gapAhead = 0; c.gapLeader = 0; } else {
      const a = this.cars[this.order[c.pos - 2]!]!; const me = this.passAt(c.idx, c.mark); const h = this.passAt(a.idx, c.mark); const l = this.passAt(lead.idx, c.mark); const v = Math.max(15, c.v);
      c.gapAhead = me >= 0 && h >= 0 ? Math.max(0, me - h) : Math.max(0, (a.dist - c.dist) / v); c.gapLeader = me >= 0 && l >= 0 ? Math.max(0, me - l) : Math.max(0, (lead.dist - c.dist) / Math.max(40, v)); a.gapBehind = c.gapAhead;
    }
    c.blue = this.control.blueFlag(c.idx); c.must = this.control.mustPit(c.idx);
  }

  // ───────────────────────── manejo en pista ─────────────────────────
  private drive(c: Car, q: number): void {
    const T = this.track; const n = T.n; const L = T.L; const cars = this.cars; const race = this.isRace; const formation = this.phase === 'formation';
    if (c.zone === Z.grid) { if (!(formation ? this.formationGo(c, q) : this.phase === 'running' && c.launchT >= 0 && this.t >= c.launchT)) return; c.zone = Z.track; c.status = 'track'; }
    let i = (c.s / T.ds) | 0; if (i >= n) i = n - 1; const p = c.p; if (T.corner[i] !== c.cornerI) newCorner(this, c, T.corner[i]!);
    if (c.errKind) { stepError(this, c); if (c.zone !== Z.track) return; }
    const v = c.v; const v2 = v * v; let st = T.stretch[i]! - T.kc[i]! * c.off; if (st < 0.55) st = 0.55;
    // ── límite de velocidad en la posición siguiente (tabla masa × agarre × nodo) ──
    let g = c.gSlow * (1 + c.cornerForm) * (1 - c.aeroLoss * (v2 / (v2 + 3400))) * (1 + c.push); if (c.errKind && c.errT > 0) g *= c.errKind === ERR.lockup ? 0.95 : 0.8;
    let u = (g - G_MIN) / G_STEP; if (u < 0) u = 0; else if (u > G_N - 1.001) u = G_N - 1.001; const gi = u | 0; const gf = u - gi;
    const us = (c.s + (v * DT) / st) / T.ds; let j = us | 0; const jf = us - j; if (j >= n) j -= n; const j1 = j + 1 === n ? 0 : j + 1; const tab = c.tab; const b0 = gi * n; const b1 = b0 + G_N * n; const e0 = 1 - jf;
    const lo = (tab[b0 + j]! * e0 + tab[b0 + j1]! * jf) * (1 - gf) + (tab[b0 + n + j]! * e0 + tab[b0 + n + j1]! * jf) * gf; const hi = (tab[b1 + j]! * e0 + tab[b1 + j1]! * jf) * (1 - gf) + (tab[b1 + n + j]! * e0 + tab[b1 + n + j1]! * jf) * gf;
    let vmax = lo + ((hi - lo) * c.fuelKg) / M_HI; const ao = c.off < 0 ? -c.off : c.off;
    if (ao > 0.7) { const w = ao > 3.4 ? 1 : (ao - 0.7) / 2.7; vmax *= 1 - (1 - (c.off > 0 ? T.sideL[j]! : T.sideR[j]!)) * w * (c.atk >= 0 && c.atkWin === 1 ? 0.2 : 0.8) - 0.006 * w; }
    let cap = 1; if (formation) cap = 0.6; else if (c.finished) cap = 0.62; else if (this.busy) cap = this.control.speedCap(c.idx, c.s); else if (c.blue) cap = 0.985;
    if (c.slow && c.slow < cap) cap = c.slow; if (!race && c.lapType !== 'push') cap = Math.min(cap, (c.lapType === 'out' ? 0.84 : 0.72) * c.space); c.cap = cap; vmax *= cap; /* con neutralización o amarilla rige un tiempo por sector: también se va más lento en las rectas */ if (race && this.busy && cap < 0.95) { const vn = cap * T.vRef(c.s); if (vn < vmax) vmax = vn; } if ((formation || c.finished || (!race && c.lapType === 'cool')) && vmax > 60) vmax = 60;
    // ── autos adelante ──
    let vf = 1e9; const un = this.control.sc.mayUnlap; const noOv = this.busy && this.control.noOvertake(c.s) && !(un.has(c.idx) && !un.has(this.ring[(q + 1) % this.nRing]!)); /* el rezagado se desdobla de los de la vuelta del líder, no de otro rezagado */ const toSlot = formation && c.gridDist - c.dist < 160; const calm = !toSlot && (noOv || formation || c.finished); let first = -1; let gap1 = 1e9; const nr = this.nRing; const opening = race && this.t - this.phaseT < 18;
    for (let e = 1; e < nr; e++) {
      const o = cars[this.ring[(q + e) % nr]!]!; let gp = o.s - c.s; if (gp < 0) gp += L; if (gp > 45 + v * 1.3 || gp > L * 0.6) break; if (first < 0) { first = o.idx; gap1 = gp; }
      // lado a lado cuenta la posición real; más atrás, el carril respecto de la línea (la línea cambia de lado con la distancia)
      const dd = o.d > c.d ? o.d - c.d : c.d - o.d; const oErr = o.errKind >= ERR.wide && o.errT > 0; const clear = gp < 9 ? dd >= (c.atk === o.idx ? 1.94 : 2.02) : (o.off > c.off ? o.off - c.off : c.off - o.off) >= 1.6;
      if (calm && gp <= CAR_LEN && (clear || (o.pos === c.pos + 1 && dd > 1.2))) continue; /* neutralizado y a la par: el que va detrás en la clasificación es el que cede; si los dos frenan, se alternan sin fin */ if (o.giveWay && (clear || gp > 14)) continue; if (clear && !calm && (c.atk === o.idx || opening || oErr || o.slow > 0 || o.failing > 0)) continue; if (oErr && dd > 1.6) continue;
      const g0 = calm ? 6 + v * 0.1 : 0.9 + v * (c.atk === o.idx ? 0.008 : 0.028);
      // al lado pero sin maniobra ganada: levanta un poco y vuelve a la fila
      let vv = clear && gp < CAR_LEN + 1 ? o.v * 0.985 : o.v + (gp - CAR_LEN - g0) / (calm || clear ? 0.8 : 0.55);
      // el de adelante está mucho más lento: hay que poder frenar en el espacio que queda
      if (v > o.v + 8) { const fr = gp - CAR_LEN - g0 * 0.6; const vb = Math.max(o.v + 8 * (fr > 3 ? 1 : 0), Math.sqrt(o.v * o.v + (calm ? 24 : 44) * (fr > 0 ? fr : 0))); if (vb < vv) vv = vb; }
      // en fila y sin atacar: mismo ritmo que el de adelante, desfasado unas décimas (no pegado a su alerón)
      if (race && !calm && !opening && c.atk !== o.idx && !oErr && !o.slow && !o.failing) { const tg = timeGap(gp, v, o.v); const h = c.atk >= 0 ? 0.12 : c.head; if (tg < h + 0.3) { const va = T.vRef(c.s) * (o.v / T.vRef(o.s)) * (1 + (tg - h) * 0.35); if (va < vv) vv = va; } }
      if (vv < vf) vf = vv; break;
    }
    // a la par y sin maniobra en curso: cede el que está detrás en la clasificación, si no se alternarían sin fin
    if (race && !opening && !formation && c.pos > 1 && nr > 1) for (let e = 0; e < 2; e++) {
      const o = cars[this.ring[e ? (q + nr - 1) % nr : (q + 1) % nr]!]!; if (o.pos !== c.pos - 1 || c.atk >= 0 || o.errKind || o.slow || o.failing) continue; const ds = o.dist - c.dist;
      if (ds < CAR_LEN + 1 && ds > -CAR_LEN) { const vv = o.v > 9 ? o.v - 2.2 : 7; if (vv < vf) vf = vv; break; }
    }
    if (this.busy) { const sc = this.control.sc; if (sc.active && !sc.mayUnlap.has(c.idx)) { let gs = sc.s - c.s; if (gs < 0) gs += L; if (gs < 260) { const vv = Math.min(sc.v + (gs - 14) / 1.1, Math.sqrt(sc.v * sc.v + 24 * Math.max(0, gs - 14))); if (vv < vf) vf = vv; } } }
    if (formation) { const rem = c.gridDist - c.dist; c.offT = toSlot ? c.gridD - T.rl[i]! : 0; const vs = Math.sqrt(Math.max(0, 6.4 * (rem - 0.2))); if (vs < vf) vf = vs; if (rem < 0.35) { c.zone = Z.grid; c.status = 'grid'; c.v = 0; c.ax = 0; c.throttle = 0; c.brake = 0; return; } }
    if (c.wantIn || c.pitRequest !== null || (c.must && !this.busy)) { if (c.pitRequest === null && !c.wantIn) c.wantIn = true; const vp = pitApproach(this, c); if (vp < vf) vf = vp; } if (vf < 0) vf = 0;
    if (c.atk >= 0) { if (c.finished || formation) endAttack(this, c); else attackStep(this, c, i, noOv); } else if (first >= 0 && gap1 < 14 + v * 0.9 && !c.finished && !formation) fight(this, c, cars[first]!, gap1, i, noOv);
    if (c.atk >= 0) vmax *= c.atkWin === 1 ? (c.dist > c.atkD && c.atkD > 0 ? 1.045 : 1.03) : c.atkLeft < c.clearT ? 0.955 : 1.008;
    if (c.defBy >= 0) { const o = cars[c.defBy]!; if (o.atk !== c.idx) { c.defBy = -1; c.yielded = 0; } else if (o.atkWin === 1 && !opening) { /* en la largada nadie se corre: el que salió mal pierde lo que pierde, no levanta además para que lo pasen */ if (c.yielded) vmax *= c.yielded === 2 ? 0.84 : 0.93; else { let g = c.s - o.s; if (g < -L / 2) g += L; if (g < 8) { vmax *= 0.958; if (o.atkD > 0 && o.dist > o.atkD && g > -CAR_LEN && o.v > 9 && o.v - 1.2 < vf) vf = o.v - 1.2; } } } }
    // ── fuerzas ──
    const m = p.m0 + c.fuelKg; const open = T.open[i] === 1 && cap >= 0.99 && c.errKind === 0 && this.control.straightModeEnabled; c.straight = open && v > 45;
    const cla = v <= V_LOW ? p.claL : v < V_MID ? p.claL + ((p.claM - p.claL) * (v - V_LOW)) / (V_MID - V_LOW) : v < V_HIGH ? p.claM + ((p.claH - p.claM) * (v - V_MID)) / (V_HIGH - V_MID) : p.claH;
    const fz = m * (G + T.kv[i]! * v2) + 0.5 * p.rho * cla * v2 * (open ? 0.6 : 1); const mu = p.mu * (1 - BASE.muSens * (fz / W0 - 1)) * (v < 60 ? 1 + (p.muLow - 1) * (1 - v / 60) : 1);
    const capA = (mu * g * fz) / m; const kr = T.kr[i]!; const ay = v2 * kr; const rr = ay / capA; const r2 = 1 - rr * rr; const ell = r2 > 0.0144 ? Math.sqrt(r2) : 0.12;
    const drag = (0.5 * p.rho * (open ? p.cdaX : p.cdaZ) * (1 - c.slip) * v2) / m + 0.12 + G * T.slope[i]!; let tr = p.trac * capA * ell;
    if (c.launchT >= 0) { if (v > 46) c.launchT = -1; else tr *= 1.55 * (1 - (1 - c.launch) * Math.min(1, Math.max(0, (34 - v) / 12))); } // la calibración de tracción es de salida de curva; en la largada va derecho. Lo que se patina se pierde en los primeros 100 km/h, después empujan todos igual
    const pr = T.prio[i]!; /* modo adelantamiento: la curva de potencia mejorada vale toda la vuelta; lo que se agota es el medio MJ de más */ const over = c.overtakeMode; let kn = 0; const th = over && c.overLeft > 0 ? c.theta * 0.45 : c.ersMode === 'defend' && race ? c.theta * (T.ovC[i]! >= 0 ? 0.8 : 1.2) : c.theta; /* defender: se guarda para las rectas donde lo pueden pasar, y eso cuesta tiempo de vuelta */ let kw = 0; let pI = p.pIce * c.pwrMul;
    if (c.failing !== 1 && cap >= 0.9) {
      if (pr >= th && v > 13.9 && c.soc > 0.004) {
        const kmh = v * 3.6; const tA = p.taperA; let kl = p.kMax; if (kmh > tA) { kl -= (kmh - tA) * 5000; if (kmh > tA + 50) kl = Math.min(kl, 100000 - (kmh - tA - 50) * 20000); } if (over) { if (pr >= c.theta && kl > 0) kn = kl; kl = p.kMax - (kmh > tA + 47 ? (kmh - tA - 47) * 20000 : 0); }
        const rp = (pr - th) / (0.12 * th + 1e-12) + 0.35; kw = kl > 0 ? kl * (rp < 1 ? rp : 1) * (c.soc < 0.06 ? c.soc / 0.06 : 1) : 0;
      } else if (pr < th * CLIP_BAND && v > 55 && c.soc < 0.985 && c.harvLap < this.er.harvestJ + (over ? this.superJ : 0)) kw = -this.clipW;
    }
    const aP = (pI + kw) / (m * (v > 9 ? v : 9)); const isTr = aP > tr; let a = (isTr ? tr : aP) - drag;
    if (c.liftCoast > 0 && v > 50 && T.toBrake[i]! < 38 * c.liftCoast && !over) { a = -drag; kw = -0.4 * this.clipW; pI = p.pIce * 0.05; } if (c.failing === 1) a = -drag - 1.2; else if (c.atk >= 0) { if (c.atkD === 0) a += c.atkA; else if (c.atkA > a && c.soc > 0.03) { const x = Math.min(TUNE.passAcc, c.atkA - a); a += x; c.soc -= (x * m * v * DT) / this.er.capJ; } }
    let nv = v + a * DT; const tgt = vmax < vf ? vmax : vf; let used = kw; let burn = pI; let thr = pI > 0 ? 1 : 0; let brk = 0;
    if (nv > tgt) {
      const ab = (vf < vmax ? 0.95 : p.brk * 1.12) * capA * (ell > 0.3 ? ell : 0.3) + drag; const low = v - ab * DT; nv = tgt > low ? tgt : low; if (nv < 0) nv = 0; a = (nv - v) / DT; const need = (a + drag) * m * v;
      if (need < 0) { used = need * 0.85 > -350e3 ? need * 0.85 : -350e3; burn = p.pIce * 0.06; thr = 0; brk = -a / 42; if (brk > 1) brk = 1; c.brkE += (-need / 1e6) * 0.6; }
      else { const sp = c.soc >= 0.995 || c.harvLap >= this.er.harvestJ ? 0 : (pI - need) * (cap < 0.9 ? 0.12 : 0.5); /* con la batería llena no se quema nafta para cargarla, y neutralizado se ahorra */ used = -(sp < 0 ? 0 : sp > this.er.partW ? this.er.partW : sp); burn = v < 4 ? 9e3 : Math.min(p.pIce, need - used); thr = Math.min(1, 0.15 + need / p.pIce); }
      if (c.soc >= 0.995 || c.harvLap >= this.er.harvestJ) used = 0;
    } else if (isTr) { const pt = tr * m * v; if (kw > 0) used = Math.max(0, pt - pI); burn = Math.min(pI, pt); thr = Math.min(1, 0.45 + (0.55 * tr) / aP); }
    if (used > 0) { const J = (used * DT) / p.kEff; c.soc -= J / this.er.capJ; if (over && used > kn) c.overLeft -= ((used - kn) * DT) / p.kEff; if (c.soc < 0) c.soc = 0; } else if (used < 0) { const J = -used * DT * p.hEff; c.soc += J / this.er.capJ; c.harvLap += J; if (c.soc > 1) c.soc = 1; }
    c.ersKW = used / 1000; c.fuelKg -= burn * DT * this.fuelBurn; if (c.fuelKg < 0) { c.fuelKg = 0; if (race && !c.failing && !c.finished) { c.failing = 1; c.dnfCause = 'fuel'; } }
    // ── integración ──
    const old = c.dist; const ds = ((v + nv) * 0.5 * DT) / st; c.dist = old + ds; let s = c.s + ds; if (s >= L) s -= L; c.s = s; c.v = nv; c.ax += (a - c.ax) * 0.6; c.ay = ay + c.offV * 0.6; c.throttle += (thr - c.throttle) * 0.55; c.brake += (brk - c.brake) * 0.6;
    const e2 = ay * ay; c.eLat += e2 * DT; c.eLon += a * a * DT; c.eSide += (kr < 0 ? e2 : -e2) * DT; c.eT += DT;
    if (race && !this.busy) { let l = c.aeroLoss * 0.42 * this.cal.sens * DT; if (vf < vmax) { const f = (1 - nv / (vmax < 85 ? Math.max(5, vmax) : Math.max(5, nv))) * DT; if (f > 0) l += f; } c.cTraffic += l; c.lapTraffic += l; }
    this.lateral(c, i, s, nv, q);
    // ── marcas, sectores, meta y boxes ──
    const mk = Math.floor(c.dist / this.markLen); if (mk !== c.mark) { c.mark = mk; if (mk >= 0) this.pass[c.idx * PASS + (mk % PASS)] = this.t - ((c.dist - mk * this.markLen) * st) / Math.max(1, nv); if (mk % 5 === 0) markLogic(this, c); if (race && !c.finished) this.decision(c, s); }
    let ni = (s / T.ds) | 0; if (ni >= n) ni = n - 1; const se = T.sector[ni]!; if (se !== c.secI) this.sectorDone(c, se, st);
    const k1 = Math.floor(c.dist / L); if (k1 >= 1 && k1 !== Math.floor(old / L) && (!race || k1 > c.lapTimes.length)) this.line(c, this.t - ((c.dist - k1 * L) * st) / Math.max(1, nv));
    if (c.wantIn || c.pitRequest !== null) tryPitEntry(this, c, old); if (c.failing === 1 && nv < 9 && c.zone === Z.track && !c.finished) stopCar(this, c, 'mechanical', c.dnfCause ?? 'engine', 0.3);
  }
  private decision(c: Car, s: number): void { let g = s - this.decS; if (g < 0) g += this.track.L; if (g < this.markLen * 1.5 && c.decLap !== c.lap && this.phase === 'running') { c.decLap = c.lap; this.brain.onDecisionPoint(c.idx); } }

  /** lateral: sigue la línea más un desplazamiento objetivo, sin superponerse con quien esté al lado */
  private lateral(c: Car, i: number, s: number, v: number, q: number): void {
    const T = this.track; const rl = this.rlAt(s); const cars = this.cars; const nr = this.nRing; const L = T.L; let dT = rl + c.offT; let hlo = -1e3; let hhi = 1e3; const back = c.defBy >= 0 || c.atk >= 0 ? 7.2 : 3.6; /* el que va adelante elige la línea: sólo cuenta quien ya está bien a la par */ let lo = -(T.wr[i]! - 1.05); let hi = T.wl[i]! - 1.05;
    if ((c.errKind >= ERR.wide && c.errT > 0) || c.failing === 1) { lo = -80; hi = 80; } else {
      for (let e = 1; e < nr; e++) { const o = cars[this.ring[(q + e) % nr]!]!; let gp = o.s - s; if (gp < -12) gp += L; if (gp > 8.5) break; if (gp < CAR_LEN + 0.2) { if (o.d > c.d) { if (o.d - 1.98 < hhi) hhi = o.d - 1.98; } else if (o.d + 1.98 > hlo) hlo = o.d + 1.98; } if (o.d > c.d) { if (o.d - 2.2 < hi) hi = o.d - 2.2; } else if (o.d + 2.2 > lo) lo = o.d + 2.2; }
      for (let e = 1; e < nr; e++) { const o = cars[this.ring[(q - e + nr) % nr]!]!; let gp = s - o.s; if (gp < -12) gp += L; if (gp > back) break; if (gp < back - 0.6) { if (o.d > c.d) { if (o.d - 1.98 < hhi) hhi = o.d - 1.98; } else if (o.d + 1.98 > hlo) hlo = o.d + 1.98; } if (o.d > c.d) { if (o.d - 2.2 < hi) hi = o.d - 2.2; } else if (o.d + 2.2 > lo) lo = o.d + 2.2; }
      if (lo > hi) { lo = (lo + hi) / 2; hi = lo; }
    }
    if (dT < lo) dT = lo; else if (dT > hi) dT = hi; const w = c.errKind ? 2.6 : c.atk >= 0 || c.defBy >= 0 ? 3.2 : 1.9; let a = w * w * (dT - rl - c.off) - 2 * w * c.offV; const am = 4 + v * 0.12; if (a > am) a = am; else if (a < -am) a = -am;
    let ov = c.offV + a * DT; const vm = Math.min(6.5, 0.12 * v); if (ov > vm) ov = vm; else if (ov < -vm) ov = -vm; let nd = rl + c.off + ov * DT;
    // al costado de otro auto manda el espacio: no se le tira encima aunque la línea vaya para ahí
    if (hlo <= hhi) { if (nd > hhi) { nd = Math.max(hhi, c.d - 0.22); if (ov > 0) ov = 0; } else if (nd < hlo) { nd = Math.min(hlo, c.d + 0.22); if (ov < 0) ov = 0; } }
    c.offV = ov; c.off = nd - rl; const dv = (nd - c.d) / DT; c.d = nd;
    const kr = T.kr[i]!; const sT = Math.max(-1, Math.min(1, kr * 9 + a * 0.02 + c.slide * 1.5)); c.steer += (sT - c.steer) * 0.45;
    if (!(c.errKind >= ERR.spin && c.errV0 > 0)) { const y = v > 4 ? Math.max(-0.12, Math.min(0.12, (dv / v) * 0.9)) - kr * v * 0.012 + c.slide : 0; c.yaw += (y - c.yaw) * 0.4; } if (c.slide !== 0) { c.slide *= 0.86; if (Math.abs(c.slide) < 0.002) c.slide = 0; }
    const kmh = v * 3.6; let r = kmh * GEAR[c.gear]!; if (r > 11900 && c.gear < 8) r = kmh * GEAR[++c.gear]!; else if (r < 8300 && c.gear > 1) r = kmh * GEAR[--c.gear]!; if (r < 4500) r = v < 1 ? 4500 : 7000; c.rpm += (Math.min(12600, r) - c.rpm) * 0.6;
  }
  /** últimas correcciones si dos autos quedaron superpuestos (el de atrás afloja y se abren); al rozarse pueden tocarse */
  private separate(): void {
    const nr = this.nRing; if (nr < 2) return; const cars = this.cars; const L = this.track.L;
    for (let q = nr - 1; q >= 0; q--) { // de adelante hacia atrás: lo que cede uno lo acomoda el siguiente
     
      const b = cars[this.ring[q]!]!; if (b.zone !== Z.track) continue;
      for (let e = 1; e < nr && e < 6; e++) {
        const a = cars[this.ring[(q + e) % nr]!]!; let gp = a.s - b.s; if (gp < 0) gp += L; if (gp > CAR_LEN + 0.3) break; if (a.zone !== Z.track) continue;
        const dd = a.d - b.d; const ad = Math.abs(dd); if (ad >= 2.12) { if (ad < 2.45) rub(this, a, b); continue; }
        const push = Math.min(gp < CAR_LEN - 1 ? 0.17 : 0.1, (2.12 - ad) * 0.5) * (dd === 0 ? (a.idx % 2 ? 1 : -1) : Math.sign(dd)); if (a.errKind < ERR.wide) { a.off += push; a.d += push; } if (b.errKind < ERR.wide) { b.off -= push; b.d -= push; }
        if (gp < CAR_LEN - 0.1 && ad < 1.95) { const to = a.v - 1 - (1.95 - ad) * 2; if (b.v > to) b.v = Math.max(0, b.v - Math.min(2.4, b.v - to)); if (ad < 1.7 && gp < CAR_LEN - 0.4) rub(this, a, b); }
        // pegados de punta a cola: el de atrás cede lo que falta (menos de lo que avanza en un paso)
        const over = CAR_LEN - gp; if (over > 0 && over < 2.2 && Math.abs(a.d - b.d) < CAR_W) this.holdBack(b, Math.min(over, 0.12 + b.v * 0.02));
      }
    }
  }

  private holdBack(c: Car, m: number): void {
    const s = c.s - m; if (s < 0 || c.v < 1 || Math.floor((c.dist - m) / this.markLen) !== Math.floor(c.dist / this.markLen) || this.track.sectorOf(s) !== this.track.sectorOf(c.s)) return; c.s = s; c.dist -= m;
  }

  // ───────────────────────── tiempos ─────────────────────────
  sectorDone(c: Car, se: number, st: number): void {
    const at = se === 1 ? this.track.sector1 : this.track.sector2; const k = c.secI as 0 | 1 | 2; c.secI = se; if (se === 0) return; this.closeSector(c, k, this.t - (Math.max(0, c.s - at) * st) / Math.max(1, c.v));
  }
  private closeSector(c: Car, k: 0 | 1 | 2, tt: number): void {
    const x = tt - c.secT; c.secT = tt; if (x < 3) return; c.sectors[k] = x; if (this.phase !== 'running' || (c.lapType !== 'push' && c.lapType !== 'race')) return; if (!c.bestSectors[k] || x < c.bestSectors[k]) c.bestSectors[k] = x;
    if (!this.bestSec[k] || x < this.bestSec[k]) { const had = this.bestSec[k] > 0; this.bestSec[k] = x; if (had && !this.isRace) this.emit('sectorPurple', { car: c.idx, weight: 2, data: { sector: k + 1, time: x } }); }
  }
  /** cruce de meta (en pista o por boxes) */
  line(c: Car, tc: number): void {
    if (this.phase !== 'running' && this.phase !== 'suspended' && this.phase !== 'segmentBreak') return; const first = c.lapTimes.length === 0; const time = tc - c.lapStart; this.closeSector(c, 2, tc); if (c.finished) return;
    const info: LapInfo = { lap: c.lap, type: c.lapType, time, sectors: [c.sectors[0], c.sectors[1], c.sectors[2]], valid: c.lapValid, traffic: c.lapTraffic, mode: c.modeN ? c.modeSum / c.modeN : c.paceMode, tyreAge: c.tyre.age, kind: c.tyre.kind, fuelKg: c.fuelKg, wear: c.tyre.wear }; if (c.tyre.compound) info.compound = c.tyre.compound;
    c.lapStart = tc; c.tyre.age++; c.tyre.stintLaps++; c.lapTraffic = 0; c.modeSum = c.modeN = 0; c.harvLap = 0; c.lapForm = this.streams.phys.normal(0, TUNE.lapNoise * c.noise * (this.isRace ? 1 : 0.7)); c.lapValid = true; c.lapTimes.push(time); c.positions.push(c.pos);
    if (!this.isRace) {
      if (info.type === 'push') {
        c.lastLap = time; c.runLapsLeft--;
        if (info.valid) {
          const s = this.segment; while (c.segBest.length <= s) c.segBest.push(0); if (!c.segBest[s] || time < c.segBest[s]!) c.segBest[s] = time; if (!c.bestLap || time < c.bestLap) { c.bestLap = time; c.bestLapNo = c.lapTimes.length; this.emit('personalBest', { car: c.idx, weight: 1, data: { time } }); }
          if (!this.fastest || time < this.fastest.time) { this.fastest = { idx: c.idx, time, lap: c.lapTimes.length }; this.emit('bestTime', { car: c.idx, weight: 3, data: { time } }); }
        }
      }
      this.setup.onLap(c.idx, info); const nx = c.wantIn ? 'in' : this.planner.onRunLap(c.idx, info); c.lapType = nx; if (nx === 'in') { c.wantIn = true; c.status = 'inLap'; } else c.status = 'track'; c.lap = c.lapTimes.length + 1; return;
    }
    c.lastLap = time; const N = c.lapTimes.length; if (c.pos === 1) { c.ledLaps++; const l = this.leaders[this.leaders.length - 1]!; if (l.idx === c.idx) l.to = c.lap; else this.leaders.push({ idx: c.idx, from: c.lap, to: c.lap }); }
    if (!first && (!c.bestLap || time < c.bestLap)) { c.bestLap = time; c.bestLapNo = c.lap; if (!this.fastest || time < this.fastest.time) { this.fastest = { idx: c.idx, time, lap: c.lap }; this.emit('fastestLap', { car: c.idx, weight: this.lap > 5 ? 3 : 1, data: { time } }); } }
    this.emit('lapDone', { car: c.idx, weight: 1, data: { time, pos: c.pos } }); this.control.onLapDone(c.idx); this.brain.onLapDone(c.idx, info);
    if (c.pos === 1) { this.lap = Math.min(this.totalLaps, N + 1); if (N === this.totalLaps - 1) this.emit('lastLap', { car: c.idx, weight: 4 }); }
    if (this.chequeredAt < 0 && N < this.totalLaps) { c.lap = N + 1; return; }
    if (this.chequeredAt < 0) this.chequeredAt = tc; c.finished = true; c.finishT = tc; c.finPos = ++this.finishers; c.status = 'finished'; c.lap = N; c.pitRequest = null; c.wantIn = false; if (c.atk >= 0) endAttack(this, c); this.emit('finish', { car: c.idx, weight: c.finPos === 1 ? 5 : c.entry.isPlayer ? 4 : c.finPos <= 3 ? 3 : 1, data: { pos: c.finPos } });
  }

  // ───────────────────────── formación y bandera roja ─────────────────────────
  private formationGo(c: Car, q: number): boolean {
    if (c.dist > c.gridDist - 5 || this.t - this.phaseT < 1.5 + (c.pos - 1) * 0.55) return false; if (this.nRing < 2) return true; const o = this.cars[this.ring[(q + 1) % this.nRing]!]!; let g = o.s - c.s; if (g < 0) g += this.track.L; return g > 11;
  }
  private stepRed(): void {
    const st = this.control.redFlag?.state ?? null; if (st === 'toPits') for (const c of this.cars) if (c.zone === Z.track && !c.finished && !c.wantIn) { c.wantIn = true; if (!this.isRace) { c.lapType = 'in'; c.lapValid = false; c.status = 'inLap'; } }
    if (st === this.lastRed) return; this.lastRed = st; if (!this.isRace) return;
    if (st === 'toPits') { this.redQueue = 0; for (const c of this.cars) { if (c.atk >= 0) endAttack(this, c); if (c.zone === Z.pit && (c.pitPhase === 0 || c.pitPhase === 2)) { c.pitPhase = 4; c.queue = this.redQueue++; } } } else if (st === 'stopped') this.phase = 'suspended';
  }
  /** relanzamiento: la vuelta detrás del SC hasta la grilla cuenta */
  private restart(order: number[]): void {
    const L = this.track.L; const live = order.map((i) => this.cars[i]!).filter((c) => !c.retired && !c.finished); if (!live.length) return; const base = Math.max(...live.map((c) => c.lapTimes.length)) + 1;
    live.forEach((c, k) => {
      const lost = this.t - c.lapStart; let need = base - c.lapTimes.length; const n0 = need; while (need-- > 0) { c.lapTimes.push(Math.max(this.cal.refLap, lost / n0)); c.positions.push(k + 1); } c.lapStart = this.t; c.lap = c.lapTimes.length + 1;
      const set = c.pitRequest?.set ?? (c.tyre.puncture ? bestSet(this, c) : null); if (set) this.mount(c, set, c.lap); c.pitRequest = null; c.pitPlanned = false; c.damage.frontWing = 0; c.damage.floor *= 0.3; c.damage.suspension = Math.min(c.damage.suspension, 0.3);
      c.slow = c.failing === 2 ? 0.75 : 0; c.errKind = 0; c.errV0 = 0; c.gridDist = base * L + this.slot0() - k * this.cfg.geom.grid.spacing; c.wantIn = c.failing === 2; c.soc = 0.9; c.pitPhase = 0;
    });
    this.order = [...live.map((c) => c.idx), ...this.order.filter((i) => !live.some((c) => c.idx === i))]; this.ranksFromOrder(); this.boxBusy.fill(-1); this.lap = Math.min(this.totalLaps, base + 1); this.toGrid('grid'); this.emit('restart', { weight: 5 });
  }

  // ───────────────────────── acciones y comandos ─────────────────────────
  private actions(): EngineActions {
    return {
      invalidateLap: (i, lap) => {
        const c = this.cars[i]!; if (lap === undefined) { c.lapValid = false; return; } const t = c.lapTimes[lap - 1]; if (t === undefined) return; const ref = this.cal.refLap; const rest = c.lapTimes.filter((x, k) => k !== lap - 1 && x > ref * 0.8 && x < ref * 1.03);
        const s = this.segment; if (c.segBest[s] === t) c.segBest[s] = 0; if (c.bestLap === t) c.bestLap = rest.length ? Math.min(...rest) : 0;
        if (this.fastest?.idx === i && this.fastest.time === t) { this.fastest = null; for (const o of this.cars) if (o.bestLap && (!this.fastest || o.bestLap < this.fastest.time)) this.fastest = { idx: o.idx, time: o.bestLap, lap: o.bestLapNo }; }
      },
      retire: (i, kind, cause) => {
        const c = this.cars[i]!; if (c.retired || c.finished) return; c.retired = true; c.dnfKind = kind; c.dnfCause = cause; if (c.atk >= 0) endAttack(this, c); if (this.boxBusy[c.team] === i) this.boxBusy[c.team] = -1; if (c.zone === Z.track || c.zone === Z.grid) { c.zone = Z.stopped; c.status = 'stopped'; } else if (c.zone !== Z.stopped) { c.zone = Z.garage; c.status = 'retired'; } c.v = 0;
        const l = c.stints[c.stints.length - 1]; if (l) l.to = Math.max(l.from, c.lapTimes.length); this.emit('retire', { car: i, weight: Math.min(5, 3 + (c.entry.isPlayer ? 2 : c.pos <= 5 ? 1 : 0)), data: { cause, kind } });
      },
      recover: (i) => { const c = this.cars[i]!; if (c.zone === Z.stopped) { c.zone = Z.gone; c.status = 'retired'; } },
      applySetup: (i, s) => { const c = this.cars[i]!; Object.assign(c.setup, s); this.rebuild(c); },
      sendOut: (i, run) => this.sendOut(i, run),
      callIn: (i) => { const c = this.cars[i]!; if (c.zone !== Z.track) return; c.wantIn = true; if (c.lapType !== 'push' || c.s < this.track.L * 0.55) { c.lapType = 'in'; c.status = 'inLap'; } },
      startSegment: (k) => { this.segment = k; this.phase = 'running'; this.chequeredAt = -1; this.bestSec = [0, 0, 0]; for (const c of this.cars) { if (c.zone !== Z.garage && !c.retired) toGarage(this, c); c.bestSectors = [0, 0, 0]; } },
      restartFromGrid: (order) => this.restart(order),
      chequered: () => { if (this.chequeredAt < 0) this.chequeredAt = this.t; },
      finish: () => { this.phase = 'finished'; this.done = true; },
    };
  }
  private sendOut(i: number, run: RunOrder): CommandResult {
    const c = this.cars[i]!; if (c.zone !== Z.garage || c.retired) return { ok: false, reason: 'notInGarage' }; if (!c.tyreSets.some((s) => s.id === run.set)) return { ok: false, reason: 'noSet' }; if (this.control.redFlag) return { ok: false, reason: 'redFlag' };
    if (run.setup && Object.keys(run.setup).length) { Object.assign(c.setup, run.setup); this.rebuild(c); } const pit = this.track.geom.pit;
    c.run = run; c.runLapsLeft = run.laps; c.fuelKg = Math.max(this.cal.fuelLap * 1.5, run.fuelKg); this.mount(c, run.set, c.lapTimes.length + 1); c.zone = Z.pit; c.pitPhase = 2; c.status = 'pitExit'; c.pitS = pit.boxS[c.team % pit.boxS.length]!; c.entryDist = this.track.pitEntryS - this.track.L;
    c.lapType = 'out'; c.wantIn = false; c.v = 0; c.lapStart = this.t; c.secT = this.t; c.soc = 0.8; c.paceMode = run.program === 'longRun' || run.program === 'tyreTest' ? 3 : 4; c.dist = c.entryDist; pitMap(this, c); c.secI = this.track.sectorOf(c.s); c.lapValid = true;
    this.emit('pitOut', { car: i, weight: c.entry.isPlayer ? 2 : 1, data: { program: run.program } }); return { ok: true };
  }
  /** al jugador se le consulta primero a los módulos; null = lo resuelve el motor */
  command(cmd: SessionCommand, by: 'ai' | 'player' | 'engineer'): CommandResult {
    if (by === 'player') { const x = this.brain.onPlayerCommand(cmd) ?? this.planner.onPlayerCommand(cmd); if (x) { if (x.ok && cmd.type === 'teamOrder') this.teamOrder = cmd.order === 'hold' ? 'hold' : 'free'; return x; } }
    if (cmd.type === 'teamOrder') return this.orders(cmd.order); if (cmd.type === 'podiumGuest') return { ok: true }; const c = this.cars[cmd.car]; if (!c) return { ok: false, reason: 'noCar' }; if (c.retired || c.finished) return { ok: false, reason: 'out' };
    switch (cmd.type) {
      case 'pit': {
        if (!this.isRace) return { ok: false, reason: 'notRace' }; const s = c.tyreSets.find((x) => x.id === cmd.set); if (!s) return { ok: false, reason: 'noSet' }; if (s.id === c.tyre.set || s.returned) return { ok: false, reason: 'setInUse' }; if (c.zone === Z.pit && c.pitPhase !== 0 && c.pitPhase !== 4) return { ok: false, reason: 'inPit' };
        const q: NonNullable<Car['pitRequest']> = { set: cmd.set, by }; if (cmd.wingAdjust !== undefined) q.wingAdjust = cmd.wingAdjust; if (cmd.repairWing) q.repairWing = true; c.pitRequest = q; c.pitPlanned = true; return { ok: true };
      }
      case 'cancelPit': if (c.zone === Z.pit) return { ok: false, reason: 'inPit' }; c.pitRequest = null; c.pitPlanned = false; return { ok: true };
      case 'pace': c.paceMode = cmd.mode; return { ok: true };
      case 'ers': c.ersMode = cmd.mode; return { ok: true };
      case 'fight': c.fight = cmd.mode; return { ok: true };
      case 'liftCoast': c.liftCoast = cmd.level; return { ok: true };
      case 'autoOvertake': c.autoOvertake = cmd.on; return { ok: true };
      case 'plan': c.plan = cmd.plan; return { ok: true };
      case 'autoStrategy': c.auto = cmd.on; return { ok: true };
      case 'retire': c.dnfCause = 'retired'; if (c.zone === Z.garage) this.act.retire(c.idx, 'retired', 'retired'); else { c.failing = 2; c.slow = 0.75; c.wantIn = true; } return { ok: true };
      case 'run': { const long = cmd.program === 'longRun' || cmd.program === 'tyreTest'; const r: RunOrder = { program: cmd.program, set: cmd.set, laps: cmd.laps, fuelKg: cmd.fuelKg ?? (long ? 45 : 8), push: cmd.push ?? true }; if (cmd.setup) r.setup = cmd.setup; return this.sendOut(c.idx, r); }
      case 'boxNow': this.act.callIn(c.idx); return { ok: true };
      case 'setup': if (c.zone !== Z.garage) return { ok: false, reason: 'notInGarage' }; if (this.isRace || this.cfg.kind === 'Q' || this.cfg.kind === 'SQ') return { ok: false, reason: 'parcFerme' }; this.act.applySetup(c.idx, cmd.setup); return { ok: true };
      default: return { ok: false, reason: 'unsupported' };
    }
  }
  private orders(o: 'free' | 'hold' | 'swap'): CommandResult {
    const mine = this.cars.filter((c) => c.entry.isPlayer && !c.retired && !c.finished).sort((a, b) => a.pos - b.pos); if (mine.length < 2) return { ok: false, reason: 'needTwoCars' }; const [a, b] = mine as [Car, Car];
    if (o !== 'swap') { this.teamOrder = o; a.swapTo = b.swapTo = -1; return { ok: true }; } if (b.pos !== a.pos + 1 || b.gapAhead > 8) return { ok: false, reason: 'tooFar' }; a.swapTo = b.idx; this.teamOrder = 'free'; return { ok: true };
  }
  /** la densidad del aire cambia despacio: se rehacen las tablas si el aire se movió más de 4 °C */
  private checkAir(): void { const a = this.weather.now.air; if (this.airRef < -90) this.airRef = a; if (Math.abs(a - this.airRef) > 4) { this.airRef = a; for (const c of this.cars) if (!c.retired) this.rebuild(c); } }

  // ───────────────────────── guardado ─────────────────────────
  save(): Record<string, unknown> {
    const o: Record<string, unknown> = { v: 1 }; for (const k of PLAIN) o[k] = this[k]; o.streams = Object.fromEntries(STREAMS.map((s) => [s, this.streams[s].rng])); o.ring = Array.from(this.ring); o.pass = Array.from(this.pass); o.lastRed = this.lastRed; o.airRef = this.airRef; o.rho = this.cars.map((c) => c.p.rho); o.cars = this.cars.map((c) => c.save());
    o.mods = { weather: this.weather.save(), control: this.control.save(), brain: this.brain.save(), planner: this.planner.save(), setup: this.setup.save() }; return JSON.parse(JSON.stringify(o)) as Record<string, unknown>;
  }
  load(saved: unknown): void {
    const o = JSON.parse(JSON.stringify(saved)) as Record<string, unknown>; const me = this as unknown as Record<string, unknown>; for (const k of PLAIN) me[k] = o[k]; this.t = this.tick / 10; const st = o.streams as Record<string, number>; for (const s of STREAMS) this.streams[s].rng = st[s]!;
    this.ring = Int32Array.from(o.ring as number[]); this.pass = Float64Array.from(o.pass as number[]); this.lastRed = o.lastRed as string | null; this.airRef = o.airRef as number; (o.cars as Record<string, unknown>[]).forEach((d, i) => this.cars[i]!.load(d));
    const rho = o.rho as number[]; const cs = o.cars as { eA?: number; eB?: number }[]; this.cars.forEach((c, i) => { this.tables(c, 25); const q = cs[i]!; if (q.eA !== undefined && q.eB !== undefined) { c.eA = q.eA; c.eB = q.eB; } c.p.rho = rho[i]!; c.tab = buildSpeedTable(this.track, c.p, this.track.kr, c.tab); });
    const m = o.mods as Record<string, unknown>; this.weather.load(m.weather); this.control.load(m.control); this.setup.load(m.setup); this.brain.load(m.brain); this.planner.load(m.planner);
  }
}
const PLAIN = ['tick', 'phase', 'segment', 'timeLeft', 'lap', 'totalLaps', 'lights', 'order', 'events', 'drained', 'nextEv', 'nRing', 'busy', 'phaseT', 'lightsHold', 'raceStart', 'chequeredAt', 'finishers', 'done', 'fastest', 'bestSec', 'leaders', 'boxBusy', 'teamOrder', 'redQueue'] as const;
