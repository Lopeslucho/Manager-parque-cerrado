/**
 * Corredor de pista: todo lo que rodea al asfalto, sin tocar la GPU.
 * Por cada muestra del eje y a cada lado: hasta dónde llega el suelo propio (`lim`, no se mete en otro tramo ni en boxes),
 * dónde está la barrera (`bar`), si se dibuja (`wall`) y qué hay en la escapatoria (`type`).
 */
import type { TrackGeom } from '@core/types/session';
import type { PitLaneDims } from './api';
import { makePathPoint, type Path, type PathIndex } from './path';

export type Side = 'L' | 'R';
export const RUNOFF = ['asphalt', 'grass', 'gravel', 'sand', 'wall'] as const;
export type RunoffType = (typeof RUNOFF)[number];
export interface SideProfile {
  /** m desde el eje */
  bar: Float32Array; lim: Float32Array;
  /** 0 sin barrera, 1 con barrera */
  wall: Uint8Array;
  /** índice en RUNOFF */
  type: Uint8Array;
  /** altura de piano 0-1 y ancho en m */
  kerb: Float32Array; kerbW: Float32Array;
  /** 1 = del otro lado está la calle de boxes */
  zone: Uint8Array;
}
/** Calle de boxes por muestra de su eje; desplazamientos firmados, + izquierda de la marcha */
export interface PitProfile {
  n: number; step: number;
  /** borde del lado pista y del lado opuesto a la pista */
  inner: Float32Array; outer: Float32Array;
  /** 0-1: la calle ya está separada del asfalto de pista */
  free: Float32Array;
  /** s de pista frente a cada muestra */
  s: Float32Array;
  /** signo del lado en que está la pista vista desde la calle */
  trackSide: 1 | -1;
  /** tramo con garajes, m en la calle */
  g0: number; g1: number;
  /** fondo útil de los garajes */
  depth: number;
  /** m libres hacia afuera desde el borde opuesto a la pista (paddock) */
  apron: Float32Array;
}
export interface Corridor {
  readonly n: number; readonly step: number;
  readonly L: SideProfile; readonly R: SideProfile;
  readonly pit: PitProfile;
  readonly pitLane: PitLaneDims;
  barrier(s: number, side: Side): number;
  /** hasta dónde llega el suelo propio */
  limit(s: number, side: Side): number;
  /** altura del suelo a un costado del eje, con pianos */
  surfaceY(s: number, d: number): number;
  /** igual, sin pianos */
  baseY(s: number, d: number): number;
  kerbY(s: number, d: number): number;
  /** m hacia adentro de lo que cubre el suelo de boxes y paddock (negativo = afuera) */
  pitCover(x: number, z: number): number;
  /** si un punto cae dentro de la calle o de los garajes, el lugar más cercano detrás de ellos; null si no molesta */
  pitPush(x: number, z: number): [number, number] | null;
}

export const KERB_W = 1.5;
/** perfil del piano: sube en rampa, meseta y cae afuera. e = m desde el borde */
export const kerbProfile = (e: number, w = KERB_W): number => {
  if (e <= 0 || e >= w) return 0;
  const u = e / w; return u < 0.72 ? 0.058 * Math.sin((u / 0.72) * Math.PI * 0.5) : 0.058 * (1 - ((u - 0.72) / 0.28) ** 2);
};
const smooth = (a: Float32Array, r: number, closed = true): Float32Array => {
  const n = a.length, o = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -r; j <= r; j++) { let k = i + j; if (closed) k = (k + n) % n; else if (k < 0 || k >= n) continue; const q = r + 1 - Math.abs(j); s += a[k]! * q; w += q; } o[i] = s / w; }
  return o;
};
const minf = (a: Float32Array, r: number): Float32Array => { const n = a.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = Infinity; for (let j = -r; j <= r; j++) m = Math.min(m, a[(i + j + n) % n]!); o[i] = m; } return o; };
export const inRange = (s: number, s0: number, s1: number): boolean => (s0 <= s1 ? s >= s0 && s <= s1 : s >= s0 || s <= s1);

