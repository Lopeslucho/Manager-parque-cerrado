/** Tomas. Cada una es un «camarógrafo» con su inercia, su zoom y su temblor. */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { N } from '../cars/carModel';
import type { CameraSpot } from '../world/api';
import { makePathPoint } from '../world/path';
import { covers } from './spots';
import type { CamCtx, CamOut, Shot } from './types';
import { alive, clamp, ease, fbm, Follow, fovFor, groupAround, lookQuat, noise, wrapD } from './util';

const V = (): Vector3 => new Vector3();
const t1 = V(), t2 = V(), t3 = V(), m1 = new Matrix4(), q1 = new Quaternion(), pp = makePathPoint();

/** Cámara de costado de pista: paneo con latigazo, zoom que acompaña la llegada y NO persigue al auto que se va. */
export class SpotShot implements Shot {
  readonly kind: string; readonly label: string; private aim = new Follow(9); private fov = 20; private wide = 1; private seed = Math.random() * 100; private passed = 0; private lead = 0;
  constructor(readonly spot: CameraSpot, private tight = 0.42) { this.kind = spot.kind === 'baja' ? 'baja' : 'costado'; this.label = spot.id; }
  begin(c: CamCtx): void {
    const s = c.states[c.target]!; const low = this.spot.kind === 'baja'; this.lead = 0; this.passed = 0; this.wide = 0.92 + Math.random() * 0.25;
    // en la cámara baja el operador espera y «pega el latigazo»
    this.aim.w = low ? 13 : 8.5; const start = t1.copy(s.pos).addScaledVector(s.vel, low ? 0.32 : 0.06); start.y += 0.5; this.aim.reset(start, s.vel); this.fov = this.want(c, s.pos.distanceTo(this.spot.pos)); if (low) this.fov *= 1.35;
  }
  private want(c: CamCtx, dist: number): number { const g = groupAround(c, c.target, 24); const n = g.ids.length; const span = n > 1 ? Math.min(30, 5.6 + (g.size - 5.6) * 0.75) : 5.6; const frac = n > 1 ? 0.66 : this.tight; return clamp(fovFor(span, frac * this.wide, dist, c.aspect), 3.2, 52); }
  update(c: CamCtx, o: CamOut): void {
    const s = c.states[c.target]!; const g = groupAround(c, c.target, 24); t2.copy(s.pos).lerp(g.center, g.ids.length > 1 ? 0.45 : 0); t2.y += 0.42; const rel = t3.copy(s.pos).sub(this.spot.pos); const dist = rel.length(); const away = rel.dot(s.vel) > 0;
    this.lead += ((away ? 0.02 : 0.055) - this.lead) * ease(2, c.dt); t2.addScaledVector(s.vel, this.lead); const vel = t1.copy(s.vel).multiplyScalar(c.rate); this.aim.update(t2, vel, c.dt, 0.985);
    const w = this.want(c, dist); if (away) this.passed += c.dt; const tgt = away ? Math.max(this.fov * 0.995, Math.min(w, this.fov * 1.4)) : w; // no hace zoom detrás del auto
    this.fov += (tgt - this.fov) * ease(away ? 0.8 : 2.6, c.dt);
    o.pos.copy(this.spot.pos); lookQuat(o.pos, this.aim.p, o.quat); o.fov = this.fov; o.near = 0.3; o.focus = dist; o.aperture = clamp((14 - this.fov) / 14, 0, 1) * 0.8; o.attached = false;
    const hand = 0.00035 + this.fov * 0.00002; const x = c.wall; q1.set(fbm(x * 1.7 + this.seed) * hand, fbm(x * 1.3 + this.seed + 40) * hand, 0, 1).normalize(); o.quat.multiply(q1);
    const near = clamp(1 - dist / 14, 0, 1) * clamp(s.v / 60, 0, 1); o.shake = near * 0.006; o.blur = 0;
  }
  left(c: CamCtx): number {
    const s = c.states[c.target]; if (!alive(s) || s.mode !== 0 || !covers(this.spot, s.s)) return 0; const L = c.api.length; const rem = ((this.spot.s1 - s.s) % L + L) % L; return s.v < 3 ? 12 : rem / (s.v * Math.max(1, c.rate));
  }
}

