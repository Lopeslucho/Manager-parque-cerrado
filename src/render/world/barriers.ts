/** Todo lo que cierra la pista: guardarraíl, muros, gomas y TecPro, alambrado y carteles. Sale en pocas mallas por tramo. */
import { DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3, type Material } from 'three';
import type { TrackApi } from './api';
import { adUV, archBuf, K, mat, type Mat } from './arch';
import { MeshBuf } from './meshbuf';
import { makePathPoint } from './path';
import type { TrackStyle } from './style';
import { canvasTexture, rng } from './textures';

export interface Rail { /** puntos al pie, cada paso */ x: number[]; y: number[]; z: number[]; /** hacia la pista */ nx: number[]; nz: number[]; s: number[]; u: number[]; side: 1 | -1; pit: boolean; closed: boolean }
/** remuestrea por longitud real: afuera de una curva la barrera es más larga que la pista */
function resample(P: { x: number; y: number; z: number; s: number }[], step: number, side: 1 | -1, pit: boolean): Rail | null {
  if (P.length < 2) return null; let len = 0; const U = [0]; for (let i = 1; i < P.length; i++) U.push((len += Math.hypot(P[i]!.x - P[i - 1]!.x, P[i]!.z - P[i - 1]!.z))); if (len < 5) return null; const n = Math.max(2, Math.round(len / step)); const o: Rail = { x: [], y: [], z: [], nx: [], nz: [], s: [], u: [], side, pit, closed: false }; let j = 0;
  for (let i = 0; i <= n; i++) { const u = (len * i) / n; while (j < P.length - 2 && U[j + 1]! < u) j++; const f = Math.min(1, (u - U[j]!) / Math.max(1e-6, U[j + 1]! - U[j]!)), a = P[j]!, b = P[j + 1]!; o.x.push(a.x + (b.x - a.x) * f); o.y.push(a.y + (b.y - a.y) * f); o.z.push(a.z + (b.z - a.z) * f); o.s.push(a.s + (b.s - a.s) * f); o.u.push(u); }
  for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) { o.x[i] = (o.x[i - 1]! + 2 * o.x[i]! + o.x[i + 1]!) / 4; o.z[i] = (o.z[i - 1]! + 2 * o.z[i]! + o.z[i + 1]!) / 4; }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), tx = o.x[b]! - o.x[a]!, tz = o.z[b]! - o.z[a]!, h = Math.hypot(tx, tz) || 1; o.nx.push((-side * tz) / h); o.nz.push((side * tx) / h); } return o;
}
export function rails(api: TrackApi, step: number): Rail[] {
  const c = api.corridor, out: Rail[] = [], p = makePathPoint(), n = c.n;
  for (const side of [1, -1] as const) { const P = side > 0 ? c.L : c.R; let run: { x: number; y: number; z: number; s: number }[] = [], zone = 0; const flush = (): void => { const r = resample(run, step, side, zone === 1); if (r) out.push(r); run = []; };
    let st = 0; for (let i = 0; i < n; i++) if (!P.wall[i] || P.zone[i] !== P.zone[(i + n - 1) % n]) { st = i; break; }
    for (let k = 0; k <= n; k++) { const i = (st + k) % n; if (!P.wall[i]) { flush(); continue; } if (run.length && P.zone[i] !== zone) { flush(); } zone = P.zone[i]!; const s = i * c.step; api.trackPoint(s, side * P.bar[i]!, p); run.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, s: s + (k >= n - st && st ? api.length : 0) }); if (k === n && st === 0) break; } flush(); }
  // borde externo de la calle de boxes, fuera del tramo de garajes
  { const Q = c.pit, sg = -Q.trackSide as 1 | -1; for (const [a, b] of [[14, Q.g0 - 3], [Q.g1 + 3, api.geom.pit.lengthM - 14]] as [number, number][]) { const run: { x: number; y: number; z: number; s: number }[] = []; for (let ps = a; ps <= b; ps += 4) { const j = Math.min(Q.n - 1, Math.round(ps / Q.step)); const ap = Q.apron[j]!; if (ap < 0.6) { continue; } api.pitPoint(ps, Q.outer[j]! + sg * Math.min(ap - 0.2, 1.2), p); run.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, s: ps }); } const r = resample(run, step, sg, true); if (r) out.push(r); } }
  return out;
}

