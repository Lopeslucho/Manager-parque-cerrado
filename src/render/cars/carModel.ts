/**
 * Carga car.glb y lo convierte en pocas mallas «de piel rígida»:
 * todos los vértices quedan en el espacio del auto en reposo y cada uno sabe a qué nodo pertenece (aSkin).
 * El shader mueve los nodos con una textura de matrices por auto, así 24 autos completos son 2-3 llamadas por LOD.
 */
import { BufferAttribute, BufferGeometry, Matrix3, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** Nodos animados. El orden es el índice en la textura de matrices. */
export const NODES = [
  'body', 'front_wing', 'fw_flap', 'rear_wing', 'rw_flap', 'steering', 'driver', 'helmet',
  'upright_FL', 'upright_FR', 'upright_RL', 'upright_RR', 'wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR',
] as const;
export type NodeName = (typeof NODES)[number];
export const N = Object.fromEntries(NODES.map((n, i) => [n, i])) as Record<NodeName, number>;
export const NODE_COUNT = NODES.length;

/** Tipo de superficie: elige la rama del sombreador. */
export const KIND = {
  livery: 0, helmet: 1, carbon: 2, metal: 3, halo: 4, suit: 5, rim: 6, tyre: 7, tyre_band: 8,
  glow_brake: 9, rain_light: 10, endplate_light: 11, visor: 12, glass: 13, mirror_light: 14, plank: 15, screen: 16,
} as const;
export type KindName = keyof typeof KIND;

export interface CarPoints {
  exhaust: Vector3; skidFront: Vector3; skidRear: Vector3; tcam: Vector3; eyes: Vector3;
  rwTips: [Vector3, Vector3]; fwTips: [Vector3, Vector3];
}
export interface CarLod { paint: BufferGeometry; parts: BufferGeometry; glass: BufferGeometry | null; tris: number }
export interface CarModel {
  lods: CarLod[];
  /** matriz de reposo de cada nodo en espacio del auto */
  rest: Matrix4[];
  restInv: Matrix4[];
  /** giro del flap en modo recta, rad */
  fwStraight: number; rwStraight: number;
  points: CarPoints;
  wheelR: [number, number, number, number];
  wheelW: [number, number, number, number];
  wheelPos: Vector3[];
}

const strip = (n: string): string => n.replace(/_[12]$/, '');
const ARMS: Record<string, number> = { arms_FL: N.upright_FL, arms_FR: N.upright_FR, arms_RL: N.upright_RL, arms_RR: N.upright_RR };

interface Bucket { pos: number[]; nor: number[]; uv: number[]; ao: number[]; skin: number[]; idx: number[]; n: number }
const bucket = (): Bucket => ({ pos: [], nor: [], uv: [], ao: [], skin: [], idx: [], n: 0 });

function toGeometry(b: Bucket): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(b.pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(b.nor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(b.uv), 2));
  g.setAttribute('uv1x', new BufferAttribute(new Float32Array(b.ao), 2));
  g.setAttribute('aSkin', new BufferAttribute(new Uint8Array(b.skin), 4));
  g.setIndex(new BufferAttribute(b.n > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx), 1));
  return g;
}

/** Convierte un árbol de three (raíz LOD) en los tres cubos de geometría. */
export function bakeLod(root: Object3D): CarLod {
  root.updateWorldMatrix(true, true);
  const inv = new Matrix4().copy(root.matrixWorld).invert();
  const paint = bucket(), parts = bucket(), glass = bucket();
  const m = new Matrix4(), nm = new Matrix3(), v = new Vector3(), q = new Vector3();
  let tris = 0;
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    let node = 0, arm = -1;
    for (let p: Object3D | null = mesh; p && p !== root; p = p.parent) {
      const nm0 = strip(p.name);
      if (nm0 in ARMS) { arm = ARMS[nm0]!; break; }
      if (nm0 in N) { node = N[nm0 as NodeName]; break; }
    }
    const mat = Array.isArray(mesh.material) ? mesh.material[0]! : mesh.material;
    let kind: KindName = (mat.name in KIND ? mat.name : 'carbon') as KindName;
    const owner = strip(mesh.parent?.name ?? '');
    if (kind === 'endplate_light' && node === N.body) kind = 'mirror_light';
    if (kind === 'glass' && node === N.steering) kind = 'screen';
    if (owner.includes('plank')) kind = 'plank';
    const b = kind === 'livery' || kind === 'helmet' ? paint : kind === 'glass' ? glass : parts;
    m.multiplyMatrices(inv, mesh.matrixWorld);
    nm.getNormalMatrix(m);
    const g = mesh.geometry as BufferGeometry;
    const P = g.getAttribute('position'), Nn = g.getAttribute('normal'), U = g.getAttribute('uv'), A = g.getAttribute('uv1') ?? U;
    const base = b.n;
    // brazos: peso 0 en el chasis, 1 en la mangueta
    let lo = 0, hi = 1;
    if (arm >= 0) {
      lo = Infinity; hi = 0;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); const x = Math.abs(v.x); if (x < lo) lo = x; if (x > hi) hi = x; }
    }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      q.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize();
      b.pos.push(v.x, v.y, v.z); b.nor.push(q.x, q.y, q.z);
      b.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); b.ao.push(A ? A.getX(i) : 0, A ? A.getY(i) : 0);
      const w = arm >= 0 ? Math.min(1, Math.max(0, (Math.abs(v.x) - lo) / Math.max(1e-3, hi - lo))) : 0;
      b.skin.push(node, arm >= 0 ? arm : node, Math.round(w * 255), KIND[kind]);
    }
    const ix = g.getIndex();
    const flip = m.determinant() < 0;
    const cnt = ix ? ix.count : P.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = ix ? ix.getX(i) : i, c = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2;
      if (flip) b.idx.push(base + a, base + d, base + c); else b.idx.push(base + a, base + c, base + d);
    }
    tris += cnt / 3;
    b.n += P.count;
  });
  return { paint: toGeometry(paint), parts: toGeometry(parts), glass: glass.n ? toGeometry(glass) : null, tris };
}

