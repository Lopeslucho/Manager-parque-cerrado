/** Tribunas con gradas, techo, estructura y público. Se arman de una huella: frente hacia la pista, fondo, filas. */
import { DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3, type IUniform, type Material } from 'three';
import type { TrackApi } from './api';
import { adUV, archBuf, K, mat } from './arch';
import { patchMaterial } from './materials';
import { MeshBuf } from './meshbuf';
import { makePathPoint } from './path';
import { canvasTexture, rng } from './textures';
import type { SceneData } from '../geo/sceneFormat';

export interface StandSpec { /** desmontable: andamio a la vista */ temp?: boolean; /** extremos del frente (a nivel del suelo) */ a: [number, number]; b: [number, number]; /** altura del suelo */ y: number; /** fondo en m */ depth: number; rows: number; /** altura del primer escalón */ base: number; roof: boolean; seat: string; seed: number }
const PEOPLE = 64;
/** tira de gente vista de frente: 64 personas × 4 filas distintas */
export function crowdTexture(seed: number, hues: string[]): ReturnType<typeof canvasTexture> {
  const R = rng(seed); const skin = ['#e3b893', '#c98f68', '#8a5a3c', '#f0cdb0', '#a97250'], base = ['#d8d8d4', '#23262a', '#2f4a7a', '#8f2a2a', '#5b6670', '#c7b37a', '#3d5c3a', '#c2602c', '#7c8890', '#efe9dc'];
  return canvasTexture(4096, 512, (g, W, H) => { g.clearRect(0, 0, W, H); const cw = W / PEOPLE, ch = H / 4;
    for (let r = 0; r < 4; r++) for (let i = 0; i < PEOPLE; i++) { if (R() < 0.09) continue; const x = (i + 0.5) * cw + (R() - 0.5) * 10, y1 = (r + 1) * ch; const team = R() < 0.55, col = team ? hues[Math.floor(R() * hues.length)]! : base[Math.floor(R() * base.length)]!; const s = 0.88 + R() * 0.2, sk = skin[Math.floor(R() * skin.length)]!; const up = R();
      g.save(); g.translate(x, y1); g.scale(s, s); g.fillStyle = '#1d2024'; g.fillRect(-15, -30, 30, 30); g.fillStyle = col; g.beginPath(); g.moveTo(-19, -26); g.quadraticCurveTo(-23, -72, -11, -76); g.lineTo(11, -76); g.quadraticCurveTo(23, -72, 19, -26); g.fill(); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-19, -40, 38, 14);
      g.strokeStyle = up < 0.12 ? sk : col; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); if (up < 0.12) { g.moveTo(-16, -68); g.lineTo(-22, -104); g.moveTo(16, -68); g.lineTo(23, -102); } else { g.moveTo(-18, -66); g.lineTo(-20, -40); g.moveTo(18, -66); g.lineTo(19, -40); } g.stroke();
      g.fillStyle = sk; g.beginPath(); g.ellipse(0, -89, 9.5, 12, 0, 0, 7); g.fill(); const h = R(); g.fillStyle = h < 0.45 ? (team ? col : base[Math.floor(R() * base.length)]!) : ['#1c1713', '#3a2a1c', '#6b4a2a', '#b08a55', '#8b8b88'][Math.floor(R() * 5)]!; g.beginPath(); g.ellipse(0, -95, 10.5, 8.5, 0, Math.PI, 0); g.fill(); if (h < 0.45) g.fillRect(-13, -96, 26, 3); if (R() < 0.3) { g.fillStyle = '#101214'; g.fillRect(-8, -91, 16, 4); } g.restore(); } }, { aniso: 8 });
}
export function crowdMaterial(map: ReturnType<typeof crowdTexture>, time: IUniform, cheer: IUniform): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ map, alphaTest: 0.42, side: DoubleSide, roughness: 0.9 }); m.name = 'publico';
  return patchMaterial(m, { key: 'publico', uniforms: { uTime: time, uCheer: cheer }, vPars: 'uniform float uTime, uCheer; attribute vec2 aR;', vMain: `float ph = aR.x * 6.283 + position.x * .7 + position.z * .9; transformed.y += aR.y * (sin(uTime * 2.1 + ph) * .012 + max(0., sin(uTime * 5.5 + ph * 3.1)) * uCheer * .12); transformed.xz += aR.y * sin(uTime * 1.3 + ph * 2.) * .018;` });
}