/** perfil (hacia la pista, altura) extruido a lo largo */
function extrude(b: MeshBuf, r: Rail, i0: number, i1: number, prof: [number, number][], m: Mat, off = 0, flip = false): void {
  const M = prof.length; let v = 0; const V = [0]; for (let k = 1; k < M; k++) V.push((v += Math.hypot(prof[k]![0] - prof[k - 1]![0], prof[k]![1] - prof[k - 1]![1])));
  for (let k = 0; k < M - 1; k++) { const [a, h] = prof[k]!, [a2, h2] = prof[k + 1]!; const L = Math.hypot(a2 - a, h2 - h) || 1; let na = (h2 - h) / L, ny = -(a2 - a) / L; if (flip) { na = -na; ny = -ny; } const o = b.count; for (let i = i0; i <= i1; i++) { const nx = r.nx[i]!, nz = r.nz[i]!; for (const q of [k, k + 1]) { const [A, H] = prof[q]!; b.v(r.x[i]! + nx * (A + off), r.y[i]! + H, r.z[i]! + nz * (A + off), nx * na, ny, nz * na, r.u[i]!, V[q]!, ...m); } if (i < i1) { const j = o + (i - i0) * 2; b.quad(j, j + 2, j + 3, j + 1); } } }
}
const T = new Vector3(), LFT = new Vector3(), O = new Vector3(), A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3();

