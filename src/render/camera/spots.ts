/**
 * Emplazamientos de cámara de TV cuando el circuito no trae los suyos.
 * Criterio de transmisión real: cabeza de frenada (cruda, de frente y con teleobjetivo), salida de curva, cámara baja en el piano y torres en rectas.
 */
import { Vector3 } from 'three';
import type { CameraSpot, CameraSpotKind, TrackApi } from '../world/api';

export function generateSpots(api: TrackApi): CameraSpot[] {
  const g = api.geom, L = api.length, out: CameraSpot[] = []; const W = (s: number): number => ((s % L) + L) % L;
  const place = (s: number, side: 'L' | 'R', back: number, h: number): Vector3 => { const b = api.barrier(s, side) + back; const p = api.trackPoint(s, side === 'L' ? b : -b); const v = p.pos.clone(); v.y = Math.max(api.heightAt(v.x, v.z), p.pos.y - 2) + h; return v; };
  /** el punto queda lejos de cualquier otra parte de la pista (no pisar asfalto) */
  const clear = (v: Vector3, min: number): boolean => { const l = api.locate(v.x, v.z, 60); return !l || Math.abs(l.d) > api.halfWidth(l.s, l.d > 0 ? 'L' : 'R') + min; };
  const add = (id: string, kind: CameraSpotKind, pos: Vector3, s0: number, s1: number, sFocus: number, side: 'L' | 'R', fovNear: number, fovFar: number, score: number, min: number, corner?: number): void => { if (clear(pos, min)) out.push({ id, kind, pos, s0: W(s0), s1: W(s1), sFocus: W(sFocus), side, fovNear, fovFar, score, corner }); };
  g.corners.forEach((c, i) => {
    const outer = c.dir === 'L' ? 'R' : 'L', inner = c.dir as 'L' | 'R'; const next = g.corners[(i + 1) % g.corners.length]!, prev = g.corners[(i + g.corners.length - 1) % g.corners.length]!; const gapIn = W(c.s0 - prev.s1), gapOut = W(next.s0 - c.s1); const slow = c.radius < 90;
    add(`frenada-${c.n}`, 'torre', place(c.s + 14, outer, 5, 5.2), c.s0 - Math.min(330, gapIn + 60), c.s + 18, c.s0 - 40, outer, 30, 5.5, slow ? 1 : 0.8, 4, c.n);
    if (slow) add(`piano-${c.n}`, 'baja', (() => { const w = api.halfWidth(c.s1 + 6, outer) + 3.1; const p = api.trackPoint(c.s1 + 14, outer === 'L' ? w : -w).pos.clone(); p.y += 0.55; return p; })(), c.s0 - 20, c.s1 + 40, c.s, outer, 46, 16, 0.72, 2, c.n);
    add(`interior-${c.n}`, 'torre', place(c.s, inner, 3, 3.4), c.s0 - 90, c.s1 + 70, c.s, inner, 42, 10, 0.7, 3, c.n);
    if (gapOut > 120) add(`salida-${c.n}`, 'torre', place(c.s1 + 70, outer, 4, 4.4), c.s - 20, c.s1 + 190, c.s1 + 30, outer, 34, 9, 0.78, 4, c.n);
    if (gapOut > 520) for (let k = 0; k < Math.floor(gapOut / 420); k++) { const s = c.s1 + 260 + k * 420; add(`recta-${c.n}-${k}`, 'grua', place(s, k % 2 ? 'L' : 'R', 9, 9), s - 260, s + 110, s - 50, k % 2 ? 'L' : 'R', 30, 6, 0.55, 5); }
  });
  return out;
}
export const covers = (sp: CameraSpot, s: number): boolean => (sp.s0 <= sp.s1 ? s >= sp.s0 && s <= sp.s1 : s >= sp.s0 || s <= sp.s1);
