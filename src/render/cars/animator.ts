/**
 * De SessionFrame a auto en movimiento: trayectoria continua, suspensión, ruedas, flaps, luces, frenos, piloto y daños.
 * Deja en `states` lo que necesitan cámaras, efectos y audio.
 */
import { Color, Matrix4, Quaternion, Vector3 } from 'three';
import type { Flag, SessionFrame } from '../../core/types/session';
import type { TrackApi } from '../world/api';
import { makePathPoint, type PathPoint } from '../world/path';
import type { CarModel } from './carModel';
import type { CarPose } from './fleet';
import { COMPS, F, F_N, FrameHistory, ST, type Tick } from './history';
import type { CarVisual } from './types';

export type Mode = 0 | 1 | 2 | 3; // pista, boxes, garaje, fuera
export interface CarState {
  idx: number; mode: Mode; status: number;
  pos: Vector3; quat: Quaternion; tan: Vector3; left: Vector3; up: Vector3; vel: Vector3;
  s: number; d: number; ps: number; v: number; ax: number; ay: number; yaw: number;
  /** curvatura de la trayectoria */
  k: number; throttle: number; brake: number; rpm: number; gear: number; ers: number; soc: number; straight: boolean; overtake: boolean;
  /** 0-1 por rueda */
  lock: [number, number, number, number]; slip: number;
  /** 0-1: el patín toca el asfalto */
  scrape: number;
  surface: number; compound: string; wear: number; punct: number; wheelOnGrass: [boolean, boolean, boolean, boolean];
  racePos: number; lap: number; battle: boolean;
  /** altura extra por piano o bache en cada rueda */
  wheelY: [number, number, number, number];
  inPitBox: boolean; visible: boolean;
}

const mk4 = (): [number, number, number, number] => [0, 0, 0, 0];
interface Dyn { h: number; hv: number; p: number; pv: number; r: number; rv: number; hub: number[]; steer: number; hy: number; hp: number; hr: number; lockT: number; lockW: number; wsT: number; aF: number; aR: number; gl: number[]; trans: number; from: Vector3; fromQ: Quaternion; mode: Mode; wing: [number, number]; pw: number; dirt: number; wasStop: boolean; init: boolean }

const hash = (n: number): number => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const noise1 = (x: number): number => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
const herm = (p0: number, m0: number, p1: number, m1: number, t: number): number => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * p1 + (t3 - t2) * m1; };
const hermD = (p0: number, m0: number, p1: number, m1: number, t: number): number => { const t2 = t * t; return (6 * t2 - 6 * t) * (p0 - p1) + (3 * t2 - 4 * t + 1) * m0 + (3 * t2 - 2 * t) * m1; };

export class CarAnimator {
  readonly states: CarState[];
  readonly history: FrameHistory;
  private dyn: Dyn[];
  private garage: number[]; private slotIn: number[];
  private A = makePathPoint(); private B = makePathPoint(); private m = new Matrix4(); private v1 = new Vector3(); private v2 = new Vector3(); private q1 = new Quaternion(); private wp = makePathPoint();
  time = 0;
  constructor(private api: TrackApi, private model: CarModel, private visuals: CarVisual[], private poses: CarPose[]) {
    const n = visuals.length; this.history = new FrameHistory(n);
    const teams: string[] = []; const cnt = new Map<string, number>();
    this.garage = visuals.map((v) => { if (!teams.includes(v.teamId)) teams.push(v.teamId); return v.garage ?? teams.indexOf(v.teamId); });
    this.slotIn = visuals.map((v) => { const c = cnt.get(v.teamId) ?? 0; cnt.set(v.teamId, c + 1); return c; });
    this.states = visuals.map((_, idx) => ({ idx, mode: 3, status: 0, pos: new Vector3(), quat: new Quaternion(), tan: new Vector3(0, 0, 1), left: new Vector3(1, 0, 0), up: new Vector3(0, 1, 0), vel: new Vector3(), s: 0, d: 0, ps: -1, v: 0, ax: 0, ay: 0, yaw: 0, k: 0, throttle: 0, brake: 0, rpm: 0, gear: 0, ers: 0, soc: 1, straight: false, overtake: false,
      lock: mk4(), slip: 0, scrape: 0, surface: 0, compound: 'M', wear: 0, punct: 0, wheelOnGrass: [false, false, false, false], racePos: idx + 1, lap: 0, battle: false, wheelY: mk4(), inPitBox: false, visible: false }));
    this.dyn = visuals.map(() => ({ h: 0, hv: 0, p: 0, pv: 0, r: 0, rv: 0, hub: [0, 0, 0, 0], steer: 0, hy: 0, hp: 0, hr: 0, lockT: 0, lockW: 0, wsT: 0, aF: 0, aR: 0, gl: [0, 0, 0, 0], trans: 1, from: new Vector3(), fromQ: new Quaternion(), mode: 3, wing: [1.4, 1.4], pw: -1, dirt: 0, wasStop: false, init: false }));
  }
  garageOf(i: number): number { return this.garage[i]!; }
  lockup(i: number, wheel = 0, dur = 0.9): void { const d = this.dyn[i]; if (d) { d.lockT = dur; d.lockW = wheel; } }
  wheelspin(i: number, dur = 1.2): void { const d = this.dyn[i]; if (d) d.wsT = dur; }
  /** pérdida de alerón por choque, lado preferido */
  breakWing(i: number, side: 0 | 1 | 2): void { const d = this.dyn[i]; if (!d) return; if (side === 2) d.wing = [0, 0]; else d.wing[side] = 0.28; }

