/**
 * Emplazamientos de cámara de TV. Criterio de una transmisión real: torre en la cabeza de frenada mirando de frente,
 * cámara al ras en la salida, grúa en las rectas y una fija en la largada. Se descarta lo que no tiene visión libre o pisa otra parte de la pista.
 */
import { Vector3 } from 'three';
import type { CameraSpot, CameraSpotKind, TrackApi } from './api';
import { makePathPoint } from './path';

type Blocked = (a: Vector3, b: Vector3) => boolean;

export function findCameraSpots(api: TrackApi, blocked?: Blocked): CameraSpot[] {
  const g = api.geom, L = api.length, out: CameraSpot[] = [], p = makePathPoint(), eye = new Vector3(), tgt = new Vector3(), wrap = (s: number): number => ((s % L) + L) % L;
  const place = (s: number, side: 'L' | 'R', back: number, h: number, v: Vector3): Vector3 => {
    const sg = side === 'L' ? 1 : -1, lim = api.corridor.limit(s, side); const b = Math.min(api.barrier(s, side) + back, Math.max(api.barrier(s, side) - 0.4, lim + 2)); api.trackPoint(s, sg * b, p); v.copy(p.pos); const gy = api.heightAt(v.x, v.z); v.y = Math.max(Number.isFinite(gy) ? gy : p.pos.y, p.pos.y - 1.5) + h; return v;
  };
  /** lejos de cualquier asfalto (por si la recta de al lado pasa cerca) */
  const free = (v: Vector3, min: number): boolean => { const l = api.locate(v.x, v.z, 70); return !l || Math.abs(l.d) > api.halfWidth(l.s, l.d >= 0 ? 'L' : 'R') + min; };
  /** fracción del tramo que se ve sin nada delante */
  const visible = (v: Vector3, s0: number, len: number): number => { if (!blocked) return 1; let ok = 0; const n = 7; for (let k = 0; k < n; k++) { api.trackPoint(s0 + (len * (k + 0.5)) / n, 0, p); tgt.copy(p.pos); tgt.y += 0.8; if (!blocked(v, tgt)) ok++; } return ok / n; };
  const add = (id: string, kind: CameraSpotKind, s: number, side: 'L' | 'R', back: number, h: number, s0: number, s1: number, sFocus: number, fovNear: number, fovFar: number, score: number, corner?: number): void => {
    place(s, side, back, h, eye); if (!free(eye, kind === 'baja' ? 0.8 : 1.6)) return; const vis = visible(eye, s0, s1 - s0); if (vis < 0.55) return;
    out.push({ id, kind, pos: eye.clone(), s0: wrap(s0), s1: wrap(s1), sFocus: wrap(sFocus), side, fovNear, fovFar, score: score * (0.5 + vis * 0.5), corner });
  };
  const C = g.corners;
  C.forEach((c, i) => {
    const outer = c.dir === 'L' ? 'R' : 'L', inner = c.dir, nx = C[(i + 1) % C.length]!, pv = C[(i + C.length - 1) % C.length]!; const gapIn = wrap(c.s0 - pv.s1), gapOut = wrap(nx.s0 - c.s1), slow = c.radius < 95;
    if (gapIn > 90 || slow) add(`frenada-${c.n}`, 'torre', c.s + Math.min(26, c.radius * 0.35), outer, 3.5, 6.3, c.s0 - Math.min(340, gapIn + 50), c.s + 14, c.s0 - 30, 34, 5.5, slow ? 1 : 0.82, c.n);
    if (slow) add(`piano-${c.n}`, 'baja', c.s1 + 16, outer, -Math.min(2.6, 0.4 * Math.max(0, api.barrier(c.s1 + 16, outer) - api.halfWidth(c.s1 + 16, outer))), 0.75, c.s0 - 15, c.s1 + 46, c.s, 48, 15, 0.74, c.n);
    add(`interior-${c.n}`, 'torre', c.s, inner, 2.6, 6.1, c.s0 - 95, c.s1 + 75, c.s, 44, 10, 0.68, c.n);
    if (gapOut > 130) add(`salida-${c.n}`, 'torre', c.s1 + 78, outer, 3, 6, c.s - 15, c.s1 + 210, c.s1 + 40, 36, 8.5, 0.8, c.n);
    if (gapOut > 480) for (let k = 0; k < Math.floor(gapOut / 400); k++) { const s = c.s1 + 250 + k * 400, sd = k % 2 ? 'L' : 'R'; add(`recta-${c.n}-${k}`, 'grua', s, sd, 7, 10.5, s - 290, s + 130, s - 60, 32, 6, 0.6); }
  });
  { const s = g.grid.slot0 + 95, sd = api.pitLane.side > 0 ? 'R' : 'L'; add('largada', 'largada', s, sd, 2.5, 8.5, g.grid.slot0 - 200, s + 40, g.grid.slot0 - 40, 34, 8, 0.7); }
  return out;
}