export function buildStands(list: StandSpec[], arch: Material, crowd: Material, density: number): Group {
  const G = new Group(); G.name = 'tribunas'; let b = archBuf(), cr = new MeshBuf({ aR: 2 }), k = 0; const flush = (): void => { if (b.idx.length) { const m = new Mesh(b.geometry(), arch); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'tribuna'; G.add(m); } if (cr.idx.length) { const m = new Mesh(cr.geometry(), crowd); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'publico'; G.add(m); } b = archBuf(); cr = new MeshBuf({ aR: 2 }); k = 0; };
  const CONC = mat('#aeb0b0', 0.9, 0, 0, K.concrete), ST = mat('#c9cdcf', 0.45, 0.5, 0, K.rail), RF = mat('#d5d9db', 0.5, 0.3, 0, K.ribbed), UND = mat('#9a9ea0', 0.7), SC = mat('#b4b9bc', 0.5, 0, 0, K.scaffold), DK = mat('#3a3e41', 0.8);
  const P = (o: Vector3, t: Vector3, n: Vector3, u: number, v: number, y: number): Vector3 => new Vector3(o.x + t.x * u + n.x * v, o.y + y, o.z + t.z * u + n.z * v);
  for (const s of list) {
    const o = new Vector3(s.a[0], s.y, s.a[1]), t = new Vector3(s.b[0] - s.a[0], 0, s.b[1] - s.a[1]), len = t.length(); if (len < 4) continue; t.multiplyScalar(1 / len); const n = new Vector3(t.z, 0, -t.x); // hacia atrás: a→b con la pista a la derecha
    const R = rng(s.seed), rd = s.depth / s.rows, rh = Math.min(0.52, rd * 0.62), top = s.base + s.rows * rh; const seat = mat(s.seat, 0.6, 0, R(), K.seats); const nb = Math.max(1, Math.round(len / 26)), aisle = 1.2, bay = len / nb;
    // frente con cartel
    b.face(P(o, t, n, 0, 0, -0.5), P(o, t, n, len, 0, -0.5), P(o, t, n, len, 0, s.base + 0.95), P(o, t, n, 0, 0, s.base + 0.95), 0, 0, len, s.base + 1.4, ...CONC); const ad = Math.floor(R() * 32); const na = Math.floor(len / 9); for (let i = 0; i < na; i++) { const [u0, v0, u1, v1] = adUV(ad + Math.floor(i / 5)); const x0 = (i + 0.06) * (len / na), x1 = (i + 0.94) * (len / na); b.face(P(o, t, n, x1, -0.03, s.base - 0.1), P(o, t, n, x0, -0.03, s.base - 0.1), P(o, t, n, x0, -0.03, s.base + 0.9), P(o, t, n, x1, -0.03, s.base + 0.9), u1, v0, u0, v1, [1, 1, 1], [0.55, 0, 0, K.ad]); }
    for (let r = 0; r < s.rows; r++) { const v0 = r * rd + 0.6, y = s.base + r * rh; for (let q = 0; q < nb; q++) { const x0 = q * bay + aisle / 2, x1 = (q + 1) * bay - aisle / 2;
        b.face(P(o, t, n, x0, v0, y), P(o, t, n, x1, v0, y), P(o, t, n, x1, v0, y + rh), P(o, t, n, x0, v0, y + rh), 0, 0, x1 - x0, rh, ...CONC); b.face(P(o, t, n, x0, v0, y + rh), P(o, t, n, x1, v0, y + rh), P(o, t, n, x1, v0 + rd, y + rh), P(o, t, n, x0, v0 + rd, y + rh), 0, 0, x1 - x0, rd, ...CONC); const sy = y + rh + 0.4, sv = v0 + rd * 0.72; b.face(P(o, t, n, x0, sv, y + rh + 0.08), P(o, t, n, x1, sv, y + rh + 0.08), P(o, t, n, x1, sv + 0.12, sy + 0.32), P(o, t, n, x0, sv + 0.12, sy + 0.32), 0, 0, x1 - x0, 0.6, ...seat);
        // público: tiras de gente, con sectores más o menos llenos
        const full = density * (0.55 + 0.45 * R()); let x = x0; while (x < x1 - 0.5) { const w = Math.min(x1 - x, 3 + R() * 9); if (R() < full) { const ph = R(), off = Math.floor(R() * 64), row = Math.floor(R() * 4), np = w / 0.52, u0 = off / 64, u1 = u0 + np / 64, vv0 = row / 4 + 0.002, vv1 = vv0 + 0.246, h = 1.05; const yy = y + rh + 0.12, vz = v0 + rd * 0.55; const A = P(o, t, n, x, vz, yy), B = P(o, t, n, x + w, vz, yy); const i = cr.v(A.x, A.y, A.z, -n.x * 0.8, 0.6, -n.z * 0.8, u1, vv0, [ph, 0]); cr.v(B.x, B.y, B.z, -n.x * 0.8, 0.6, -n.z * 0.8, u0, vv0, [ph, 0]); cr.v(B.x, B.y + h, B.z, -n.x * 0.8, 0.6, -n.z * 0.8, u0, vv1, [ph, 1]); cr.v(A.x, A.y + h, A.z, -n.x * 0.8, 0.6, -n.z * 0.8, u1, vv1, [ph, 1]); cr.quad(i, i + 1, i + 2, i + 3); } x += w; } }
      for (let q = 0; q <= nb; q++) { const x = Math.min(len - 0.05, Math.max(0.05, q * bay)); b.face(P(o, t, n, x - aisle / 2, v0, y), P(o, t, n, x + aisle / 2, v0, y), P(o, t, n, x + aisle / 2, v0 + rd, y + rh), P(o, t, n, x - aisle / 2, v0 + rd, y + rh), 0, 0, aisle, rd, ...CONC); } }
    // costados, fondo y barandas
    const D = s.rows * rd + 0.6; for (const x of [0, len]) { b.face(P(o, t, n, x, 0, -0.5), P(o, t, n, x, D, -0.5), P(o, t, n, x, D, top + 1), P(o, t, n, x, 0, s.base + 0.95), 0, 0, D, top, ...(s.temp ? SC : CONC)); } b.face(P(o, t, n, len, D, -0.5), P(o, t, n, 0, D, -0.5), P(o, t, n, 0, D, top + 1.1), P(o, t, n, len, D, top + 1.1), 0, 0, len, top + 1.6, ...(s.temp ? SC : UND));
    for (let x = 0; x <= len + 0.1; x += len / Math.max(1, Math.round(len / 8))) { b.box(P(o, t, n, x, D + 0.25, -0.5), t, n, 0.4, top + 1.4 + (s.roof ? 4.2 : 0), 0.4, ST, 'slfb'); if (s.roof) { const y1 = top + 5; const A = P(o, t, n, x - 0.12, D + 0.2, y1), B = P(o, t, n, x + 0.12, D + 0.2, y1), C = P(o, t, n, x + 0.12, D * 0.02 - 1, y1 + 1.1), E = P(o, t, n, x - 0.12, D * 0.02 - 1, y1 + 1.1); const dn = (v: Vector3, h: number): Vector3 => v.clone().setY(v.y - h); b.face(A, E, dn(E, 0.25), dn(A, 1.3), 0, 0, 1, 1, ...ST); b.face(B, dn(B, 1.3), dn(C, 0.25), C, 0, 0, 1, 1, ...ST); b.face(dn(A, 1.3), dn(E, 0.25), dn(C, 0.25), dn(B, 1.3), 0, 0, 1, 1, ...ST); } }
    if (s.roof) { const y1 = top + 5.05, v1 = -1.6; b.face(P(o, t, n, -0.6, v1, y1 + 1.15), P(o, t, n, len + 0.6, v1, y1 + 1.15), P(o, t, n, len + 0.6, D + 0.8, y1), P(o, t, n, -0.6, D + 0.8, y1), 0, 0, len, D, ...RF); b.face(P(o, t, n, -0.6, D + 0.8, y1 - 0.12), P(o, t, n, len + 0.6, D + 0.8, y1 - 0.12), P(o, t, n, len + 0.6, v1, y1 + 1.0), P(o, t, n, -0.6, v1, y1 + 1.0), 0, 0, len, D, ...UND); b.face(P(o, t, n, -0.6, v1, y1 + 0.75), P(o, t, n, len + 0.6, v1, y1 + 0.75), P(o, t, n, len + 0.6, v1, y1 + 1.4), P(o, t, n, -0.6, v1, y1 + 1.4), 0, 0, len, 0.6, ...mat('#e9ebec', 0.5)); }
    b.box(P(o, t, n, len / 2, 0.12, s.base + 0.95), t, n, len, 0.05, 0.05, ST, 'tslfb'); void DK; if (++k > 5 || cr.count > 40000) flush();
  } flush(); return G;
}