  private modeOf(a: Float32Array, o: number): Mode { const st = a[o + F.status]; if (st === ST.garage) return 2; if (st === ST.retired) return 3; return a[o + F.ps]! >= 0 ? 1 : 0; }
  private garagePose(i: number, pos: Vector3, q: Quaternion): void {
    const b = this.api.pitBox(this.garage[i]!); const w = Math.min(3.1, b.width * 0.25); this.v1.set(0, 1, 0).cross(b.facing).normalize(); // izquierda mirando a la calle
    pos.copy(b.garage).addScaledVector(b.facing, -4.4).addScaledVector(this.v1, (this.slotIn[i]! % 2 ? 1 : -1) * w); this.m.makeBasis(this.v1, this.v2.set(0, 1, 0), b.facing); q.setFromRotationMatrix(this.m);
  }

  /** time = instante a dibujar (s de sesión); dt = avance simulado desde el cuadro anterior */
  update(time: number, dt: number, frame: SessionFrame, wall: number): void {
    this.time = time; const H = this.history; const i0 = H.find(time); if (i0 < 0) { for (const p of this.poses) p.visible = false; return; }
    const b = H.at(i0), c = H.at(i0 + 1); const ga = i0 > 0 ? H.at(i0 - 1) : null, gd = i0 + 2 < H.size ? H.at(i0 + 2) : null;
    const a = ga && b.t - ga.t < 0.45 ? ga : null, d = gd && gd.t - c.t < 0.45 ? gd : null;
    const h = Math.max(1e-3, c.t - b.t), u = Math.min(1.25, Math.max(0, (time - b.t) / h));
    for (let i = 0; i < this.states.length; i++) this.car(i, a, b, c, d, h, u, dt, frame, wall);
  }

