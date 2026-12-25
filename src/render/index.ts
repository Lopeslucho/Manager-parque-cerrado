/**
 * Vista 3D de la carrera. Punto de entrada único del render:
 *
 *   const view = await RaceView.create(canvas, optionsFor(cfg, teams, drivers, { event: 'Gran Premio de Italia' }), (p) => barra(p));
 *   vivo.pintores.add(view.pintor);              // (prev, next, alpha, dt, speed): dibuja en cada cuadro
 *   view.setCamera('tv');                        // o 'onboard', idx · CAMERA_MODES trae ids y nombres
 *   view.events(lista);                          // sucesos del motor: guían la transmisión y los efectos
 *   view.dispose();
 */
import { Color, Vector2, Vector3 } from 'three';
import type { SessionConfig, SessionFrame, SimEvent, TrackGeom } from '@core/types/session';
import type { Driver, Team } from '@core/types/game';
import { CarAnimator, type CarState } from './cars/animator';
import { loadCarModel } from './cars/carModel';
import { makeContactShadow, type ContactShadow } from './cars/contactShadow';
import { Fleet } from './cars/fleet';
import type { CarVisual, Quality } from './cars/types';
import { attachGestures, CameraRig } from './camera/rig';
import { CAMERA_MODES, type CamCtx, type CameraMode } from './camera/types';
import { RenderEngine, type RenderStats } from './core/engine';
import { localToUtc } from './core/sun';
import { RaceFx } from './world/fx';
import { TrackWorld } from './world/TrackWorld';
import circuits from '@core/data/json/circuits.json';
import sponsors from '@core/data/json/sponsors.json';

export { CAMERA_MODES }; export type { CameraMode, CarVisual, Quality, RenderStats };
export interface RaceViewOptions {
  geom: TrackGeom; cars: CarVisual[]; /** instante UTC (ms) del t = 0 de la sesión, para el sol */ utc: number; lat: number; lon: number; seed: number;
  /** nombre de la carrera, para los carteles */ event?: string; quality?: Quality | 'auto'; /** índices de los autos del jugador */ player?: number[]; base?: string; /** sólo capturas */ keepBuffer?: boolean; dynamic?: boolean; ratio?: number;
}
export interface CameraState { mode: CameraMode; target: number; kind: string; label: string; pos: Vector3; dir: Vector3; vel: Vector3; fov: number; cut: boolean }
export interface AudioCar { idx: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; rpm: number; gear: number; throttle: number; brake: number; ers: number; slip: number; mode: number; visible: boolean }

const PESO = { title: 0, major: 1, supplier: 2, minor: 3 } as const, NOMBRE = new Map((sponsors as { id: string; name: string }[]).map((x) => [x.id, x.name]));
/** patrocinadores vigentes de un equipo con decoración propia, del principal al menor: van pintados en el auto */
const contratos = (t: Team): string[] => [...(t.finance?.deals ?? [])].sort((a, b) => PESO[a.tier] - PESO[b.tier] || b.annualM - a.annualM).map((d) => NOMBRE.get(d.sponsorId)).filter((x): x is string => !!x).slice(0, 4);
/** Arma las opciones desde la configuración de la sesión y la partida. */
export function optionsFor(cfg: SessionConfig, teams: Record<string, Team>, drivers: Record<string, Driver>, o: Partial<RaceViewOptions> = {}): RaceViewOptions {
  const c = (circuits as unknown as { id: string; lat: number; lon: number; tz: string }[]).find((x) => x.id === cfg.geom.id) ?? { lat: 45.6, lon: 9.3, tz: 'Europe/Rome' }; const order: string[] = [], seen = new Map<string, number>();
  const cars = cfg.entries.map((e): CarVisual => { if (!order.includes(e.teamId)) order.push(e.teamId); const k = seen.get(e.teamId) ?? 0; seen.set(e.teamId, k + 1); const t = teams[e.teamId], d = drivers[e.driverId]; return { idx: e.idx, teamId: e.teamId, garage: order.indexOf(e.teamId), teamName: t?.name ?? e.teamId, colors: t?.colors ?? { primary: '#888888', secondary: '#222222', accent: '#ffffff', text: '#ffffff' }, livery: t?.livery ?? 'flecha', number: e.number, code: e.code, driverName: e.name, helmet: d?.helmet ?? ['#f1f2ef', '#22262b', '#c8332c'], puId: e.pu?.id, second: k === 1, isPlayer: e.isPlayer, sponsors: t && t.livery !== 'real' ? contratos(t) : undefined }; });
  return { geom: cfg.geom, cars, utc: localToUtc(cfg.year, cfg.month, 15, cfg.startLocalMin, c.tz), lat: c.lat, lon: c.lon, seed: cfg.seed, player: cfg.entries.filter((e) => e.isPlayer).map((e) => e.idx), ...o };
}

