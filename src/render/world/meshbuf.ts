/** Acumulador de geometría: junta muchas piezas en una sola malla. */
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
const a = new Vector3(), b = new Vector3(), n = new Vector3();
export class MeshBuf {
  p: number[] = []; n: number[] = []; uv: number[] = []; idx: number[] = []; extra: Record<string, { size: number; v: number[] }> = {};
  constructor(extra: Record<string, number> = {}) { for (const k in extra) this.extra[k] = { size: extra[k]!, v: [] }; }
  get count(): number { return this.p.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, w = 0, ...ex: number[][]): number { const i = this.p.length / 3; this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w); let k = 0; for (const e in this.extra) this.extra[e]!.v.push(...(ex[k++] ?? new Array(this.extra[e]!.size).fill(0))); return i; }
  tri(i: number, j: number, k: number): void { this.idx.push(i, j, k); }
  quad(i: number, j: number, k: number, l: number): void { this.idx.push(i, j, k, i, k, l); }
  /** cuadrilátero plano con normal propia, en orden antihorario visto de frente */
  face(A: Vector3, B: Vector3, C: Vector3, D: Vector3, u0 = 0, v0 = 0, u1 = 1, v1 = 1, ...ex: number[][]): void { a.subVectors(B, A); b.subVectors(D, A); n.crossVectors(a, b).normalize(); const i = this.v(A.x, A.y, A.z, n.x, n.y, n.z, u0, v0, ...ex); this.v(B.x, B.y, B.z, n.x, n.y, n.z, u1, v0, ...ex); this.v(C.x, C.y, C.z, n.x, n.y, n.z, u1, v1, ...ex); this.v(D.x, D.y, D.z, n.x, n.y, n.z, u0, v1, ...ex); this.quad(i, i + 1, i + 2, i + 3); }
  /** triángulos de un polígono horizontal, siempre mirando hacia arriba */
  up(tris: number[][], o: number): void { const P = this.p; for (const t of tris) { const a = o + t[0]!, b = o + t[1]!, c = o + t[2]!; const s = (P[b * 3 + 2]! - P[a * 3 + 2]!) * (P[c * 3]! - P[a * 3]!) - (P[b * 3]! - P[a * 3]!) * (P[c * 3 + 2]! - P[a * 3 + 2]!); if (s > 0) this.tri(a, b, c); else this.tri(a, c, b); } }
  /** caja orientada: centro de la base, eje largo t, izquierda l; medidas en m */
  box(o: Vector3, t: Vector3, l: Vector3, len: number, h: number, w: number, ex: number[][] = [], faces = 'tslfb', uvm = 1): void {
    const hx = len / 2, hw = w / 2; const P = (s: number, q: number, y: number): Vector3 => new Vector3(o.x + t.x * s * hx + l.x * q * hw, o.y + y, o.z + t.z * s * hx + l.z * q * hw); const U = len / uvm, V = h / uvm, W = w / uvm;
    if (faces.includes('l')) this.face(P(1, 1, 0), P(-1, 1, 0), P(-1, 1, h), P(1, 1, h), 0, 0, U, V, ...ex);
    if (faces.includes('s')) this.face(P(-1, -1, 0), P(1, -1, 0), P(1, -1, h), P(-1, -1, h), 0, 0, U, V, ...ex);
    if (faces.includes('f')) this.face(P(1, -1, 0), P(1, 1, 0), P(1, 1, h), P(1, -1, h), 0, 0, W, V, ...ex);
    if (faces.includes('b')) this.face(P(-1, 1, 0), P(-1, -1, 0), P(-1, -1, h), P(-1, 1, h), 0, 0, W, V, ...ex);
    if (faces.includes('t')) this.face(P(-1, -1, h), P(1, -1, h), P(1, 1, h), P(-1, 1, h), 0, 0, U, W, ...ex);
    if (faces.includes('u')) this.face(P(-1, 1, 0), P(1, 1, 0), P(1, -1, 0), P(-1, -1, 0), 0, 0, U, W, ...ex);
  }
  geometry(smooth = false): BufferGeometry {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2)); for (const k in this.extra) g.setAttribute(k, new BufferAttribute(new Float32Array(this.extra[k]!.v), this.extra[k]!.size));
    g.setIndex(this.count > 65535 ? new BufferAttribute(new Uint32Array(this.idx), 1) : new BufferAttribute(new Uint16Array(this.idx), 1)); if (smooth) g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
}
