/**
 * Mundo mínimo: asfalto, pianos, pasto, muros y cielo. Se usa si el circuito no tiene escena propia y en las pruebas.
 * Implementa la misma TrackApi que TrackWorld.
 */
import {
  BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, FogExp2, Group, HemisphereLight, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, PMREMGenerator, RepeatWrapping, Scene, ShaderMaterial,
  SphereGeometry, SRGBColorSpace, Texture, Vector3, type Camera, type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import type { TrackGeom } from '../../core/types/session';
import type { CameraSpot, GridSlotInfo, PitBoxInfo, TrackApi } from '../world/api';
import { makePathPoint, PathIndex, pitPath, trackPath, type PathPoint } from '../world/path';

export function simpleTrackApi(geom: TrackGeom): TrackApi {
  const track = trackPath(geom), pit = pitPath(geom), index = new PathIndex(track), pi = new PathIndex(pit); const side: 1 | -1 = geom.pit.garageSide === 'L' ? 1 : -1;
  const pitLane = { fast: 0, stop: side * 3.6, garage: side * 8.2, wall: -side * 3.4, side };
  const kerbH = (s: number, d: number): number => { const sd = d > 0 ? 'L' : 'R', w = track.value(d > 0 ? geom.wl : geom.wr, s), e = Math.abs(d) - w; if (e < 0 || e > 1.4) return 0; const L = geom.lengthM, q = ((s % L) + L) % L; for (const k of geom.kerbs) if (k.side === sd && (k.s0 <= k.s1 ? q >= k.s0 && q <= k.s1 : q >= k.s0 || q <= k.s1)) return 0.055 * Math.sin((e / 1.4) * Math.PI * 0.62) + 0.008 * (Math.sin(q * 6.3) > 0 ? 1 : 0); return 0; };
  const y0 = (s: number, d: number): number => track.sample(s, d, tp).pos.y; const tp = makePathPoint();
  const corridor = { surfaceY: (s: number, d: number) => y0(s, d) + kerbH(s, d) } as unknown as TrackApi['corridor'];
  const boxes: PitBoxInfo[] = geom.pit.boxS.map((ps, team) => { const stop = pit.sample(ps, pitLane.stop, makePathPoint()), door = pit.sample(ps, pitLane.garage, makePathPoint()); return { team, pitS: ps, d: pitLane.stop, stop, garage: door.pos.clone(), facing: door.left.clone().multiplyScalar(-side).setY(0).normalize(), width: 12, depth: 14, height: 4.6 }; });
  const barrier = (s: number, sd: 'L' | 'R'): number => { const l = sd === 'L' ? geom.runoff.l : geom.runoff.r, L = geom.lengthM, q = ((s % L) + L) % L; for (const r of l) if (r.s0 <= r.s1 ? q >= r.s0 && q <= r.s1 : q >= r.s0 || q <= r.s1) return Math.max(track.value(sd === 'L' ? geom.wl : geom.wr, s) + 2, r.dist); return track.value(sd === 'L' ? geom.wl : geom.wr, s) + 6; };
  const heightAt = (x: number, z: number): number => { const l = index.locate(x, z, 260); return l ? track.sample(l.s, Math.max(-14, Math.min(14, l.d)), tp).pos.y - Math.max(0, l.dist - 14) * 0.004 : 0; };
  const api: TrackApi = {
    geom, length: geom.lengthM, trackPoint: (s, d, out: PathPoint = makePathPoint()) => track.sample(s, d, out), pitPoint: (s, d, out: PathPoint = makePathPoint()) => pit.sample(s, d, out),
    heightAt, locate: (x, z, r) => index.locate(x, z, r), halfWidth: (s, sd) => track.value(sd === 'L' ? geom.wl : geom.wr, s), barrier, racingLine: (s) => track.value(geom.rl, s), pitLane, pitBoxes: boxes,
    pitBox: (t) => boxes[((t % boxes.length) + boxes.length) % boxes.length]!, corridor, cameraSpots: [] as CameraSpot[],
    gridSlot(slot): GridSlotInfo { const pole = geom.grid.poleSide === 'L' ? 1 : -1; const s = geom.grid.slot0 - slot * geom.grid.spacing; const d = pole * (slot % 2 ? -1 : 1) * 3.3; return { slot, s: ((s % geom.lengthM) + geom.lengthM) % geom.lengthM, d, at: track.sample(s, d, makePathPoint()) }; },
  };
  void pi; return api;
}

function noiseTex(size: number, draw: (g: CanvasRenderingContext2D, n: number) => void, srgb = true): Texture {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!; draw(g, size); const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 16; if (srgb) t.colorSpace = SRGBColorSpace; return t;
}

export interface SimpleSky { daylight: number; cloud: number; rain: number }
export class SimpleWorld {
  readonly group = new Group();
  readonly api: TrackApi;
  readonly sun = new DirectionalLight(0xffffff, 3);
  private hemi = new HemisphereLight(0xffffff, 0x404038, 0.25);
  private sky: Mesh; private skyMat: ShaderMaterial; private env: WebGLRenderTarget | null = null; private road: MeshStandardMaterial; private key = '';
  constructor(geom: TrackGeom, private renderer: WebGLRenderer, private scene: Scene) {
    this.api = simpleTrackApi(geom); const api = this.api, L = geom.lengthM; const step = 2.5, n = Math.floor(L / step);
    const ribbon = (cols: (s: number) => number[], y: (s: number, d: number) => number, u: number, v: number): BufferGeometry => {
      const m = cols(0).length, P = new Float32Array((n + 1) * m * 3), U = new Float32Array((n + 1) * m * 2), I: number[] = []; const p = makePathPoint();
      for (let i = 0; i <= n; i++) { const s = (i / n) * L; cols(s).forEach((d, j) => { api.trackPoint(s, d, p); const k = i * m + j; P.set([p.pos.x, p.pos.y + y(s, d), p.pos.z], k * 3); U.set([d / u, s / v], k * 2); if (i < n && j < m - 1) I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }); }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('uv', new BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
    };
    const asph = noiseTex(512, (g, s) => { g.fillStyle = '#3c3d3f'; g.fillRect(0, 0, s, s); for (let i = 0; i < 42000; i++) { const v = 40 + Math.random() * 46; g.fillStyle = `rgba(${v},${v},${v + 2},.55)`; g.fillRect(Math.random() * s, Math.random() * s, 1.6, 1.6); } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(18,18,19,${0.03 + Math.random() * 0.05})`; g.fillRect(Math.random() * s, 0, 6 + Math.random() * 26, s); } });
    this.road = new MeshStandardMaterial({ map: asph, roughness: 0.86, color: 0xb8b8ba }); const wl = (s: number): number => api.halfWidth(s, 'L'), wr = (s: number): number => api.halfWidth(s, 'R');
    const road = new Mesh(ribbon((s) => { const a = wl(s), b = wr(s); return Array.from({ length: 9 }, (_, i) => a - ((a + b) * i) / 8); }, () => 0, 4, 4), this.road); road.receiveShadow = true; this.group.add(road);
    const line = new MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    for (const sd of [1, -1]) { const m = new Mesh(ribbon((s) => { const w = sd > 0 ? wl(s) : -wr(s); return sd > 0 ? [w, w - 0.15] : [w + 0.15, w]; }, () => 0.004, 1, 1), line); m.receiveShadow = true; this.group.add(m); }
    const grassT = noiseTex(512, (g, s) => { g.fillStyle = '#46602f'; g.fillRect(0, 0, s, s); for (let i = 0; i < 60000; i++) { const v = Math.random(); g.fillStyle = `rgba(${50 + v * 50},${78 + v * 52},${30 + v * 26},.5)`; g.fillRect(Math.random() * s, Math.random() * s, 1.4, 3); } });
    const grass = new MeshStandardMaterial({ map: grassT, roughness: 1, color: 0xc0c4b0 });
    for (const sd of [1, -1]) { const w = (s: number): number => (sd > 0 ? wl(s) : -wr(s)); const cols = (s: number): number[] => { const b = sd * 60, a = w(s), r = [a, a + sd * 2, a + sd * 10, b, sd * 180]; return sd > 0 ? r.reverse() : r; }; const m = new Mesh(ribbon(cols, (_s, d) => -Math.min(3, Math.max(0, Math.abs(d) - 9) * 0.012) - 0.01, 6, 6), grass); m.receiveShadow = true; this.group.add(m); }
    // pianos
    const kt = noiseTex(64, (g, s) => { g.fillStyle = '#c3221c'; g.fillRect(0, 0, s, s / 2); g.fillStyle = '#e6e6e2'; g.fillRect(0, s / 2, s, s / 2); }); const km = new MeshStandardMaterial({ map: kt, roughness: 0.6 });
    for (const k of geom.kerbs) { const len = (((k.s1 - k.s0) % L) + L) % L, q = Math.max(2, Math.ceil(len / 1)), P: number[] = [], U: number[] = [], I: number[] = []; const p = makePathPoint(), sd = k.side === 'L' ? 1 : -1, m = 6; for (let i = 0; i <= q; i++) { const s = k.s0 + (len * i) / q, w = k.side === 'L' ? wl(s) : wr(s); for (let j = 0; j < m; j++) { const e = (j / (m - 1)) * 1.4; api.trackPoint(s, sd * (w + e), p); P.push(p.pos.x, p.pos.y + 0.055 * Math.sin((e / 1.4) * Math.PI * 0.62) + 0.006, p.pos.z); U.push(j, (len * i) / q / 3); if (i < q && j < m - 1) { const a = i * m + j; if (sd > 0) I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); else I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); const me = new Mesh(g, km); me.receiveShadow = true; this.group.add(me); }
    // muros
    const wt = noiseTex(256, (g, s) => { g.fillStyle = '#9da1a4'; g.fillRect(0, 0, s, s); g.fillStyle = '#23272a'; g.fillRect(0, 0, s, 8); g.fillStyle = '#2f4d86'; g.fillRect(0, 90, s, 76); g.fillStyle = '#e8eaec'; g.font = '700 58px "Archivo Variable",Arial'; g.fillText('PARQUE', 10, 148); }); const wm = new MeshStandardMaterial({ map: wt, roughness: 0.7, side: 2 });
    for (const sd of [1, -1] as const) { const P = new Float32Array((n + 1) * 6), U = new Float32Array((n + 1) * 4), I: number[] = []; const p = makePathPoint(); for (let i = 0; i <= n; i++) { const s = (i / n) * L; let b = api.barrier(s, sd > 0 ? 'L' : 'R'); b = Math.min(b, 60); api.trackPoint(s, sd * b, p); const y = p.pos.y - 0.3; P.set([p.pos.x, y, p.pos.z, p.pos.x, y + 1.3, p.pos.z], i * 6); U.set([(s / 4) * sd, 0, (s / 4) * sd, 1], i * 4); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('uv', new BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new Mesh(g, wm); m.castShadow = m.receiveShadow = true; this.group.add(m); }
    // calle de boxes
    { const P: number[] = [], U: number[] = [], I: number[] = [], p = makePathPoint(), q = Math.floor(geom.pit.lengthM / 4), sd = api.pitLane.side; for (let i = 0; i <= q; i++) { const s = (i / q) * geom.pit.lengthM; [6.5, 8.4].forEach((_, j) => { const d = j === 0 ? sd * 8.4 : -sd * 3.6; api.pitPoint(s, d, p); P.push(p.pos.x, p.pos.y + 0.012, p.pos.z); U.push(d / 4, s / 4); }); if (i < q) { const a = i * 2; if (sd > 0) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); const m = new Mesh(g, this.road); m.receiveShadow = true; this.group.add(m); }
    // cielo
    this.skyMat = new ShaderMaterial({ side: BackSide, depthWrite: false, depthTest: false, uniforms: { uSun: { value: new Vector3() }, uDay: { value: 1 }, uCloud: { value: 0.2 }, uLights: { value: 1 } }, vertexShader: 'varying vec3 p; void main(){ p = position; vec4 q = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = q.xyww; }', fragmentShader: /* glsl */ `varying vec3 p; uniform vec3 uSun; uniform float uDay, uCloud, uLights; float h(vec2 a){ return fract(sin(dot(a, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 a){ vec2 i = floor(a), f = fract(a); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } float fb(vec2 a){ return n(a)*.5+n(a*2.1)*.26+n(a*4.3)*.14+n(a*8.7)*.08; }
      void main(){ vec3 d = normalize(p); float y = max(d.y, 0.); vec3 hz = mix(vec3(.62,.7,.78), vec3(.5,.52,.55), uCloud), ze = mix(vec3(.12,.27,.62), vec3(.3,.33,.37), uCloud); vec3 c = mix(ze, hz, exp(-y * 4.2)); float s = max(dot(d, uSun), 0.); c += (1. - uCloud) * (vec3(1., .86, .62) * pow(s, 24.) * .35 + vec3(60.) * smoothstep(.99955, .9998, s));
        vec2 q = d.xz / (y + .16); float cl = smoothstep(.62 - uCloud * .4, .95 - uCloud * .3, fb(q * 1.3)); c = mix(c, mix(vec3(1.05), vec3(.42), uCloud) , cl * smoothstep(0., .14, d.y) * .85); vec3 ni = mix(vec3(.004,.006,.012), vec3(.02,.018,.016), exp(-y * 7.)); c = mix(ni, c, uDay);
        if (uLights > .5 && uDay < .5) { float a = atan(d.x, d.z); float t = fract(a * 9.55 / 1.); float m = smoothstep(.1, .03, abs(t - .5)) * smoothstep(.03, .012, abs(d.y - .2)); c += vec3(38., 40., 42.) * m * (1. - uDay); }
        if (d.y < 0.) c = mix(c, mix(vec3(.03), vec3(.13, .14, .12), uDay), smoothstep(0., -.03, d.y)); gl_FragColor = vec4(c, 1.); }` });
    this.sky = new Mesh(new SphereGeometry(10, 48, 24), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.group.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0002; this.sun.shadow.normalBias = 0.03; this.group.add(this.sun, this.sun.target, this.hemi); scene.add(this.group); scene.fog = new FogExp2(0x9aa7b4, 0.0006);
  }
  /** centro de la sombra y clima */
  update(cam: Camera, focus: Vector3, sk: SimpleSky, wetness: number, reach = 45): void {
    this.sky.position.copy(cam.position); const day = sk.daylight, dir = new Vector3(0.45, 0.35 + 0.35 * day, 0.62).normalize(); this.skyMat.uniforms.uSun!.value.copy(dir); this.skyMat.uniforms.uDay!.value = day; this.skyMat.uniforms.uCloud!.value = Math.max(sk.cloud, Math.min(1, sk.rain));
    const over = Math.max(sk.cloud, Math.min(1, sk.rain)); this.sun.color.set(day > 0.5 ? 0xfff1dc : 0xe8f0ff); this.sun.intensity = day > 0.4 ? 3.6 * (1 - over * 0.86) : 1.6; const sd = day > 0.4 ? dir : new Vector3(0.3, 0.9, 0.25).normalize(); this.sun.position.copy(focus).addScaledVector(sd, 90); this.sun.target.position.copy(focus); this.hemi.intensity = day > 0.4 ? 0.15 : 0.35; Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 5, far: 220 }); this.sun.shadow.camera.updateProjectionMatrix();
    this.road.roughness = 0.86 - wetness * 0.66; this.road.color.setScalar(0.72 - wetness * 0.3); const fog = this.scene.fog as FogExp2; fog.color.copy(new Color(0.62, 0.68, 0.74).multiplyScalar(day * (1 - over * 0.25)).add(new Color(0.01, 0.011, 0.014))); fog.density = 0.0005 + Math.min(1, sk.rain / 4) * 0.0028;
    const key = `${day.toFixed(1)}|${over.toFixed(1)}`; if (key !== this.key) { this.key = key; const g = new PMREMGenerator(this.renderer), s = new Scene(); const m = new Mesh(this.sky.geometry, this.skyMat); s.add(m); const old = this.env; this.env = g.fromScene(s, 0, 0.1, 50); g.dispose(); old?.dispose(); this.scene.environment = this.env.texture; }
  }
  dispose(): void { this.group.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); const mt = m.material as MeshStandardMaterial; mt.map?.dispose(); mt.dispose(); } }); this.env?.dispose(); this.group.removeFromParent(); this.scene.environment = null; }
}
