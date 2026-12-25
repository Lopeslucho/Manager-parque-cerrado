/**
 * Vista previa del auto para la interfaz (editor de equipo, fábrica). No arrastra pista ni efectos.
 *   const p = await renderCarPreview(canvas, { colors, livery, number: 43, code: 'COL', autoRotate: true });
 */
import {
  ACESFilmicToneMapping, BoxGeometry, Color, DirectionalLight, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene,
  ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { loadCarModel, N } from './carModel';
import { Fleet } from './fleet';
import { makeContactShadow } from './contactShadow';
import { equipoPorNombre } from './decoracion';
import type { CarVisual, PaintFinish, Quality, TeamColors } from './types';

export type PreviewArea = 'car' | 'frontWing' | 'rearWing' | 'floor' | 'sidepod' | 'cockpit' | 'wheel';
export interface CarPreviewOptions {
  colors: TeamColors; livery: string; number?: number; code?: string; quality?: 'low' | 'medium' | 'high'; autoRotate?: boolean;
  teamName?: string; helmet?: [string, string, string]; finish?: PaintFinish; sponsors?: string[]; second?: boolean;
  background?: 'studio' | 'garage' | 'transparent'; compound?: 'S' | 'M' | 'H' | 'I' | 'W'; straightMode?: boolean;
}
export interface CarPreview {
  update(o: Partial<CarPreviewOptions>): void; resize(): void; dispose(): void;
  focus(area: PreviewArea): void; snapshot(w?: number, h?: number): Promise<Blob>;
  /** ángulo (rad), elevación (rad) y distancia (m) de la cámara */
  orbit(az: number, el: number, dist?: number): void;
  render(): void;
}

const FOCUS: Record<PreviewArea, { t: [number, number, number]; d: number; az: number; el: number }> = {
  car: { t: [0, 0.42, 0.1], d: 7.6, az: 0.72, el: 0.2 }, frontWing: { t: [0, 0.2, 2.35], d: 3, az: 0.5, el: 0.28 }, rearWing: { t: [0, 0.65, -2.1], d: 3, az: 2.6, el: 0.22 },
  floor: { t: [0.5, 0.15, -0.4], d: 3.4, az: 1.35, el: 0.06 }, sidepod: { t: [0.45, 0.45, -0.1], d: 3, az: 1.25, el: 0.24 }, cockpit: { t: [0, 0.75, 0.2], d: 2.2, az: 0.5, el: 0.42 }, wheel: { t: [0.8, 0.35, 1.7], d: 2, az: 1.3, el: 0.12 },
};

/** estudio: caja oscura con paneles de luz difusa; sirve de entorno para el reflejo */
export function studioEnvironment(r: WebGLRenderer, warm = 0): ReturnType<PMREMGenerator['fromScene']> {
  const s = new Scene(); const add = (w: number, h: number, d: number, x: number, y: number, z: number, c: Color | number, k: number): void => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); s.add(m); };
  add(24, 12, 24, 0, 5, 0, 0x24282c, 0.55); add(24, 0.1, 24, 0, -0.9, 0, 0x16181a, 0.6);
  add(1.3, 0.1, 14, 0, 6, 0, 0xffffff, 15); add(1.1, 0.1, 14, 3.6, 5.6, 0, 0xffffff, 9); add(1.1, 0.1, 14, -3.6, 5.6, 0, 0xffffff, 9);
  add(0.1, 3.4, 8, 10.5, 2.4, 0, 0xdfe8f0, 3); add(0.1, 3.4, 8, -10.5, 2.4, 0, warm ? 0xffd9b0 : 0xf4efe8, 2); add(8, 2.4, 0.1, 0, 2.4, 11, 0xffffff, 1.5);
  const g = new PMREMGenerator(r); const rt = g.fromScene(s, 0.012, 0.1, 60); g.dispose(); s.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose(); } });
  return rt;
}

function toVisual(o: CarPreviewOptions): CarVisual {
  return { idx: 0, teamId: (o.livery === 'real' ? equipoPorNombre(o.teamName) : undefined) ?? 'preview', teamName: o.teamName ?? 'Equipo', colors: o.colors, livery: o.livery, finish: o.finish, number: o.number ?? 1, code: o.code ?? 'AAA', helmet: o.helmet ?? [o.colors.primary, o.colors.secondary, o.colors.accent], sponsors: o.sponsors, second: o.second };
}

