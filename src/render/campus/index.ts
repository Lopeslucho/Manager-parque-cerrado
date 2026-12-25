/**
 * La sede del equipo en 3D, para la pantalla de instalaciones. Usa el mismo cielo, sol, suelo, calles y árboles que los circuitos.
 *   const c = await CampusView.create(canvas, { levels, works, colors, selected }, { quality: 'auto' });
 *   c.set({ selected: 'cfd' }); c.onPick = (k) => …; c.label('cfd', out) → {x, y, visible}; c.dispose();
 * El lienzo toma su tamaño del CSS. Dibuja sólo cuando algo cambia.
 */
import { Box3, BufferAttribute, BufferGeometry, Color, FogExp2, Group, Mesh, MeshStandardMaterial, NoColorSpace, DataTexture, Ray, RGBAFormat, ShapeGeometry, Shape, UnsignedByteType, Vector3, type Material, type Object3D, type Texture } from 'three';
import type { SunLight } from 'three/addons/lights/SunLight.js';
import type { FacilityKey } from '@core/types';
import { RenderEngine } from '../core/engine';
import type { Quality } from '../core/quality';
import { SkySystem, SUN_E, smooth01 } from '../core/sky';
import { makeSun, sunDirection, type FocusShadow } from '../core/sun';
import type { SceneData } from '../geo/sceneFormat';
import type { TrackApi } from '../world/api';
import { adsTexture, archBuf, archMaterial, K, mat } from '../world/arch';
import { buildParked } from '../world/city';
import { buildForest, loadTrees, type TreeAtlas } from '../world/forest';
import { groundMaterial, makeShared, type Shared } from '../world/materials';
import { lightPoints } from '../world/night';
import { Streets } from '../world/streets';
import { styleOf, type TrackStyle } from '../world/style';
import { loadGround, rng, type GroundTextures } from '../world/textures';
import { LOTE, Obra, type CampusColors } from './edificios';

export type { CampusColors } from './edificios';
export const CAMPUS = Object.keys(LOTE) as FacilityKey[];
export interface CampusState { levels: Record<FacilityKey, number>; /** en obra */ works?: Partial<Record<FacilityKey, boolean>>; colors: CampusColors; selected?: FacilityKey | null }
export interface CampusOptions { quality?: Quality | 'auto'; base?: string; /** hora solar, 0-24 */ hour?: number; keepBuffer?: boolean }

const HALF = 460, sm = smooth01;
/** suelo plano en el predio y lomas suaves alrededor */
const alto = (x: number, z: number): number => { const d = Math.max(0, Math.hypot(Math.max(0, Math.abs(x) - 200), Math.max(0, Math.abs(z) - 135))); return sm(d / 420) * (15 + 9 * Math.sin(x * 0.0061 + 1.3) + 8 * Math.cos(z * 0.0072 - x * 0.0024)); };
type Road = [number, number, number, number, number[]];
const CALLES: Road[] = [
  [0, 11, -1, -1, [-900, 124, 900, 124]], [1, 8, 6.4, 5, [0, 124, 0, 82]], [1, 7, -1, -1, [0, 82, 134, 82, 140, 79, 142, 73, 142, -84, 140, -90, 134, -93, -134, -93, -140, -90, -142, -84, -142, 73, -140, 79, -134, 82, 0, 82]],
  [1, 7, 4.6, 4.6, [-62, 82, -62, -93]], [1, 7, 4.6, 4.6, [62, 82, 62, -93]], [2, 6, 4.6, 4.6, [-62, 13, 62, 13]], [2, 5.5, 4.6, 4.6, [-142, 12, -62, 12]], [2, 5.5, 4.6, 4.6, [62, 12, 142, 12]], [2, 6, 4.6, 4.6, [-62, -62, 62, -62]], [2, 6, 4.6, -1, [-142, 30, -172, 30]], [2, 6, 4.6, -1, [142, -10, 172, -10]],
  // karting de la academia
  [2, 5.2, -1, -1, [-126, 58, -121, 67, -112, 69, -96, 68, -90, 63, -93, 56, -101, 53, -100, 47, -88, 46, -76, 50, -73, 45, -77, 39, -90, 37, -106, 40, -113, 48, -121, 48, -126, 58]],
];
const caja = (x0: number, z0: number, x1: number, z1: number): number[][] => [[x0, z0, x1, z0, x1, z1, x0, z1]];
const PLAZA = [caja(-189, -46, -146, 62), caja(146, -40, 189, 30), caja(-24, 50, 24, 81), caja(-54, 4, 56, 12), caja(70, 34, 136, 64), caja(-54, -58, 56, -54), caja(-130, -90, -72, -44), caja(70, -84, 136, -78)];

