import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import type { CarState } from '../cars/animator';
import type { CamCtx } from './types';

const h1 = (n: number): number => { const x = Math.sin(n * 91.345) * 47453.545; return x - Math.floor(x); };
export const noise = (x: number): number => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return (h1(i) * (1 - u) + h1(i + 1) * u) * 2 - 1; };
export const fbm = (x: number): number => noise(x) * 0.55 + noise(x * 2.13 + 17) * 0.3 + noise(x * 4.7 + 51) * 0.15;
export const ease = (k: number, dt: number): number => 1 - Math.exp(-k * dt);
export const clamp = MathUtils.clamp;
const m = new Matrix4(), UP = new Vector3(0, 1, 0);
export function lookQuat(from: Vector3, to: Vector3, out: Quaternion, up: Vector3 = UP): Quaternion { m.lookAt(from, to, up); return out.setFromRotationMatrix(m); }
/** fov vertical (°) para que `size` metros ocupen `frac` del ancho de cuadro a `dist` */
export const fovFor = (size: number, frac: number, dist: number, aspect: number): number => (2 * Math.atan(size / frac / aspect / 2 / Math.max(0.5, dist)) * 180) / Math.PI;

/** resorte crítico con seguimiento de velocidad: la «mano» del camarógrafo */
export class Follow {
  p = new Vector3(); v = new Vector3(); private a = new Vector3();
  constructor(public w = 7) {}
  reset(p: Vector3, v?: Vector3): void { this.p.copy(p); this.v.copy(v ?? this.a.set(0, 0, 0)); }
  update(t: Vector3, tv: Vector3 | null, dt: number, ff = 1): Vector3 {
    const n = Math.max(1, Math.ceil(dt / 0.012)), q = dt / n;
    for (let i = 0; i < n; i++) {
      const back = (n - 1 - i) * q; this.a.copy(t); if (tv) this.a.addScaledVector(tv, -back); this.a.sub(this.p).multiplyScalar(this.w * this.w);
      this.a.addScaledVector(this.v, -2 * this.w); if (tv) this.a.addScaledVector(tv, 2 * this.w * ff);
      this.v.addScaledVector(this.a, q); this.p.addScaledVector(this.v, q);
    }
    return this.p;
  }
}
export const wrapD = (d: number, L: number): number => { let e = d % L; if (e > L / 2) e -= L; if (e < -L / 2) e += L; return e; };
/** grupo de pelea alrededor de un auto: centro y extensión sobre la pista */
export function groupAround(c: CamCtx, i: number, reach = 26): { center: Vector3; size: number; ids: number[] } {
  const t = c.states[i]!, L = c.api.length, ids = [i], ce = t.pos.clone(); let lo = 0, hi = 0;
  for (const o of c.states) { if (o.idx === i || !o.visible || o.mode !== t.mode) continue; const d = wrapD(o.s - t.s, L); if (Math.abs(d) < reach && o.pos.distanceTo(t.pos) < reach * 1.2) { ids.push(o.idx); ce.add(o.pos); lo = Math.min(lo, d); hi = Math.max(hi, d); } }
  ce.multiplyScalar(1 / ids.length); return { center: ce, size: hi - lo + 5.6, ids };
}
export const alive = (s: CarState | undefined): s is CarState => !!s && s.visible;
