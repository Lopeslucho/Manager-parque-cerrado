/**
 * Curva continua de la pista y de la calle de boxes a partir de TrackGeom.
 * Interpolación Catmull-Rom sobre muestras uniformes: posición, tangente y normal suaves (C1),
 * para que ni los autos ni las cámaras «salten» en cada muestra.
 */
import { Vector3 } from 'three';
import type { TrackGeom } from '../../core/types/session';

export interface PathPoint { pos: Vector3; tan: Vector3; left: Vector3; up: Vector3 }
export const newPathPoint = (): PathPoint => ({ pos: new Vector3(), tan: new Vector3(0, 0, 1), left: new Vector3(1, 0, 0), up: new Vector3(0, 1, 0) });

const DEG = Math.PI / 180;

export function sampleLoop(a: ArrayLike<number>, n: number, u: number): number {
  let i = Math.floor(u); const f = u - i; i = ((i % n) + n) % n;
  const p0 = a[(i + n - 1) % n], p1 = a[i], p2 = a[(i + 1) % n], p3 = a[(i + 2) % n];
  return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
}
export function sampleLoopD(a: ArrayLike<number>, n: number, u: number): number {
  let i = Math.floor(u); const f = u - i; i = ((i % n) + n) % n;
  const p0 = a[(i + n - 1) % n], p1 = a[i], p2 = a[(i + 1) % n], p3 = a[(i + 2) % n];
  return 0.5 * (p2 - p0 + f * (2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) + 3 * f * (3 * (p1 - p2) + p3 - p0)));
}
export function lerpLoop(a: ArrayLike<number>, n: number, u: number): number {
  let i = Math.floor(u); const f = u - i; i = ((i % n) + n) % n;
  return a[i] + (a[(i + 1) % n] - a[i]) * f;
}

export class TrackPath {
  readonly L: number;
  private readonly n: number;
  private readonly inv: number;
  private readonly pitN: number;
  private readonly pitDs: number;
  /** borde izquierdo y derecho útiles (hasta la barrera estimada por escapatoria) */
  constructor(readonly geom: TrackGeom) {
    this.L = geom.lengthM; this.n = geom.n; this.inv = geom.n / geom.lengthM;
    this.pitN = geom.pit.x.length; this.pitDs = geom.pit.lengthM / Math.max(1, this.pitN - 1);
  }
  wrap(s: number): number { return ((s % this.L) + this.L) % this.L; }
  /** diferencia con signo a→b por el camino corto */
  delta(a: number, b: number): number { let d = (b - a) % this.L; if (d > this.L / 2) d -= this.L; if (d < -this.L / 2) d += this.L; return d; }

  trackPoint(s: number, d: number, out: PathPoint): PathPoint {
    const g = this.geom, n = this.n, u = s * this.inv;
    const tx = sampleLoopD(g.x, n, u), ty = sampleLoopD(g.y, n, u), tz = sampleLoopD(g.z, n, u);
    out.tan.set(tx, ty, tz).normalize();
    const bk = Math.tan(lerpLoop(g.bank, n, u) * DEG);
    const h = Math.hypot(tx, tz) || 1;
    out.left.set(tz / h, bk, -tx / h);
    out.up.crossVectors(out.tan, out.left).normalize();
    out.left.crossVectors(out.up, out.tan).normalize();
    out.pos.set(sampleLoop(g.x, n, u) + (tz / h) * d, sampleLoop(g.y, n, u) + bk * d, sampleLoop(g.z, n, u) - (tx / h) * d);
    return out;
  }
  pitPoint(ps: number, d: number, out: PathPoint): PathPoint {
    const p = this.geom.pit, n = this.pitN;
    const u = Math.min(Math.max(ps / this.pitDs, 0), n - 1.0001);
    const i = Math.floor(u), f = u - i;
    const at = (a: number[], k: number): number => (k < 0 ? 2 * a[0] - a[1] : k > n - 1 ? 2 * a[n - 1] - a[n - 2] : a[k]);
    const cr = (a: number[]): [number, number] => {
      const p0 = at(a, i - 1), p1 = at(a, i), p2 = at(a, i + 1), p3 = at(a, i + 2);
      return [p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))),
        0.5 * (p2 - p0 + f * (2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) + 3 * f * (3 * (p1 - p2) + p3 - p0)))];
    };
    const [x, dx] = cr(p.x), [y, dy] = cr(p.y), [z, dz] = cr(p.z);
    out.tan.set(dx, dy, dz).normalize();
    const h = Math.hypot(dx, dz) || 1;
    out.left.set(dz / h, 0, -dx / h);
    out.up.crossVectors(out.tan, out.left).normalize();
    out.pos.set(x + (dz / h) * d, y, z - (dx / h) * d);
    return out;
  }
  curvature(s: number): number { return lerpLoop(this.geom.k, this.n, s * this.inv); }
  widthL(s: number): number { return lerpLoop(this.geom.wl, this.n, s * this.inv); }
  widthR(s: number): number { return lerpLoop(this.geom.wr, this.n, s * this.inv); }
  raceline(s: number): number { return lerpLoop(this.geom.rl, this.n, s * this.inv); }
  /** distancia desde el borde del asfalto hasta la barrera, según la escapatoria declarada */
  runoffDist(s: number, side: 1 | -1): number {
    const list = side > 0 ? this.geom.runoff.l : this.geom.runoff.r; const q = this.wrap(s);
    for (const r of list) { const inside = r.s0 <= r.s1 ? q >= r.s0 && q <= r.s1 : q >= r.s0 || q <= r.s1; if (inside) return r.dist; }
    return 6;
  }
  onKerb(s: number, d: number): boolean {
    const side = d > 0 ? 'L' : 'R'; const w = d > 0 ? this.widthL(s) : this.widthR(s);
    if (Math.abs(d) < w - 1.0) return false;
    const q = this.wrap(s);
    for (const k of this.geom.kerbs) if (k.side === side && (k.s0 <= k.s1 ? q >= k.s0 && q <= k.s1 : q >= k.s0 || q <= k.s1)) return true;
    return false;
  }
}
