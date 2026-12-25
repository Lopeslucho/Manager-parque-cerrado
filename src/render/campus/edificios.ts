/**
 * Los ocho edificios de la sede, armados por código según el nivel (1-10): crecen de a poco, así cada obra se nota.
 * Ejes del mundo: x este, y arriba, z sur. Todo va a un solo MeshBuf con el material `archMaterial`.
 */
import { ShapeUtils, Vector2, Vector3 } from 'three';
import type { FacilityKey } from '@core/types';
import { K, mat, type Mat } from '../world/arch';
import type { MeshBuf } from '../world/meshbuf';

export interface CampusColors { primary: string; secondary: string; accent: string }
/** lote de cada edificio: centro y medidas en planta (m) */
export const LOTE: Record<FacilityKey, { x: number; z: number; w: number; d: number }> = {
  academy: { x: -100, z: 44, w: 66, d: 56 }, hq: { x: 0, z: 46, w: 112, d: 56 }, pitTraining: { x: 100, z: 44, w: 66, d: 56 }, designOffice: { x: -100, z: -14, w: 66, d: 48 },
  factory: { x: 0, z: -24, w: 114, d: 66 }, windTunnel: { x: 100, z: -36, w: 66, d: 92 }, simulator: { x: -100, z: -66, w: 66, d: 42 }, cfd: { x: 0, z: -78, w: 114, d: 26 },
};
const X = new Vector3(1, 0, 0), Zl = new Vector3(0, 0, -1), Z = new Vector3(0, 0, 1), Xl = new Vector3(1, 0, 0), O = new Vector3();
/** semilla del vidrio de torre (arch.ts) con la familia de fachada y el tinte pedidos */
const vidrio = (css: string, familia: number, tinte: [number, number], alto: number): Mat => { for (let i = 1; i < 2000; i++) { const s = i / 2003, t = (s * 23.7) % 1; if (Math.floor(((s * 7.31) % 1) * 5) === familia && t > tinte[0] + 0.02 && t < tinte[1] - 0.02) return mat(css, 1 + s, alto, 0, K.glass); } return mat(css, 1.5, alto, 0, K.glass); };
const AZUL: [number, number] = [0, 0.3], VERDE: [number, number] = [0.3, 0.5], GRIS: [number, number] = [0.68, 0.85];
const BLANCO = '#e4e6e4', CHAPA = '#c3c9cc', OSCURO = '#262b30', TECHO = '#b4b6b2';