/** A bordo: rígida al chasis, como la T-cam. Variantes: adelante, atrás, trompa, cara. */
export type OnboardView = 'tcam' | 'rear' | 'nose' | 'face' | 'wheel';
export class OnboardShot implements Shot {
  readonly kind = 'abordo'; readonly label: string; private lag = new Quaternion(); private first = true; private speed = 0;
  constructor(public view: OnboardView = 'tcam') { this.label = `abordo-${view}`; }
  begin(): void { this.first = true; }
  update(c: CamCtx, o: CamOut): void {
    const s = c.states[c.target]!, i = s.idx, P = c.model.points; c.fleet.nodeWorld(i, N.body, m1); const v = this.view;
    const p = v === 'tcam' ? t1.copy(P.tcam).add(t2.set(0, 0.03, 0.1)) : v === 'rear' ? t1.copy(P.tcam).add(t2.set(0, 0.05, -0.16)) : v === 'nose' ? t1.set(0, 0.5, 2.05) : v === 'face' ? t1.set(0, 0.79, 0.98) : t1.set(0.42, 0.72, -0.35);
    const look = v === 'tcam' ? t2.set(0, 0.52, 3.6) : v === 'rear' ? t2.set(0, 0.62, -6) : v === 'nose' ? t2.set(0, 0.36, 8) : v === 'face' ? t2.set(0, 0.74, 0) : t2.set(0.86, 0.34, 2.6);
    p.applyMatrix4(m1); look.applyMatrix4(m1); t3.set(0, 1, 0).transformDirection(m1); o.pos.copy(p); lookQuat(p, look, o.quat, t3);
    if (this.first) { this.lag.copy(o.quat); this.first = false; } this.lag.slerp(o.quat, ease(38, c.dt)); o.quat.copy(this.lag);
    this.speed += (s.v - this.speed) * ease(3, c.dt); const k = clamp(this.speed / 90, 0, 1); o.fov = (v === 'face' ? 44 : v === 'tcam' ? 50 : 52) + k * 5; o.near = 0.06; o.focus = 14; o.aperture = 0; o.blur = k * k * 0.75; const kerb = Math.max(...s.wheelY.map(Math.abs)); o.shake = 0.0011 * k + kerb * 0.035 * k + (s.surface >= 2 && s.surface <= 3 ? 0.012 * Math.min(1, s.v / 20) : 0) + s.scrape * 0.0012; o.attached = true;
  }
  left(c: CamCtx): number { return alive(c.states[c.target]) ? Infinity : 0; }
}

/** Ojos del piloto: sigue parte del movimiento de cabeza y mira a la curva. */
export class CockpitShot implements Shot {
  readonly kind = 'cabina'; readonly label = 'cabina'; private lag = new Quaternion(); private first = true;
  begin(): void { this.first = true; }
  update(c: CamCtx, o: CamOut): void {
    const s = c.states[c.target]!, i = s.idx; c.fleet.nodeWorld(i, N.helmet, m1); o.pos.copy(c.model.points.eyes).add(t1.set(0, 0.025, 0.02)).applyMatrix4(m1); t2.copy(c.model.points.eyes).add(t1.set(0, -0.35, 8)).applyMatrix4(m1); t3.set(0, 1, 0).transformDirection(m1); lookQuat(o.pos, t2, o.quat, t3);
    if (this.first) { this.lag.copy(o.quat); this.first = false; } this.lag.slerp(o.quat, ease(16, c.dt)); o.quat.copy(this.lag); const k = clamp(s.v / 90, 0, 1);
    o.fov = 58 + k * 4; o.near = 0.045; o.focus = 20; o.aperture = 0; o.blur = k * k * 0.7; o.shake = 0.0008 * k + Math.max(...s.wheelY.map(Math.abs)) * 0.03 * k; o.hideHelmet = i; o.attached = true;
  }
  left(c: CamCtx): number { return alive(c.states[c.target]) ? Infinity : 0; }
}