  private car(i: number, a: Tick | null, b: Tick, c: Tick, dd: Tick | null, h: number, u: number, dt: number, frame: SessionFrame, wall: number): void {
    const o = i * F_N, st = this.states[i]!, y = this.dyn[i]!, P = this.poses[i]!, api = this.api, L = api.length, B = b.d, C = c.d; const mb = this.modeOf(B, o), mc = this.modeOf(C, o);
    const lin = (k: number): number => B[o + k]! + (C[o + k]! - B[o + k]!) * Math.min(1, u); const near = (k: number): number => (u < 0.5 ? B[o + k]! : C[o + k]!);
    st.status = near(F.status); const mode = u < 0.5 && mb !== 3 ? (mc === 2 || mb === 2 ? (u < 0.5 ? mb : mc) : mb) : mc;
    st.v = lin(F.v); st.ax = lin(F.ax); st.ay = lin(F.ay); st.throttle = lin(F.thr); st.brake = lin(F.brk); st.rpm = lin(F.rpm); st.gear = near(F.gear); st.ers = lin(F.ers); st.soc = lin(F.soc); st.straight = near(F.straight) > 0.5; st.overtake = near(F.ot) > 0.5;
    st.racePos = near(F.pos); st.lap = near(F.lap); st.battle = near(F.battle) > 0.5; st.compound = COMPS[near(F.comp)] ?? 'M'; st.wear = lin(F.wear); st.punct = near(F.punct); st.surface = near(F.surf);
    let yaw = B[o + F.yaw]!; { let q = C[o + F.yaw]! - yaw; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; yaw += q * Math.min(1, u); } st.yaw = yaw;
    if (mode === 3 || mc === 3) { P.visible = st.visible = false; st.mode = 3; y.mode = 3; y.init = false; return; }
    P.visible = st.visible = true;
    // ── trayectoria ──
    const A = this.A, PP = this.B; const prevPos = this.v2.copy(st.pos);
    if (mode === 2) { this.garagePose(i, st.pos, st.quat); st.v = 0; st.vel.set(0, 0, 0); st.tan.set(0, 0, 1).applyQuaternion(st.quat); st.left.set(1, 0, 0).applyQuaternion(st.quat); st.up.set(0, 1, 0); st.k = 0; st.ps = -1; }
    else {
      const pit = mode === 1; const kS = pit ? F.ps : F.s; const same = mb === mc;
      if (same) {
        const wr = (q: number): number => { if (pit) return q; let e = q % L; if (e > L / 2) e -= L; if (e < -L / 2) e += L; return e; };
        const s0 = B[o + kS]!, ds = wr(C[o + kS]! - s0); const jump = Math.abs(ds) > Math.max(6, (Math.max(B[o + F.v]!, C[o + F.v]!) + 6) * h * 1.7);
        const okA = a && this.modeOf(a.d, o) === mb, okD = dd && this.modeOf(dd.d, o) === mb;
        const dA = okA ? wr(s0 - a.d[o + kS]!) : 0, dD = okD ? wr(dd.d[o + kS]! - C[o + kS]!) : 0;
        const ms0 = okA ? ((dA + ds) / (b.t - a.t + h)) * h : ds, ms1 = okD ? ((ds + dD) / (dd.t - c.t + h)) * h : ds;
        let s: number, sv: number, lat: number, lv: number;
        const d0 = B[o + F.d]!, d1 = C[o + F.d]!; const m0 = okA ? ((d1 - a.d[o + F.d]!) / (b.t - a.t + h)) * h : d1 - d0, m1 = okD ? ((dd.d[o + F.d]! - d0) / (dd.t - c.t + h)) * h : d1 - d0;
        if (jump) { const w = u < 0.5 ? 0 : ds; s = s0 + w; sv = 0; lat = u < 0.5 ? d0 : d1; lv = 0; }
        else { s = s0 + herm(0, ms0, ds, ms1, u); sv = hermD(0, ms0, ds, ms1, u) / h; lat = herm(d0, m0, d1, m1, u); lv = hermD(d0, m0, d1, m1, u) / h; }
        if (ds < 0.02 && B[o + F.v]! < 0.3) { sv = 0; lv = 0; }
        if (pit) api.pitPoint(s, lat, A); else api.trackPoint(s, lat, A);
        st.s = pit ? near(F.s) : ((s % L) + L) % L; st.ps = pit ? s : -1; st.d = lat; st.pos.copy(A.pos); st.tan.copy(A.tan); st.left.copy(A.left); st.up.copy(A.up);
        const dir = sv > 1.5 ? Math.atan2(lv, sv) : 0; if (Math.abs(dir) > 1e-5) { const cs = Math.cos(dir), sn = Math.sin(dir); this.v1.copy(st.tan).multiplyScalar(cs).addScaledVector(st.left, sn); st.left.multiplyScalar(cs).addScaledVector(st.tan, -sn); st.tan.copy(this.v1); }
        st.vel.copy(st.tan).multiplyScalar(Math.hypot(sv, lv));
        // curvatura real de la trayectoria: eje + variación lateral
        const kc = pit ? 0 : this.kAt(s); st.k = kc / Math.max(0.3, 1 - kc * lat) + (sv > 6 ? ((m1 - m0) / (h * h)) / (sv * sv) : 0);
      } else { // empalme pista ↔ boxes en coordenadas de mundo
        const ev = (T: Float32Array, m: Mode, out: PathPoint): void => { if (m === 1) api.pitPoint(T[o + F.ps]!, T[o + F.d]!, out); else api.trackPoint(T[o + F.s]!, T[o + F.d]!, out); };
        if (mb === 2 || mb === 3) { ev(C, mc, A); st.pos.copy(A.pos); st.tan.copy(A.tan); }
        else { ev(B, mb, A); ev(C, mc, PP); const vb = B[o + F.v]! * h, vc = C[o + F.v]! * h; const far = A.pos.distanceTo(PP.pos) > (vb + vc) * 1.5 + 8;
          if (far) st.pos.copy(u < 0.5 ? A.pos : PP.pos); else st.pos.set(herm(A.pos.x, A.tan.x * vb, PP.pos.x, PP.tan.x * vc, u), herm(A.pos.y, A.tan.y * vb, PP.pos.y, PP.tan.y * vc, u), herm(A.pos.z, A.tan.z * vb, PP.pos.z, PP.tan.z * vc, u));
          st.tan.copy(A.tan).lerp(PP.tan, u).normalize(); }
        st.up.copy(A.up); st.left.crossVectors(st.up, st.tan).normalize(); st.s = near(F.s); st.ps = near(F.ps); st.d = near(F.d); st.vel.copy(st.tan).multiplyScalar(st.v); st.k = 0;
      }
      const cy = Math.cos(yaw), sy = Math.sin(yaw); this.v1.copy(st.tan).multiplyScalar(cy).addScaledVector(st.left, sy); const lf = PP.left.crossVectors(st.up, this.v1).normalize(); this.m.makeBasis(lf, st.up, this.v1); st.quat.setFromRotationMatrix(this.m);
    }
    // ── entrada y salida del garaje: se empuja, no se teletransporta ──
    if (y.init && y.mode !== mode && (mode === 2 || y.mode === 2) && prevPos.distanceTo(st.pos) < 60) { y.trans = 0; y.from.copy(P.pos); y.fromQ.copy(P.quat); }
    if (!y.init) y.trans = 1;
    if (y.trans < 1) { y.trans = Math.min(1, y.trans + dt / (mode === 2 ? 7 : 2.6)); const e = y.trans * y.trans * (3 - 2 * y.trans); st.pos.lerpVectors(y.from, st.pos, e); this.q1.copy(y.fromQ).slerp(st.quat, e); st.quat.copy(this.q1); }
    y.mode = mode; st.mode = mode; st.inPitBox = st.status === ST.pitBox && st.v < 0.4;

    // ── ruedas sobre el piso real ──
    const g = api.corridor as { surfaceY?: (s: number, d: number) => number } | undefined; const wY = st.wheelY; const act = mode === 0 && st.v > 0.5;
    const bump = (k: number): number => (noise1(k * 0.55) - 0.5) * 0.007 + (noise1(k * 0.12 + 40) - 0.5) * 0.012;
    for (let w = 0; w < 4; w++) {
      const wx = this.model.wheelPos[w]!; let e = 0; if (mode === 0 && g?.surfaceY) { api.trackPoint(st.s, st.d, this.wp); const base = this.wp.pos.y; api.trackPoint(st.s + wx.z, st.d + wx.x, this.wp); e = Math.max(-0.05, Math.min(0.16, g.surfaceY(st.s + wx.z, st.d + wx.x) - this.wp.pos.y)); if (!Number.isFinite(e)) e = 0; void base; }
      if (act) e += bump(st.s + wx.z + (wx.x > 0 ? 0 : 517)) * Math.min(1, st.v / 40); if (st.surface >= 2 && st.surface <= 3 && st.v > 2) e += (noise1((st.s + wx.z) * 1.4 + w * 31) - 0.5) * 0.09; wY[w] = e;
    }
    const vis = Math.min(dt, 0.05), snap = !y.init || dt > 0.3; const mean = (wY[0] + wY[1] + wY[2] + wY[3]) / 4; const aero = Math.min(1.15, (st.v * st.v) / 7200);
    const tH = mean - 0.004 - aero * 0.018 - (st.punct ? 0.014 : 0), tP = -st.ax * 0.00022 + ((wY[2] + wY[3]) - (wY[0] + wY[1])) / 2 / 3.4 - aero * 0.001, tR = -st.ay * 0.00036 + ((wY[0] + wY[2]) - (wY[1] + wY[3])) / 2 / 1.6 + 0;
    if (snap) { y.h = tH; y.p = tP; y.r = tR; y.hv = y.pv = y.rv = 0; } else if (vis > 0) {
      const n = Math.ceil(vis / 0.008), q = vis / n; for (let k = 0; k < n; k++) { y.hv += ((tH - y.h) * 1500 - y.hv * 34) * q; y.h += y.hv * q; y.pv += ((tP - y.p) * 900 - y.pv * 26) * q; y.p += y.pv * q; y.rv += ((tR - y.r) * 800 - y.rv * 26) * q; y.r += y.rv * q; } }
    P.pos.copy(st.pos); P.quat.copy(st.quat); P.heave = Math.max(-0.03, y.h); P.pitch = Math.max(-0.03, Math.min(0.03, y.p)); P.roll = Math.max(-0.04, Math.min(0.04, y.r));
    const damp = 1 - Math.exp(-vis * 70); for (let w = 0; w < 4; w++) { const t = wY[w]! - (st.punct && w === y.pw ? 0.05 : 0); y.hub[w] = snap ? t : y.hub[w]! + (t - y.hub[w]!) * damp; P.hub[w] = y.hub[w]!; }
    const low = 0.03 + y.h - Math.abs(y.p) * 1.4; st.scrape = act && st.v > 58 ? Math.max(0, Math.min(1, (0.0085 - low + bump(st.s * 0.7 + 9) * 0.9) / 0.007)) : st.punct && st.v > 15 ? 0.7 : 0;

    // ── dirección ──
    let sa = Math.atan(3.4 * st.k) * 1.12 - (Math.abs(yaw) < 0.8 ? yaw * 0.85 : 0); if (mode === 1 && st.inPitBox) sa = 0; if (st.status === ST.grid) sa = 0; sa = Math.max(-0.32, Math.min(0.32, sa)); y.steer += snap ? sa - y.steer : (sa - y.steer) * (1 - Math.exp(-vis * 16)); P.steer = y.steer; P.steeringWheel = -y.steer * 8.5;
    // ── giro de ruedas ──
    y.lockT = Math.max(0, y.lockT - dt); y.wsT = Math.max(0, y.wsT - dt); const expo = 0.011; st.slip = Math.min(1, Math.abs(Math.sin(yaw)) * 3) * (st.v > 4 ? 1 : 0);
    for (let w = 0; w < 4; w++) {
      const lk = (y.lockT > 0 && w === y.lockW ? Math.min(1, y.lockT * 6) : 0) || (Math.abs(yaw) > 0.6 && st.v > 3 ? 1 : 0); st.lock[w] = lk; const f = w >= 2 && y.wsT > 0 ? 1.35 + 9 / (st.v + 3) : 1; const om = (st.v / this.model.wheelR[w]!) * (1 - lk) * f;
      P.spin[w] = (P.spin[w]! + om * dt) % (Math.PI * 2000); P.blur[w] = Math.min(1.4, om * expo);
      const bt = lin(F.bt0 + w); const tg = Math.max(0, Math.min(1.35, (bt - 520) / 430)); y.gl[w] = snap ? tg : y.gl[w]! + (tg - y.gl[w]!) * (1 - Math.exp(-vis * (tg > y.gl[w]! ? 9 : 3.2))); P.brakeGlow[w] = y.gl[w]!;
      P.flat[w] = st.punct && w === (y.pw < 0 ? (y.pw = Math.floor(hash(i + st.lap) * 4)) : y.pw) ? 1 : 0;
    }
    if (!st.punct) y.pw = -1;
    // ── aero activa: ~0,3 s abrir, más rápido cerrar ──
    const tA = st.straight ? 1 : 0; const kf = dt / (tA ? 0.32 : 0.2); y.aF += Math.max(-kf, Math.min(kf, tA - y.aF)); y.aR += Math.max(-kf * 0.9, Math.min(kf * 0.9, tA - y.aR)); const es = (x: number): number => x * x * (3 - 2 * x); P.aeroF = es(y.aF); P.aeroR = es(y.aR);
    // ── piloto ──
    const kA = mode === 0 ? this.kAt(st.s + 6 + st.v * 0.55) : 0; const kh = 1 - Math.exp(-vis * 6); const vib = Math.min(1, st.v / 70) * 0.006;
    y.hy += (Math.max(-0.42, Math.min(0.42, Math.atan(kA * 13))) - y.hy) * kh; y.hp += (Math.max(-0.05, Math.min(0.16, -st.ax * 0.0024)) - y.hp) * kh; y.hr += (Math.max(-0.2, Math.min(0.2, st.ay * 0.0036)) - y.hr) * kh;
    P.headYaw = y.hy; P.headPitch = y.hp + (noise1(wall * 21 + i * 9) - 0.5) * vib; P.headRoll = y.hr + (noise1(wall * 17 + i * 5 + 99) - 0.5) * vib;
    // ── neumático, agua, mugre ──
    P.compound = st.compound; P.wear = st.wear; P.grain = lin(F.grain); P.blister = lin(F.blister); const wet = Math.max(frame.wetness, Math.min(1, frame.weather.rain / 2)); P.wet = mode === 2 ? 0 : wet; const age = lin(F.lap); y.dirt = mode === 2 ? 0.05 : Math.min(0.85, 0.12 + age * 0.012 + (st.surface === 2 || st.surface === 3 ? 0.2 : 0)); P.dirt = Math.max(P.dirt * 0.999, y.dirt);
    // ── daños ──
    const dw = near(F.dWing); if (dw < 0.05) y.wing = [1.4, 1.4]; else if (y.wing[0] > 1 && y.wing[1] > 1) { const sd = hash(i * 3 + Math.floor(st.lap)) > 0.5 ? 0 : 1; if (dw > 0.75) y.wing = [0, 0]; else y.wing[sd] = dw > 0.4 ? 0.3 : 0.62; } P.wingL = y.wing[0]; P.wingR = y.wing[1];
    this.lights(st, P, frame.flag, frame, wall, i);
    y.init = true;
  }
  private kAt(s: number): number { const g = this.api.geom, n = g.n, f = (((s % g.lengthM) + g.lengthM) % g.lengthM) / g.lengthM * n; const j = Math.floor(f) % n, e = f - Math.floor(f); return g.k[j]! * (1 - e) + g.k[(j + 1) % n]! * e; }