export class Obra {
  /** caja que ocupa lo construido, para tocarlo y para el andamio */ alto = 0;
  constructor(private b: MeshBuf, private c: CampusColors) {}
  /** caja alineada a los ejes: centro en planta, piso, ancho x, alto, fondo z */
  caja(x: number, z: number, y: number, w: number, h: number, d: number, m: Mat, techo: Mat | null = mat(TECHO, 0.9, 0, 0, K.roof), caras = 'slfb'): void { this.b.box(O.set(x, y, z), X, Zl, w, h, d, m, caras); if (techo) this.b.box(O.set(x, y, z), X, Zl, w, h, d, techo, 't'); this.alto = Math.max(this.alto, y + h); }
  /** pretil: cornisa fina alrededor del techo */
  pretil(x: number, z: number, y: number, w: number, d: number, m: Mat, h = 0.7, e = 0.35): void { for (const s of [-1, 1]) { this.b.box(O.set(x, y, z + (s * (d - e)) / 2), X, Zl, w, h, e, m, 'tslfbu'); this.b.box(O.set(x + (s * (w - e)) / 2, y, z), Z, Xl, d - 2 * e, h, e, m, 'tslfbu'); } }
  /** volumen extruido de contorno libre [x,z]… con techo */
  prisma(p: [number, number][], y: number, h: number, m: Mat, techo: Mat | null, abajo = false): void {
    const b = this.b, n = p.length; let a = 0; for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]!; a += p[i]![0] * q[1] - q[0] * p[i]![1]; } let u = 0; const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3();
    for (let i = 0; i < n; i++) { const k = a > 0 ? i : n - 1 - i, q = p[k]!, r = p[a > 0 ? (k + 1) % n : (k - 1 + n) % n]!, l = Math.hypot(r[0] - q[0], r[1] - q[1]); if (l < 0.01) continue; b.face(A.set(r[0], y, r[1]), B.set(q[0], y, q[1]), C.set(q[0], y + h, q[1]), D.set(r[0], y + h, r[1]), u, 0, u + l, h, ...m); u += l; }
    const tapa = (yy: number, ny: number, mt: Mat): void => { const v = p.map((q) => new Vector2(q[0], q[1])), f = ShapeUtils.triangulateShape(v, []), o = b.count; for (const q of v) b.v(q.x, yy, q.y, 0, ny, 0, q.x, q.y, ...mt); b.up(f, o); }; if (techo) tapa(y + h, 1, techo); if (abajo && techo) tapa(y, -1, techo); this.alto = Math.max(this.alto, y + h);
  }
  /** caño por una lista de puntos con su radio */
  tubo(p: [number, number, number, number][], m: Mat, seg = 20): void {
    const b = this.b, n = p.length, T = new Vector3(), U = new Vector3(), V = new Vector3(), N = new Vector3(); let l = 0, prev = -1;
    for (let i = 0; i < n; i++) { const q = p[i]!, a = p[Math.max(0, i - 1)]!, c = p[Math.min(n - 1, i + 1)]!; T.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(); U.set(0, 1, 0); if (Math.abs(T.y) > 0.95) U.set(1, 0, 0); V.crossVectors(T, U).normalize(); U.crossVectors(V, T).normalize(); if (i) l += Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]); const o = b.count;
      for (let j = 0; j <= seg; j++) { const g = (j / seg) * 6.28318; N.copy(U).multiplyScalar(Math.cos(g)).addScaledVector(V, Math.sin(g)); b.v(q[0] + N.x * q[3], q[1] + N.y * q[3], q[2] + N.z * q[3], N.x, N.y, N.z, l, (j / seg) * q[3] * 6.28, ...m); } if (prev >= 0) for (let j = 0; j < seg; j++) b.quad(prev + j, o + j, o + j + 1, prev + j + 1); prev = o; this.alto = Math.max(this.alto, q[1] + q[3]); }
  }
  cupula(x: number, y: number, z: number, r: number, m: Mat): void { const p: [number, number, number, number][] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * 1.5708; p.push([x, y + Math.sin(a) * r, z, Math.max(0.01, Math.cos(a) * r)]); } const b = this.b; let prev = -1; const S = 32; for (const q of p) { const o = b.count; for (let j = 0; j <= S; j++) { const g = (j / S) * 6.28318, nx = Math.cos(g) * (q[3] / r), nz = Math.sin(g) * (q[3] / r), ny = (q[1] - y) / r; b.v(q[0] + Math.cos(g) * q[3], q[1], q[2] + Math.sin(g) * q[3], nx, ny, nz, (j / S) * r * 6.28, q[1] - y, ...m); } if (prev >= 0) for (let j = 0; j < S; j++) b.quad(prev + j, o + j, o + j + 1, prev + j + 1); prev = o; } this.alto = Math.max(this.alto, y + r); }
  private get pri(): Mat { return mat(this.c.primary, 0.45, 0.1); }
  private franja(x: number, z: number, y: number, w: number, d: number, h: number, tapa = false): void { this.b.box(O.set(x, y, z), X, Zl, w + 0.12, h, d + 0.12, this.pri, tapa ? 'slfbt' : 'slfb'); }
  private equipos(x: number, z: number, y: number, w: number, d: number, n: number, s: number): void { for (let i = 0; i < n; i++) { const r = ((Math.sin((i + 1) * 12.9898 + s) * 43758.5453) % 1 + 1) % 1, q = ((Math.sin((i + 1) * 78.233 + s) * 12543.123) % 1 + 1) % 1; this.caja(x + (r - 0.5) * w * 0.8, z + (q - 0.5) * d * 0.7, y, 2.2 + 2 * q, 1.3 + r, 2 + r, mat('#a9adae', 0.7), mat('#8d9192', 0.7)); } }

  /** Sede: media luna vidriada que abraza la plaza y el estanque */
  hq(n: number): void {
    const { x, z } = LOTE.hq, cz = z + 38, a = 0.66 + 0.042 * n, r0 = 33, r1 = 46 + 0.4 * n, pisos = 2 + Math.round(n / 3.4), h = pisos * 3.9; const arco = (ra: number, rb: number, g: number, k = 28): [number, number][] => { const o: [number, number][] = []; for (let i = 0; i <= k; i++) { const t = -g + (2 * g * i) / k; o.push([x + Math.sin(t) * ra, cz - Math.cos(t) * ra]); } for (let i = k; i >= 0; i--) { const t = -g + (2 * g * i) / k; o.push([x + Math.sin(t) * rb, cz - Math.cos(t) * rb]); } return o; };
    this.prisma(arco(r0, r1, a), 0, h, vidrio('#d9dcda', 1, AZUL, h), null); this.prisma(arco(r0 - 2.2, r1 + 1.4, a + 0.035), h, 0.55, mat(BLANCO, 0.5), mat('#c9cbc7', 0.85, 0, 0, K.roof), true); this.prisma(arco(r0 - 2.3, r0 - 1.9, a + 0.035), h + 0.5, 0.75, this.pri, this.pri);
    if (n >= 5) { const g = a * (0.35 + 0.05 * n); this.prisma(arco(r0 + 3.4, r1 - 3, g), h + 0.55, 3.7, vidrio('#d9dcda', 4, AZUL, 3.7), null); this.prisma(arco(r0 + 2.4, r1 - 2, g + 0.03), h + 4.25, 0.4, mat(BLANCO, 0.5), mat('#c9cbc7', 0.85, 0, 0, K.roof), true); }
    // marquesina de entrada con columnas, tótem y mástiles
    this.caja(x, z + 9.5, 4.1, 17, 0.4, 8, mat(BLANCO, 0.5), mat('#c9cbc7', 0.85), 'slfbu'); for (const s of [-7.4, 7.4]) this.caja(x + s, z + 12.6, 0, 0.35, 4.1, 0.35, mat('#8e9598', 0.4, 0.6), null); this.caja(x - 30, z + 27, 0, 1.1, 7.5, 3, this.pri, this.pri); this.caja(x - 30, z + 27, 7.5, 1.14, 0.5, 3.04, mat(this.c.accent, 0.4, 0, 0.6, K.lit), null, 'slfbt');
    for (let i = 0; i < 3; i++) { const fx = x + 24 + i * 3.4, fz = z + 27; this.caja(fx, fz, 0, 0.14, 11, 0.14, mat('#d5d9da', 0.3, 0.7), null); const m = mat([this.c.primary, '#e9e9e5', this.c.secondary][i]!, 0.8); this.b.face(new Vector3(fx + 0.1, 8.6, fz), new Vector3(fx + 2.9, 8.35, fz + 0.5), new Vector3(fx + 2.9, 10.25, fz + 0.5), new Vector3(fx + 0.1, 10.6, fz), 0, 0, 3, 2, ...m); }
  }
  /** Taller: nave de techo en dientes de sierra con luz del norte y andenes de carga */
  factory(n: number): void {
    const { x, z } = LOTE.factory, w = 58 + 5.2 * n, d = 42 + n, h = 9.5 + 0.15 * n, x0 = x - w / 2, cz = z - 3; this.caja(x, cz, 0, w, h, d, mat(CHAPA, 0.5, 0.25, 0, K.ribbed), null); this.franja(x, cz, h - 1.5, w, d, 1.5); const k = Math.max(5, Math.round(w / 10.5)), p = w / k, V = (a: number, y: number, c: number): Vector3 => new Vector3(a, y, c), zs = cz + d / 2, zn = cz - d / 2, VID = mat('#cfd6d8', 0.3, 0, 0, K.glass), CH = mat('#d3d7d7', 0.55, 0.15, 0, K.ribbed);
    for (let i = 0; i < k; i++) { const a = x0 + i * p, b = a + p, t = h + 3.4; this.b.face(V(b, h, zs), V(b, h, zn), V(a, t, zn), V(a, t, zs), 0, 0, d, p, ...CH); this.b.face(V(a, h, zn), V(a, h, zs), V(a, t, zs), V(a, t, zn), 0, 0, d, 3.4, ...VID); for (const c of [zs, zn]) { const o = this.b.count, s = c === zs ? 1 : -1, C = mat(CHAPA, 0.5, 0.25, 0, K.ribbed); this.b.v(a, h, c, 0, 0, s, 0, 0, ...C); this.b.v(b, h, c, 0, 0, s, p, 0, ...C); this.b.v(a, t, c, 0, 0, s, 0, 3.4, ...C); this.b.tri(o, o + 1, o + 2); } } this.alto = Math.max(this.alto, h + 3.4);
    // frente: cinta vidriada, portones y andenes
    this.caja(x - w * 0.18, zs + 2.2, 0, w * 0.5, 6.2, 4.4, vidrio('#d4d8d8', 1, GRIS, 6.2)); for (let i = 0; i < 3 + Math.floor(n / 3); i++) { const gx = x + w * 0.18 + i * 5.6; if (gx > x + w / 2 - 3) break; this.b.box(O.set(gx, 0, zs + 0.06), X, Zl, 4.2, 4.8, 0.16, mat('#5a6268', 0.6, 0.2, 0, K.ribbed), 'slfbt'); this.b.box(O.set(gx, 4.9, zs + 1), X, Zl, 4.8, 0.2, 2, mat(BLANCO, 0.6), 'tslfbu'); }
    if (n >= 4) for (let i = 0; i < Math.min(4, n - 3); i++) { const sx = x + w / 2 + 3.4, sz = zn + 5 + i * 5.4; this.tubo([[sx, 0, sz, 2], [sx, 8.6 + (i % 2) * 1.4, sz, 2], [sx, 9.4 + (i % 2) * 1.4, sz, 1.2], [sx, 9.6 + (i % 2) * 1.4, sz, 0.02]], mat('#d9dcdb', 0.35, 0.45)); }
    if (n >= 7) { this.caja(x - w * 0.18, cz + 2, h, w * 0.3, 7.6, 9, vidrio('#cdd2d3', 1, GRIS, 7.6)); this.franja(x - w * 0.18, cz + 2, h + 7.0, w * 0.3, 9, 0.62); }
  }
  /** Túnel de viento: nave y circuito cerrado de aire por afuera, con el ventilador a la vista */
  windTunnel(n: number): void {
    const { x, z } = LOTE.windTunnel, l = 46 + 2.4 * n, h = 10.5 + 0.35 * n, w = 21, bx = x + 14; this.caja(bx, z, 0, w, h, l, mat('#d0d5d6', 0.5, 0.2, 0, K.ribbed)); this.franja(bx, z, h - 2, w, l, 1.2); this.pretil(bx, z, h, w, l, mat(BLANCO, 0.5)); this.equipos(bx, z, h, w, l, 3 + n, 3.1);
    const r = 2.3 + 0.17 * n, y = r + 1.5, tx = x - 13, za = z - l / 2 + r + 2, zb = z + l / 2 - r - 2, C = mat('#e9ebe9', 0.38, 0.12), pts: [number, number, number, number][] = [[bx - w / 2 + 1, y, za, r * 1.25], [tx + 5, y, za, r * 1.25]]; const codo = (cx: number, cz: number, a0: number, a1: number, R: number, q: number): void => { for (let i = 0; i <= 6; i++) { const a = a0 + ((a1 - a0) * i) / 6; pts.push([cx + Math.cos(a) * R, y, cz + Math.sin(a) * R, q]); } }; codo(tx + 5, za + 5, -1.5708, -3.1416, 5, r * 1.2); pts.push([tx, y, z - 8, r]); pts.push([tx, y, z - 5, r * 1.35], [tx, y, z + 5, r * 1.35], [tx, y, z + 8, r]); codo(tx + 5, zb - 5, 3.1416, 1.5708, 5, r * 1.05); pts.push([bx - w / 2 + 1, y, zb, r * 1.1]); this.tubo(pts, C, 24);
    for (const [q, k] of [[z - 5, 1.45], [z + 5, 1.45], [z - 17, 1.24], [z + 17, 1.1]] as const) this.tubo([[tx, y, q - 0.5, r * k], [tx, y, q + 0.5, r * k]], Math.abs(q - z) < 6 ? this.pri : mat('#aeb4b6', 0.5, 0.3), 24); for (const q of [z - 19, z - 5, z + 5, z + 19]) { this.caja(tx, q, 0, r * 2.1, y - r * 0.6, 0.9, mat('#a7a9a5', 0.9, 0, 0, K.concrete), null); }
    if (n >= 6) { this.caja(x + 14, z + l / 2 + 5, 0, w, 6.4, 9, vidrio('#d9dcda', 1, VERDE, 6.4)); this.pretil(x + 14, z + l / 2 + 5, 6.4, w, 9, this.pri, 0.6); }
  }
  /** Oficina técnica: placas vidriadas en bandas; con los niveles suma pisos y una segunda ala */
  designOffice(n: number): void {
    const { x, z } = LOTE.designOffice, p = 2 + Math.round(n / 2.6), h = p * 3.8, w = 48, d = 15; const G = vidrio('#e3e4e0', 1, VERDE, h); this.caja(x, z - 8, 0, w, h, d, G); this.pretil(x, z - 8, h, w, d, mat(BLANCO, 0.5)); this.caja(x + w / 2 + 2, z - 8, 0, 4, h + 3, 8, mat(this.c.primary, 0.55, 0.1), mat(this.c.primary, 0.6));
    for (let i = 0; i < Math.min(18, 4 + n * 2); i++) this.b.face(new Vector3(x - 21 + (i % 9) * 4.4, h + 0.35, z - 4.4 - Math.floor(i / 9) * 4.6), new Vector3(x - 17.4 + (i % 9) * 4.4, h + 0.35, z - 4.4 - Math.floor(i / 9) * 4.6), new Vector3(x - 17.4 + (i % 9) * 4.4, h + 1.6, z - 7.6 - Math.floor(i / 9) * 4.6), new Vector3(x - 21 + (i % 9) * 4.4, h + 1.6, z - 7.6 - Math.floor(i / 9) * 4.6), 0, 0, 3.6, 3.4, ...mat('#141d33', 0.16, 0.3));
    if (n >= 5) { const q = Math.max(2, p - 1), hh = q * 3.8, ww = 16 + 2.4 * (n - 4); this.caja(x - w / 2 + ww / 2, z + 12, 0, ww, hh, 13, vidrio('#e3e4e0', 1, VERDE, hh)); this.pretil(x - w / 2 + ww / 2, z + 12, hh, ww, 13, mat(BLANCO, 0.5)); this.caja(x - w / 2 + 6, z + 2.5, 3.9, 4, 3.2, 6.2, vidrio('#d9dcda', 4, AZUL, 3.2), mat(BLANCO, 0.6), 'slfbu'); }
  }
  /** Simulador: cubo negro con cinta de luz y la cúpula de proyección */
  simulator(n: number): void {
    const { x, z } = LOTE.simulator, w = 26 + 1.6 * n, h = 7.5 + 0.35 * n, r = 6.2 + 0.42 * n; this.caja(x - 8, z, 0, w, h, 23, mat(OSCURO, 0.45, 0.35, 0, K.ribbed), mat('#4a4f52', 0.85, 0, 0, K.roof)); this.b.box(O.set(x - 8, h * 0.62, z), X, Zl, w + 0.16, 0.45, 23.16, mat(this.c.primary, 0.4, 0, 0.8, K.lit), 'slfb'); const cx = x - 8 + w / 2 + r * 0.45; this.tubo([[cx, 0, z, r], [cx, 3, z, r]], mat('#d9dcdb', 0.5), 32); this.cupula(cx, 3, z, r, mat('#eceeec', 0.42, 0.05)); this.tubo([[cx, 2.7, z, r + 0.12], [cx, 3.25, z, r + 0.12]], this.pri, 32);
    if (n >= 6) this.caja(x - 8 - w * 0.2, z, h, w * 0.4, 3.6, 13, vidrio('#8d9599', 1, GRIS, 3.6)); this.equipos(x - 12, z, h, w * 0.6, 20, 2 + Math.floor(n / 2), 7.7);
  }
  /** Centro de cálculo: caja cerrada con torres de frío en el techo y grupos electrógenos */
  cfd(n: number): void {
    const { x, z } = LOTE.cfd, w = 34 + 5 * n, h = 7.2, d = 17; this.caja(x, z, 0, w, h, d, mat('#59626a', 0.5, 0.35, 0, K.ribbed), mat('#8f9496', 0.88, 0, 0, K.roof)); this.franja(x, z, h - 0.9, w, d, 0.9); const k = Math.min(10, 2 + n); for (let i = 0; i < k; i++) { const q = x - w / 2 + ((i + 0.5) * w) / k; this.caja(q, z - 1, h, 3.6, 2.5, 9, mat('#d7dbdb', 0.5, 0.2, 0, K.ribbed), mat('#7d8385', 0.7)); for (const s of [-3, 0, 3]) this.tubo([[q, h + 2.5, z - 1 + s, 1.15], [q, h + 2.95, z - 1 + s, 1.15], [q, h + 2.96, z - 1 + s, 0.01]], mat('#33393d', 0.6), 14); }
    for (let i = 0; i < 2 + Math.floor(n / 3); i++) this.caja(x + w / 2 + 4.5 + i * 4, z, 0, 2.6, 2.8, 8, mat('#e3e5e2', 0.5, 0.1, 0, K.ribbed), mat('#c9ccca', 0.7)); this.caja(x - w / 2 + 6, z + d / 2 + 1.4, 0, 8, 4, 2.8, vidrio('#d9dcda', 1, AZUL, 4));
  }
  /** Centro de paradas: réplica de la calle de boxes, con cubierta y gimnasio */
  pitTraining(n: number): void {
    const { x, z } = LOTE.pitTraining, k = 2 + Math.floor(n / 4), w = k * 7.6, gx = x + 4, LIN = mat('#e8e8e4', 0.8), PR = mat(this.c.primary, 0.7), raya = (a: number, c: number, l: number, e: number, m: Mat): void => this.b.box(O.set(a, 0.03, c), X, Zl, l, 0.03, e, m, 't'); this.caja(gx, z - 14, 0, w + 2, 6.4, 13, mat(BLANCO, 0.55), mat(TECHO, 0.9, 0, 0, K.roof)); this.franja(gx, z - 14, 5, w + 2, 13, 1.4);
    for (let i = 0; i < k; i++) { const q = gx - w / 2 + (i + 0.5) * 7.6; this.b.box(O.set(q, 0, z - 7.42), X, Zl, 6, 4.4, 0.1, mat('#15181b', 0.7), 'slfbt'); raya(q, z - 2.6, 6.2, 0.2, LIN); raya(q, z + 2.6, 6.2, 0.2, LIN); raya(q - 3, z, 0.2, 5.2, LIN); raya(q + 3, z, 0.2, 5.2, LIN); raya(q, z, 1.4, 5.4, PR); } raya(x + 2, z + 6, 58, 0.18, LIN); raya(x + 2, z + 13, 58, 0.18, LIN);
    if (n >= 3) { const h = 7.6; this.caja(gx, z + 0.5, h, w + 5, 0.45, 13, mat(BLANCO, 0.5), mat('#d6d9d7', 0.6, 0.1, 0, K.ribbed), 'slfbu'); this.franja(gx, z + 0.5, h - 0.05, w + 5, 13, 0.5); for (const s of [-1, 1]) for (const t of [-5.4, 6.4]) this.caja(gx + (s * (w + 3.6)) / 2, z + 0.5 + t, 0, 0.4, h, 0.4, mat('#83898c', 0.4, 0.6), null); }
    if (n >= 5) { const gh = 5 + 0.5 * n; this.caja(x - 23, z - 11, 0, 15, gh, 19, vidrio('#d9dcda', 1, GRIS, gh)); this.pretil(x - 23, z - 11, gh, 15, 19, this.pri, 0.6); }
  }
  /** Academia: escuela de dos plantas junto a la pista de karting */
  academy(n: number): void {
    const { x, z } = LOTE.academy, w = 20 + 2.2 * n, h = 7.4; this.caja(x - 26 + w / 2, z - 19, 0, w, h, 12, mat('#d8c9ae', 2, 0, 0.62, K.facade)); this.caja(x - 26 + w / 2, z - 19, h, w + 1.6, 0.5, 13.6, mat(BLANCO, 0.5), mat('#c9cbc7', 0.85, 0, 0, K.roof), 'slfbu'); this.franja(x - 26 + w / 2, z - 19, h + 0.5, w * 0.5, 5, 1.6, true); if (n >= 6) { this.caja(x - 21, z - 19, h + 0.5, 10, 3.6, 10, vidrio('#d9dcda', 1, VERDE, 3.6)); }
    if (n >= 4) for (let i = 0; i < 4; i++) this.caja(x + 2, z - 9.2 + i * -0.9, 0, 20 + n, 0.45 * (i + 1), 0.9, mat(i % 2 ? this.c.primary : '#c9ccca', 0.7), mat(i % 2 ? this.c.primary : '#d9dbd8', 0.7));
  }
  /** Lo que se ve durante una obra: andamio, grúa, cerco y materiales */
  enObra(k: FacilityKey): void {
    const L = LOTE[k], alto = Math.max(8, this.alto), A = mat('#b9bdbe', 0.5, 0.5, 0, K.scaffold), AM = mat('#e0a321', 0.5, 0.2), gx = L.x + L.w / 2 - 6, gz = L.z - L.d / 2 + 5, H = alto + 17; const w = Math.min(30, L.w * 0.4); this.caja(L.x + L.w * 0.18, L.z + L.d * 0.28, 0, w, alto + 1.5, 1.6, A, null); this.caja(L.x + L.w * 0.18, L.z + L.d * 0.28 - 7, 0, w - 2, alto * 0.7, 11, mat('#a9a79f', 0.95, 0, 0, K.concrete), mat('#99978f', 0.95, 0, 0, K.concrete)); for (let i = 0; i < 8; i++) this.caja(L.x + L.w * 0.18 - w / 2 + 2 + (i * (w - 4)) / 7, L.z + L.d * 0.28 - 7, alto * 0.7, 0.35, 2.6, 0.35, mat('#8d5f3f', 0.9), null);
    this.caja(gx, gz, 0, 4.4, 1, 4.4, mat('#a7a9a5', 0.9, 0, 0, K.concrete), mat('#a7a9a5', 0.9)); const cel = (a: Vector3, b2: Vector3, e: number): void => { const d = b2.clone().sub(a), l = d.length(), nn = Math.max(2, Math.round(l / (e * 1.6))); d.normalize(); const u = Math.abs(d.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), v = new Vector3().crossVectors(d, u).normalize(); u.crossVectors(v, d).normalize(); const P = (i: number, s: number, t: number): [number, number, number, number] => { const q = a.clone().addScaledVector(d, (l * i) / nn).addScaledVector(u, (s * e) / 2).addScaledVector(v, (t * e) / 2); return [q.x, q.y, q.z, e * 0.055]; }; for (const [s, t] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) this.tubo([P(0, s, t), P(nn, s, t)], AM, 4); for (let i = 0; i < nn; i++) { const s = i % 2 ? 1 : -1; this.tubo([P(i, s, 1), P(i + 1, -s, 1)], AM, 3); this.tubo([P(i, s, -1), P(i + 1, -s, -1)], AM, 3); this.tubo([P(i, 1, s), P(i + 1, 1, -s)], AM, 3); this.tubo([P(i, -1, s), P(i + 1, -1, -s)], AM, 3); } };
    cel(new Vector3(gx, 1, gz), new Vector3(gx, H, gz), 1.7); const a = Math.atan2(L.z + 6 - gz, L.x - gx), cx = Math.cos(a), cz = Math.sin(a); cel(new Vector3(gx, H, gz), new Vector3(gx + cx * 34, H, gz + cz * 34), 1.3); cel(new Vector3(gx, H, gz), new Vector3(gx - cx * 11, H, gz - cz * 11), 1.3); this.caja(gx - cx * 10, gz - cz * 10, H - 2.6, 2.6, 2.4, 2.6, mat('#8d8f8c', 0.9, 0, 0, K.concrete), mat('#8d8f8c', 0.9), 'slfbu'); this.caja(gx + 1.7, gz + 1.2, H - 2.4, 1.6, 2.2, 1.6, mat('#dfe3e3', 0.3), mat('#dfe3e3', 0.4), 'slfbu'); this.tubo([[gx, H, gz, 0.3], [gx, H + 5.4, gz, 0.12]], AM, 6);
    for (const s of [-8, 26]) this.tubo([[gx, H + 5.2, gz, 0.05], [gx + cx * s, H + 0.6, gz + cz * s, 0.05]], mat('#4b5054', 0.5, 0.5), 3); this.tubo([[gx + cx * 22, H, gz + cz * 22, 0.05], [gx + cx * 22, alto + 5, gz + cz * 22, 0.05]], mat('#33393d', 0.5), 3); this.caja(gx + cx * 22, gz + cz * 22, alto + 3.8, 5, 0.5, 1.4, mat('#9c5a34', 0.7), mat('#9c5a34', 0.7), 'slfbu');
  }
}
