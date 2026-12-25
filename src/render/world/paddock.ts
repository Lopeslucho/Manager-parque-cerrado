/** Paddock: detrás de los garajes, los camiones de cada equipo y su casa rodante de dos plantas. Sólo donde la escena real deja lugar. */
import { Group, type Material, Mesh, Vector3 } from 'three';
import type { SceneData } from '../geo/sceneFormat';
import type { TrackApi } from './api';
import { archBuf, K, mat, type Mat } from './arch';
import { makePathPoint } from './path';
import type { PitTeam } from './pit';
import { rng } from './textures';

export interface Paddock { group: Group; /** un punto ocupado por el paddock */ taken(x: number, z: number): boolean; /** lugares para gente: posición, rumbo y equipo */ spots: { pos: Vector3; yaw: number; team: number }[] }
/** prueba «hay un edificio real acá», sólo cerca del punto dado */
function buildingsNear(sc: SceneData | null, x0: number, z0: number, r: number): (x: number, z: number) => boolean {
  const near: { r: Float32Array; a: number; b: number; c: number; d: number }[] = []; if (sc) for (let i = 0; i < sc.buildings.count; i++) { const q = sc.buildings.ring(i); if (Math.hypot(q[0]! - x0, q[1]! - z0) > r) continue; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = 0; k < q.length; k += 2) { a = Math.min(a, q[k]!); c = Math.max(c, q[k]!); b = Math.min(b, q[k + 1]!); d = Math.max(d, q[k + 1]!); } near.push({ r: q, a, b, c, d }); }
  return (x, z) => near.some((o) => { if (x < o.a - 2 || x > o.c + 2 || z < o.b - 2 || z > o.d + 2) return false; const q = o.r, n = q.length / 2; let inn = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = q[i * 2]!, zi = q[i * 2 + 1]!, xj = q[j * 2]!, zj = q[j * 2 + 1]!; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inn = !inn; } return inn; });
}
export function buildPaddock(api: TrackApi, sc: SceneData | null, arch: Material, teams: PitTeam[], height: (x: number, z: number) => number, busy: (x: number, z: number) => boolean, seed: number): Paddock {
  const G = new Group(); G.name = 'paddock'; const spots: Paddock['spots'] = [], none: Paddock = { group: G, taken: () => false, spots }; const L = api.pitLane, c = api.corridor.pit, g = api.geom.pit, sd = L.side; if (sd !== -c.trackSide || !teams.length) return none;
  const R = rng(seed), b = archBuf(), p = makePathPoint(), back = Math.abs(L.garage) + c.depth, W = Math.abs(g.boxS[1]! - g.boxS[0]!) || 16; const boxes: { x: number; z: number; tx: number; tz: number; a: number; b: number }[] = [];
  api.pitPoint(g.boxS[g.boxS.length >> 1]!, sd * (back + 25), p); const real = buildingsNear(sc, p.pos.x, p.pos.z, 420);
  const taken = (x: number, z: number): boolean => boxes.some((o) => { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.tx + dz * o.tz) < o.a && Math.abs(-dx * o.tz + dz * o.tx) < o.b; });
  const ok = (x: number, z: number): boolean => { const l = api.locate(x, z, 60); return !(l && Math.abs(l.d) < api.barrier(l.s, l.d >= 0 ? 'L' : 'R') + 3) && api.corridor.pitCover(x, z) < -0.5 && !busy(x, z) && !real(x, z) && !taken(x, z); };
  const T = new Vector3(), N = new Vector3(), O = new Vector3(), q = new Vector3();
  /** ubica un objeto de largo×ancho (a lo largo de la calle × hacia el fondo) y dice si entra */
  const site = (ps: number, d: number, len: number, dep: number, tilt = 0): boolean => { api.pitPoint(ps, sd * d, p); T.copy(p.tan).setY(0).normalize(); if (tilt) T.applyAxisAngle(q.set(0, 1, 0), tilt); N.set(-T.z, 0, T.x).multiplyScalar(p.left.x * -T.z + p.left.z * T.x > 0 ? sd : -sd); O.copy(p.pos); let lo = 1e9, hi = -1e9; for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) { const x = O.x + T.x * len * u + N.x * dep * v, z = O.z + T.z * len * u + N.z * dep * v; if (!ok(x, z)) return false; const h = height(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (hi - lo > 1.6) return false; O.y = (hi + lo) / 2 + 0.03; boxes.push({ x: O.x, z: O.z, tx: T.x, tz: T.z, a: len / 2 + 0.3, b: dep / 2 + 0.3 }); return true; };
  /** caja relativa al sitio: u a lo largo de la calle, v hacia el fondo */
  const box = (u: number, v: number, y: number, len: number, h: number, w: number, m: Mat, f = 'tslfb'): void => { q.copy(O).addScaledVector(T, u).addScaledVector(N, v); q.y += y; b.box(q, T, new Vector3(-T.z, 0, T.x), len, h, w, m, f); };
  const WHITE = mat('#e2e4e5', 0.45), DARK = mat('#141618', 0.7), GLASS = mat('#c9cdd0', 0.4, 0, 0, K.glass), METAL = mat('#9da3a6', 0.4, 0.7), WARM = mat('#ffe9c8', 0.6, 0, 0.8, K.lit);
  g.boxS.forEach((bs, ti) => {
    const t = teams[ti % teams.length]!, P = mat(t.primary, 0.32, 0.1), Q = mat(t.secondary, 0.4), A = mat(t.accent, 0.4);
    for (const k of [-1, 0, 1]) { if (k === 0 && R() < 0.35) continue; if (!site(bs + k * Math.min(4.3, W * 0.27), back + 13.5 + (R() - 0.5) * 0.8, 2.6, 16.6)) continue; const D = k === 0 ? Q : P; // semirremolque de culata al garaje
      box(0, -1.2, 1.05, 2.55, 2.95, 13.4, D); box(0, -1.2, 1.5, 2.58, 0.22, 13.42, A, 'fb'); box(0, -1.2, 3.96, 2.4, 0.08, 13.2, WHITE); box(0, -1.2, 0.72, 2.3, 0.34, 13.0, DARK); for (const v of [-5.6, -4.4, -3.2]) box(0, v, 0, 2.5, 0.98, 0.95, DARK); box(0, 3.9, 0.55, 2.3, 0.55, 5.0, DARK); for (const v of [4.0, 7.0]) box(0, v, 0, 2.48, 0.98, 1.0, DARK); box(0, 6.9, 1.0, 2.5, 2.35, 2.3, D); box(0, 6.6, 3.35, 2.4, 0.55, 1.7, D); box(0, 8.07, 2.1, 2.2, 0.95, 0.06, DARK, 'slfb'); box(0, 7.4, 2.15, 2.53, 0.75, 0.9, DARK, 'fb'); }
    if (site(bs, back + 34, Math.min(13, W * 0.8), 11)) { const w = Math.min(13, W * 0.8); box(0, 0, -0.8, w, 1.1, 11, DARK); box(0, 0, 0.3, w - 0.3, 3.0, 10.6, GLASS, 'slfb'); box(0, 0, 0.35, w - 1.2, 2.8, 9.4, WARM, 'slfb'); box(0, 0, 3.3, w, 0.55, 11, P); box(0, 0.8, 3.85, w - 0.4, 2.7, 9.0, GLASS, 'slfb'); box(0, 0.8, 6.5, w + 0.3, 0.4, 9.6, WHITE); box(0, -5.52, 3.36, w - 0.6, 0.12, 0.05, A, 'sl'); for (const u of [-0.5, 0.5]) { box(u * (w - 0.35), 0, 0.3, 0.4, 3.0, 10.9, P); box(u * (w - 0.6), 0.8, 3.85, 0.3, 2.7, 9.2, Q); } box(0, -5.2, 4.75, w - 0.8, 0.06, 0.06, METAL); for (let k = 0; k < 5; k++) box((k / 4 - 0.5) * (w - 1), -5.2, 3.85, 0.06, 0.95, 0.06, METAL, 'slfb');
      const nP = 2 + Math.floor(R() * 4); for (let i = 0; i < nP; i++) { api.pitPoint(bs + (R() - 0.5) * W * 0.9, sd * (back + 23.6 + R() * 3.4), p); if (ok(p.pos.x, p.pos.z)) spots.push({ pos: p.pos.clone().setY(height(p.pos.x, p.pos.z)), yaw: R() * 6.28, team: ti }); } }
  });
  if (!boxes.length) return none; const m = new Mesh(b.geometry(), arch); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'paddock'; G.add(m); return { group: G, taken, spots };
}