const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3();
export class RaceView {
  readonly engine: RenderEngine; world!: TrackWorld; fleet!: Fleet; rig!: CameraRig; private anim!: CarAnimator; private shadow!: ContactShadow; private fx!: RaceFx; private free: () => void = () => undefined; private ro: ResizeObserver | null = null;
  private lastNext = -1e9; private view = NaN; /** sucesos sin contar todavía: la cámara los ve una sola vez */ private evs: SimEvent[] = []; private pick: ((car: number | null) => void) | null = null; private pitLat: Float64Array; private pitT: Float64Array; private camPrev = new Vector3(); private camVel = new Vector3(); private wall = 0; private frame: SessionFrame | null = null; private dead = false; private amb = new Color(); private sunC = new Color(); private wind = new Vector3();
  /** avisa cuando cambia el auto enfocado o la toma */ onShot: ((s: CameraState) => void) | null = null; private shotKey = '';
  /** para sumar a `vivo.pintores` */
  readonly pintor = (prev: SessionFrame, next: SessionFrame, alpha: number, dt: number, speed: number): void => { this.owed += dt; if (this.cap > 0 && this.owed < 0.92 / this.cap) return; const d = this.owed; this.owed = 0; this.setFrame(prev, next, alpha, d, speed); };
  private owed = 0; private cap = 0; private blurK = 1;
  /** opciones de la partida: temblor de cámara y desenfoque por velocidad (0-1) y tope de cuadros por segundo (0 = sin tope) */
  setPrefs(p: { shake?: number; blur?: number; fpsCap?: number }): void { if (p.shake !== undefined) this.rig.shakeK = p.shake; if (p.blur !== undefined) this.blurK = p.blur; if (p.fpsCap !== undefined) this.cap = p.fpsCap; }

  private constructor(readonly canvas: HTMLCanvasElement, readonly o: RaceViewOptions) { this.engine = new RenderEngine(canvas, { quality: o.quality ?? 'auto', keepBuffer: o.keepBuffer, dynamic: o.dynamic }); if (o.ratio) this.engine.ratio = o.ratio; this.pitLat = new Float64Array(o.cars.length); this.pitT = new Float64Array(o.cars.length).fill(-1e9); }
  static async create(canvas: HTMLCanvasElement, o: RaceViewOptions, onStep?: (f: number) => void): Promise<RaceView> {
    const w = new RaceView(canvas, o); try { await w.load(onStep); } catch (e) { w.dispose(); throw e; } return w;
  }
  private async load(onStep?: (f: number) => void): Promise<void> {
    const { engine: e, o } = this; const teams = new Map<number, CarVisual>(); o.cars.forEach((c) => { const g = c.garage ?? teams.size; if (!teams.has(g)) teams.set(g, c); }); const cols = [...teams.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c.colors);
    const [model, world] = await Promise.all([loadCarModel(o.base), TrackWorld.create(o.geom, e, { utc: o.utc, lat: o.lat, lon: o.lon, seed: o.seed, teams: cols, event: o.event, base: o.base }, (f) => onStep?.(f * 0.85))]); this.world = world; if (this.dead) { world.dispose(); return; }
    this.fleet = new Fleet(model, o.cars, { quality: e.quality, renderer: e.renderer, base: o.base }); this.anim = new CarAnimator(world.api, model, o.cars, this.fleet.poses); this.shadow = makeContactShadow(o.cars.length); this.fx = new RaceFx(e.quality, o.cars.length, world.shared.tNoise!.value as never); e.scene.add(this.fleet.group, this.shadow.mesh, this.fx.group);
    this.rig = new CameraRig(world.api); this.rig.target = o.player?.[0] ?? 0; this.free = attachGestures(this.canvas, this.rig, (x, y) => { const h = this.pickAt(x, y); this.pick?.(h < 0 ? null : h); }); const r = (): void => { const b = this.canvas.getBoundingClientRect(); if (b.width > 4 && b.height > 4) e.resize(b.width, b.height); }; r(); this.ro = new ResizeObserver(r); this.ro.observe(this.canvas); await this.fleet.ready; onStep?.(1);
  }
  get api(): TrackWorld['api'] { return this.world.api; }
  get states(): CarState[] { return this.anim.states; }
  get stats(): RenderStats { return this.engine.stats; }
  setCamera(mode: CameraMode, target?: number): void { this.rig.setMode(mode, target); }
  /** 'tcam' y demás vistas de a bordo; ver OnboardView */
  setOnboard(view: CameraRig['onboardView']): void { this.rig.onboardView = view; if (this.rig.mode === 'onboard') { this.rig.setMode('chase'); this.rig.setMode('onboard'); } }
  setQuality(q: Quality | 'auto'): void { this.engine.setQuality(q); }
  onPick(cb: ((car: number | null) => void) | null): void { this.pick = cb; }
  resize(w: number, h: number): void { this.engine.resize(w, h); }
  /** sucesos nuevos del motor */
  events(list: SimEvent[]): void {
    for (const e of list) { this.evs.push(e); if (e.car === undefined || !this.anim) continue; const st = this.anim.states[e.car]; if (e.type === 'lockup') this.anim.lockup(e.car, Number(e.data?.wheel ?? 0)); else if (e.type === 'crash' || e.type === 'contact') { if (st?.visible) { this.fx.crash(st); } } }
  }
  private pickAt(x: number, y: number): number { const b = this.canvas.getBoundingClientRect(); v1.set(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1, 0.5).unproject(this.engine.camera).sub(this.engine.camera.position).normalize(); return this.fleet.pick(this.engine.camera.position, v1); }

