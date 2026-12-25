/** Mallas de la pista: asfalto, suelo de los costados, pianos y calle de boxes, en tramos para recortar por cámara. */
import { Group, Mesh, Vector3, type Material } from 'three';
import type { TrackApi } from './api';
import { kerbProfile } from './corridor';
import { MeshBuf } from './meshbuf';
import { makePathPoint } from './path';

export interface TrackMats { track: Material; ground: Material; kerb: Material; pit: Material }
const CHUNK = 340;
/** estaciones a paso variable: cortas en curva, largas en recta */
export function stations(api: TrackApi, base: number): number[] {
  const g = api.geom, L = api.length, S: number[] = []; let s = 0; const k = (q: number): number => { let m = 0; for (let j = -2; j <= 2; j++) m = Math.max(m, Math.abs(g.k[(((Math.round(q / g.ds) + j) % g.n) + g.n) % g.n]!)); return m; };
  while (s < L - 0.6) { S.push(s); s += Math.max(base * 0.45, Math.min(base * 3.2, Math.sqrt(0.09 / Math.max(1e-5, k(s))))); } S.push(L); return S;
}
/** alturas finales del suelo a los costados: corredor + terreno fundido lejos de la barrera */
export type GroundY = (s: number, d: number, x: number, z: number, y: number) => number;