/** Persecución sobre las coordenadas de la pista: nunca cruza un muro. */
export class ChaseShot implements Shot {
  readonly kind = 'persecucion'; readonly label = 'persecucion'; private d = 0; private ps = 0; private look = new Follow(11); private up = V().set(0, 1, 0); private first = true; dist = 7.2; private back = 7.2;
  constructor(private ahead = false) {}
  begin(): void { this.first = true; }
  update(c: CamCtx, o: CamOut): void {
    const s = c.states[c.target]!, sg = this.ahead ? 1 : -1; const pit = s.mode === 1 && s.ps >= 0; const want = this.dist + clamp(s.ax, -45, 20) * (this.ahead ? 0 : 0.035) + clamp(s.v / 90, 0, 1) * 0.9;
    if (this.first) { this.d = s.d; this.back = want; } const kd = ease(5.5, c.dt * Math.max(1, c.rate * 0.6)); this.d += (s.d - this.d) * kd; this.back += (want - this.back) * ease(3.2, c.dt); this.ps = s.ps;
    if (s.mode === 2) { t1.set(0, 0, 1).applyQuaternion(s.quat); o.pos.copy(s.pos).addScaledVector(t1, 6.5); o.pos.y += 1.9; t2.copy(s.pos); t2.y += 0.5; }
    else {
      const sc = s.s + sg * this.back; let lat = this.d; if (pit) c.api.pitPoint(this.ps + sg * this.back, lat, pp); else { const lim = c.api.barrier(sc, lat >= 0 ? 'L' : 'R') - 0.8; lat = clamp(lat, -lim, lim); c.api.trackPoint(sc, lat, pp); }
      this.up.lerp(pp.up, ease(4, c.dt)).normalize(); o.pos.copy(pp.pos).addScaledVector(this.up, this.ahead ? 1.15 : 2.05); t2.copy(s.pos).addScaledVector(s.vel, 0).addScaledVector(s.tan, this.ahead ? 0 : 4.2); t2.y += this.ahead ? 0.5 : 0.62; }
    if (this.first) { this.look.reset(t2, t1.copy(s.vel).multiplyScalar(c.rate)); this.first = false; } this.look.update(t2, t1.copy(s.vel).multiplyScalar(c.rate), c.dt, 1);
    o.pos.y = Math.max(o.pos.y, c.ground(o.pos.x, o.pos.z) + 0.5); lookQuat(o.pos, this.look.p, o.quat); const k = clamp(s.v / 90, 0, 1); o.fov = 38 + k * 9; o.near = 0.2; o.focus = this.back; o.aperture = 0.1; o.blur = k * k * 0.45; o.shake = 0.0007 * k; o.attached = false;
  }
  left(c: CamCtx): number { return alive(c.states[c.target]) ? Infinity : 0; }
}

/** Helicóptero: montura giroestabilizada, deriva lenta alrededor del grupo. */
export class HeliShot implements Shot {
  readonly kind = 'helicoptero'; readonly label = 'helicoptero'; private pos = new Follow(0.9); private aim = new Follow(2.6); private az = 0; private h = 60; private first = true; private fov = 24; private r = 70; private dir = 1;
  constructor(private high = 1) {}
  begin(): void { this.first = true; }
  update(c: CamCtx, o: CamOut): void {
    const s = c.states[c.target]!; const g = groupAround(c, c.target, 60 + (c.rate > 3 ? 60 : 0)); t1.copy(g.center); const spd = t2.copy(s.vel).multiplyScalar(c.rate);
    if (this.first) { this.dir = Math.random() < 0.5 ? 1 : -1; this.az = Math.atan2(s.tan.x, s.tan.z) + Math.PI + this.dir * (0.5 + Math.random() * 0.5); this.h = (46 + Math.random() * 22) * this.high * (c.rate > 3 ? 1.7 : 1); this.r = this.h * 1.15; }
    this.az += this.dir * 0.035 * c.dt; t3.set(Math.sin(this.az) * this.r, this.h, Math.cos(this.az) * this.r).add(t1).addScaledVector(s.tan, s.v * 0.5); if (this.first) { this.pos.reset(t3, spd); this.aim.reset(t1, spd); }
    this.pos.update(t3, spd, c.dt, 1); this.aim.update(t1, spd, c.dt, 1); const dist = this.pos.p.distanceTo(this.aim.p); const f = clamp(fovFor(Math.max(30, g.size * 1.25), 0.72, dist, c.aspect), 9, 44); this.fov = this.first ? f : this.fov + (f - this.fov) * ease(0.7, c.dt); this.first = false;
    o.pos.copy(this.pos.p); o.pos.y = Math.max(o.pos.y, c.ground(o.pos.x, o.pos.z) + 22); lookQuat(o.pos, this.aim.p, o.quat); const x = c.wall; q1.set(fbm(x * 0.5) * 0.0012, fbm(x * 0.43 + 9) * 0.0012, fbm(x * 0.3 + 30) * 0.004, 1).normalize(); o.quat.multiply(q1); o.fov = this.fov; o.near = 1; o.focus = dist; o.aperture = 0; o.blur = 0; o.shake = 0; o.attached = false;
  }
  left(c: CamCtx): number { return alive(c.states[c.target]) ? Infinity : 0; }
}