const vec = (a: unknown, d: [number, number, number]): Vector3 => new Vector3(...(Array.isArray(a) && a.length === 3 ? (a as [number, number, number]) : d));

export function carModelFromScene(scene: Object3D): CarModel {
  const roots = ['LOD0', 'LOD1', 'LOD2'].map((n) => scene.getObjectByName(n)).filter((o): o is Object3D => !!o);
  if (!roots.length) roots.push(scene);
  const r0 = roots[0]!;
  r0.updateWorldMatrix(true, true);
  const inv = new Matrix4().copy(r0.matrixWorld).invert();
  const rest = NODES.map((n) => {
    const o = r0.getObjectByName(n);
    return o ? new Matrix4().multiplyMatrices(inv, o.matrixWorld) : new Matrix4();
  });
  const p = (r0.userData.puntos ?? {}) as Record<string, any>;
  const pair = (a: unknown, d: [number, number, number]): [Vector3, Vector3] => {
    const l = Array.isArray(a) ? a : [];
    return [vec(l[0], d), vec(l[1], [-d[0], d[1], d[2]])];
  };
  const wheelPos = [12, 13, 14, 15].map((i) => new Vector3().setFromMatrixPosition(rest[i]!));
  const wheelR = [0.352, 0.352, 0.355, 0.355] as [number, number, number, number];
  const wheelW = [0.28, 0.28, 0.375, 0.375] as [number, number, number, number];
  ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'].forEach((n, i) => {
    const o = r0.getObjectByName(n); if (!o) return;
    let r = 0, w = 0; const v = new Vector3(), mi = new Matrix4().copy(o.matrixWorld).invert(), mm = new Matrix4();
    o.traverse((c) => {
      const me = c as Mesh; if (!me.isMesh || (me.material as { name?: string }).name !== 'tyre') return;
      mm.multiplyMatrices(mi, me.matrixWorld);
      const P = me.geometry.getAttribute('position');
      for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(mm); r = Math.max(r, Math.hypot(v.y, v.z)); w = Math.max(w, Math.abs(v.x)); }
    });
    if (r > 0.1) { wheelR[i] = r; wheelW[i] = w * 2; }
  });
  const deg = (n: string, d: number): number => ((r0.getObjectByName(n)?.userData.straightDeg as number | undefined) ?? d) * Math.PI / 180;
  return {
    lods: roots.map(bakeLod), rest, restInv: rest.map((x) => new Matrix4().copy(x).invert()),
    fwStraight: deg('fw_flap', -17), rwStraight: deg('rw_flap', -21),
    points: {
      exhaust: vec(p.escape, [0, 0.516, -2.095]), skidFront: vec(p.patin?.delante, [0, 0.028, 1.27]), skidRear: vec(p.patin?.detras, [0, 0.028, -1.35]),
      tcam: vec(p.tcam, [0, 1.036, -0.255]), eyes: vec(p.ojos, [0, 0.75, 0.155]),
      rwTips: pair(p.rwPuntas, [0.566, 0.92, -2.44]), fwTips: pair(p.fwPuntas, [0.69, 0.238, 2.13]),
    },
    wheelR, wheelW, wheelPos,
  };
}

let cache: Promise<CarModel> | null = null;
export function gltfLoader(): GLTFLoader { return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never); }
/** `base` = carpeta pública (import.meta.env.BASE_URL). Se carga una sola vez. */
export function loadCarModel(base = import.meta.env.BASE_URL): Promise<CarModel> {
  return (cache ??= gltfLoader().loadAsync(`${base}models/car.glb`).then((g) => carModelFromScene(g.scene)).catch((e) => { cache = null; throw e; }));
}
export const tmpQ = new Quaternion();