export class CampusView {
  readonly engine: RenderEngine; onPick: ((k: FacilityKey) => void) | null = null; private st: CampusState; private group = new Group(); private obras = new Group(); private marca: Mesh | null = null; private S: Shared; private arch: MeshStandardMaterial; private mats: Material[] = []; private texs: Texture[] = []; private sky: SkySystem; private sun: SunLight; private shadow: FocusShadow; private streets: Streets | null = null; private lamps: Object3D | null = null; private haze = { value: 0.15 }; private emis = { value: 0.12 }; private sunD = { value: new Vector3() }; private sunC = { value: new Color() }; private box = new Map<FacilityKey, Box3>(); private expo = 1;
  private az = 0.5; private el = 0.52; private d = 330; private t = new Vector3(0, 6, -4); private taz = 0.5; private tel = 0.52; private td = 330; private tt = this.t.clone(); private raf = 0; private last = 0; private dirty = 3; private bake = 0; private dead = false; private obs: ResizeObserver; private off: (() => void)[] = [];
  private constructor(readonly canvas: HTMLCanvasElement, st: CampusState, private o: CampusOptions, private tx: GroundTextures, private atlas: TreeAtlas | null, e: RenderEngine) {
    this.engine = e; this.st = { ...st }; const q = e.spec, S = (this.S = makeShared(tx)), style: TrackStyle = { ...styleOf('silverstone'), glow: 0.8, bare: 'no', grass: '#64863a', dry: 0.12, haze: 1.4, trees: ['hoja'], acera: '#b7b4ab', raya: '#e2e0d8' };
    const s = makeSun(q.shadow, q.shadowRadius); this.sun = s.light; this.shadow = s.shadow; this.sky = new SkySystem(e.renderer, q.sky, q.skyPasses, q.skySteps); this.sky.onEnv = (t) => { e.scene.environment = t; this.dirty = 2; }; e.scene.fog = new FogExp2(0xffffff, 0.00016); this.group.add(this.sun, this.sky.dome, this.obras); e.scene.add(this.group);
    // datos de escena de mentira, con lo justo para reutilizar calles, estacionados y árboles
    const N = 256, land = new Uint8ClampedArray(N * N * 4), R = rng(11); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N - 0.5) * 2 * HALF, z = ((j + 0.5) / N - 0.5) * 2 * HALF, w = 26 * (Math.sin(x * 0.031) + Math.cos(z * 0.037 + x * 0.012)), out = Math.max(Math.abs(x) - 212, Math.abs(z + 14) - 118, 0), sur = z > 100 ? Math.max(0, z - 152) : 1e3; const k = (j * N + i) * 4; land[k] = out > 6 + w * 0.4 && sur > 4 + w * 0.3 && Math.sin(x * 0.013 + 2) + Math.cos(z * 0.017 - 1) > -0.9 ? 255 : 0; land[k + 3] = 255; }
    const autos: number[] = []; const fila = (x0: number, x1: number, z: number, a: number, lleno: number): void => { for (let x = x0; x < x1; x += 2.75) if (R() < lleno) autos.push(x, z, a); }; for (let z = -38; z < 58; z += 17) { if (Math.abs(z - 30) < 8) continue; fila(-186, -149, z, 0, 0.72); fila(-186, -149, z + 5.4, 0, 0.6); } for (let z = 6; z < 28; z += 15) fila(150, 186, z, 0, 0.5);
    const landTex = new DataTexture(new Uint8Array(land.buffer), N, N, RGBAFormat, UnsignedByteType); landTex.colorSpace = NoColorSpace; const lotes = CAMPUS.map((k) => LOTE[k]); const sc = { id: 'sede', half: HALF, landN: N, landData: land, buildings: { count: lotes.length, ring: (i: number) => { const l = lotes[i]!, w = l.w / 2 - 3, d = l.d / 2 - 3; return new Float32Array([l.x - w, l.z - d, l.x + w, l.z - d, l.x + w, l.z + d, l.x - w, l.z + d]); } }, trees: new Float32Array(0), cars: new Float32Array(autos) } as unknown as SceneData; landTex.dispose();
    const api = { geom: { id: 'sede', bbox: [-190, -110, 190, 140] }, length: 0, locate: () => null, barrier: () => 0, corridor: { pitCover: () => -500 } } as unknown as TrackApi; const suelo = groundMaterial(S, style, { terrain: true }); this.mats.push(suelo);
    { const n = 150, H = 1500, W = n + 1, p = new Float32Array(W * W * 3), nn = new Float32Array(W * W * 3), ix: number[] = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const f = (v: number): number => { const u = (v / n) * 2 - 1; return H * u * (0.35 + 0.65 * u * u); }, x = f(i), z = f(j), k = (j * W + i) * 3, e2 = 4, dx = alto(x + e2, z) - alto(x - e2, z), dz = alto(x, z + e2) - alto(x, z - e2), l = Math.hypot(dx, 2 * e2, dz); p.set([x, alto(x, z), z], k); nn.set([-dx / l, (2 * e2) / l, -dz / l], k); if (i < n && j < n) { const a = j * W + i; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(nn, 3)); g.setIndex(ix); const m = new Mesh(g, suelo); m.receiveShadow = true; this.group.add(m); }
    const ads = adsTexture(3, 'Sede'); this.texs.push(ads); this.arch = archMaterial(S, ads, this.emis); this.mats.push(this.arch); this.streets = new Streets(e.renderer, { k: 1, calles: CALLES, verde: [], arena: [], plaza: PLAZA }, sc, api, style, S, q.density < 0.5 ? 'baja' : 'media', 5); const f = this.streets.furnish(this.arch, alto, { density: 0.2, solid: () => false, colors: [st.colors.primary] }); this.group.add(f.group); if (f.lights.length) this.group.add((this.lamps = lightPoints(f.lights, S.uNight!, this.haze)));
    // jardín: hileras junto a las calles, canteros y un monte bajo alrededor
    const T: number[] = []; { const v = this.streets.trees; for (let i = 0; i < v.length; i += 2) if (Math.abs(v[i]!) > 58 || v[i + 1]! < 80) T.push(v[i]!, v[i + 1]!); } const seto = (x0: number, z0: number, x1: number, z1: number, paso: number, jit = 0.8): void => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(l / paso); for (let i = 0; i <= n; i++) T.push(x0 + ((x1 - x0) * i) / Math.max(1, n) + (R() - 0.5) * jit, z0 + ((z1 - z0) * i) / Math.max(1, n) + (R() - 0.5) * jit); };
    seto(-134, 89, -58, 89, 11); seto(58, 89, 134, 89, 11); seto(-150, 110, -84, 110, 15, 5); seto(84, 110, 150, 110, 15, 5); seto(-193, -50, -193, 66, 7); seto(193, -50, 193, 40, 7); seto(-190, 66, -148, 66, 8); seto(-140, -100, 140, -100, 8, 4); seto(-55, 74, -40, 76, 8, 3); seto(42, 76, 55, 74, 8, 3); for (let i = 0; i < 26; i++) T.push(148 + R() * 40, 44 + R() * 40); (sc as { trees: Float32Array }).trees = new Float32Array(T); (sc as { cars: Float32Array }).cars = new Float32Array([...autos, ...this.streets.cars]);
    const pk = buildParked(S, sc, alto, 4, 1, () => true); if (pk) this.group.add(pk); if (atlas) { const F = buildForest(api, sc, atlas, style, S, { dir: this.sunD, color: this.sunC }, { seed: 8, density: Math.max(0.5, q.density), height: alto, solid: (x, z) => Math.abs(x) < 190 && Math.abs(z) < 98 && !!this.streets && this.streets.at(x, z) !== 0 }); this.group.add(F.mesh); }
    // estanque de la sede con borde de piedra
    { const { x, z } = LOTE.hq, sh = new Shape(), a = 13.5, b = 6; for (let i = 0; i <= 40; i++) { const g = (i / 40) * 6.28318, r = 1 + 0.12 * Math.sin(g * 2 + 0.6) + 0.06 * Math.sin(g * 3); sh[i ? 'lineTo' : 'moveTo'](Math.cos(g) * a * r - 30, Math.sin(g) * b * r); } for (const s of [1, -1]) { const g = new ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.scale(s, 1, 1); if (s < 0) g.setIndex([...(g.index!.array as ArrayLike<number> as number[])].reverse()); const w = new MeshStandardMaterial({ color: 0x0b2a2c, roughness: 0.04, metalness: 0.1 }); const m = new Mesh(g, w); m.position.set(x, 0.12, z + 12); m.receiveShadow = true; g.computeVertexNormals(); this.group.add(m); this.mats.push(w); const br = new Mesh(new ShapeGeometry(sh), new MeshStandardMaterial({ color: 0xaaa69b, roughness: 0.9 })); br.geometry.rotateX(-Math.PI / 2); br.geometry.scale(s * 1.0, 1, 1); br.geometry.translate(s * 30, 0, 0); br.geometry.scale(1.07, 1, 1.14); br.geometry.translate(-s * 30, 0, 0); if (s < 0) br.geometry.setIndex([...(br.geometry.index!.array as ArrayLike<number> as number[])].reverse()); br.geometry.computeVertexNormals(); br.position.set(x, 0.07, z + 12); br.receiveShadow = true; this.group.add(br); this.mats.push(br.material as Material); } }
    this.armar(); this.luz(o.hour ?? 10); this.gestos(); this.obs = new ResizeObserver(() => this.medir()); this.obs.observe(canvas); this.medir();
  }
  static async create(canvas: HTMLCanvasElement, st: CampusState, o: CampusOptions = {}): Promise<CampusView> {
    const base = o.base ?? import.meta.env.BASE_URL, e = new RenderEngine(canvas, { quality: o.quality ?? 'auto', keepBuffer: o.keepBuffer }), an = Math.min(e.spec.aniso, e.renderer.capabilities.getMaxAnisotropy()); const [tx, atlas] = await Promise.all([loadGround(base, e.quality === 'baja' ? 512 : 1024, an), loadTrees(base, e.quality === 'baja' ? 128 : 256, Math.min(4, an))]);
    const v = new CampusView(canvas, st, o, tx, atlas, e); v.last = performance.now(); v.tick(); return v;
  }
  set(p: Partial<CampusState>): void { const a = this.st, n = { ...a, ...p }; const cambia = JSON.stringify([a.levels, a.works, a.colors]) !== JSON.stringify([n.levels, n.works, n.colors]); this.st = n; if (cambia) this.armar(); else this.senal(); this.dirty = 2; }
  /** acerca la cámara a un edificio; null vuelve a la vista general */
  focus(k: FacilityKey | null): void { if (k) { const l = LOTE[k]; this.tt.set(l.x, 5, l.z); this.td = 150; } else { this.tt.set(0, 6, -4); this.td = 330; this.tel = 0.52; this.taz = 0.5; } this.dirty = 2; }
  orbit(az: number, el: number, d?: number): void { this.az = this.taz = az; this.el = this.tel = el; if (d) this.d = this.td = d; this.t.copy(this.tt); this.dirty = 3; }
  /** punto de la pantalla (px CSS) sobre el techo de un edificio, para rótulos en HTML */
  label(k: FacilityKey, out = { x: 0, y: 0, visible: false }): typeof out { const b = this.box.get(k)!, v = new Vector3((b.min.x + b.max.x) / 2, b.max.y + 3, (b.min.z + b.max.z) / 2).project(this.engine.camera), c = this.canvas; out.x = (v.x * 0.5 + 0.5) * c.clientWidth; out.y = (0.5 - v.y * 0.5) * c.clientHeight; out.visible = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; return out; }
  private armar(): void {
    this.obras.traverse((o) => { const m = o as Mesh; if (m.isMesh) m.geometry.dispose(); }); this.obras.clear(); this.box.clear(); for (const k of CAMPUS) { const b = archBuf(), ob = new Obra(b, this.st.colors); ob[k](Math.max(1, Math.min(10, Math.round(this.st.levels[k] ?? 1)))); const l = LOTE[k]; this.box.set(k, new Box3(new Vector3(l.x - l.w / 2, 0, l.z - l.d / 2), new Vector3(l.x + l.w / 2, ob.alto, l.z + l.d / 2))); if (this.st.works?.[k]) ob.enObra(k); const m = new Mesh(b.geometry(), this.arch); m.castShadow = m.receiveShadow = true; m.name = k; this.obras.add(m); } this.senal();
  }
  /** contorno en el suelo del edificio elegido */
  private senal(): void { this.marca?.geometry.dispose(); this.marca?.removeFromParent(); this.marca = null; const k = this.st.selected; if (!k) return; const l = LOTE[k], b = archBuf(), m = mat('#ffffff', 0.5, 0, 1.1, K.lit), X = new Vector3(1, 0, 0), L = new Vector3(0, 0, -1), O = new Vector3(), e = 0.7; for (const s of [-1, 1]) { b.box(O.set(l.x, 0.08, l.z + (s * l.d) / 2), X, L, l.w + e, 0.12, e, m, 'tslfb'); b.box(O.set(l.x + (s * l.w) / 2, 0.08, l.z), X, L, e, 0.12, l.d - e, m, 'tslfb'); } this.marca = new Mesh(b.geometry(), this.arch); this.group.add(this.marca); }
  setHour(h: number): void { this.luz(h); this.dirty = 3; }
  private luz(h: number): void {
    const D = sunDirection(Date.UTC(2026, 7, 24, 0, h * 60), 51.9, 0, new Vector3()), ny = sm((-D.y + 0.03) / 0.16), day = 1 - ny, S = this.S; const ch = this.sky.set({ sun: D, cloud: 0.32, rain: 0, haze: 1.4, glow: new Color(1, 0.8, 0.62).multiplyScalar(0.006 * ny), seed: 0.21, ground: new Color('#56573f').multiplyScalar(0.8), lamp: 0 }); if (ch) this.sky.bakeNow(3); this.bake = 90;
    const L = this.sun; if (D.y > 0.005) { L.color.copy(this.sky.sunColor); L.intensity = SUN_E * this.sky.sunVis * sm((D.y + 0.02) / 0.05); L.position.copy(D); } else { L.color.setRGB(0.62, 0.74, 1); L.intensity = 0.11; L.position.set(-0.4, 0.8, 0.45).normalize(); } this.sunD.value.copy(L.position).normalize(); this.sunC.value.copy(L.color).multiplyScalar(L.intensity); this.emis.value = 0.12 + 0.88 * sm((0.16 - D.y) / 0.2); S.uNight!.value = sm((0.1 - D.y) / 0.2); if (this.lamps) this.lamps.visible = D.y < 0.1;
    const lum = 0.2 * ((L.intensity * Math.max(0.08, L.position.y / L.position.length()) * (L.color.r * 0.3 + L.color.g * 0.6 + L.color.b * 0.1)) / Math.PI + (0.045 * SUN_E * (0.25 + 0.75 * sm(D.y * 2.2 + 0.1)) * day + 0.02) * 3); this.expo = (1.72 - 0.95 * ny) / Math.pow(Math.max(0.004, lum), 0.86); S.uExpo!.value = this.expo;
  }
  private medir(): void { const c = this.canvas; if (c.clientWidth && c.clientHeight) { this.engine.resize(c.clientWidth, c.clientHeight); this.dirty = 2; } }
  render(dt = 0): void {
    const e = this.engine, c = e.camera, f = Math.max(1, 1.55 / Math.max(0.4, e.aspect)), D = this.d * f; c.fov = 27; c.near = 4; c.far = 9000; c.position.set(this.t.x + Math.sin(this.az) * Math.cos(this.el) * D, this.t.y + Math.sin(this.el) * D, this.t.z + Math.cos(this.az) * Math.cos(this.el) * D); c.lookAt(this.t); c.updateProjectionMatrix(); c.updateMatrixWorld(); const v = Math.tan((c.fov * Math.PI) / 360) * D;
    this.sky.update(dt, c.position); this.shadow.fit(this.t, c.position, new Vector3().subVectors(this.t, c.position).normalize(), v); this.shadow.radius_[0] = Math.min(150, v * 1.7); this.shadow.radius_[1] = 300; this.shadow.center[1]!.copy(this.t); e.setLook(this.expo, 5, 0, 0.18); e.render(dt);
  }
  private tick = (): void => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.tick); const n = performance.now(), dt = Math.min(0.05, (n - this.last) / 1000); this.last = n; if (!this.canvas.clientWidth || document.hidden) return; const k = 1 - Math.exp(-dt * 6);
    if (Math.abs(this.taz - this.az) + Math.abs(this.tel - this.el) + Math.abs(this.td - this.d) * 0.01 + this.tt.distanceTo(this.t) * 0.01 > 4e-4) this.dirty = Math.max(this.dirty, 1); this.az += (this.taz - this.az) * k; this.el += (this.tel - this.el) * k; this.d += (this.td - this.d) * k; this.t.lerp(this.tt, k);
    if (this.bake > 0) { this.bake--; this.dirty = Math.max(this.dirty, 1); } /* el cielo se termina de hornear de a una cara por cuadro */ if (this.dirty > 0) { this.dirty--; this.render(dt); this.onDraw?.(); }
  };
  /** después de cada dibujo: para acomodar los rótulos */ onDraw: (() => void) | null = null;
  private gestos(): void {
    const c = this.canvas; let mov = 0, x = 0, y = 0, on = false, t0 = 0; const oye = <K2 extends keyof HTMLElementEventMap>(n: K2, f: (e: HTMLElementEventMap[K2]) => void, o?: AddEventListenerOptions): void => { c.addEventListener(n, f, o); this.off.push(() => c.removeEventListener(n, f, o)); }; c.style.touchAction = 'pan-y';
    oye('pointerdown', (e) => { on = true; mov = 0; x = e.clientX; y = e.clientY; t0 = e.timeStamp; }); oye('pointermove', (e) => { if (!on) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; mov += Math.abs(dx) + Math.abs(dy); if (mov > 8) { c.setPointerCapture(e.pointerId); this.taz -= dx * 0.005; this.tel = Math.min(1.25, Math.max(0.2, this.tel + dy * 0.004)); } });
    const fin = (e: PointerEvent): void => { if (on && mov < 9 && e.type === 'pointerup' && e.timeStamp - t0 < 500) { const k = this.pick(e.clientX, e.clientY); if (k) this.onPick?.(k); } on = false; }; oye('pointerup', fin); oye('pointercancel', fin); oye('wheel', (e) => { e.preventDefault(); this.td = Math.min(420, Math.max(90, this.td * Math.exp(e.deltaY * 0.001))); }, { passive: false });
  }
  /** edificio bajo un punto de la pantalla */
  pick(cx: number, cy: number): FacilityKey | null { const r = this.canvas.getBoundingClientRect(), cam = this.engine.camera, v = new Vector3(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2, 0.5).unproject(cam), ray = new Ray(cam.position.clone(), v.sub(cam.position).normalize()), h = new Vector3(); let best: FacilityKey | null = null, bd = 1e9; for (const [k, b] of this.box) if (ray.intersectBox(b, h)) { const d = h.distanceTo(cam.position); if (d < bd) { bd = d; best = k; } } return best; }
  dispose(): void {
    if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf); this.obs.disconnect(); this.off.forEach((f) => f()); this.streets?.dispose(); this.group.traverse((o) => { const m = o as Mesh; if (m.geometry) { m.geometry.dispose(); const a = m.material as Material | Material[]; (Array.isArray(a) ? a : [a]).forEach((q) => q.dispose()); m.customDepthMaterial?.dispose(); if ((m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) (m as unknown as { dispose(): void }).dispose(); } }); this.mats.forEach((m) => m.dispose()); this.texs.forEach((t) => t.dispose()); this.sky.dispose(); this.sun.dispose(); this.tx.dispose(); this.atlas?.dispose(); this.engine.scene.environment = null; this.engine.scene.clear(); this.engine.dispose();
  }
}