/** Boxes: frente alto desde el muro, cenital o a ras del piso. */
export class PitShot implements Shot {
  readonly kind = 'boxes'; readonly label: string; private p = V(); private a = new Follow(3); private fov = 30; private box = -1; private first = true;
  constructor(private view: 0 | 1 | 2 = 0) { this.label = `boxes-${view}`; }
  begin(): void { this.first = true; }
  update(c: CamCtx, o: CamOut): void {
    const s = c.states[c.target]!; const box = c.api.pitBox(this.boxOf(c, s.idx)); const side = c.api.pitLane.side; const st = box.stop; if (this.first) { this.box = box.team; const v = this.view; const f = v === 0 ? 9.5 : v === 1 ? 0.4 : 6.2, l = v === 0 ? -5.6 : v === 1 ? -0.2 : -3.4, h = v === 0 ? 3.1 : v === 1 ? 8.6 : 0.75; this.p.copy(st.pos).addScaledVector(st.tan, f).addScaledVector(st.left, l * side); this.p.y += h; }
    const near = s.pos.distanceTo(st.pos); t1.copy(near < 26 ? s.pos : st.pos); if (near >= 26) t1.addScaledVector(st.tan, -5); t1.y += 0.45; if (this.first) this.a.reset(t1); this.a.update(t1, near < 26 ? t2.copy(s.vel).multiplyScalar(c.rate) : null, c.dt, 0.9); const d = this.p.distanceTo(this.a.p); const f = this.view === 1 ? 46 : clamp(fovFor(7.6, 0.72, d, c.aspect), 12, 50); this.fov = this.first ? f : this.fov + (f - this.fov) * ease(2, c.dt); this.first = false;
    o.pos.copy(this.p); if (this.view === 1) { t3.copy(st.tan); lookQuat(o.pos, this.a.p, o.quat, t3); } else lookQuat(o.pos, this.a.p, o.quat); q1.set(fbm(c.wall * 1.1) * 0.0012, fbm(c.wall * 0.9 + 7) * 0.0012, 0, 1).normalize(); o.quat.multiply(q1); o.fov = this.fov; o.near = 0.15; o.focus = d; o.aperture = 0.35; o.blur = 0; o.shake = 0; o.attached = false;
  }
  private boxOf(c: CamCtx, i: number): number { return c.garage?.(i) ?? i >> 1; }
  left(c: CamCtx): number { const s = c.states[c.target]; if (!alive(s) || s.mode !== 1) return s?.mode === 2 ? 4 : 0; const b = c.api.pitBox(this.boxOf(c, s.idx)); return s.ps > b.pitS + 28 ? 0 : 8; }
}

