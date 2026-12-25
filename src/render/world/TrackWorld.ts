/**
 * Mundo de un circuito: suelo, pista, barreras, boxes, tribunas, terreno, cielo, sol, clima y luces de noche.
 *   const w = await TrackWorld.create(geom, engine, { utc, lat, lon, seed });
 *   w.update({ frame, focus, vis, dt });   // una vez por cuadro, con la cámara ya en su lugar
 */
import { Color, FogExp2, Group, Mesh, Vector3, Vector4, type Material, type Object3D, type PerspectiveCamera, type Texture } from 'three';
import type { SunLight } from 'three/addons/lights/SunLight.js';
import type { SessionFrame, TrackGeom } from '@core/types/session';
import type { RenderEngine } from '../core/engine';
import { SkySystem, SUN_E, smooth01 } from '../core/sky';
import { makeSun, sunDirection, type FocusShadow } from '../core/sun';
import { createTrackApi, type TrackApi } from './api';
import { adsTexture, archMaterial } from './arch';
import { buildBarriers } from './barriers';
import { farMaterial, groundMaterial, kerbMaterial, makeShared, trackMaterial, type Shared } from './materials';
import { buildPit, pitMaterial, type PitTeam } from './pit';
import { buildProps, type Props } from './props';
import { buildPaddock } from './paddock';
import { People } from './people';
import { SafetyCar } from './safetycar';
import { Grass } from './grass';
import { makePathPoint } from './path';
import { buildStands, crowdMaterial, crowdTexture, fallbackStands, realStands, standTest } from './stands';
import { loadScene, landAt, type SceneData } from '../geo/sceneFormat';
import { buildBoats, buildBridges, buildCity, buildParked } from './city';
import { buildForest, loadTrees, type TreeAtlas } from './forest';
import { buildWater } from './water';
import { buildLandmarks } from './landmarks';
import { WetMirror } from './mirror';
import { cityLights, floodMask, lightPoints } from './night';
import { styleOf, type TrackStyle } from './style';
import { Terrain } from './terrain';
import { loadGround, type GroundTextures } from './textures';
import { buildTrackMeshes } from './trackMesh';

export interface WorldOptions { /** instante UTC del t = 0 de la sesión, ms */ utc: number; lat: number; lon: number; seed: number; teams?: PitTeam[]; event?: string; base?: string }
export interface WorldTick { frame: SessionFrame | null; /** punto que mira la cámara y media altura visible ahí, m */ focus: Vector3; vis: number; dt: number; /** garaje de cada auto, para que salgan sus mecánicos */ garageOf?: (car: number) => number }
const yieldUi = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