export async function renderCarPreview(canvas: HTMLCanvasElement, opts: CarPreviewOptions): Promise<CarPreview> {
  let o = { ...opts }; const q: Quality = ({ low: 'baja', medium: 'media', high: 'ultra' } as const)[o.quality ?? 'high'];
  const model = await loadCarModel();
  const r = new WebGLRenderer({ canvas, antialias: true, alpha: o.background === 'transparent', powerPreference: 'high-performance' });
  r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.outputColorSpace = SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
  const scene = new Scene(); const env = studioEnvironment(r); scene.environment = env.texture; const root = new Group(); scene.add(root);
  const cam = new PerspectiveCamera(26, 1, 0.05, 80);
  const key = new DirectionalLight(0xffffff, 1.4); key.position.set(3, 7, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; scene.add(key);
  if (o.background !== 'transparent') {
    const dome = new Mesh(new SphereGeometry(30, 32, 16), new ShaderMaterial({ side: 1, depthWrite: false, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y; vec3 c = mix(vec3(.0135,.0145,.0155), vec3(.045,.049,.053), exp(-h*h*26.)); gl_FragColor = vec4(c,1.); }' })); scene.add(dome);
    const fg = new PlaneGeometry(40, 40, 1, 1); fg.rotateX(-Math.PI / 2); fg.setAttribute('color', new Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    const fm = new MeshStandardMaterial({ color: 0x1b1e20, roughness: 0.36, metalness: 0 });
    fm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <opaque_fragment>', 'float fd = smoothstep(3.5, 13., length(vW.xz)); outgoingLight = mix(outgoingLight, vec3(.045,.049,.053), fd);\n#include <opaque_fragment>'); };
    const f = new Mesh(fg, fm); f.receiveShadow = true; scene.add(f);
  }
  const fleet = new Fleet(model, [toVisual(o)], { quality: q, renderer: r }); scene.add(fleet.group); fleet.onPaint = () => { dirty = true; };
  const contact = makeContactShadow(1); scene.add(contact.mesh);
  const pose = fleet.poses[0]!; pose.pos.set(0, 0, 0); pose.compound = o.compound ?? 'S'; await fleet.ready;
  let f = { ...FOCUS.car }, az = f.az, el = f.el, d = f.d; const tgt = new Vector3(...f.t), tg = tgt.clone(); let raf = 0, dead = false, drag = false, lx = 0, ly = 0, idle = 0, last = performance.now(), taz = az, tel = el, td = d, dirty = true;
  const place = (): void => {
    const a = cam.aspect; const dd = d * (a < 1.5 ? 1.5 / Math.max(0.5, a) : 1); cam.position.set(tg.x + Math.sin(az) * Math.cos(el) * dd, Math.max(0.06, tg.y + Math.sin(el) * dd), tg.z + Math.cos(az) * Math.cos(el) * dd); cam.lookAt(tg); cam.updateMatrixWorld(); };
  const draw = (): void => {
    place(); fleet.update(cam, r.domElement.height, 0); contact.set(0, pose.pos, pose.quat, 1); contact.commit(cam.position); r.render(scene, cam); };
  const tick = (): void => {
    if (dead) return; raf = requestAnimationFrame(tick); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; idle += dt;
    if (o.autoRotate && !drag && idle > 1.2) { taz += dt * 0.22; dirty = true; }
    const ae = o.straightMode ? 1 : 0; if (Math.abs(pose.aeroF - ae) > 0.002) { pose.aeroF += (ae - pose.aeroF) * Math.min(1, dt * 9); pose.aeroR = pose.aeroF; dirty = true; }
    const k = 1 - Math.exp(-dt * 7); if (Math.abs(taz - az) + Math.abs(tel - el) + Math.abs(td - d) + tg.distanceTo(tgt) > 1e-4) dirty = true; az += (taz - az) * k; el += (tel - el) * k; d += (td - d) * k; tg.lerp(tgt, k);
    if (dirty) { draw(); dirty = false; } };
  const down = (e: PointerEvent): void => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent): void => { if (!drag) return; taz -= (e.clientX - lx) * 0.0075; tel = Math.min(1.35, Math.max(0.01, tel + (e.clientY - ly) * 0.005)); lx = e.clientX; ly = e.clientY; idle = 0; };
  const up = (): void => { drag = false; idle = 0; };
  const wheel = (e: WheelEvent): void => { e.preventDefault(); td = Math.min(11, Math.max(1.6, td * Math.exp(e.deltaY * 0.001))); idle = 0; };
  canvas.style.touchAction = 'pan-y'; canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false });
  const resize = (): void => { const w = Math.max(1, canvas.clientWidth || canvas.width), h = Math.max(1, canvas.clientHeight || canvas.height); r.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'baja' ? 1.25 : 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; };
  resize(); tick();
  return {
    update(p) { o = { ...o, ...p }; fleet.setVisual(0, toVisual(o)); if (o.compound) pose.compound = o.compound; dirty = true; },
    resize,
    focus(a) { f = { ...FOCUS[a] }; tgt.set(...f.t); taz = f.az + Math.round((az - f.az) / (2 * Math.PI)) * 2 * Math.PI; tel = f.el; td = f.d; idle = -4; },
    orbit(a, e, dist) { az = taz = a; el = tel = e; if (dist) d = td = dist; tg.copy(tgt); dirty = true; },
    render: draw,
    snapshot: (w = 1200, h = 675) => new Promise((res, rej) => { const pw = canvas.clientWidth, ph = canvas.clientHeight, pr = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); canvas.toBlob((b) => (b ? res(b) : rej(new Error('sin imagen'))), 'image/png'); r.setPixelRatio(pr); r.setSize(pw, ph, false); cam.aspect = pw / ph; cam.updateProjectionMatrix(); dirty = true; }),
    dispose() { dead = true; cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); fleet.dispose(); contact.dispose(); env.dispose(); r.dispose(); },
  };
}
export { N };