export function fenceTexture(aniso: number): ReturnType<typeof canvasTexture> {
  return canvasTexture(256, 256, (g, n) => { g.clearRect(0, 0, n, n); g.strokeStyle = 'rgba(150,155,158,1)'; g.lineWidth = 3.2; g.beginPath(); for (let i = -4; i <= 8; i++) { g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256); g.moveTo(i * 64, 256); g.lineTo(i * 64 + 256, 0); } g.stroke(); g.fillStyle = 'rgba(120,125,128,1)'; g.fillRect(0, 0, n, 7); }, { aniso });
}
export interface BarrierOut { group: Group; rails: Rail[] }
export function buildBarriers(api: TrackApi, st: TrackStyle, arch: Material, step: number, seed: number, aniso: number): BarrierOut {
  const G = new Group(); G.name = 'barreras'; const R = rng(seed), rs = rails(api, Math.max(2, step)), g = api.geom; const fm = new MeshStandardMaterial({ map: fenceTexture(aniso), transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.55, metalness: 0.3, color: 0xb9bec1 }); fm.name = 'alambrado';
  const GALV = mat('#a9afb1', 0.45, 0.55, 0, K.rail), WALL = mat(st.wall, 0.85, 0, 0, K.concrete), POST = mat('#8d9396', 0.5, 0.6, 0, K.rail), TYRE = mat('#1b1c1d', 0.9, 0, 0, K.tyres), BELT = mat('#d9d9d6', 0.7), TEC = mat('#2b5ea8', 0.7, 0, 0, K.tecpro), CAP = mat('#b4b8b9', 0.8, 0, 0, K.concrete);
  const corner = (s: number, side: 1 | -1): { hit: boolean; slow: boolean } => { for (const c of g.corners) { const out = c.dir === 'L' ? -1 : 1; if (out !== side) continue; const L = api.length, a = (((s - c.s0 + 45) % L) + L) % L, len = (((c.s1 - c.s0) % L) + L) % L + 125; if (a < len) return { hit: true, slow: c.radius < 130 }; } return { hit: false, slow: false }; };
  const RAILP: [number, number][] = []; for (const y of [0.18, 0.5, 0.82]) RAILP.push([0.02, y], [0.085, y + 0.05], [0.085, y + 0.09], [0.035, y + 0.145], [0.085, y + 0.2], [0.085, y + 0.24], [0.02, y + 0.29]);
  let arc = archBuf(), fen = new MeshBuf(), acc = 0; const flush = (): void => { if (arc.idx.length) { const m = new Mesh(arc.geometry(), arch); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'barrera'; G.add(m); } if (fen.idx.length) { const f = new Mesh(fen.geometry(), fm); f.renderOrder = 2; f.matrixAutoUpdate = false; f.receiveShadow = true; f.name = 'alambrado'; G.add(f); } arc = archBuf(); fen = new MeshBuf(); acc = 0; };
  for (const r of rs) {
    const n = r.x.length - 1, len = r.u[n]!, ds = len / n; const per = Math.max(4, Math.round(110 / ds)); const wallType = st.barrier === 'muro' || r.pit;
    let ad = Math.floor(R() * 32), adLeft = 0, gap = 0;
    for (let i0 = 0; i0 < n; i0 += per) {
      const i1 = Math.min(n, i0 + per), sm = r.s[(i0 + i1) >> 1]! % api.length; const w = api.halfWidth(sm, r.side > 0 ? 'L' : 'R'), room = r.pit ? 0 : api.barrier(sm, r.side > 0 ? 'L' : 'R') - w; const co = r.pit ? { hit: false, slow: false } : corner(sm, r.side); const tec = co.hit && room > 16;
      if (wallType) { const h = r.pit ? 1.12 : 1.06; extrude(arc, r, i0, i1, [[0.16, 0], [0.16, 0.22], [0.05, 0.42], [0.03, h]], WALL); extrude(arc, r, i0, i1, [[0.03, h], [-0.2, h], [-0.28, 0]], CAP); }
      else { for (let q = 0; q < 3; q++) extrude(arc, r, i0, i1, RAILP.slice(q * 7, q * 7 + 7), GALV); }
      if (tec) { if (co.slow) { extrude(arc, r, i0, i1, [[1.35, 0], [1.35, 1.2], [0.25, 1.2], [0.25, 0]], TEC); } else { extrude(arc, r, i0, i1, [[1.05, 0], [1.05, 1.06]], TYRE); extrude(arc, r, i0, i1, [[1.09, 0.18], [1.09, 0.92]], BELT); extrude(arc, r, i0, i1, [[1.05, 1.06], [0.2, 1.06]], TYRE); } }
      // postes
      const every = Math.max(1, Math.round((wallType ? 4 : 2.2) / ds)); const fence = !r.pit && (st.barrier === 'muro' || room < 46); const back = wallType ? -0.12 : -1.3;
      for (let i = i0; i < i1; i += every) { T.set(-r.nz[i]!, 0, r.nx[i]!); LFT.set(r.nx[i]!, 0, r.nz[i]!); if (!wallType) { O.set(r.x[i]! - r.nx[i]! * 0.08, r.y[i]! - 0.1, r.z[i]! - r.nz[i]! * 0.08); arc.box(O, T, LFT, 0.1, 1.24, 0.14, POST, 'tslfb'); } }
      if (fence) { const y0 = wallType ? 1.02 : 0.05, y1 = 3.35, o = fen.count; for (let i = i0; i <= i1; i++) { const nx = r.nx[i]!, nz = r.nz[i]!; const px = r.x[i]! + nx * back, pz = r.z[i]! + nz * back, u = r.u[i]! / 0.62; fen.v(px, r.y[i]! + y0, pz, nx, 0, nz, u, y0 / 0.62); fen.v(px, r.y[i]! + y1, pz, nx, 0, nz, u, y1 / 0.62); fen.v(px + nx * 0.55, r.y[i]! + y1 + 0.5, pz + nz * 0.55, nx, 0, nz, u, (y1 + 0.75) / 0.62); if (i < i1) { const q = o + (i - i0) * 3; fen.quad(q, q + 3, q + 4, q + 1); fen.quad(q + 1, q + 4, q + 5, q + 2); } }
        const ev = Math.max(1, Math.round(4 / ds)); for (let i = i0; i < i1; i += ev) { const nx = r.nx[i]!, nz = r.nz[i]!; T.set(-nz, 0, nx); LFT.set(nx, 0, nz); O.set(r.x[i]! + nx * (back - 0.06), r.y[i]! - 0.05, r.z[i]! + nz * (back - 0.06)); arc.box(O, T, LFT, 0.09, y1 + 0.05, 0.09, POST, 'slfb'); A.set(O.x, r.y[i]! + y1, O.z); B.set(O.x + nx * 0.6, r.y[i]! + y1 + 0.52, O.z + nz * 0.6); C.copy(B).addScaledVector(T, 0.08); D.copy(A).addScaledVector(T, 0.08); arc.face(A, B, C, D, 0, 0, 1, 1, ...POST); }
        for (const yy of [1.75, 2.55, 3.35]) extrude(arc, r, i0, i1, [[back + 0.02, yy], [back + 0.02, yy + 0.022]], POST); }
      // carteles: tandas de la misma marca, como en pista
      const bw = 8, m = Math.max(1, Math.round(bw / ds)); for (let i = i0; i + m <= i1; i += m) { if (adLeft <= 0 && gap <= 0) { ad = Math.floor(R() * 32); adLeft = 4 + Math.floor(R() * 9); gap = r.pit ? 1 : Math.floor(R() * (co.hit ? 3 : 14)); } if (adLeft > 0) { adLeft--; const [u0, v0, u1, v1] = adUV(ad); const f = tec ? (co.slow ? 1.37 : 1.11) : wallType ? 0.075 : 0.115, y0 = tec ? 0.2 : wallType ? 0.3 : 0.16, y1 = tec ? 0.98 : wallType ? 0.98 : 1.1; const a = r.side > 0 ? i : i + m, b = r.side > 0 ? i + m : i; const seg = Math.abs(b - a), dir = Math.sign(b - a); for (let q = 0; q < seg; q++) { const e = a + q * dir, f2 = e + dir; const U0 = u0 + ((u1 - u0) * q) / seg, U1 = u0 + ((u1 - u0) * (q + 1)) / seg; A.set(r.x[e]! + r.nx[e]! * f, r.y[e]! + y0, r.z[e]! + r.nz[e]! * f); B.set(r.x[f2]! + r.nx[f2]! * f, r.y[f2]! + y0, r.z[f2]! + r.nz[f2]! * f); C.copy(B).setY(r.y[f2]! + y1); D.copy(A).setY(r.y[e]! + y1); arc.face(A, B, C, D, U0, v0, U1, v1, [1, 1, 1], [0.55, 0, 0, K.ad]); } } else gap--; }
      acc += (i1 - i0) * ds; if (acc > 420) flush();
    } flush();
  }
  return { group: G, rails: rs };
}