export function buildCorridor(geom: TrackGeom, track: Path, index: PathIndex, pit: Path, pitIndex: PathIndex): Corridor {
  const n = track.n, step = track.step, L = geom.lengthM, p = makePathPoint();
  const pSide: 1 | -1 = geom.pit.side === 'L' ? 1 : -1, gSide: 1 | -1 = geom.pit.garageSide === 'L' ? 1 : -1;

  // ── calle de boxes frente a la pista ──
  const pn = Math.max(8, Math.round(pit.length / 4)), pstep = pit.length / (pn - 1);
  const pS = new Float32Array(pn), pGap = new Float32Array(pn);
  for (let j = 0; j < pn; j++) {
    pit.sample(j * pstep, 0, p); const l = index.locate(p.pos.x, p.pos.z, 260); if (!l) { pGap[j] = 200; pS[j] = 0; continue; }
    pS[j] = l.s; const side = l.d >= 0 ? geom.wl : geom.wr; pGap[j] = l.d * pSide > 0 ? Math.abs(l.d) - track.value(side, l.s) : -Math.abs(l.d);
  }
  const inBox = (ps: number): boolean => ps >= geom.pit.limitS0 && ps <= geom.pit.limitS1;
  let gapMin = Infinity; for (let j = 0; j < pn; j++) if (inBox(j * pstep)) gapMin = Math.min(gapMin, pGap[j]!);
  const own = gSide === pSide; // los garajes están del lado opuesto a la pista (lo normal); en Mónaco, entre la pista y la calle
  const wallOff = own ? Math.max(1.95, Math.min(3.4, gapMin - 0.75)) : 3.6;
  const garageOff = own ? 8.6 : Math.max(5.4, Math.min(8.6, gapMin - 4.6));
  const pitLane: PitLaneDims = { fast: 0, stop: gSide * Math.min(3.9, garageOff - 2.2), garage: gSide * garageOff, wall: -gSide * wallOff, side: gSide };
  const boxW = geom.pit.boxS.length > 1 ? Math.abs(geom.pit.boxS[1]! - geom.pit.boxS[0]!) : 16;
  const b0 = Math.min(...geom.pit.boxS), b1 = Math.max(...geom.pit.boxS);
  const tSide = (-pSide) as 1 | -1; // la pista, vista desde la calle
  const pitP: PitProfile = {
    n: pn, step: pstep, inner: new Float32Array(pn), outer: new Float32Array(pn), free: new Float32Array(pn), s: pS, trackSide: tSide,
    g0: Math.max(0, b0 - boxW * 0.5), g1: Math.min(pit.length, b1 + boxW * 0.5 + (own ? boxW * 1.2 : 0)), depth: own ? 14 : Math.max(2, gapMin - garageOff - 0.8), apron: new Float32Array(pn),
  };
  for (let j = 0; j < pn; j++) {
    const ps = j * pstep, g = pGap[j]!; const gz = Math.min(1, Math.max(0, Math.min((ps - pitP.g0 + 14) / 14, (pitP.g1 + 14 - ps) / 14)));
    const nearW = own ? wallOff : 2.6 + (garageOff - 2.6) * gz, farW = own ? 2.6 + (garageOff - 2.6) * gz : 3.6;
    pitP.inner[j] = tSide * Math.max(-3, Math.min(nearW, g - 0.02)); pitP.outer[j] = -tSide * farW; pitP.free[j] = Math.min(1, Math.max(0, (g - nearW - 0.7) / 0.5));
  }
  for (let j = 0; j < pn; j++) { pit.sample(j * pstep, 0, p); const px = p.pos.x, pz = p.pos.z, sg = -tSide, o = Math.abs(pitP.outer[j]!), h = Math.hypot(p.left.x, p.left.z) || 1; let e = 1; for (; e < 46; e += 1.5) { const x = px + ((p.left.x * sg) / h) * (o + e), z = pz + ((p.left.z * sg) / h) * (o + e), a = index.nearest(x, z, o + e + 2), b = pitIndex.nearest(x, z, o + e + 2); if ((a.i >= 0 && a.dist < o + e - 0.6) || (b.i >= 0 && b.dist < o + e - 1.6)) break; } pitP.apron[j] = Math.max(0, e - 1.5); }
  // distancia eje de pista → borde cercano de la calle, por muestra de pista
  const pitNear = new Float32Array(n).fill(Infinity), pitFar = new Float32Array(n).fill(0);
  for (let j = 0; j + 1 < pn; j++) for (let q = 0; q < 4; q++) {
    const u = (j + q / 4) * pstep; pit.sample(u, 0, p); const l = index.locate(p.pos.x, p.pos.z, 90); if (!l || l.d * pSide < 0) continue; const i = Math.round(l.s / step) % n; const inn = Math.abs(pitP.inner[j]!), back = own ? 0 : inBox(u) ? pitP.depth + garageOff - inn + 0.4 : 0;
    pitNear[i] = Math.min(pitNear[i]!, Math.abs(l.d) - inn - back); pitFar[i] = Math.max(pitFar[i]!, Math.abs(l.d) + Math.abs(pitP.outer[j]!));
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) if (!Number.isFinite(pitNear[i]!)) { const a = pitNear[(i + 1) % n]!, b = pitNear[(i - 1 + n) % n]!; if (Number.isFinite(a) && Number.isFinite(b)) { pitNear[i] = (a + b) / 2; pitFar[i] = Math.max(pitFar[(i + 1) % n]!, pitFar[(i - 1 + n) % n]!); } }

  // ── costados de la pista ──
  const build = (sg: 1 | -1): SideProfile => {
    const w = sg > 0 ? geom.wl : geom.wr, rl = sg > 0 ? geom.runoff.l : geom.runoff.r, dl = sg > 0 ? geom.runoff.dl : geom.runoff.dr;
    const lim = new Float32Array(n), bar = new Float32Array(n), wall = new Uint8Array(n), type = new Uint8Array(n), kerb = new Float32Array(n), kerbW = new Float32Array(n).fill(KERB_W), fold = new Uint8Array(n);
    let ri = 0;
    for (let i = 0; i < n; i++) {
      const s = i * step; while (ri + 1 < rl.length && s >= rl[ri]!.s1) ri++; const seg = rl[ri]; type[i] = Math.max(0, RUNOFF.indexOf((seg?.type ?? 'grass') as RunoffType));
      const hw = w[i]!, want = hw + Math.max(0.8, dl?.[i] ?? seg?.dist ?? 12), ext = want + 30; track.sample(s, 0, p); const px = p.pos.x, pz = p.pos.z, lx = p.left.x * sg, lz = p.left.z * sg, lh = Math.hypot(lx, lz) || 1;
      let e = hw + 1.5; let hit = 0;
      for (; e < ext; e += e < 30 ? 1 : 2) { const q = index.nearest(px + (lx / lh) * e, pz + (lz / lh) * e, e + 3); if (q.i < 0) continue; if (q.dist < e - 0.55 - e * 0.012) { let di = Math.abs(q.i - i); di = Math.min(di, n - di) * step; hit = di > Math.max(70, e * 2.2) ? 1 : 2; break; } }
      let m = hit ? e - 0.5 : ext; fold[i] = hit === 2 ? 1 : 0; const isPit = sg === pSide && Number.isFinite(pitNear[i]!);
      if (isPit && pitNear[i]! < m) { m = Math.max(hw, pitNear[i]!); fold[i] = 3; }
      lim[i] = m; const room = m - hw;
      if (fold[i] === 3) { bar[i] = Math.max(hw + 0.3, m - 0.12); wall[i] = room > 0.75 ? 1 : 0; }
      else if (hit === 1 && m < want + 1) { bar[i] = Math.max(hw + 0.8, m - 0.7); wall[i] = 1; }
      else { bar[i] = Math.min(want, m); wall[i] = fold[i] === 2 && m < want - 1 ? 0 : 1; }
    }
    // nada de dientes: el ancho libre se abre y se cierra de a poco
    const ls = smooth(minf(lim, 1), 1); for (let i = 0; i < n; i++) lim[i] = Math.max(w[i]!, Math.min(lim[i]!, fold[i] === 3 ? lim[i]! : ls[i]!));
    const bs = smooth(minf(bar, 1), 2); for (let i = 0; i < n; i++) { if (fold[i] !== 3) bar[i] = Math.min(lim[i]!, Math.max(w[i]! + 0.7, bs[i]!)); else bar[i] = Math.min(lim[i]!, bar[i]!); }
    for (const k of geom.kerbs) if ((k.side === 'L') === (sg > 0)) { const len = (((k.s1 - k.s0) % L) + L) % L; const a = Math.ceil(k.s0 / step), m = Math.floor(len / step); for (let j = 0; j <= m; j++) { const i = (a + j) % n, e = Math.min(j, m - j) * step; if (fold[i] === 3 && lim[i]! - w[i]! < KERB_W) continue; kerb[i] = Math.max(kerb[i]!, Math.min(1, 0.15 + e / 5)); kerbW[i] = Math.min(KERB_W, Math.max(0.5, bar[i]! - w[i]! - 0.25)); } }
    return { bar, lim, wall, type, kerb, kerbW, zone: fold.map((f) => (f === 3 ? 1 : 0)) };
  };
  const PL = build(1), PR = build(-1);
  const prof = (d: number): SideProfile => (d >= 0 ? PL : PR);
  const at = (a: ArrayLike<number>, s: number): number => track.value(a, s);
  const q = makePathPoint();
  const baseY = (s: number, d: number): number => {
    const hw = at(d >= 0 ? geom.wl : geom.wr, s); track.sample(s, 0, q); const y = q.pos.y, sl = Math.sin(q.bank), a = Math.abs(d); if (a <= hw) return y + d * sl;
    const e = a - hw, sg = d >= 0 ? 1 : -1; return y + sg * sl * (hw + 9 * (1 - Math.exp(-e / 9))) - 0.018 * Math.min(e, 22) - 0.012 * Math.min(1, e / 0.3);
  };
  const kerbY = (s: number, d: number): number => { const P = prof(d), hw = at(d >= 0 ? geom.wl : geom.wr, s), e = Math.abs(d) - hw; if (e <= 0 || e >= KERB_W) return 0; const k = at(P.kerb, s); return k > 0 ? k * kerbProfile(e, at(P.kerbW, s)) : 0; };
  return {
    n, step, L: PL, R: PR, pit: pitP, pitLane, baseY, kerbY,
    pitPush: (x, z) => { const l = pitIndex.locate(x, z, 40); if (!l || Math.min(l.s, pit.length - l.s) < 2 || l.d * gSide < -3) return null; const j = Math.min(pn - 1, Math.round(l.s / pstep)), g = l.s > pitP.g0 - 8 && l.s < pitP.g1 + 8, w = own ? (g ? garageOff + pitP.depth : Math.abs(pitP.outer[j]!)) + 2.2 : 0; if (Math.abs(l.d) >= w && l.d * gSide > 0) return null; if (!own) return null; const o = pit.sample(l.s, gSide * w, makePathPoint()); return [o.pos.x, o.pos.z]; },
    pitCover: (x, z) => { const l = pitIndex.locate(x, z, 70); if (!l) return -1e3; const j = Math.min(pn - 1, Math.round(l.s / pstep)), end = Math.min(l.s, pit.length - l.s); if (end < 2) return -1e3; return l.d * tSide > 0 ? Math.abs(pitP.inner[j]!) - Math.abs(l.d) : Math.abs(pitP.outer[j]!) + pitP.apron[j]! - Math.abs(l.d); },
    barrier: (s, side) => at(side === 'L' ? PL.bar : PR.bar, s), limit: (s, side) => at(side === 'L' ? PL.lim : PR.lim, s),
    surfaceY: (s, d) => { const k = kerbY(s, d); return baseY(s, d) + (k > 0 ? k + 0.01 : 0); },
  };
}
