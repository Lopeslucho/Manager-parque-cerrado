/**
 * Muestreo de curvas (pista y calle de boxes) y consultas de cercanía.
 * Ejes: x = este, y = arriba, z = sur. Izquierda de la marcha = (tz, 0, −tx).
 */
import { Vector3 } from 'three';
import type { TrackGeom } from '@core/types/session';

export interface PathPoint {
  /** punto sobre la superficie (asfalto) */
  pos: Vector3;
  /** sentido de marcha, unitario, con la pendiente */
  tan: Vector3;
  /** izquierda de la marcha, unitario, con el peralte */
  left: Vector3;
  /** normal del asfalto */
  up: Vector3;
  /** peralte en radianes, + = borde izquierdo más alto */
  bank: number;
}
export const makePathPoint = (): PathPoint => ({ pos: new Vector3(), tan: new Vector3(), left: new Vector3(), up: new Vector3(), bank: 0 });

const DEG = Math.PI / 180;
const cr = (a: number, b: number, c: number, d: number, t: number): number =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const crd = (a: number, b: number, c: number, d: number, t: number): number =>
  0.5 * (c - a + 2 * t * (2 * a - 5 * b + 4 * c - d) + 3 * t * t * (3 * (b - c) + d - a));

/** Polilínea a paso (casi) uniforme con interpolación de Catmull-Rom. */
export class Path {
  readonly n: number;
  readonly step: number;
  constructor(
    readonly x: ArrayLike<number>, readonly y: ArrayLike<number>, readonly z: ArrayLike<number>,
    readonly length: number, readonly closed: boolean, readonly bankDeg?: ArrayLike<number>,
  ) {
    this.n = x.length;
    this.step = length / (closed ? this.n : Math.max(1, this.n - 1));
  }

  /** índice base y fracción de una distancia */
  private loc(s: number): [number, number] {
    if (this.closed) {
      const u = ((s % this.length) + this.length) % this.length / this.step;
      const i = Math.floor(u);
      return [i % this.n, u - i];
    }
    const u = Math.min(Math.max(s / this.step, 0), this.n - 1.000001);
    const i = Math.floor(u);
    return [i, u - i];
  }
  private at(a: ArrayLike<number>, i: number): number {
    const n = this.n;
    if (this.closed) return a[((i % n) + n) % n]!;
    if (i < 0) return 2 * a[0]! - a[Math.min(n - 1, -i)]!;
    if (i >= n) return 2 * a[n - 1]! - a[Math.max(0, 2 * n - 2 - i)]!;
    return a[i]!;
  }
  /** interpola lineal un arreglo por muestra */
  value(a: ArrayLike<number>, s: number): number {
    const [i, f] = this.loc(s);
    return this.at(a, i) * (1 - f) + this.at(a, i + 1) * f;
  }

  sample(s: number, d: number, out: PathPoint): PathPoint {
    const [i, t] = this.loc(s);
    const { x, y, z } = this;
    const x0 = this.at(x, i - 1), x1 = this.at(x, i), x2 = this.at(x, i + 1), x3 = this.at(x, i + 2);
    const y0 = this.at(y, i - 1), y1 = this.at(y, i), y2 = this.at(y, i + 1), y3 = this.at(y, i + 2);
    const z0 = this.at(z, i - 1), z1 = this.at(z, i), z2 = this.at(z, i + 1), z3 = this.at(z, i + 2);
    out.tan.set(crd(x0, x1, x2, x3, t), crd(y0, y1, y2, y3, t), crd(z0, z1, z2, z3, t)).normalize();
    const h = Math.hypot(out.tan.x, out.tan.z) || 1;
    out.left.set(out.tan.z / h, 0, -out.tan.x / h);
    out.up.crossVectors(out.tan, out.left).normalize();
    const b = this.bankDeg ? (this.at(this.bankDeg, i) * (1 - t) + this.at(this.bankDeg, i + 1) * t) * DEG : 0;
    out.bank = b;
    if (b !== 0) {
      const c = Math.cos(b), sn = Math.sin(b);
      const lx = out.left.x, ly = out.left.y, lz = out.left.z;
      out.left.set(lx * c + out.up.x * sn, ly * c + out.up.y * sn, lz * c + out.up.z * sn);
      out.up.crossVectors(out.tan, out.left).normalize();
    }
    out.pos.set(cr(x0, x1, x2, x3, t), cr(y0, y1, y2, y3, t), cr(z0, z1, z2, z3, t)).addScaledVector(out.left, d);
    return out;
  }
}

export interface Locate { s: number; d: number; dist: number; i: number }

/** Grilla de búsqueda del punto de curva más cercano. */
export class PathIndex {
  private cells = new Map<number, number[]>();
  constructor(readonly path: Path, private cell = 24) {
    for (let i = 0; i < path.n; i++) {
      const k = this.key(Math.floor(path.x[i]! / cell), Math.floor(path.z[i]! / cell));
      const c = this.cells.get(k);
      if (c) c.push(i); else this.cells.set(k, [i]);
    }
  }
  private key(a: number, b: number): number { return (a + 32768) * 65536 + (b + 32768); }

  /** muestra más cercana a (x,z), buscando hasta maxR metros; −1 si no hay */
  nearest(x: number, z: number, maxR = 400): { i: number; dist: number } {
    const c = this.cell, cx = Math.floor(x / c), cz = Math.floor(z / c);
    let best = -1, bd = Infinity;
    const R = Math.ceil(maxR / c);
    for (let r = 0; r <= R; r++) {
      if (best >= 0 && (r - 1) * c > bd) break;
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const l = this.cells.get(this.key(cx + a, cz + b));
        if (!l) continue;
        for (const i of l) {
          const d = Math.hypot(this.path.x[i]! - x, this.path.z[i]! - z);
          if (d < bd) { bd = d; best = i; }
        }
      }
    }
    return bd <= maxR ? { i: best, dist: bd } : { i: -1, dist: Infinity };
  }

  /** proyección fina: s, desplazamiento lateral (+ izquierda) y distancia horizontal */
  locate(x: number, z: number, maxR = 400): Locate | null {
    const { i, dist } = this.nearest(x, z, maxR);
    if (i < 0) return null;
    const p = this.path, n = p.n;
    let best: Locate = { s: i * p.step, d: 0, dist, i };
    let bd = Infinity;
    for (const j of [i - 1, i]) {
      if (!p.closed && (j < 0 || j >= n - 1)) continue;
      const a = ((j % n) + n) % n, b = (a + 1) % n;
      const ax = p.x[a]!, az = p.z[a]!, ex = p.x[b]! - ax, ez = p.z[b]! - az;
      const L2 = ex * ex + ez * ez || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2));
      const qx = x - ax - ex * t, qz = z - az - ez * t, q = Math.hypot(qx, qz);
      if (q < bd) {
        bd = q;
        const L = Math.sqrt(L2);
        // izquierda = (tz, −tx)
        best = { s: (a + t) * p.step, d: Math.sign(qx * (ez / L) - qz * (ex / L)) * q, dist: q, i: a };
      }
    }
    return best;
  }
}

export const trackPath = (g: TrackGeom): Path => new Path(g.x, g.y, g.z, g.lengthM, true, g.bank);
export const pitPath = (g: TrackGeom): Path => new Path(g.pit.x, g.pit.y, g.pit.z, g.pit.lengthM, false);