export class TrackWorld {
  readonly group = new Group(); readonly api: TrackApi; readonly style: TrackStyle; readonly sun: SunLight; readonly shadow: FocusShadow; readonly sky: SkySystem; readonly shared: Shared;
  /** exposición recomendada y 0-1 de noche */ exposure = 1; night = 0; /** balance de blancos de la transmisión */ readonly tint = new Color(1, 1, 1); terrain: Terrain | null = null; trees = 0; private sunD = { value: new Vector3(0, 1, 0) }; private sunC = { value: new Color() }; private props!: Props; private people: People | null = null; private safety!: SafetyCar; private grass: Grass | null = null; private emis = { value: 0 }; private cheer = { value: 0 }; private mats: Material[] = []; private texs: Texture[] = []; private fog = new FogExp2(0xffffff, 0.00012); private dir = new Vector3(); private look = new Vector3(); private skyT = 0; private exp = -1; private flash = 0; private floodCol = new Color(); private lights: Object3D | null = null; private seen = false; private cover = 0; private hazeU = { value: 0 }; private flat: Object3D[] = []; private mirror: WetMirror | null = null; private pp = makePathPoint();
  private constructor(readonly geom: TrackGeom, private e: RenderEngine, private o: WorldOptions, private tx: GroundTextures, readonly scene: SceneData | null, private atlas: TreeAtlas | null) {
    this.style = styleOf(geom.id, geom.street); let tr: Terrain | null = null; this.api = createTrackApi(geom, { terrain: (x, z) => (tr ??= this.terrain)?.height(x, z) ?? 0 }); const q = e.spec, s = makeSun(q.shadow, q.shadowRadius); this.sun = s.light; this.shadow = s.shadow; this.sky = new SkySystem(e.renderer, q.sky, q.skyPasses, q.skySteps); this.shared = makeShared(tx); this.sky.onEnv = (t) => { e.scene.environment = t; };
    this.group.name = `mundo-${geom.id}`; this.group.add(this.sun, this.sky.dome); e.scene.fog = this.fog;
  }
  static async create(geom: TrackGeom, e: RenderEngine, o: WorldOptions, onStep?: (f: number) => void): Promise<TrackWorld> {
    const base = o.base ?? import.meta.env.BASE_URL; onStep?.(0.05); const an = Math.min(e.spec.aniso, e.renderer.capabilities.getMaxAnisotropy()); const [tx, sc, atlas] = await Promise.all([loadGround(base, e.quality === 'baja' ? 512 : 1024, an), loadScene(geom.id, base, an), loadTrees(base, { baja: 128, media: 192, alta: 256, ultra: 320 }[e.quality], Math.min(4, an))]); if (document.fonts) await Promise.all([document.fonts.load('800 40px "Archivo Variable"'), document.fonts.load('italic 800 40px "Archivo Variable"')]).catch(() => undefined);
    const w = new TrackWorld(geom, e, o, tx, sc, atlas); await w.build(onStep); e.scene.add(w.group); w.applySky(null, true); return w;
  }
  private async build(onStep?: (f: number) => void): Promise<void> {
    const { api, style: st, e, o } = this, q = e.spec, S = this.shared; const teams = o.teams?.length ? o.teams : [{ primary: '#b0202a', secondary: '#1c1f24', accent: '#e8e8e4' }, { primary: '#1c4fa3', secondary: '#0d1a33', accent: '#f0c020' }, { primary: '#0f7a5f', secondary: '#0c2b24', accent: '#d8e04a' }];
    const sc = this.scene, land_ = sc ? { land: sc.land, landBox: sc.half, photo: sc.photo } : {}; const terrain = (this.terrain = new Terrain(api, this.scene?.near ?? null, this.scene?.farGrid ?? null)); const gY = (_s: number, d: number, x: number, z: number, y: number): number => { const a = Math.abs(d); let t = 1; if (_s >= 0) { const sd = d >= 0 ? 'L' : 'R', bar = api.corridor.barrier(_s, sd), lim = api.corridor.limit(_s, sd); t = smooth01((a - bar - 0.5) / Math.max(1, Math.min(11, lim - bar - 0.5))); if (lim - bar < 1.5) t = 0; } else t = smooth01(a / 12); return y + (terrain.height(x, z) - y) * t; };
    const aniso = q.aniso; const mt = { track: trackMaterial(S, this.geom, st, aniso), ground: groundMaterial(S, st, { terrain: false, ...land_ }), kerb: kerbMaterial(S, st), pit: pitMaterial(S, api, teams) }; const land = groundMaterial(S, st, { terrain: true, ...land_ }); this.mats.push(...Object.values(mt), land); const farM = sc ? farMaterial(S, sc.photoFar, sc.far) : null; if (farM) this.mats.push(farM); const wat = sc ? (x: number, z: number): number => { if (Math.abs(x) > sc.half || Math.abs(z) > sc.half) return 0; let w = 0; for (const [a, b] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]] as const) w += 1 - landAt(sc, x + a, z + b, 3); return Math.max(0, w / 5 - 0.35) / 0.65; } : null;
    this.group.add(buildTrackMeshes(api, mt, q.step, gY)); onStep?.(0.35); await yieldUi(); this.group.add(terrain.build(land, e.quality === 'baja' ? 16 : 8, farM, wat)); onStep?.(0.5); await yieldUi();
    const ads = adsTexture(o.seed, o.event ?? 'Gran Premio'); this.texs.push(ads); const arch = archMaterial(S, ads, this.emis); this.mats.push(arch); const bar = buildBarriers(api, st, arch, q.step * 1.4, o.seed, aniso); this.group.add(bar.group); onStep?.(0.65); await yieldUi(); this.group.add(buildPit(api, st, arch, teams, [])); this.props = buildProps(api, st, arch); this.group.add(this.props.group); onStep?.(0.75); await yieldUi();
    const ct = crowdTexture(o.seed + 5, teams.flatMap((t) => [t.primary, t.secondary])); this.texs.push(ct); const crowd = crowdMaterial(ct, S.uTime!, this.cheer, S.uFlood!); this.mats.push(crowd); const seats = ['#2b4a7f', '#8b9094', '#b8322a', '#d8d9d6', '#20603f']; const real = sc ? realStands(sc, terrain.height, o.seed + 9, seats) : []; let extra = fallbackStands(api, o.seed + 9, seats); if (real.length > 5) { const hit = standTest(real, 14); extra = this.geom.street ? extra.filter((s) => !hit((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2)) : []; } const stands = [...real, ...extra].map((q) => (this.geom.street && !q.roof ? { ...q, temp: true } : q)), inStand = standTest(stands, 2.5); this.group.add(buildStands(stands, arch, crowd, q.density)); onStep?.(0.8); await yieldUi();
    const line = this.geom.id === 'monza' ? await fetch(`${o.base ?? import.meta.env.BASE_URL}tracks/monza/peralte.json`).then((r) => r.json() as Promise<[number, number][][]>).then((j) => j[0] ?? null).catch(() => null) : null; const lm = buildLandmarks(api, terrain.height, arch, S, line); this.group.add(lm.group); this.mats.push(...lm.mats); const pad = buildPaddock(api, sc, arch, o.teams ?? [], api.heightAt, (x, z) => inStand(x, z) || lm.taken(x, z), o.seed + 51); this.group.add(pad.group); if (o.teams?.length) this.group.add((this.people = new People(api, S, o.teams, this.props.people, pad.spots, o.seed + 52)).group); if (q.grass > 0 && st.bare === 'no') this.group.add((this.grass = new Grass(api, S, st, q.grass, q.density, o.seed + 70)).group); this.safety = new SafetyCar(api, S, o.base ?? import.meta.env.BASE_URL); this.group.add(this.safety.group); const inWay = (x: number, z: number): boolean => inStand(x, z) || lm.taken(x, z) || pad.taken(x, z);
    const loop: [number, number][] = []; if (!this.geom.street) for (let s = 0; s < api.length; s += 25) { api.trackPoint(s, 0, this.pp); loop.push([this.pp.pos.x, this.pp.pos.z]); } const venue = (x: number, z: number): boolean => { if (!loop.length) return false; const l = api.locate(x, z, 95); if (l) return true; let inn = false; for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [xi, zi] = loop[i]!, [xj, zj] = loop[j]!; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inn = !inn; } return inn; };
    if (sc) { this.group.add(buildCity(sc, arch, terrain.height, { skip: lm.taken, venue, seed: o.seed + 21, density: q.density })); onStep?.(0.86); await yieldUi(); this.group.add(buildWater(sc, S, terrain.height, arch), buildBridges(api, sc, arch, o.seed + 4)); if (q.density > 0.5) { const free = (x: number, z: number): boolean => { const l = api.locate(x, z, 60); return !inWay(x, z) && !(l && Math.abs(l.d) < api.barrier(l.s, l.d >= 0 ? 'L' : 'R') + 3) && api.corridor.pitCover(x, z) < -2; }; const pk = buildParked(S, sc, terrain.height, o.seed + 2, q.density, free); if (pk) this.group.add(pk); } const bo = buildBoats(S, sc, o.seed + 3, q.density > 0.5 ? 900 : 300, (x, z) => { const l = api.locate(x, z, 90); return !!l && Math.abs(l.d) < api.barrier(l.s, l.d >= 0 ? 'L' : 'R') + 9; }); if (bo) this.group.add(bo); await yieldUi(); }
    if (this.atlas) { const f = buildForest(api, sc, this.atlas, st, S, { dir: this.sunD, color: this.sunC }, { seed: o.seed + 33, density: q.density, height: terrain.height, solid: inWay }); this.group.add(f.mesh); this.trees = f.count; }
    { const pts: Parameters<typeof lightPoints>[0] = []; if (st.flood) { const fm = floodMask(api, this.props.masts, !!this.geom.street); this.texs.push(fm.map); S.tFlood!.value = fm.map; (S.uFloodBox!.value as Vector4).set(...fm.box); for (const m of this.props.masts) pts.push({ x: m.pos.x, y: m.pos.y, z: m.pos.z, size: 6.5, color: new Color(0.9, 0.96, 1.05) }); } if (sc) pts.push(...cityLights(sc, terrain.height, o.seed + 40, q.density * (0.35 + 0.65 * Math.min(1, st.glow)), (x, z) => { const l = api.locate(x, z, 40); return !!l && Math.abs(l.d) < api.barrier(l.s, l.d >= 0 ? 'L' : 'R') + 4; })); if (pts.length) this.group.add((this.lights = lightPoints(pts, S.uNight!, this.hazeU))); }
    this.flat = this.group.children.filter((c) => /^(pista|terreno|agua|bosque-lejano)/.test(c.name) || c === this.sky.dome); if (q.mirror > 0) this.mirror = new WetMirror(S, q.mirror); onStep?.(0.92); await yieldUi();
  }
  /** estado del cielo según el cuadro de sesión */
  private applySky(f: SessionFrame | null, now = false): void {
    const t = f?.t ?? 0, cloud = f?.weather.cloud ?? 0.35, rain = f?.weather.rain ?? 0; sunDirection(this.o.utc + t * 1000, this.o.lat, this.o.lon, this.dir); this.cover = Math.max(cloud, rain * 0.4); const ny = smooth01((-this.dir.y + 0.03) / 0.16); this.night = ny; const st = this.style; const glow = new Color(1, 0.8, 0.62).multiplyScalar(0.011 * st.glow * (0.3 + 0.7 * ny) * (this.dir.y < 0.1 ? 1 : 0));
    const ch = this.sky.set({ sun: this.dir, cloud: Math.max(cloud, Math.min(1, rain * 0.5)), rain, haze: st.haze * (1 + Math.min(2, rain * 0.3)), glow, seed: ((this.o.seed % 97) / 97) * 0.7, ground: new Color(st.bare === 'arena' ? '#8d7a58' : st.bare === 'ciudad' ? '#5b5b58' : '#56573f').multiplyScalar(0.8), lamp: st.flood ? 0.9 * smooth01((0.12 - this.dir.y) / 0.14) : 0 }); if (ch && now) this.sky.bakeNow(3);
    const L = this.sun, day = 1 - ny; this.sky.dome.updateMatrix(); if (this.dir.y > 0.005 || !st.flood) { L.color.copy(this.sky.sunColor); L.intensity = SUN_E * this.sky.sunVis * smooth01((this.dir.y + 0.02) / 0.05); L.position.copy(this.dir.y > 0.02 ? this.dir : this.look.set(this.dir.x, 0.02, this.dir.z).normalize()); }
    let fl = 0; if (st.flood && this.dir.y < 0.12) { const k = smooth01((0.12 - this.dir.y) / 0.14); const el = this.floodCol.setRGB(0.93, 0.97, 1); if (k > 0.5 || L.intensity < 0.4) { L.color.copy(el); fl = k; L.intensity = 1.5 * k; L.position.set(0.42, 0.86, 0.28).normalize(); } } this.shared.uFlood!.value = fl; this.torres(fl > 0.5); this.hazeU.value = Math.min(1.5, rain * 0.25 + st.haze * 0.15); if (this.lights) this.lights.visible = this.dir.y < 0.1; this.sunD.value.copy(L.position).normalize(); this.sunC.value.copy(L.color).multiplyScalar(L.intensity); this.emis.value = 0.12 + 0.88 * smooth01((0.16 - this.dir.y) / 0.2);
    // exposición: como una cámara de TV, compensa casi toda la diferencia de luz
    const sunL = (L.intensity * Math.max(0.08, L.position.y / L.position.length())) / Math.PI, amb = 0.045 * SUN_E * (0.25 + 0.75 * smooth01(this.dir.y * 2.2 + 0.1)) * day + 0.02; const lum = 0.2 * (sunL * (L.color.r * 0.3 + L.color.g * 0.6 + L.color.b * 0.1) + amb * 3); const target = (1.48 - 0.25 * ny) / Math.pow(Math.max(0.004, lum), 0.86); this.exp = this.exp < 0 || now ? target : this.exp + (target - this.exp) * 0.02; this.exposure = this.exp; this.shared.uExpo!.value = this.exp; { const o = smooth01((Math.max(cloud, rain * 0.4) - 0.6) / 0.35) * day; this.tint.setRGB(1 + 0.05 * o, 1, 1.005 - 0.095 * o); }
    this.shared.uNight!.value = smooth01((0.1 - this.dir.y) / 0.2) * (st.flood ? 1 : 1); this.fog.density = (0.00006 + 0.00007 * st.haze) * (1 + Math.min(4, rain) * 3.4 + (cloud > 0.8 ? 0.8 : 0));
  }
  /** De noche alumbran torres de los dos lados: los edificios y las tribunas no dejan la calle de boxes en sombra, como sí hace el sol. */
  private torres(on: boolean): void { if (on === this.conTorres) return; this.conTorres = on; const g = /^(edificio-boxes|tribunas|edificios|paddock|puentes)$/; this.group.traverse((o) => { if ((o as { isMesh?: boolean }).isMesh && (g.test(o.name) || g.test(o.parent?.name ?? ''))) o.castShadow = !on; }); }
  private conTorres = false;
  update(k: WorldTick): void {
    const cam = this.e.camera, f = k.frame, S = this.shared; S.uTime!.value = ((S.uTime!.value as number) + k.dt) % 3600; this.skyT -= k.dt; if (this.skyT <= 0 || (f && !this.seen)) { this.skyT = 0.5; this.applySky(f, !!f && !this.seen); if (f) this.seen = true; } this.sky.update(k.dt, cam.position); cam.getWorldDirection(this.look); this.shadow.fit(k.focus, cam.position, this.look, k.vis);
    this.grass?.update(cam, k.focus); this.safety.update(f ?? null, k.dt, S.uTime!.value as number, this.exposure); this.people?.update(f ?? null, cam.position, k.dt, k.garageOf ?? ((i) => i));
    if (f) { S.uWet!.value = f.wetness; S.uDry!.value = f.dryLine; S.uRain!.value = f.weather.rain; S.uRubber!.value = f.rubber; this.props.update({ flag: f.flag, sectorFlags: f.sectorFlags, lights: f.lights, running: f.phase === 'running', night: this.night, time: S.uTime!.value as number }); this.cheer.value += ((f.phase === 'finished' || (f.phase === 'running' && f.lap <= 1 && f.kind === 'RACE') ? 0.8 : 0.12) - this.cheer.value) * Math.min(1, k.dt);
      if (f.weather.rain > 6 && Math.random() < k.dt * 0.05) this.flash = 1; } this.flash = Math.max(0, this.flash - k.dt * 3.5); this.sky.flash = this.flash * (Math.random() < 0.6 ? 6 : 1);
  }
  /** luz de ambiente aproximada, para partículas */
  ambient(out: Color): Color { const d = 1 - this.night; return out.setRGB(0.62, 0.74, 0.92).lerp(this.floodCol.setRGB(0.78, 0.79, 0.8), smooth01((this.cover - 0.55) / 0.35)).multiplyScalar(0.36 * d * SUN_E * 0.1 + 0.02).lerp(this.floodCol.setRGB(0.93, 0.97, 1).multiplyScalar(0.12), this.style.flood ? this.night : 0); }
  /** pasadas previas al cuadro (reflejo del piso mojado). `focus`: punto que mira la cámara; `hide`: grupos que no entran */
  beforeRender(cam: PerspectiveCamera, focus: Vector3, hide: Object3D[] = []): void {
    const m = this.mirror; if (!m) return; if ((this.shared.uWet!.value as number) < 0.12) { m.off(); return; } const l = this.api.locate(focus.x, focus.z, 200); if (!l) { m.off(); return; } const p = this.api.trackPoint(l.s, 0, this.pp), s = this.e.stats; m.render(this.e.renderer, this.e.scene, cam, p.pos, p.up, s.width || 1600, s.height || 900, [...this.flat, ...hide]);
  }
  dispose(): void { this.grass?.dispose(); this.people?.dispose(); this.safety?.dispose(); this.group.removeFromParent(); this.group.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); const a = m.material as Material | Material[]; (Array.isArray(a) ? a : [a]).forEach((x) => { (x as { map?: Texture | null }).map?.dispose(); x.dispose(); }); } }); this.mats.forEach((m) => m.dispose()); this.texs.forEach((t) => t.dispose()); this.mirror?.dispose(); this.sky.dispose(); this.sun.dispose(); this.tx.noise.dispose(); this.scene?.dispose(); this.atlas?.dispose(); this.e.scene.environment = null; this.e.scene.fog = null; }
}
