/** Terreno: altura continua en todo el mundo y mallas por anillos. Cerca de la pista manda el trazado; lejos, el relieve real si el circuito lo trae. */
import { BufferAttribute, BufferGeometry, Group, Mesh, type Material } from 'three';
import type { TrackApi } from './api';

export interface HeightGrid { /** semilado en m */ half: number; n: number; /** fila 0 = norte (z = −half) */ h: Float32Array }
export const sampleGrid = (g: HeightGrid, x: number, z: number): number => { const u = Math.min(g.n - 1.001, Math.max(0, ((x + g.half) / (2 * g.half)) * (g.n - 1))), v = Math.min(g.n - 1.001, Math.max(0, ((z + g.half) / (2 * g.half)) * (g.n - 1))); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * g.n + i; return (g.h[k]! * (1 - a) + g.h[k + 1]! * a) * (1 - b) + (g.h[k + g.n]! * (1 - a) + g.h[k + g.n + 1]! * a) * b; };
const sm = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export class Terrain {
  private cell = 5; private x0: number; private z0: number; private nx: number; private nz: number; private y: Float32Array; private dist: Float32Array;
  constructor(private api: TrackApi, private near: HeightGrid | null, private far: HeightGrid | null) {
    const g = api.geom, R = 170, pad = R + 10; const b = g.bbox; this.x0 = Math.min(b[0]!, ...g.pit.x) - pad; this.z0 = Math.min(b[1]!, ...g.pit.z) - pad; this.nx = Math.ceil((Math.max(b[2]!, ...g.pit.x) + pad - this.x0) / this.cell) + 1; this.nz = Math.ceil((Math.max(b[3]!, ...g.pit.z) + pad - this.z0) / this.cell) + 1;
    const N = this.nx * this.nz, wy = new Float64Array(N), w = new Float64Array(N); this.dist = new Float32Array(N).fill(1e4); const k = Math.ceil(R / this.cell);
    const splat = (x: number, y: number, z: number): void => { const ci = Math.round((x - this.x0) / this.cell), cj = Math.round((z - this.z0) / this.cell); for (let j = Math.max(0, cj - k); j <= Math.min(this.nz - 1, cj + k); j++) for (let i = Math.max(0, ci - k); i <= Math.min(this.nx - 1, ci + k); i++) { const dx = this.x0 + i * this.cell - x, dz = this.z0 + j * this.cell - z, d2 = dx * dx + dz * dz; if (d2 > R * R) continue; const q = j * this.nx + i, f = 1 / ((d2 + 6) * (d2 + 6)); wy[q]! += f * y; w[q]! += f; const d = Math.sqrt(d2); if (d < this.dist[q]!) this.dist[q] = d; } };
    for (let i = 0; i < g.n; i += 2) splat(g.x[i]!, g.y[i]!, g.z[i]!); const pn = g.pit.x.length; const every = Math.max(1, Math.round(9 / (g.pit.lengthM / pn))); for (let i = 0; i < pn; i += every) splat(g.pit.x[i]!, g.pit.y[i]!, g.pit.z[i]!);
    this.y = new Float32Array(N); let mean = 0; for (const v of g.y) mean += v; mean /= g.n; this.mean = mean; for (let q = 0; q < N; q++) this.y[q] = w[q]! > 0 ? wy[q]! / w[q]! : mean;
  }
  private mean: number;
  /** altura del suelo sin asfalto ni escapatorias */
  height = (x: number, z: number): number => {
    const u = (x - this.x0) / this.cell, v = (z - this.z0) / this.cell; const D = this.near && Math.abs(x) < this.near.half && Math.abs(z) < this.near.half ? sampleGrid(this.near, x, z) : this.far ? sampleGrid(this.far, x, z) : null;
    if (u < 0 || v < 0 || u >= this.nx - 1 || v >= this.nz - 1) return D ?? this.mean - 0.5; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * this.nx + i; const f = (A: Float32Array): number => (A[q]! * (1 - a) + A[q + 1]! * a) * (1 - b) + (A[q + this.nx]! * (1 - a) + A[q + this.nx + 1]! * a) * b; const y = f(this.y), d = f(this.dist); const t = D === null ? sm((d - 60) / 100) : sm((d - 26) / 70); return y * (1 - t) + (D ?? this.mean - 0.5) * t;
  };
  /** m hacia adentro de lo que ya cubren las mallas de pista y boxes (negativo = afuera) */
  private covered(x: number, z: number): number { const l = this.api.locate(x, z, 110); let c = -1e3; if (l) c = this.api.corridor.limit(l.s, l.d >= 0 ? 'L' : 'R') - Math.abs(l.d); return c; }
  build(m: Material, cell: number, farMat: Material | null, waterAt: ((x: number, z: number) => boolean) | null): Group {
    void waterAt; const G = new Group(); G.name = 'terreno'; const b = this.api.geom.bbox, P = 260, H = this.near?.half ?? 2600; const rx0 = Math.floor((b[0]! - P) / 64) * 64, rz0 = Math.floor((b[1]! - P) / 64) * 64, rx1 = Math.ceil((b[2]! + P) / 64) * 64, rz1 = Math.ceil((b[3]! + P) / 64) * 64;
    const patch = (x0: number, z0: number, x1: number, z1: number, c: number, mt: Material, press: boolean, skirt: number, hole?: [number, number, number, number]): void => {
      const nx = Math.max(1, Math.round((x1 - x0) / c)), nz = Math.max(1, Math.round((z1 - z0) / c)), W = nx + 1; const pos = new Float32Array((nx + 1) * (nz + 1) * 3), nor = new Float32Array(pos.length), idx: number[] = []; const hy = (x: number, z: number): number => this.height(x, z);
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, q = (j * W + i) * 3; let y = hy(x, z); const e = Math.max(4, c * 0.6); const dx = hy(x + e, z) - hy(x - e, z), dz = hy(x, z + e) - hy(x, z - e), l = Math.hypot(dx, 2 * e, dz); nor[q] = -dx / l; nor[q + 1] = (2 * e) / l; nor[q + 2] = -dz / l; if (press) { const cv = Math.max(this.covered(x, z), this.pitCover(x, z)); y -= 0.05 + 1.5 * sm((cv + 1) / (c * 1.3)); } else y -= skirt; pos[q] = x; pos[q + 1] = y; pos[q + 2] = z; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (hole) { const xa = x0 + ((x1 - x0) * i) / nx, xb = x0 + ((x1 - x0) * (i + 1)) / nx, za = z0 + ((z1 - z0) * j) / nz, zb = z0 + ((z1 - z0) * (j + 1)) / nz; if (xa >= hole[0] - 0.1 && xb <= hole[2] + 0.1 && za >= hole[1] - 0.1 && zb <= hole[3] + 0.1) continue; } const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
      if (!idx.length) return; const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setIndex((nx + 1) * (nz + 1) > 65535 ? new BufferAttribute(new Uint32Array(idx), 1) : new BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); const me = new Mesh(g, mt); me.receiveShadow = true; me.matrixAutoUpdate = false; me.name = 'terreno'; G.add(me);
    };
    const T = 512; for (let x = rx0; x < rx1; x += T) for (let z = rz0; z < rz1; z += T) patch(x, z, Math.min(rx1, x + T), Math.min(rz1, z + T), cell, m, true, 0);
    const mc = 32, mx0 = Math.min(rx0, -Math.floor(H / 64) * 64), mz0 = Math.min(rz0, -Math.floor(H / 64) * 64), mx1 = Math.max(rx1, Math.floor(H / 64) * 64), mz1 = Math.max(rz1, Math.floor(H / 64) * 64); const nq = 3; for (let i = 0; i < nq; i++) for (let j = 0; j < nq; j++) { const q = (a: number, b2: number, k: number): number => Math.round((a + ((b2 - a) * k) / nq) / 32) * 32; patch(q(mx0, mx1, i), q(mz0, mz1, j), q(mx0, mx1, i + 1), q(mz0, mz1, j + 1), mc, m, false, 0.25, [rx0, rz0, rx1, rz1]); }
    const FH = this.far?.half ?? 9000; const fc = 160, f0 = -Math.floor(FH / fc) * fc; const hx0 = Math.ceil(mx0 / fc) * fc, hz0 = Math.ceil(mz0 / fc) * fc, hx1 = Math.floor(mx1 / fc) * fc, hz1 = Math.floor(mz1 / fc) * fc; patch(f0, f0, -f0, -f0, fc, farMat ?? m, false, 1.5, [hx0, hz0, hx1, hz1]); return G;
  }
  pitCover = (x: number, z: number): number => { void x; void z; return -1e3; };
}
