/** Agua: mar, ríos, lagos y piletas. Una superficie con oleaje por ruido, color por profundidad aparente y reflejo del cielo. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, ShapeUtils, Vector2, Vector3 } from 'three';
import type { SceneData } from '../geo/sceneFormat';
import { archBuf, K, mat } from './arch';
import { GROUND_PARS, patchMaterial, type Shared } from './materials';

function waterMaterial(S: Shared, pool: boolean): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0, side: DoubleSide }); m.name = 'agua';
  return patchMaterial(m, { key: pool ? 'pileta' : 'agua', uniforms: { ...S }, defines: pool ? { PILETA: 1 } : {}, vPars: 'varying vec3 vWp;', vMain: 'vWp = (modelMatrix * vec4(transformed, 1.)).xyz;', fPars: `${GROUND_PARS} vec3 wN; float wF;`,
    color: /* glsl */ `{ vec2 p = vWp.xz; float d = length(vViewPosition); float t = uTime; vec2 a = nz(p / 47. + vec2(t * .011, t * .006)).rg - .5, b = nz(p.yx / 19. - vec2(t * .019, -t * .013)).gr - .5, c = nz(p / 5.3 + vec2(t * .05, -t * .04)).rg - .5; float k = 1. / (1. + d / 420.); vec2 s = (a * .16 + b * .13 + c * .10 * smoothstep(260., 20., d)) * (.35 + .65 * k);
      #ifdef PILETA
        s *= .3; diffuseColor.rgb = vec3(.05, .30, .36);
      #else
        diffuseColor.rgb = mix(vec3(.010, .045, .055), vec3(.018, .062, .060), nz(p / 390.).r);
      #endif
      if (uRain > .02) s += rainN(p, t).xz * min(1., uRain) * .4 * smoothstep(60., 10., d); wN = normalize(vec3(s.x, 1., s.y)); }`,
    rough: 'roughnessFactor = .045 + .16 * smoothstep(80., 2500., length(vViewPosition));', normal: 'normal = normalize((viewMatrix * vec4(wN, 0.)).xyz);' });
}
export function buildWater(sc: SceneData, S: Shared, height: (x: number, z: number) => number, arch: MeshStandardMaterial): Group {
  const G = new Group(); G.name = 'agua'; const wm = waterMaterial(S, false); const pos: number[] = [], idx: number[] = []; const wall = archBuf(), CON = mat('#a8a69f', 0.9, 0, 0, K.concrete);
  const tris = (outer: Vector2[], holes: Vector2[][], y: number, P: number[], I: number[]): void => { try { const f = ShapeUtils.triangulateShape(outer, holes), all = [outer, ...holes].flat(), o = P.length / 3; for (const v of all) P.push(v.x, y, v.y); for (const t of f) { const [a, b, c] = [o + t[0]!, o + t[1]!, o + t[2]!]; const q = (P[b * 3 + 2]! - P[a * 3 + 2]!) * (P[c * 3]! - P[a * 3]!) - (P[b * 3]! - P[a * 3]!) * (P[c * 3 + 2]! - P[a * 3 + 2]!); if (q > 0) I.push(a, b, c); else I.push(a, c, b); } } catch { /* anillo inválido: se saltea */ } };
  const ring = (r: Float32Array): Vector2[] => { const a: Vector2[] = []; for (let i = 0; i < r.length; i += 2) a.push(new Vector2(r[i], r[i + 1])); return a; };
  if (sc.sea !== null) { const R = sc.far * 1.02, y = sc.sea; pos.push(-R, y, -R, R, y, -R, R, y, R, -R, y, R); idx.push(0, 2, 1, 0, 3, 2); }
  for (let i = 0; i < sc.water.count; i++) {
    const kind = sc.waterKind[i]!; const r = sc.water.ring(i); if (kind & 1 && sc.sea !== null) { // borde de muelle: tapa el canto del terreno
      const n = r.length / 2; for (let k = 0; k < n; k++) { const j = (k + 1) % n, ax = r[k * 2]!, az = r[k * 2 + 1]!, bx = r[j * 2]!, bz = r[j * 2 + 1]!; const L = Math.hypot(bx - ax, bz - az); if (L < 0.4 || Math.abs(ax) > sc.half - 5 || Math.abs(bx) > sc.half - 5 || Math.abs(az) > sc.half - 5 || Math.abs(bz) > sc.half - 5 || (Math.abs(ax - bx) < 0.01 && Math.abs(ax) > sc.half - 30)) continue; const ya = height(ax, az) + 0.06, yb = height(bx, bz) + 0.06, y0 = sc.sea - 1; const u0 = 0; wall.face(new Vector3(ax, y0, az), new Vector3(bx, y0, bz), new Vector3(bx, Math.max(y0 + 1.3, yb), bz), new Vector3(ax, Math.max(y0 + 1.3, ya), az), u0, 0, L, ya - y0, ...CON); } continue; }
    if (kind & 2) continue; const holes: Vector2[][] = []; for (let k = i + 1; k < sc.water.count && sc.waterKind[k]! & 2; k++) holes.push(ring(sc.water.ring(k))); let y = 1e9, m = 0, c = 0; for (let k = 0; k < r.length; k += 2) { const h = height(r[k]!, r[k + 1]!); y = Math.min(y, h); m += h; c++; } if (!c) continue; const flat = m / c - y < 2.5; const pts = ring(r); const o = pos.length / 3; tris(pts, holes, y - 0.35, pos, idx); if (!flat) for (let q = o; q < pos.length / 3; q++) pos[q * 3 + 1] = height(pos[q * 3]!, pos[q * 3 + 2]!) - 0.55;
  }
  const add = (P: number[], I: number[], m: MeshStandardMaterial): void => { if (!I.length) return; const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); const N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new BufferAttribute(N, 3)); g.setIndex(I); const q = new Mesh(g, m); q.receiveShadow = true; q.matrixAutoUpdate = false; q.name = 'agua'; q.userData.agua = true; G.add(q); };
  add(pos, idx, wm); const pp: number[] = [], pi: number[] = []; for (let i = 0; i < sc.pools.count; i++) { const r = sc.pools.ring(i); let y = -1e9; for (let k = 0; k < r.length; k += 2) y = Math.max(y, height(r[k]!, r[k + 1]!)); tris(ring(r), [], y + 0.12, pp, pi); } add(pp, pi, waterMaterial(S, true));
  for (let i = 0; i < sc.piers.count; i++) { const r = ring(sc.piers.ring(i)); if (sc.sea === null || r.length < 3) continue; const y = sc.sea + 1.15; for (let k = 0; k < r.length; k++) { const a = r[k]!, b = r[(k + 1) % r.length]!; wall.face(new Vector3(a.x, sc.sea - 0.5, a.y), new Vector3(b.x, sc.sea - 0.5, b.y), new Vector3(b.x, y, b.y), new Vector3(a.x, y, a.y), 0, 0, a.distanceTo(b), 1.6, ...CON); } try { const o = wall.count; for (const v of r) wall.v(v.x, y, v.y, 0, 1, 0, v.x, v.y, ...CON); wall.up(ShapeUtils.triangulateShape(r, []), o); } catch { /* */ } }
  if (wall.idx.length) { const q = new Mesh(wall.geometry(), arch); q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; q.name = 'muelles'; G.add(q); } return G;
}