  /** El motor no maneja el desplazamiento dentro de boxes: acá el auto cruza del carril rápido a su cajón y vuelve. */
  private push(f: SessionFrame): void {
    const P = this.o.geom.pit, L = this.world.api.pitLane, keep: number[] = []; const H = this.anim.history, last = H.last?.t ?? -1e9; if (f.t <= last + 1e-4 && f.t >= last - 0.35) return;
    for (const c of f.cars) { const i = c.idx; keep.push(c.d); if (c.pitS < 0) { this.pitT[i] = -1e9; continue; } const box = P.boxS[this.anim.garageOf(i) % P.boxS.length]!, rem = box - c.pitS; let w = 0; if (c.status === 'pitBox' || (Math.abs(rem) < 1.2 && c.v < 1)) w = 1; else if (rem > 0 && rem < 19 && c.v <= Math.sqrt(2 * 8.5 * rem) + 3) w = 1 - rem / 19; else if (rem <= 0 && rem > -15 && this.pitLat[i]! > 0.02) w = 1 + rem / 15; w = w * w * (3 - 2 * w); const dt = f.t - this.pitT[i]!; if (dt > 0 && dt < 1.5) { const m = Math.max(0.02, c.v * dt * 0.09); w = Math.max(this.pitLat[i]! - m, Math.min(this.pitLat[i]! + m, w)); } this.pitLat[i] = w; this.pitT[i] = f.t; c.d = L.fast + (L.stop - L.fast) * w; }
    H.push(f); f.cars.forEach((c, k) => { c.d = keep[k]!; });
  }
  /** Un cuadro: mueve todo y dibuja. dt en segundos reales; speed = segundos simulados por segundo real */
  setFrame(prev: SessionFrame, next: SessionFrame, alpha: number, dt = 0.016, speed = 1): void {
    if (this.dead || !this.fleet) return; const e = this.engine, cam = e.camera; dt = Math.min(0.25, Math.max(0, dt)); this.wall += dt; if (next.t !== this.lastNext) { this.push(prev); this.push(next); this.lastNext = next.t; } this.frame = next;
    const step = Math.max(0, next.t - prev.t); let t = prev.t + step * alpha - Math.min(0.1, step); const jump = !(Math.abs(t - this.view) < Math.max(1.5, dt * Math.abs(speed) * 4 + 1)); if (jump) this.rig.director.reset(); const sdt = jump ? 0 : Math.max(0, t - this.view); if (!jump && t < this.view && this.view - t < 0.12) t = this.view; this.view = t;
    this.anim.update(t, sdt, next, this.wall); const st = this.anim.states; const rate = dt > 1e-4 ? sdt / dt : speed;
    const ctx: CamCtx = { api: this.world.api, fleet: this.fleet, model: this.fleet.model, states: st, frame: next, flag: next.flag, target: this.rig.target, time: t, dt, simDt: sdt, rate, aspect: e.aspect, wall: this.wall, events: this.evs, player: this.o.player ?? [], ground: this.world.api.heightAt, garage: (i) => this.anim.garageOf(i) };
    if (st[this.rig.target]?.visible) this.fleet['solve'](this.rig.target); this.rig.update(ctx, cam); /* sin resolver antes, la cámara a bordo iría un cuadro atrás del auto */ { const ro = this.rig.out; cam.far = 14000; if (!ro.attached) cam.near = Math.max(ro.near, Math.min(1.6, ro.focus * 0.025)); cam.updateProjectionMatrix(); } if (this.evs.length) this.evs = [];const cut = this.rig.cut || jump; if (dt > 1e-4) { v1.subVectors(cam.position, this.camPrev).divideScalar(dt); if (cut || v1.length() > 250) this.camVel.set(0, 0, 0); else this.camVel.lerp(v1, 0.5); } this.camPrev.copy(cam.position);
    this.fleet.update(cam, e.pixelHeight, this.rig.target); this.fleet.poses.forEach((p, i) => this.shadow.set(i, p.pos, p.quat, p.visible ? 0.9 : 0)); this.shadow.commit(this.fleet.group.position);
    const o = this.rig.out; cam.getWorldDirection(v1); const fd = Math.max(6, Math.min(this.rig.out.attached ? 22 : 900, o.focus)); v2.copy(cam.position).addScaledVector(v1, fd); const vis = Math.max(5, Math.tan((cam.fov * Math.PI) / 360) * fd); this.world.update({ frame: next, focus: v2, vis, dt, garageOf: (i) => this.anim.garageOf(i) });
    const wx = next.weather; this.wind.set(-Math.sin(wx.windDir) * wx.wind, 0, Math.cos(wx.windDir) * wx.wind).multiplyScalar(0.55); const L = this.world.sun; this.sunC.copy(L.color).multiplyScalar((L.intensity / Math.PI) * 0.6); this.world.ambient(this.amb);
    this.fx.update({ states: st, dt: sdt, rate, wetness: next.wetness, rain: wx.rain, cam, camVel: this.camVel, wind: this.wind, ambient: this.amb, sun: this.sunC, sunDir: L.position, real: dt, fog: (e.scene.fog as unknown as { density: number } | null)?.density ?? 0 });
    e.setLook(this.world.exposure, 5, o.blur * 0.62 * this.blurK, undefined, this.world.tint); e.setFocus(o.focus, o.aperture); this.world.beforeRender(cam, v2, [this.fx.group]); e.render(dt);
    if (this.onShot) { const k = `${this.rig.mode}|${this.rig.target}|${this.rig.label}`; if (k !== this.shotKey) { this.shotKey = k; this.onShot(this.cameraState()); } }
  }
  /** Redibuja el último cuadro (pausa, cambio de tamaño). */
  redraw(dt = 0.016): void { if (this.frame) this.setFrame(this.frame, this.frame, 1, dt, 0); }
  cameraState(): CameraState { const c = this.engine.camera; return { mode: this.rig.mode, target: this.rig.target, kind: this.rig.kind, label: this.rig.label, pos: c.position.clone(), dir: c.getWorldDirection(new Vector3()), vel: this.camVel.clone(), fov: c.fov, cut: this.rig.cut }; }
  /** Posición en pantalla (px CSS) de la etiqueta de un auto. */
  overlay(idx: number, out: { x: number; y: number; dist: number; visible: boolean } = { x: 0, y: 0, dist: 0, visible: false }): typeof out {
    const s = this.anim?.states[idx], c = this.engine.camera; if (!s?.visible) { out.visible = false; return out; } v3.copy(s.pos); v3.y += 1.35; out.dist = v3.distanceTo(c.position); v3.project(c); const r = this.canvas; out.x = (v3.x * 0.5 + 0.5) * r.clientWidth; out.y = (0.5 - v3.y * 0.5) * r.clientHeight; out.visible = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; return out;
  }
  audioCars(): AudioCar[] { return this.anim.states.map((s) => ({ idx: s.idx, x: s.pos.x, y: s.pos.y, z: s.pos.z, vx: s.vel.x, vy: s.vel.y, vz: s.vel.z, rpm: s.rpm, gear: s.gear, throttle: s.throttle, brake: s.brake, ers: s.ers, slip: Math.max(s.slip, ...s.lock), mode: s.mode, visible: s.visible })); }
  snapshot(type = 'image/jpeg', q = 0.92): string { this.redraw(0); return this.canvas.toDataURL(type, q); }
  dispose(): void { this.dead = true; this.free(); this.ro?.disconnect(); this.fx?.dispose(); this.shadow?.dispose(); if (this.fleet) { this.fleet.group.removeFromParent(); this.fleet.dispose(); } this.world?.dispose(); this.engine.dispose(); }
}
export { Vector2 };