export function buildTrackMeshes(api: TrackApi, mats: TrackMats, step: number, groundY: GroundY | null): Group {
  const G = new Group(); G.name = 'pista'; const g = api.geom, L = api.length, c = api.corridor, S = stations(api, step), p = makePathPoint(), q = makePathPoint(), nv = new Vector3(); const val = (a: ArrayLike<number>, s: number): number => { const u = (((s % L) + L) % L) / c.step, i = Math.floor(u), f = u - i; return a[i % c.n]! * (1 - f) + a[(i + 1) % c.n]! * f; };
  // intensidad de frenada: velocidad teórica que cae → goma y marcas
  const brake = new Float32Array(c.n); { const v = new Float32Array(c.n); for (let i = 0; i < c.n; i++) v[i] = Math.min(92, Math.sqrt(38 / Math.max(1e-4, Math.abs(g.rk[i]!)))); for (let r = 0; r < 2; r++) for (let i = 2 * c.n; i > 0; i--) { const a = i % c.n, b = (i - 1) % c.n; v[b] = Math.min(v[b]!, Math.sqrt(v[a]! ** 2 + 2 * 42 * c.step)); } for (let i = 0; i < c.n; i++) { const d = v[i]! ** 2 - v[(i + 3) % c.n]! ** 2; brake[i] = Math.min(1, Math.max(0, d / (2 * 42 * c.step * 3))); } const b2 = brake.slice(); for (let i = 0; i < c.n; i++) { let m = 0; for (let j = -8; j <= 3; j++) m = Math.max(m, b2[(i + j + c.n) % c.n]! * (1 + j / 12)); brake[i] = Math.min(1, m); } }
  const add = (b: MeshBuf, m: Material, name: string, smooth = false): void => { if (!b.idx.length) return; const me = new Mesh(b.geometry(smooth), m); me.name = name; me.receiveShadow = true; me.matrixAutoUpdate = false; G.add(me); };
  const nC = Math.max(1, Math.round(L / CHUNK));
  for (let ch = 0; ch < nC; ch++) {
    const a0 = S.findIndex((s) => s >= (ch / nC) * L - 1e-6), e1 = ((ch + 1) / nC) * L; let a1 = S.findIndex((s) => s >= e1 - 1e-6); if (a1 < 0) a1 = S.length - 1;
    // ── asfalto ──
    { const b = new MeshBuf({ aT: 4, aW: 4 }), M = 7; for (let i = a0; i <= a1; i++) { const s = S[i]!, wl = val(g.wl, s), wr = val(g.wr, s), rl = val(g.rl, s), br = val(brake, s), k = val(g.rk, s); for (let j = 0; j < M; j++) { const d = wl - ((wl + wr) * j) / (M - 1); api.trackPoint(s, d, p); b.v(p.pos.x, p.pos.y, p.pos.z, p.up.x, p.up.y, p.up.z, 0, 0, [s, d, rl, br], [wl, wr, k, 0]); if (i < a1 && j < M - 1) { const o = (i - a0) * M + j; b.tri(o, o + 1, o + M); b.tri(o + 1, o + M + 1, o + M); } } } add(b, mats.track, 'asfalto'); }
    // ── costados ──
    { const b = new MeshBuf({ aG: 4, aMix: 4 }); for (const sg of [1, -1] as const) { const P = sg > 0 ? c.L : c.R, w = sg > 0 ? g.wl : g.wr, o0 = b.count; const T = [0, 0.34, 1.55, 3, 6, 12, 22, 40]; const M = T.length + 4;
      for (let i = a0; i <= a1; i++) {
        const s = S[i]!, hw = val(w, s), lim = Math.max(hw, val(P.lim, s)), bar = Math.min(lim, val(P.bar, s)), kb = val(P.kerb, s); api.trackPoint(s, sg * hw, q); const lx = q.left.x * sg, lz = q.left.z * sg, lh = Math.hypot(lx, lz) || 1; const i0 = Math.round(s / c.step) % c.n, tw = [0, 0, 0, 0]; const ty = P.type[i0]!; tw[ty === 4 ? 0 : ty]! = 1; const span = Math.max(0, bar - hw), out = lim - bar;
        const E = [-0.14]; for (let j = 1; j < T.length; j++) E.push(Math.min(span, T[j]! < span ? T[j]! : span)); E.push(span + Math.min(out, 2.5)); E.push(span + Math.min(out, 9)); E.push(span + Math.min(out, 18)); E.push(span + out);
        for (let j = 0; j < M; j++) { const e = E[j]!, d = hw + e; const x = q.pos.x + (lx / lh) * e, z = q.pos.z + (lz / lh) * e; let y = c.baseY(s, sg * d) - (e < 0 ? 0.03 : 0); if (groundY && e > span + 0.5) y = groundY(s, sg * d, x, z, y); b.v(x, y, z, 0, 1, 0, 0, 0, [s, e, span - e, kb], tw as number[]); if (i < a1 && j < M - 1) { const o = o0 + (i - a0) * M + j; if (sg > 0) { b.tri(o, o + M, o + 1); b.tri(o + 1, o + M, o + M + 1); } else { b.tri(o, o + 1, o + M); b.tri(o + 1, o + M + 1, o + M); } } }
      } } add(b, mats.ground, 'suelo', true); }
  }
  // ── pianos ──
  { let b = new MeshBuf({ aG: 4 }), last = 0; const M = 8; const flush = (): void => { add(b, mats.kerb, 'pianos', true); b = new MeshBuf({ aG: 4 }); };
    for (const sg of [1, -1] as const) { const P = sg > 0 ? c.L : c.R, w = sg > 0 ? g.wl : g.wr; let s = 0; while (s < L) {
      if (val(P.kerb, s) <= 0.02) { s += 1.5; continue; } let e = s; while (e < L && val(P.kerb, e) > 0.02) e += 1.5; const n = Math.max(2, Math.ceil((e - s) / Math.max(0.9, step * 0.5))); const o0 = b.count;
      for (let i = 0; i <= n; i++) { const t = s + ((e - s) * i) / n, hw = val(w, t), k = val(P.kerb, t), kw = val(P.kerbW, t); api.trackPoint(t, sg * hw, q); const lx = q.left.x * sg, lz = q.left.z * sg, lh = Math.hypot(lx, lz) || 1; for (let j = 0; j < M; j++) { const u = j / (M - 1), ee = u * kw - 0.02; const y = c.baseY(t, sg * (hw + Math.max(0, ee))) + 0.012 + k * kerbProfile(Math.max(0, ee), kw) - (u >= 1 ? 0.06 : 0); b.v(q.pos.x + (lx / lh) * ee, y, q.pos.z + (lz / lh) * ee, 0, 1, 0, 0, 0, [t, u, q.tan.x, q.tan.z]); if (i < n && j < M - 1) { const o = o0 + i * M + j; if (sg > 0) { b.tri(o, o + M, o + 1); b.tri(o + 1, o + M, o + M + 1); } else { b.tri(o, o + 1, o + M); b.tri(o + 1, o + M + 1, o + M); } } } }
      if (e - last > 900) { last = e; flush(); } s = e + 0.5; } flush(); } }
  // ── calle de boxes ──
  { const b = new MeshBuf({ aP: 4 }), P = c.pit, n = P.n, sd = P.trackSide; const M = 5; let o0 = -1, prev = false; for (let i = 0; i < n; i++) { const ps = i * P.step; const inn = P.inner[i]!, out = P.outer[i]!; const ok = Math.abs(out - inn) > 0.8 && sd * inn > -3; if (!ok) { prev = false; continue; } const o = b.count; if (!prev) o0 = o; for (let j = 0; j < M; j++) { const d = inn + ((out - inn) * j) / (M - 1); api.pitPoint(ps, d, p); const pull = P.free[i]! < 0.5 ? 0.012 : 0.0; b.v(p.pos.x, p.pos.y + pull, p.pos.z, 0, 1, 0, 0, 0, [ps, d, inn, out]); } if (prev) for (let j = 0; j < M - 1; j++) { const a = o - M + j, z = o + j; if (sd > 0) { b.tri(a, a + 1, z); b.tri(a + 1, z + 1, z); } else { b.tri(a, z, a + 1); b.tri(a + 1, z, z + 1); } } prev = true; } void o0; void nv; add(b, mats.pit, 'boxes', true); }
  // ── suelo del paddock, del borde de la calle hacia afuera ──
  { const b = new MeshBuf({ aG: 4, aMix: 4 }), P = c.pit, n = P.n, sg = -P.trackSide; const T = [0, 1.2, 4, 9, 16, 26, 46], M = T.length; for (let i = 0; i < n; i++) { const ps = i * P.step, ap = P.apron[i]!, d0 = P.outer[i]!; const inB = ps > P.g0 - 6 && ps < P.g1 + 6; api.pitPoint(ps, d0, p); const lh = Math.hypot(p.left.x, p.left.z) || 1; for (let j = 0; j < M; j++) { const e = Math.min(ap, T[j]!) - (j === 0 ? 0.1 : 0), x = p.pos.x + ((p.left.x * sg) / lh) * e, z = p.pos.z + ((p.left.z * sg) / lh) * e; let y = p.pos.y - (j === 0 ? 0.02 : 0.004); if (groundY && !inB && e > 2) y = groundY(-1, e + 4, x, z, y); else if (groundY && inB && e > 30) y = groundY(-1, e - 28, x, z, y); b.v(x, y, z, 0, 1, 0, 0, 0, [ps, e + 3, inB ? 60 : 1.2 - e, 0], inB ? [1, 0, 0, 0] : [0, 1, 0, 0]); if (i < n - 1 && j < M - 1) { const a = i * M + j; if (sg > 0) { b.tri(a, a + M, a + 1); b.tri(a + 1, a + M, a + M + 1); } else { b.tri(a, a + 1, a + M); b.tri(a + 1, a + M + 1, a + M); } } } } add(b, mats.ground, 'paddock', true); }
  return G;
}
