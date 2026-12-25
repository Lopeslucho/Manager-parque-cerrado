/** Pasto con hojas cerca de lo que mira la cámara (niveles alta y ultra). Tramos de 40 m por costado, armados cuando hacen falta y reciclados. */
import { BufferAttribute, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshStandardMaterial, type PerspectiveCamera, Sphere, Vector3 } from 'three';
import type { TrackApi } from './api';
import { GROUND_PARS, grassCol, patchMaterial, type Shared } from './materials';
import { makePathPoint } from './path';
import type { TrackStyle } from './style';
import { rng } from './textures';

const STEP = 40, KEEP = 72;
interface Chunk { mesh: Mesh; used: number; n: number }
export class Grass {
  readonly group = new Group(); private blade: InstancedBufferGeometry; private mat: MeshStandardMaterial; private chunks = new Map<number, Chunk | null>(); private mids: Vector3[] = []; private uR = { value: 45 }; private frame = 0; private n: number; private p = makePathPoint();
  constructor(private api: TrackApi, S: Shared, st: TrackStyle, private reach: number, private density: number, private seed: number) {
    this.group.name = 'pasto'; this.n = Math.ceil(api.length / STEP); for (let i = 0; i < this.n; i++) { api.trackPoint(Math.min(api.length - 1, (i + 0.5) * STEP), 0, this.p); this.mids.push(this.p.pos.clone()); }
    // mata: 6 hojas de un triángulo, curvadas hacia afuera
    const P: number[] = [], K: number[] = [], R = rng(7); for (let b = 0; b < 6; b++) { const a = (b / 6) * 6.283 + R() * 0.9, r = 0.015 + R() * 0.075, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 0.009 + R() * 0.006, t = a + 1.57, h = 0.7 + R() * 0.5, o = 0.02 + R() * 0.045; P.push(x - Math.cos(t) * w, -0.01, z - Math.sin(t) * w, x + Math.cos(t) * w, -0.01, z + Math.sin(t) * w, x + Math.cos(a) * o, h * 0.075, z + Math.sin(a) * o); K.push(0, 0, 1); }
    const g = (this.blade = new InstancedBufferGeometry()); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aTip', new BufferAttribute(new Float32Array(K), 1));
    this.mat = patchMaterial(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: 2 }), { key: 'pasto', uniforms: { ...S, uGrass: { value: grassCol(st.grass) }, uDryG: { value: st.dry }, uReach: this.uR },
      vPars: 'attribute vec4 iP; attribute float aTip; uniform float uTime, uReach; varying vec3 vWp; varying float vTip, vSd;', vMain: /* glsl */ `{ float sd = fract(iP.w), an = sd * 6.2832; float ca = cos(an), sa = sin(an); vec3 o = (modelMatrix * vec4(iP.xyz, 1.)).xyz; float k = smoothstep(uReach, uReach * .55, distance(o, cameraPosition)); float hh = (.7 + .3 * floor(iP.w) / 8.) * k; transformed.xz = mat2(ca, sa, -sa, ca) * transformed.xz * (1. + .7 * (1. - k)); transformed.y *= hh; float wnd = sin(uTime * 2.3 + o.x * .35 + o.z * .21) * .5 + sin(uTime * 5.1 + o.x * 1.7) * .22; transformed.x += aTip * aTip * wnd * .012; transformed += iP.xyz; vTip = aTip; vSd = sd; vWp = (modelMatrix * vec4(transformed, 1.)).xyz; }`,
      fPars: `${GROUND_PARS} uniform vec3 uGrass; uniform float uDryG; varying float vTip, vSd;`, color: /* glsl */ `{ vec2 wp = vWp.xz; vec4 N1 = nz(wp / 83.), N2 = nz(wp / 11.); vec3 b = mix(uGrass, vec3(.33, .27, .11), clamp(uDryG * (.35 + 1.1 * N1.g) + step(.86, vSd) * .45, 0., 1.)); b *= .72 + .34 * N1.r + .22 * N2.g; diffuseColor.rgb = b * mix(.62, 1.42, vTip) * (.85 + .3 * fract(vSd * 7.)) * (1. - .25 * uWet); }`,
      rough: 'roughnessFactor = mix(.85, .45, uWet);', normal: 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);' });
    this.mat.customProgramCacheKey = () => 'pasto';
  }
  private build(i: number, side: 1 | -1): Mesh | null {
    const { api } = this, L = api.length, C = side > 0 ? api.corridor.L : api.corridor.R, sd = side > 0 ? 'L' : 'R', R = rng(this.seed + i * 2 + (side > 0 ? 1 : 0)), O = this.mids[i]!, v: number[] = []; const p = this.p, N = Math.round(5200 * this.density);
    for (let k = 0; k < N; k++) { const s = (i + R()) * STEP; if (s >= L) continue; const j = Math.min(C.type.length - 1, Math.round(s / api.corridor.step) % api.corridor.n), t = C.type[j]!, hw = api.halfWidth(s, sd), lim = Math.min(api.corridor.limit(s, sd) - hw - 0.2, 17); const e0 = 0.42 + (C.kerb[j]! > 0.02 ? C.kerbW[j]! : 0); const e1 = t === 1 ? lim : Math.min(lim, 1.75); const u = R(); if (e1 <= e0) continue; const e = e0 + (e1 - e0) * (t === 1 ? u * Math.sqrt(u) : u); if (t !== 1 && R() > 0.32) continue; const d = side * (hw + e); api.trackPoint(s, side * hw, p); const lx = p.left.x * side, lz = p.left.z * side, h = Math.hypot(lx, lz) || 1, x = p.pos.x + (lx / h) * e, z = p.pos.z + (lz / h) * e; if (C.zone[j] && api.corridor.pitCover(x, z) > -0.35) continue; const bar = api.barrier(s, sd) - hw; if (Math.abs(e - bar) < 0.3 || (e > bar && e > bar + 1.2)) continue; v.push(x - O.x, api.corridor.baseY(s, d) - O.y, z - O.z, Math.floor(R() * 8) + R() * 0.999); }
    if (v.length < 80) return null; const g = new InstancedBufferGeometry(); for (const a of ['position', 'normal', 'aTip']) g.setAttribute(a, this.blade.getAttribute(a)); g.setAttribute('iP', new InstancedBufferAttribute(new Float32Array(v), 4)); g.instanceCount = v.length / 4; g.boundingSphere = new Sphere(new Vector3(), 36); const m = new Mesh(g, this.mat); m.position.copy(O); m.receiveShadow = true; m.name = 'pasto'; this.group.add(m); return m;
  }
  update(cam: PerspectiveCamera, focus: Vector3): void {
    this.frame++; const z = Math.min(5, Math.max(1, 0.42 / Math.tan((cam.fov * Math.PI) / 360))); const R = this.reach * z; this.uR.value = R; let left = this.frame < 3 ? 60 : 2; const near: { k: number; d: number }[] = []; for (let i = 0; i < this.n; i++) { const m = this.mids[i]!, d = m.distanceTo(cam.position); if (d > R + 26) continue; for (const s of [0, 1]) near.push({ k: i * 2 + s, d: Math.min(d, m.distanceTo(focus) * 0.8) }); } near.sort((a, b) => a.d - b.d); near.length = Math.min(near.length, 34);
    for (const c of this.chunks.values()) if (c) c.mesh.visible = false; for (const q of near) { let c = this.chunks.get(q.k); if (c === undefined) { if (left-- <= 0) continue; const m = this.build(q.k >> 1, q.k & 1 ? 1 : -1); c = m ? { mesh: m, used: 0, n: (m.geometry as InstancedBufferGeometry).instanceCount } : null; this.chunks.set(q.k, c); } if (c) { c.used = this.frame; c.mesh.visible = true; (c.mesh.geometry as InstancedBufferGeometry).instanceCount = Math.round(c.n * Math.max(0.22, 1 - (0.9 * q.d) / R)); } }
    if (this.chunks.size > KEEP * 2) for (const [k, c] of this.chunks) { if (c && this.frame - c.used < 300) continue; if (c) { c.mesh.removeFromParent(); c.mesh.geometry.dispose(); } this.chunks.delete(k); if (this.chunks.size <= KEEP) break; }
  }
  dispose(): void { this.group.removeFromParent(); for (const c of this.chunks.values()) c?.mesh.geometry.dispose(); this.blade.dispose(); this.mat.dispose(); }
}
