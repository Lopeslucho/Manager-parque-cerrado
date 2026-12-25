/** Administra la toma activa, los gestos y la seguridad de cámara (terreno y muros). */
import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { CameraSpot } from '../world/api';
import { TvDirector } from './director';
import { ChaseShot, CockpitShot, HeliShot, OnboardShot, OrbitShot, PitShot, SpotShot, StartShot, type OnboardView } from './shots';
import { generateSpots } from './spots';
import type { CamCtx, CameraMode, CamOut, Shot } from './types';
import { noise } from './util';

export class CameraRig {
  mode: CameraMode = 'tv'; readonly out: CamOut = { pos: new Vector3(0, 40, 0), quat: new Quaternion(), fov: 35, near: 0.2, focus: 30, aperture: 0, blur: 0, shake: 0, hideHelmet: -1, attached: false };
  readonly director: TvDirector; readonly spots: CameraSpot[]; readonly orbit = new OrbitShot(); private shot: Shot | null = null; target = 0; cut = true; onboardView: OnboardView = 'tcam'; pitView: 0 | 1 | 2 = 0; shakeK = 1; private q = new Quaternion(); private userTarget = 0;
  photo = { fov: 32, aperture: 0.4, focus: null as number | null };
  constructor(api: CamCtx['api']) { const own = generateSpots(api); let w: CameraSpot[] = []; try { w = api.cameraSpots ?? []; } catch { w = []; } this.spots = w.length ? [...w, ...own.filter((s) => s.kind === 'baja' && !w.some((x) => x.kind === 'baja' && x.corner === s.corner))] : own; { const v = api.sight, L = api.length; if (v) { /* cada cámara cubre sólo lo que ve: nada de tomas contra una pared */ const l: CameraSpot[] = []; for (const s of this.spots) { const q = v.clip(s.pos, s.s0, s.s1); if (!q) continue; const f = (((s.sFocus - q.s0) % L) + L) % L, len = (((q.s1 - q.s0) % L) + L) % L; l.push({ ...s, s0: q.s0, s1: q.s1, sFocus: f <= len ? s.sFocus : (q.s0 + len / 2) % L, score: s.score * (0.5 + 0.5 * q.k) }); } if (l.length > 5) this.spots = l; } } this.director = new TvDirector(this.spots); }
  setMode(m: CameraMode, target?: number): void {
    if (target !== undefined) { this.target = this.userTarget = target; } if (m === this.mode && this.shot && target === undefined) return; const prev = this.mode; this.mode = m; this.shot = null; this.cut = true; if (m === 'tv') { this.director.reset(); }
    if (m === 'free' || m === 'photo') { // arranca desde donde estaba la cámara
      const o = this.out, d = Math.max(3, Math.min(60, o.focus)); const f = new Vector3(0, 0, -1).applyQuaternion(o.quat); this.orbit.detached = true; this.orbit.dist = d; this.orbit.pivot.copy(o.pos).addScaledVector(f, d); const b = f.negate(); this.orbit.el = Math.asin(Math.max(-1, Math.min(1, b.y))); this.orbit.az = Math.atan2(b.x, b.z) - (this.orbit as unknown as { heading: number }).heading; this.orbit.fov = m === 'photo' ? this.photo.fov : 34;
    } else if (m === 'orbit') { this.orbit.detached = false; this.orbit.fov = 32; if (prev !== 'orbit') { this.orbit.dist = 8.5; this.orbit.el = 0.2; } }
  }
  private make(c: CamCtx): Shot {
    switch (this.mode) {
      case 'onboard': return new OnboardShot(this.onboardView); case 'cockpit': return new CockpitShot(); case 'chase': return new ChaseShot(); case 'helicopter': return new HeliShot(); case 'pit': return new PitShot(this.pitView); case 'start': return new StartShot();
      case 'podium': return new ChaseShot(true); case 'orbit': case 'free': case 'photo': return this.orbit; case 'trackside': { const s = TvDirector.bestSpot(this.spots, c); return s ? new SpotShot(s) : new HeliShot(); } default: return new HeliShot(); }
  }
  update(c: CamCtx, cam: PerspectiveCamera): void {
    this.cut = false; const o = this.out; o.hideHelmet = -1; o.blur = 0; o.shake = 0; o.aperture = 0;
    if (this.mode === 'tv') { const r = this.director.update(c); this.shot = r.shot; this.target = r.target; this.cut = r.cut; c.target = r.target; }
    else {
      this.target = this.userTarget; c.target = this.target; const s = c.states[this.target]; if (s && !s.visible && this.mode !== 'free' && this.mode !== 'photo' && this.mode !== 'start') { const alt = c.frame.order.find((i) => c.states[i]?.visible); if (alt !== undefined) c.target = this.target = alt; }
      const st = c.states[c.target]; if (!st?.visible && this.mode !== 'free' && this.mode !== 'photo' && this.mode !== 'start') return;
      if (this.mode === 'trackside' && this.shot && this.shot.left(c) <= 0) { const sp = TvDirector.bestSpot(this.spots, c, this.shot.label); if (sp && sp.id !== this.shot.label) this.shot = null; }
      if (!this.shot) { this.shot = this.make(c); this.shot.begin(c); this.cut = true; }
    }
    this.shot!.update(c, o); if (!Number.isFinite(o.pos.x + o.quat.x + o.fov)) { o.pos.set(0, 60, 0); o.quat.identity(); o.fov = 35; }
    if (!o.attached) { const gy = c.ground(o.pos.x, o.pos.z) + 0.25; if (Number.isFinite(gy) && o.pos.y < gy) o.pos.y = gy; }
    const k = o.shake * this.shakeK; cam.position.copy(o.pos); cam.quaternion.copy(o.quat); if (k > 0) { const x = c.wall * 23; this.q.set(noise(x) * k, noise(x + 31) * k * 0.7, noise(x + 77) * k * 0.8, 1).normalize(); cam.quaternion.multiply(this.q); }
    if (this.mode === 'photo') { o.aperture = this.photo.aperture; if (this.photo.focus !== null) o.focus = this.photo.focus; o.fov = this.photo.fov; }
    cam.fov = o.fov; cam.near = o.near; cam.far = 9000; cam.aspect = c.aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
  get label(): string { return this.shot?.label ?? ''; }
  get kind(): string { return this.shot?.kind ?? ''; }
}

/** Gestos: un dedo gira, dos acercan y desplazan, rueda acerca. Devuelve la función para soltar todo. */
export function attachGestures(el: HTMLElement, rig: CameraRig, onTap: (x: number, y: number) => void): () => void {
  const pts = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0, mx = 0, my = 0, t0 = 0; const orb = (): boolean => rig.mode === 'orbit' || rig.mode === 'free' || rig.mode === 'photo';
  const down = (e: PointerEvent): void => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = pts.size === 1 ? 0 : 99; t0 = e.timeStamp; pinch = 0; if (orb()) el.setPointerCapture?.(e.pointerId); };
  const move = (e: PointerEvent): void => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (!orb()) return;
    if (pts.size === 1) { if (e.buttons === 2 || e.shiftKey) { if (rig.orbit.detached) rig.orbit.pan(dx, dy); } else rig.orbit.rotate(dx, dy); return; }
    const [a, b] = [...pts.values()]; if (!a || !b) return; const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; if (pinch) { rig.orbit.zoom(pinch / Math.max(1, d)); if (rig.orbit.detached) rig.orbit.pan(cx - mx, cy - my); } pinch = d; mx = cx; my = cy;
  };
  const up = (e: PointerEvent): void => { const had = pts.delete(e.pointerId); if (had && pts.size === 0 && moved < 9 && e.timeStamp - t0 < 450) onTap(e.clientX, e.clientY); pinch = 0; };
  const wheel = (e: WheelEvent): void => { if (!orb()) return; e.preventDefault(); rig.orbit.zoom(Math.exp(e.deltaY * 0.0011)); }; const ctx = (e: Event): void => { if (orb()) e.preventDefault(); };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('contextmenu', ctx);
  return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); el.removeEventListener('contextmenu', ctx); };
}
