/**
 * Qué tapa la vista de una cámara de TV: muros de edificios, tribunas, puentes, barreras y relieve.
 * Los triángulos casi verticales cerca de la pista se pasan una vez a una grilla (piso y tope de muro por celda) y cada línea de vista se recorre a pasos cortos.
 */
import { Matrix4, Vector3, type Mesh, type Object3D } from 'three';
import type { TrackApi } from './api';
import { makePathPoint } from './path';

const CELL = 1.5, NEAR = 85;
export class Sight {
  private x0: number; private z0: number; private nx: number; private nz: number; private lo: Float32Array; private hi: Float32Array;
  constructor(private api: TrackApi, roots: Object3D[], private height: (x: number, z: number) => number) {
    const b = api.geom.bbox, P = NEAR + 10; this.x0 = b[0]! - P; this.z0 = b[1]! - P; this.nx = Math.ceil((b[2]! + P - this.x0) / CELL); this.nz = Math.ceil((b[3]! + P - this.z0) / CELL); const N = this.nx * this.nz; this.lo = new Float32Array(N).fill(1e6); this.hi = new Float32Array(N).fill(-1e6);
    // sólo interesa lo que está cerca de la pista: máscara gruesa de 24 m
    const G = 24, gx = Math.ceil((this.nx * CELL) / G) + 1, gz = Math.ceil((this.nz * CELL) / G) + 1, near = new Uint8Array(gx * gz), p = makePathPoint(), k = Math.ceil(NEAR / G); for (let s = 0; s < api.length; s += 12) { api.trackPoint(s, 0, p); const i = Math.floor((p.pos.x - this.x0) / G), j = Math.floor((p.pos.z - this.z0) / G); for (let v = Math.max(0, j - k); v <= Math.min(gz - 1, j + k); v++) for (let u = Math.max(0, i - k); u <= Math.min(gx - 1, i + k); u++) near[v * gx + u] = 1; }
    const a = new Vector3(), c = new Vector3(), d = new Vector3(), M = new Matrix4(); for (const r of roots) r.traverse((o) => { const m = o as Mesh; if (!m.isMesh || m.name === 'alambrado' || (m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh || !m.geometry.index) return; m.updateWorldMatrix(true, false); const id = m.matrixWorld.equals(M), pos = m.geometry.getAttribute('position'), ix = m.geometry.index.array; const get = (i: number, v: Vector3): Vector3 => { v.fromBufferAttribute(pos, i); return id ? v : v.applyMatrix4(m.matrixWorld); };
      for (let i = 0; i < ix.length; i += 3) { get(ix[i]!, a); const u = Math.floor((a.x - this.x0) / G), v = Math.floor((a.z - this.z0) / G); if (u < 0 || v < 0 || u >= gx || v >= gz || !near[v * gx + u]) continue; get(ix[i + 1]!, c); get(ix[i + 2]!, d); const y0 = Math.min(a.y, c.y, d.y), y1 = Math.max(a.y, c.y, d.y); if (y1 - y0 < 0.12) continue; const e1x = c.x - a.x, e1y = c.y - a.y, e1z = c.z - a.z, e2x = d.x - a.x, e2y = d.y - a.y, e2z = d.z - a.z, ny = e1z * e2x - e1x * e2z, nn = Math.hypot(e1y * e2z - e1z * e2y, ny, e1x * e2y - e1y * e2x); if (Math.max(Math.hypot(e1x, e1z), Math.hypot(e2x, e2z)) < 0.4) continue; /* postes del alambrado */ if (nn < 0.05 || Math.abs(ny) > nn * 0.5) continue; this.line(a, c, y0, y1); this.line(c, d, y0, y1); this.line(d, a, y0, y1); } });
  }
  private line(a: Vector3, b: Vector3, y0: number, y1: number): void { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 1.1)); for (let i = 0; i <= n; i++) { const u = Math.floor((a.x + ((b.x - a.x) * i) / n - this.x0) / CELL), v = Math.floor((a.z + ((b.z - a.z) * i) / n - this.z0) / CELL); if (u < 0 || v < 0 || u >= this.nx || v >= this.nz) continue; const q = v * this.nx + u; if (y0 < this.lo[q]!) this.lo[q] = y0; if (y1 > this.hi[q]!) this.hi[q] = y1; } }
  blocked(a: Vector3, b: Vector3): boolean {
    const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 1.1), d0 = a.y - this.height(a.x, a.z) < 2 ? 4 : 1.2; /* al ras, el muro de al lado comparte celda */ for (let i = 1; i < n; i++) { const d = (i / n) * l; if (l - d < 1.5) break; const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; if (d > d0) { const u = Math.floor((x - this.x0) / CELL), v = Math.floor((z - this.z0) / CELL); if (u >= 0 && v >= 0 && u < this.nx && v < this.nz) { const q = v * this.nx + u; if (y > this.lo[q]! - 0.05 && y < this.hi[q]! + 0.05) return true; } } if (i % 4 === 0 && l - d > 6 && this.api.heightAt(x, z) > y + 0.1) return true; } return false;
  }
  private p = makePathPoint(); private t = new Vector3();
  /** el pedazo de s0-s1 que se ve seguido desde ahí, y qué parte del total es; null si no alcanza para una toma */
  clip(eye: Vector3, s0: number, s1: number): { s0: number; s1: number; k: number } | null {
    if (this.height(eye.x, eye.z) > eye.y - 0.1 && this.api.heightAt(eye.x, eye.z) > eye.y - 0.1) return null; const L = this.api.length, len = (((s1 - s0) % L) + L) % L, n = Math.max(4, Math.round(len / 11)), h = len / n, ve = (i: number): boolean => { this.api.trackPoint(s0 + h * (i + 0.5), 0, this.p); this.t.copy(this.p.pos); this.t.y += 0.9; return !this.blocked(eye, this.t); };
    const v = Array.from({ length: n }, (_, i) => ve(i)); for (let i = 1; i < n - 1; i++) if (!v[i] && v[i - 1] && v[i + 1]) v[i] = true; /* un poste o una esquina no cortan la toma */ let a = 0, b = 0; for (let i = 0; i < n; ) { let j = i; while (j < n && v[j]) j++; if (j - i > b - a) { a = i; b = j; } i = Math.max(j, i + 1); } if ((b - a) * h < Math.min(60, len * 0.8)) return null; return { s0: (s0 + a * h + L) % L, s1: (s0 + b * h + L) % L, k: (b - a) / n };
  }
}
