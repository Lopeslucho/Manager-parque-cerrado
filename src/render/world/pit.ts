/** Boxes: calle pintada, garajes de cada equipo, edificio, muro con puestos de mando y semáforo de salida. */
import { Color, Group, Mesh, MeshStandardMaterial, Vector3, Vector4, type Material } from 'three';
import type { TrackApi } from './api';
import { archBuf, K, mat, type Mat } from './arch';
import { GROUND_PARS, MIRROR, patchMaterial, type Shared } from './materials';
import { makePathPoint } from './path';
import type { TrackStyle } from './style';

export interface PitTeam { primary: string; secondary: string; accent: string }
export function pitMaterial(S: Shared, api: TrackApi, teams: PitTeam[]): MeshStandardMaterial {
  const g = api.geom.pit, L = api.pitLane, n = g.boxS.length; const cols = g.boxS.map((_, i) => new Color(teams[i % Math.max(1, teams.length)]?.primary ?? '#888888'));
  const c = api.corridor.pit; return patchMaterial(new MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), {
    key: `boxes${n}`, defines: { NB: n }, uniforms: { ...S, uBoxS: { value: g.boxS.slice() }, uTeam: { value: cols }, uLane: { value: new Vector4(L.stop, L.garage, L.wall, L.side) }, uLim: { value: new Vector4(g.limitS0, g.limitS1, c.g0, c.g1) } },
    vPars: 'varying vec3 vWp; attribute vec4 aP; varying vec4 vP;', vMain: 'vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vP = aP;', fPars: `${GROUND_PARS} varying vec4 vP; uniform float uBoxS[NB]; uniform vec3 uTeam[NB]; uniform vec4 uLane, uLim; float gRough, gWater, gPud; vec3 gN;`,
    color: /* glsl */ `{ vec2 wp = vWp.xz; float ps = vP.x, d = vP.y * uLane.w; float dist = length(vViewPosition), far = smoothstep(20., 120., dist); vec2 fw = vec2(fwidth(ps), fwidth(d)); vec3 c = vec3(0.), n = vec3(0.); vec2 uv = wp / 2.2; layerS(0., uv, far, dFdx(uv), dFdy(uv), c, n, 1.); float inB = smoothstep(uLim.z - 2., uLim.z, ps) * smoothstep(uLim.w + 2., uLim.w, ps);
      float m1 = nz(wp / 37.).r; vec3 a = vec3(1., .99, .97) * mix(.115, .16, inB * step(1.9, d)) * (.85 + .3 * m1); // cemento claro en la zona de trabajo
      float rub = exp(-pow((abs(d) - .8) / .4, 2.)) * .5 * (.5 + nz(vec2(ps * .01, d)).r); vec3 pc = vec3(.72, .72, .7); float p = 0.; float wall = uLane.z * uLane.w, gar = uLane.y * uLane.w, stp = uLane.x * uLane.w;
      float edgeA = abs(vP.y - vP.z), edgeB = abs(vP.y - vP.w); p = max(p, lineAA(min(edgeA, edgeB) - .25, .06, fw.y)); p = max(p, lineAA(d - 2., .06, fw.y) * inB); p = max(p, max(lineAA(ps - uLim.x, .22, fw.x), lineAA(ps - uLim.y, .22, fw.x)));
      vec3 tc = vec3(0.); float tp = 0.; for (int i = 0; i < NB; i++){ float u = ps - uBoxS[i]; if (abs(u) > 14.) continue; float b = d - stp; float au = abs(u);
        rub = max(rub, .9 * smoothstep(9., 1., au) * exp(-pow((abs(b) - .8) / .3, 2.)));
        // T de detención, marcas de ruedas y banda de equipo delante del garaje
        float q = max(lineAA(u - 2.85, .09, fw.x) * step(abs(b), 1.1), lineAA(b, .05, fw.y) * step(2.85, u) * step(u, 5.)); q = max(q, max(lineAA(u - 1.72, .05, fw.x), lineAA(u + 1.72, .05, fw.x)) * step(.62, abs(b)) * step(abs(b), 1.35)); p = max(p, q); float band = lineAA(d - (gar - .55), .3, fw.y) * step(au, 7.4); tp = max(tp, band); tc = mix(tc, uTeam[i], band); float box = max(lineAA(au - 3.3, .06, fw.x) * step(abs(b), 1.35), lineAA(abs(b) - 1.35, .06, fw.y) * step(au, 3.3)); tp = max(tp, box); tc = mix(tc, uTeam[i], box); }
      a = mix(a, vec3(.03), clamp(rub, 0., 1.) * .75); a *= mix(vec3(1.), c, .8); float wear = .75 + .25 * smoothstep(.3, .6, nz(wp / 2.).g); a = mix(a, pc, p * wear); a = mix(a, tc * .85, tp * wear); float ro = mix(.84, .5, max(p, tp)); vec2 w = waterAt(wp, 0., -.03); gWater = w.x; gPud = w.y * .8; a *= mix(1., .45, w.x); ro = mix(ro, .3, w.x); ro = mix(ro, .06, gPud); gN = vec3(n.x, 0., -n.y) * .45 * (1. - far) * (1. - w.x * .6); if (uRain > .02) gN += rainN(wp, uTime) * w.x * min(1., uRain) * .5 * (1. - smoothstep(12., 45., dist)); gRough = ro; diffuseColor.rgb = a; }`,
    rough: 'roughnessFactor = gRough;', normal: 'normal = normalize(normal + (viewMatrix * vec4(gN.x, 0., gN.z, 0.)).xyz);', lights: MIRROR,
  });
}