/** Tribunas reales del circuito (OpenStreetMap / Overture) */
export function realStands(sc: SceneData, height: (x: number, z: number) => number, seed: number, seats: string[]): StandSpec[] {
  const R = rng(seed); let last = '', seat = seats[0]!; return sc.stands.map(([ax, az, bx, bz, dep, H, name], i) => { if (name !== last || !name) { seat = seats[Math.floor(R() * seats.length)]!; last = name; } let y = 1e9; for (const f of [0, 0.5, 1]) y = Math.min(y, height(ax + (bx - ax) * f, az + (bz - az) * f)); const L = Math.hypot(bx - ax, bz - az); const base = dep > 14 ? 2 : 1.2; let rows = Math.max(3, Math.min(44, Math.floor((dep - 0.6) / 0.86))); if (H > 4) rows = Math.max(3, Math.min(rows, Math.round((H - base) / 0.5))); const depth = Math.max(dep - 0.6, rows * 0.72); const roof = /central|principal|main|vip|paddock/i.test(name) || (dep > 17 && L > 45 && R() < 0.45); return { a: [ax, az], b: [bx, bz], y, depth: Math.min(depth, rows * 0.95), rows, base, roof, seat, seed: seed + i * 7 }; });
}
/** ¿El punto cae dentro de alguna tribuna? */
export function standTest(list: StandSpec[], m = 2): (x: number, z: number) => boolean { const Q = list.map((s) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L = Math.hypot(dx, dz) || 1; return { x: s.a[0], z: s.a[1], tx: dx / L, tz: dz / L, L, D: s.depth }; }); return (x, z) => { for (const q of Q) { const dx = x - q.x, dz = z - q.z, u = dx * q.tx + dz * q.tz, v = dx * q.tz - dz * q.tx; if (u > -m && u < q.L + m && v > -m && v < q.D + m) return true; } return false; }; }

