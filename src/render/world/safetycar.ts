/** Safety Car: cupé deportivo propio, sin marca, con barra de luces. Sigue a `frame.sc`. */
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, BoxGeometry, Vector3, type Object3D } from 'three';
import { gltfLoader } from '../cars/carModel';
import type { SessionFrame } from '@core/types/session';
import type { TrackApi } from './api';
import type { Shared } from './materials';
import { floodPatch } from './night';
import { makePathPoint } from './path';
import { canvasTexture } from './textures';

const lerpT = (t: [number, number][], x: number): number => { for (let i = 1; i < t.length; i++) if (x <= t[i]![0]) { const a = t[i - 1]!, b = t[i]!, k = Math.max(0, (x - a[0]) / (b[0] - a[0])), e = k * k * (3 - 2 * k); return a[1] + (b[1] - a[1]) * e; } return t[t.length - 1]![1]; };
/** superficie por secciones: ancho, piso y techo según z; `ex` = qué tan cuadrada es la sección */
function loft(z0: number, z1: number, n: number, w: (z: number) => number, lo: (z: number) => number, hi: (z: number) => number, ex: number, col: (u: number, z: number, v: number) => [number, number, number]): BufferGeometry {
  const m = 22, P: number[] = [], C: number[] = [], I: number[] = []; for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n, a = w(z), l = lo(z), h = hi(z); for (let j = 0; j <= m; j++) { const t = (j / m) * Math.PI, c = Math.cos(t), s = Math.sin(t); const x = a * Math.sign(c) * Math.pow(Math.abs(c), 2 / ex), y = l + (h - l) * Math.pow(s, 2 / ex); P.push(x, y, z); C.push(...col(j / m, z, (y - l) / Math.max(0.01, h - l))); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } for (const e of [0, n]) { const o = P.length / 3, z = z0 + ((z1 - z0) * e) / n, y = (lo(z) + hi(z)) / 2; P.push(0, y, z); C.push(...col(0.5, z, 0.5)); const r = e * (m + 1); for (let j = 0; j < m; j++) if (e) I.push(o, r + j + 1, r + j); else I.push(o, r + j, r + j + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export class SafetyCar {
  readonly group = new Group(); private bar: MeshBasicMaterial[] = []; private tail: MeshBasicMaterial; private wheels: Object3D[] = []; private p = makePathPoint(); private m = new Matrix4(); private f = new Vector3(); private s = -1; private out = 0; private roll = 0; private lastS = -1; private dead = false;
  constructor(private api: TrackApi, S: Shared, base: string = import.meta.env.BASE_URL) {
    this.group.name = 'safety-car'; this.group.visible = false; const lit = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]): MeshStandardMaterial => { const m = new MeshStandardMaterial(o); m.onBeforeCompile = (s) => floodPatch(s, S); m.customProgramCacheKey = () => `sc${m.map ? 1 : 0}`; return m; };
    const paint = lit({ vertexColors: true, roughness: 0.26, metalness: 0.45, side: DoubleSide }), black = lit({ color: 0x0a0a0b, roughness: 0.6 }), rim = lit({ color: 0x8a8d90, roughness: 0.3, metalness: 0.9 }); const SIL: [number, number, number] = [0.56, 0.58, 0.6], RED: [number, number, number] = [0.5, 0.012, 0.01], BLK: [number, number, number] = [0.012, 0.013, 0.015];
    const add = (g: BufferGeometry, m: MeshStandardMaterial | MeshBasicMaterial, x = 0, y = 0, z = 0): Mesh => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; this.group.add(o); return o; };
    add(loft(-2.3, 2.32, 44, (z) => lerpT([[-2.3, 0.88], [-2.05, 0.97], [-1.3, 1.0], [0, 0.95], [1.3, 0.985], [2.0, 0.93], [2.32, 0.76]], z), (z) => lerpT([[-2.3, 0.42], [-1.8, 0.2], [1.8, 0.16], [2.32, 0.24]], z), (z) => lerpT([[-2.3, 0.95], [-1.5, 0.99], [-0.6, 0.95], [0.8, 0.92], [1.6, 0.83], [2.1, 0.72], [2.32, 0.56]], z), 5.2, (u, z, v) => (v < 0.09 ? BLK : Math.abs(u - 0.5) < 0.07 && z > 0.75 ? RED : v > 0.3 && v < 0.42 && z < 1.7 && z > -2.1 ? RED : SIL)), paint);
    add(loft(-2.0, 0.98, 30, (z) => lerpT([[-2.0, 0.5], [-1.2, 0.72], [-0.3, 0.77], [0.5, 0.76], [0.98, 0.72]], z), () => 0.86, (z) => lerpT([[-2.0, 0.97], [-1.2, 1.19], [-0.35, 1.31], [0.1, 1.29], [0.98, 0.9]], z), 3.3, (_u, z, v) => (z < 0.2 && z > -1.0 && v > 0.86 ? SIL : Math.abs(z + 0.95) < 0.09 ? SIL : BLK)), paint);
    for (const z of [1.42, -1.38]) for (const x of [0.86, -0.86]) { const t = new CylinderGeometry(0.345, 0.345, 0.27, 26); t.rotateZ(Math.PI / 2); const a = new CylinderGeometry(0.405, 0.405, 0.2, 26); a.rotateZ(Math.PI / 2); add(a, black, x * 1.015, 0.36, z); const w = add(t, black, x * 1.03, 0.345, z); const r = new CylinderGeometry(0.245, 0.245, 0.275, 5); r.rotateZ(Math.PI / 2); const q = new Mesh(r, rim); w.add(q); this.wheels.push(w); }
    const silver = lit({ color: 0xc4c6c9, roughness: 0.28, metalness: 0.4 }); add(new BoxGeometry(1.7, 0.27, 0.2), silver, 0, 0.44, -2.16); add(new BoxGeometry(1.7, 0.16, 0.3), black, 0, 0.24, -2.12); add(new BoxGeometry(1.56, 0.24, 0.16), silver, 0, 0.36, 2.2); add(new BoxGeometry(0.9, 0.13, 0.17), black, 0, 0.33, 2.215); for (const x of [-0.965, 0.965]) add(new BoxGeometry(0.07, 0.17, 1.95), black, x, 0.24, 0.02);
    add(new BoxGeometry(1.72, 0.035, 0.3), black, 0, 1.2, -2.16); for (const x of [-0.55, 0.55]) add(new BoxGeometry(0.04, 0.26, 0.18), black, x, 1.07, -2.12); add(new BoxGeometry(1.62, 0.04, 0.3), black, 0, 0.17, 2.14); for (const x of [-0.94, 0.94]) add(new BoxGeometry(0.2, 0.11, 0.12), paint, x, 0.98, 0.62);
    add(new BoxGeometry(1.06, 0.05, 0.2), black, 0, 1.35, -0.3); for (let i = 0; i < 6; i++) { const m = new MeshBasicMaterial({ color: 0x000000 }); this.bar.push(m); add(new BoxGeometry(0.16, 0.085, 0.2), m, (i - 2.5) * 0.172, 1.41, -0.3).castShadow = false; }
    this.tail = new MeshBasicMaterial(); for (const x of [-0.56, 0.56]) add(new BoxGeometry(0.42, 0.055, 0.05), this.tail, x, 0.78, -2.26); const head = new MeshBasicMaterial({ color: new Color(9, 9.4, 10) }); for (const x of [-0.62, 0.62]) { const h = add(new BoxGeometry(0.3, 0.055, 0.1), head, x, 0.62, 2.17); h.rotation.y = x > 0 ? 0.4 : -0.4; }
    const tx = canvasTexture(512, 64, (q) => { q.clearRect(0, 0, 512, 64); q.fillStyle = '#fff'; q.font = 'italic 800 54px "Archivo Variable", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('SAFETY CAR', 256, 34); }, { repeat: false }); const dm = lit({ map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.4 }); for (const s of [1, -1]) { const d = add(new PlaneGeometry(1.7, 0.21), dm, s * 0.985, 0.64, 0.02); d.rotation.y = (s * Math.PI) / 2; d.castShadow = false; } const back = add(new PlaneGeometry(1.0, 0.13), dm, 0, 0.62, -2.315); back.rotation.y = Math.PI; back.castShadow = false;
    // el modelo de Blender (tools/blender/safetycar.py) reemplaza al dibujado por código en cuanto llega
    const viejo = [...this.group.children]; void gltfLoader().loadAsync(`${base}models/safetycar.glb`).then(({ scene }) => {
      if (this.dead) return; const pintar = (o: Object3D, m: MeshBasicMaterial): void => o.traverse((q) => { if (q instanceof Mesh) { (q.material as MeshStandardMaterial).dispose(); q.material = m; q.castShadow = false; } }); this.wheels = [];
      for (const n of [...scene.children]) {
        const i = /^luz_(\d)$/.exec(n.name); if (i) pintar(n, this.bar[+i[1]!]!); else if (n.name === 'tail') pintar(n, this.tail); else if (n.name === 'head') pintar(n, head);
        else n.traverse((q) => { if (!(q instanceof Mesh)) return; const a = q.material as MeshStandardMaterial; q.material = lit({ map: a.map, roughnessMap: a.roughnessMap, metalnessMap: a.metalnessMap, color: a.color, roughness: a.roughness, metalness: a.metalness }); a.dispose(); q.castShadow = q.receiveShadow = true; });
        if (n.name.startsWith('wheel_')) this.wheels.push(n); this.group.add(n);
      }
      for (const o of viejo) { this.group.remove(o); o.traverse((q) => { if (q instanceof Mesh) { q.geometry.dispose(); const m = q.material as MeshStandardMaterial; if (m !== (head as unknown) && m !== (this.tail as unknown) && !this.bar.includes(m as unknown as MeshBasicMaterial)) { m.map?.dispose(); m.dispose(); } } }); }
    }).catch(() => undefined);
  }
  update(f: SessionFrame | null, dt: number, time: number, expo: number): void {
    const sc = f?.sc; if (!sc?.active) { this.group.visible = false; this.s = -1; return; } const L = this.api.length; // el motor avisa cada 0,1 s: se avanza con la velocidad y se corrige suave
    if (this.s < 0) this.s = sc.s; if (sc.s !== this.lastS) { this.lastS = sc.s; this.out = 0; } else this.out += dt; let e = sc.s + sc.v * Math.min(0.1, this.out) - (this.s + sc.v * dt); e -= Math.round(e / L) * L; this.s = (((this.s + sc.v * dt + (Math.abs(e) > 40 ? e : e * Math.min(1, dt * 5))) % L) + L) % L;
    this.api.trackPoint(this.s, sc.d, this.p); const { pos, tan, left, up } = this.p; this.f.copy(tan); this.m.makeBasis(left, up, this.f); this.group.quaternion.setFromRotationMatrix(this.m); this.group.position.copy(pos); this.group.visible = true; this.roll += (sc.v * dt) / 0.345; for (const w of this.wheels) w.rotation.x = this.roll;
    const k = 1.6 / Math.max(0.3, expo), ph = Math.floor(time * 7); this.bar.forEach((b, i) => { const on = !sc.ending && ((i < 3 ? 0 : 1) === ph % 2 || (i + ph) % 5 === 0); b.color.setRGB(on ? 9 * k + 0.4 : 0.1, on ? 3.4 * k + 0.15 : 0.035, 0.01); }); this.tail.color.setRGB(1.8 * k + 0.2, 0.02, 0.015);
  }
  dispose(): void { this.dead = true; this.group.traverse((q) => { if (q instanceof Mesh) { q.geometry.dispose(); const m = q.material as MeshStandardMaterial; m.map?.dispose(); m.roughnessMap?.dispose(); m.metalnessMap?.dispose(); m.dispose(); } }); }
}