export function buildPit(api: TrackApi, st: TrackStyle, arch: Material, teams: PitTeam[], names: string[]): Group {
  void names; const G = new Group(); G.name = 'edificio-boxes'; const L = api.pitLane, c = api.corridor.pit, g = api.geom.pit, sd = L.side, p = makePathPoint(); const own = sd === -c.trackSide; const b = archBuf();
  const W = Math.abs(g.boxS[1]! - g.boxS[0]!) || 16; const team = (i: number): PitTeam => teams[i % Math.max(1, teams.length)] ?? { primary: '#777777', secondary: '#222222', accent: '#ffffff' };
  const WHITE = mat('#d8dadb', 0.6), DARK = mat('#26292c', 0.6), CONC = mat('#b9babb', 0.85, 0, 0, K.concrete), GLASS = mat('#c9cdd0', 0.5, 0, 0, K.glass), ROOF = mat('#c4c8ca', 0.45, 0.4, 0, K.ribbed), FLOOR = mat('#8d9093', 0.28), LAMP = mat('#fff6e6', 0.5, 0, 9), FLOORL = mat('#8d9093', 0.28, 0, 0.55, K.lit), CEIL = mat('#d8dadb', 0.6, 0, 0.7, K.lit), METAL = mat('#9da3a6', 0.4, 0.7, 0, K.rail);
  const at = (ps: number, d: number, y: number, o = new Vector3()): Vector3 => { api.pitPoint(ps, d, p); return o.copy(p.pos).setY(p.pos.y + y); };
  /** panel entre dos puntos de la calle, a un lado d fijo o hacia el fondo */
  const wall = (s0: number, d0: number, s1: number, d1: number, y0: number, y1: number, m: Mat, uv = 1, back = false): void => { const A = at(s0, d0, y0), B = at(s1, d1, y0), C = at(s1, d1, y1), D = at(s0, d0, y1); const w = A.distanceTo(B), a = back ? [B, A, D, C] : [A, B, C, D]; b.face(a[0]!, a[1]!, a[2]!, a[3]!, 0, y0 / uv, w / uv, y1 / uv, ...m); };
  const slab = (s0: number, s1: number, d0: number, d1: number, y: number, m: Mat, down = false): void => { const A = at(s0, d0, y), B = at(s1, d0, y), C = at(s1, d1, y), D = at(s0, d1, y); const f = (sd > 0) !== down; const q = f ? [A, B, C, D] : [D, C, B, A]; b.face(q[0]!, q[1]!, q[2]!, q[3]!, 0, 0, Math.abs(s1 - s0), Math.abs(d1 - d0), ...m); };
  const gd = Math.abs(L.garage), dep = c.depth, H1 = 4.6, floors = own ? 2 : 1, H2 = H1 + floors * 3.7;
  const n = g.boxS.length, sorted = [...g.boxS].sort((a, z) => a - z), s0 = c.g0, s1 = c.g1;
  sorted.forEach((bs) => {
    const ti = g.boxS.indexOf(bs), t = team(ti), P = mat(t.primary, 0.45), Q = mat(t.secondary, 0.5), AC = mat(t.accent, 0.5), a = bs - W / 2, z = bs + W / 2; const o = sd * gd, f = sd * (gd + dep); const pw = 0.7;
    // interior: piso, techo con luces, costados y fondo con los colores del equipo
    slab(a, z, o - sd * 0.3, f, 0.03, FLOORL); slab(a, z, o, f, H1 - 0.35, CEIL, true); const QL = mat(t.secondary, 0.5, 0, 1, K.lit), PL = mat(t.primary, 0.45, 0, 1, K.lit); for (const u of [0.25, 0.5, 0.75]) for (const v of [0.2, 0.5, 0.8]) { const cs = a + W * u, cd = o + (f - o) * v; slab(cs - 1.7, cs + 1.7, cd - 0.12, cd + 0.12, H1 - 0.39, LAMP, true); }
    wall(a + 0.05, o, a + 0.05, f, 0, H1, QL); wall(z - 0.05, o, z - 0.05, f, 0, H1, QL); wall(a, f, z, f, 0, H1, QL); wall(a + 0.4, f - sd * 0.06, z - 0.4, f - sd * 0.06, 1.2, 3.4, PL); wall(a + 0.07, o + sd * 1.5, a + 0.07, f - sd, 1.1, 2.6, PL); wall(z - 0.07, o + sd * 1.5, z - 0.07, f - sd, 1.1, 2.6, PL);
    // estanterías y puestos de trabajo
    api.pitPoint(bs, f - sd * 0.8, p); for (let k = -2; k <= 2; k++) { const c0 = at(bs + k * W * 0.17, f - sd * 0.75, 0); b.box(c0, p.tan, p.left, W * 0.14, 1.05, 0.7, k % 2 ? DARK : PL, 'tslfb'); const c1 = at(bs + k * W * 0.17, f - sd * 0.3, 1.5); b.box(c1, p.tan, p.left, W * 0.11, 0.75, 0.08, mat('#0c1a26', 0.3, 0, 1.4), 'sl'); }
    api.pitPoint(bs, o + sd * 5, p); { const c0 = at(bs, o + sd * 4.6, 0); b.box(c0, p.tan, p.left, 0.35, 2.2, 5.4, QL, 'tslfb'); }
    // frente: pilares, dintel con el color del equipo y cartel del equipo
    const dw = (W - pw * 3) / 2; for (const cs of [a + pw / 2, bs, z - pw / 2]) { const c0 = at(cs, o, 0); api.pitPoint(cs, 0, p); b.box(c0, p.tan, p.left, pw, H1, 0.6, WHITE, 'tslfb'); } void dw;
    wall(a, o - sd * 0.32, z, o - sd * 0.32, 3.55, H1, P); wall(a, o - sd * 0.34, z, o - sd * 0.34, 3.42, 3.55, AC); slab(a, z, o - sd * 0.32, o + sd * 0.3, 3.42, DARK, true);
    if (own) wall(a, f + sd * 0.35, z, f + sd * 0.35, 0, H1 + 0.02, CONC, 1, true);
  });
  // tramo sin equipos: dirección de carrera y revisión técnica
  const last = sorted[n - 1]! + W / 2; if (s1 - last > 4) { wall(last, sd * gd, s1, sd * gd, 0, H1, WHITE); wall(last + 1, sd * (gd - 0.05), s1 - 1, sd * (gd - 0.05), 0.4, 3.4, GLASS); wall(last, sd * (gd + dep + 0.35), s1, sd * (gd + dep + 0.35), 0, H1 + 0.02, CONC, 1, true); }
  const step = 12, nS = Math.max(1, Math.round((s1 - s0) / step)); const over = own ? 1.9 : 0.4;
  for (let i = 0; i < nS; i++) { const a = s0 + ((s1 - s0) * i) / nS, z = s0 + ((s1 - s0) * (i + 1)) / nS, o = sd * gd, f = sd * (gd + dep); // plantas altas: terraza y vidrio
    slab(a, z, o - sd * over, f, H1 + 0.02, CONC); slab(a, z, o - sd * over, o, H1 - 0.28, WHITE, true); wall(a, o - sd * over, z, o - sd * over, H1 - 0.28, H1 + 0.02, WHITE);
    const gl = o + sd * 1.3; wall(a, gl, z, gl, H1, H2, GLASS); wall(a, f, z, f, H1, H2, own ? GLASS : CONC, 1, true); wall(a, o - sd * (over - 0.08), z, o - sd * (over - 0.08), H1 + 1.02, H1 + 1.08, METAL); wall(a, o - sd * (over - 0.08), z, o - sd * (over - 0.08), H1 + 0.55, H1 + 0.58, METAL);
    if (floors > 1) { slab(a, z, o - sd * 0.4, gl, H1 + 3.7, WHITE); slab(a, z, o - sd * 0.4, gl, H1 + 3.45, WHITE, true); wall(a, o - sd * 0.4, z, o - sd * 0.4, H1 + 3.45, H1 + 3.7, WHITE); }
    slab(a, z, o - sd * (over + 0.6), f + sd * 0.4, H2 + 0.45, ROOF); slab(a, z, o - sd * (over + 0.6), f, H2, WHITE, true); wall(a, o - sd * (over + 0.6), z, o - sd * (over + 0.6), H2, H2 + 0.45, WHITE); wall(a, f + sd * 0.4, z, f + sd * 0.4, H2, H2 + 0.45, WHITE, 1, true); { const c0 = at(a, o - sd * (over - 0.1), H1); api.pitPoint(a, 0, p); b.box(c0, p.tan, p.left, 0.22, H2 - H1, 0.22, METAL, 'slfb'); } }
  for (const s of [s0, s1]) wall(s, sd * gd, s, sd * (gd + dep), 0, H2 + 0.4, WHITE);
  // torre de control
  if (own) { const cs = s1 - 9, o = sd * (gd + dep * 0.5); api.pitPoint(cs, 0, p); const c0 = at(cs, o, 0); b.box(c0, p.tan, p.left, 13, 19.5, 11, WHITE, 'slfb'); c0.y += 13; b.box(c0, p.tan, p.left, 15, 5.2, 13, GLASS, 'slfbu'); c0.y += 5.2; b.box(c0, p.tan, p.left, 16.4, 0.6, 14.4, WHITE, 'tslfbu'); }
  // muro de boxes: puestos de mando de cada equipo sobre el muro
  if (own) sorted.forEach((bs) => { const t = team(g.boxS.indexOf(bs)), P = mat(t.primary, 0.45), Q = mat(t.secondary, 0.5); const d = L.wall + sd * 0.95; api.pitPoint(bs, d, p); const base = at(bs, d, 0); b.box(base, p.tan, p.left, 5.6, 0.45, 1.5, DARK, 'tslfb'); const c0 = at(bs, d - sd * 0.25, 0.45); b.box(c0, p.tan, p.left, 5.4, 0.85, 0.55, P, 'tslfb'); const c1 = at(bs, d - sd * 0.42, 1.4); b.box(c1, p.tan, p.left, 5.0, 0.55, 0.07, mat('#0d2030', 0.3, 0, 1.6), 'sl'); for (const q of [-2.6, 2.6]) { const c2 = at(bs + q, d - sd * 0.45, 0.4); b.box(c2, p.tan, p.left, 0.12, 2.3, 0.12, METAL, 'slfb'); } const c3 = at(bs, d - sd * 0.05, 2.65); b.box(c3, p.tan, p.left, 5.9, 0.16, 1.9, P, 'tslfbu'); const c4 = at(bs, d - sd * 0.05, 2.52); b.box(c4, p.tan, p.left, 5.4, 0.1, 1.2, LAMP, 'u'); void Q; });
  // semáforo de salida
  { const s = g.limitS1 + 6; const d = L.wall; api.pitPoint(s, 0, p); const c0 = at(s, d, 0); b.box(c0, p.tan, p.left, 0.16, 4.1, 0.16, METAL, 'slfb'); const c1 = at(s, d + sd * 1.1, 4.0); b.box(c1, p.tan, p.left, 0.25, 0.55, 2.4, DARK, 'tslfbu'); for (const q of [0.55, 1.1, 1.65]) { const c2 = at(s - 0.14, d + sd * q, 4.12); b.box(c2, p.tan, p.left, 0.04, 0.3, 0.3, mat('#28ff7a', 0.4, 0, 14), 'b'); } }
  const m = new Mesh(b.geometry(), arch); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'edificio-boxes'; G.add(m); return G;
}
