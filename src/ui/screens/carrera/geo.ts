/** Geometría del circuito para dibujar en dos dimensiones. x = este, y = sur, en metros. */
import type { TrackGeom } from '@core/types';

export interface Vista { k: number; rot: number; cx: number; cy: number }
export interface Punto { x: number; y: number; tx: number; ty: number }

export class Geo {
  readonly L: number; private n: number; readonly pista: Path2D; readonly boxes: Path2D; readonly ancho: number;
  constructor(readonly g: TrackGeom) {
    this.L = g.lengthM; this.n = g.n; this.pista = this.camino(0, this.L, 0, true); this.boxes = new Path2D();
    g.pit.x.forEach((x, i) => (i ? this.boxes.lineTo(x, g.pit.z[i]!) : this.boxes.moveTo(x, g.pit.z[i]!)));
    let w = 0; for (let i = 0; i < g.n; i++) w += g.wl[i]! + g.wr[i]!; this.ancho = w / g.n;
  }
  /** punto a `s` metros de meta y `d` a la izquierda del eje */
  punto(s: number, d: number, o: Punto): Punto {
    const g = this.g, u = ((((s % this.L) + this.L) % this.L) / this.L) * this.n, i = Math.floor(u) % this.n, j = (i + 1) % this.n, f = u - Math.floor(u);
    const x0 = g.x[i]!, y0 = g.z[i]!, dx = g.x[j]! - x0, dy = g.z[j]! - y0, m = Math.hypot(dx, dy) || 1;
    o.tx = dx / m; o.ty = dy / m; o.x = x0 + dx * f + o.ty * d; o.y = y0 + dy * f - o.tx * d; return o;
  }
  box(ps: number, o: Punto): Punto {
    const p = this.g.pit, n = p.x.length, u = Math.min(n - 1.001, Math.max(0, (ps / p.lengthM) * (n - 1))), i = Math.floor(u), f = u - i, dx = p.x[i + 1]! - p.x[i]!, dy = p.z[i + 1]! - p.z[i]!, m = Math.hypot(dx, dy) || 1;
    o.tx = dx / m; o.ty = dy / m; o.x = p.x[i]! + dx * f; o.y = p.z[i]! + dy * f; return o;
  }
  camino(s0: number, s1: number, d = 0, cerrar = false): Path2D {
    const p = new Path2D(), o: Punto = { x: 0, y: 0, tx: 0, ty: 0 }, paso = this.L / this.n, len = s1 >= s0 ? s1 - s0 : s1 - s0 + this.L, k = Math.max(1, Math.ceil(len / paso));
    for (let i = 0; i <= k; i++) { if (cerrar && i === k) break; this.punto(s0 + (len * i) / k, d, o); if (i) p.lineTo(o.x, o.y); else p.moveTo(o.x, o.y); }
    if (cerrar) p.closePath(); return p;
  }
  /** giro y escala que mejor llenan el rectángulo; el norte arriba gana si pierde poco */
  encuadre(w: number, h: number): Vista {
    const g = this.g; let best: Vista & { v: number } = { k: 0.1, rot: 0, cx: 0, cy: 0, v: 0 };
    for (let a = -90; a < 90; a += 5) {
      const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < this.n; i += 3) { const x = g.x[i]! * c - g.z[i]! * s, y = g.x[i]! * s + g.z[i]! * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const k = Math.min(w / (x1 - x0), h / (y1 - y0)), v = k * (a === 0 ? 1.08 : 1);
      if (v > best.v) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; best = { k, rot: r, cx: mx * c + my * s, cy: -mx * s + my * c, v }; }
    }
    return best;
  }
}
export const aPantalla = (v: Vista, w: number, h: number, x: number, y: number): [number, number] => {
  const c = Math.cos(v.rot), s = Math.sin(v.rot), dx = (x - v.cx) * v.k, dy = (y - v.cy) * v.k; return [w / 2 + dx * c - dy * s, h / 2 + dx * s + dy * c];
};
export const aMundo = (v: Vista, w: number, h: number, px: number, py: number): [number, number] => {
  const c = Math.cos(v.rot), s = Math.sin(v.rot), dx = (px - w / 2) / v.k, dy = (py - h / 2) / v.k; return [v.cx + dx * c + dy * s, v.cy - dx * s + dy * c];
};