/** Tribunas de reemplazo, cuando el circuito todavía no trae las suyas: recta principal y afuera de las curvas lentas. */
export function fallbackStands(api: TrackApi, seed: number, seats: string[]): StandSpec[] {
  const g = api.geom, L = api.length, out: StandSpec[] = [], p = makePathPoint(), R = rng(seed); const put = (s0: number, len: number, side: 1 | -1, back: number, rows: number, roof: boolean, base: number): void => { const sd = side > 0 ? 'L' : 'R'; let bmax = 0; for (let k = 0; k <= 8; k++) bmax = Math.max(bmax, api.barrier(s0 + (len * k) / 8, sd)); const at = (s: number): [number, number] => { const b = api.barrier(s, sd) + back; api.trackPoint(s, side * b, p); return [p.pos.x, p.pos.z]; }; const A = at(s0), B = at(s0 + len); const depth = rows * 0.86; // nada encima de otra parte de la pista
    const tx = B[0] - A[0], tz = B[1] - A[1], h = Math.hypot(tx, tz); const nx = (side * tz) / h, nz = (-side * tx) / h; for (const u of [0, 0.5, 1]) for (const v of [-1, depth + 4]) { const x = A[0] + tx * u + nx * v, z = A[1] + tz * u + nz * v, l = api.locate(x, z, 160); if (l && Math.abs(l.d) < api.barrier(l.s, l.d > 0 ? 'L' : 'R') + 1.2) return; }
    api.trackPoint(s0 + len / 2, side * bmax, p); const [a, b] = side > 0 ? [A, B] : [B, A]; out.push({ a, b, y: p.pos.y - 0.1, depth, rows, base, roof, seat: seats[Math.floor(R() * seats.length)]!, seed: Math.floor(R() * 1e6) }); };
  const op: 1 | -1 = api.pitLane.side > 0 ? -1 : 1; const s0 = g.grid.slot0 - 190; for (let k = 0; k < 4; k++) put(s0 + k * 66, 60, op, 4.5, g.street ? 15 : 26, k > 0 && k < 3, 2.2); for (let k = 0; k < 2; k++) put(s0 + 270 + k * 62, 56, op, 5, 16, false, 1.4);
  for (const c of g.corners) { if (c.radius > 130) continue; const side = c.dir === 'L' ? -1 : 1; put((c.s1 + 18) % L, 46, side, 5, 14, false, 1.3); if (c.radius < 70) put((c.s0 - 78 + L) % L, 50, side, 5, 16, false, 1.4); }
  return out;
}