  /**
   * Luces reglamento 2026. Rojo central + derivas: 1 destello = MGU-K por debajo de 350 kW; 2 = sin entregar;
   * rápido = recargando a fondo («super clipping»); 4 Hz fijo = lluvia, limitador, SC/VSC o doble amarilla. Ámbar en espejos por debajo de 20 km/h.
   */
  private lights(st: CarState, P: CarPose, flag: Flag, f: SessionFrame, wall: number, i: number): void {
    const t = wall + hash(i) * 2; let on = 0; const wetT = st.compound === 'I' || st.compound === 'W';
    if (st.mode === 2) on = 0;
    else if (wetT || st.mode === 1 || flag === 'sc' || flag === 'vsc' || flag === 'doubleYellow' || flag === 'red') on = (t * 4) % 1 < 0.5 ? 1 : 0;
    else if (st.throttle > 0.9 && st.v > 45) { const q = t % 1.0; if (st.ers < -20) on = (t * 9) % 1 < 0.5 ? 1 : 0; else if (st.ers < 8) on = q < 0.09 || (q > 0.2 && q < 0.29) ? 1 : 0; else if (st.ers < 335) on = q < 0.09 ? 1 : 0; }
    const k = on * (f.daylight < 0.3 ? 9 : 14); P.rain.setRGB(k, k * 0.045, k * 0.03); P.endplate.setRGB(k * 0.8, k * 0.035, k * 0.025); P.mirror = st.mode !== 2 && st.v < 5.55 && (st.mode === 0) ? 7 : 0;
  }
}
export const amber = new Color(1, 0.42, 0.02);