/** Alrededor del auto y libre, con gestos. */
export class OrbitShot implements Shot {
  readonly kind = 'orbita'; readonly label = 'orbita'; az = 0.7; el = 0.22; dist = 8.5; fov = 32; pivot = V(); detached = false; private saz = 0.7; private sel = 0.22; private sd = 8.5; private first = true; roll = 0; private heading = 0; private sp = new Follow(10);
  begin(c: CamCtx): void { this.first = true; const s = c.states[c.target]; if (s && !this.detached) this.pivot.copy(s.pos); }
  update(c: CamCtx, o: CamOut): void {
    const s = c.states[c.target]; const vel = t2.set(0, 0, 0); if (!this.detached && alive(s)) { this.pivot.copy(s.pos); this.pivot.y += 0.45; vel.copy(s.vel).multiplyScalar(c.rate); const h = Math.atan2(s.tan.x, s.tan.z); let dh = h - this.heading; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI; this.heading += this.first ? dh : dh * ease(2.4, c.dt * Math.max(1, c.rate * 0.7)); }
    if (this.first) { this.saz = this.az; this.sel = this.el; this.sd = this.dist; this.sp.reset(this.pivot, vel); this.first = false; } const k = ease(11, c.dt); this.saz += (this.az - this.saz) * k; this.sel += (this.el - this.sel) * k; this.sd += (this.dist - this.sd) * k; this.sp.update(this.pivot, vel, c.dt, 1);
    const a = this.saz + this.heading; t1.set(Math.sin(a) * Math.cos(this.sel), Math.sin(this.sel), Math.cos(a) * Math.cos(this.sel)); o.pos.copy(this.sp.p).addScaledVector(t1, this.sd); const gy = c.ground(o.pos.x, o.pos.z) + 0.22; if (o.pos.y < gy) o.pos.y = gy; lookQuat(o.pos, this.sp.p, o.quat); if (this.roll) o.quat.multiply(q1.set(0, 0, Math.sin(this.roll / 2), Math.cos(this.roll / 2))); o.fov = this.fov; o.near = 0.08; o.focus = this.sd; o.aperture = 0; o.blur = 0; o.shake = 0; o.attached = false;
  }
  left(): number { return Infinity; }
  rotate(dx: number, dy: number): void { this.az -= dx * 0.0055; this.el = clamp(this.el + dy * 0.0045, -0.12, 1.5); }
  zoom(f: number): void { this.dist = clamp(this.dist * f, 1.2, this.detached ? 900 : 140); }
  /** desplazamiento en el plano de la vista */
  pan(dx: number, dy: number): void { const k = this.dist * 0.0016, a = this.saz + this.heading; this.pivot.x += (-Math.cos(a) * dx + Math.sin(a) * -dy) * k; this.pivot.z += (Math.sin(a) * dx + Math.cos(a) * -dy) * k; }
}

/** Largada: grúa delante de la primera fila mirando a toda la grilla, después acompaña la estampida. */
export class StartShot implements Shot {
  readonly kind = 'largada'; readonly label = 'largada'; private t = 0; /** ya apunta a la grilla: el primer cuadro después de cargar puede durar mucho */ private puesta = false; private p = V(); private a = V(); private fov = 12;
  begin(c: CamCtx): void { this.t = 0; this.puesta = false; const g = c.api.geom.grid; const s = g.slot0 + 74, side = c.api.pitLane.side > 0 ? -1 : 1; const w = c.api.halfWidth(s, side > 0 ? 'L' : 'R'); c.api.trackPoint(s, side * (w * 0.35), pp); this.p.copy(pp.pos); this.p.y += 7.2; }
  update(c: CamCtx, o: CamOut): void {
    this.t += c.dt; const g = c.api.geom.grid; const run = c.frame.phase === 'running'; const L = c.states.filter((s) => s.visible && s.mode === 0); let lead = -Infinity; const ref = g.slot0; for (const s of L) lead = Math.max(lead, wrapD(s.s - ref, c.api.length)); if (!Number.isFinite(lead)) lead = 0;
    const back = run ? Math.min(lead - 26, 60) : -46 + Math.sin(this.t * 0.12) * 4; c.api.trackPoint(ref + back, 0, pp); t1.copy(pp.pos); t1.y += 0.6; if (!this.puesta) { this.puesta = true; this.a.copy(t1); } this.a.lerp(t1, ease(2.2, c.dt)); o.pos.copy(this.p); o.pos.y += Math.min(1.8, this.t * 0.05); lookQuat(o.pos, this.a, o.quat); const f = run ? clamp(16 + (lead + 10) * 0.35, 15, 56) : 13.5 - Math.min(2.4, this.t * 0.12); this.fov += (f - this.fov) * ease(1.6, c.dt); o.fov = this.fov; o.near = 0.4; o.focus = o.pos.distanceTo(this.a); o.aperture = 0.25; o.blur = 0; o.shake = run ? 0.0016 * clamp(lead / 60, 0, 1) : 0; o.attached = false;
  }
  left(c: CamCtx): number { if (c.frame.phase !== 'running') return Infinity; const L = c.states.filter((s) => s.visible && s.mode === 0); let lead = -1e9; for (const s of L) lead = Math.max(lead, wrapD(s.s - c.api.geom.grid.slot0, c.api.length)); return lead > 78 ? 0 : 5; }
}
export { noise };
