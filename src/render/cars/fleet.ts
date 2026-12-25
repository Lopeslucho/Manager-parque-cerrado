/**
 * Flota: todos los autos en 2-3 mallas instanciadas por LOD.
 * Origen flotante: las matrices se guardan relativas a la cámara para que a bordo no tiemble nada a kilómetros del (0,0,0).
 */
import {
  Color, DataTexture, Frustum, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, Quaternion, RGBAFormat, Sphere, Texture, Vector3, Vector4,
  type BufferGeometry, type Camera, type Material, type PerspectiveCamera, type WebGLArrayRenderTarget, type WebGLRenderer,
} from 'three';
import { N, NODE_COUNT, type CarModel } from './carModel';
import { CAR_TEX_W, COL, COMPOUND_COLOR, makeCarDepthMaterial, makeCarMaterial, makeCarTexture, makeCarUniforms, makeGlassMaterial, makeTyreStrip, type CarUniforms } from './materials';
import { LiveryPainter, ensureFonts, makeLiveryTarget } from './livery';
import { cargarAO, cargarMascara, cargarRelieve, DECORACION } from './decoracion';
import type { CarVisual, Quality } from './types';

/** Estado de dibujo de un auto. Lo llena el animador (o la vista previa) y lo lee la flota. */
export interface CarPose {
  visible: boolean;
  /** raíz sobre el piso (centro de la batalla) */
  pos: Vector3; quat: Quaternion;
  /** chasis respecto de la raíz: altura (m), cabeceo (+ trompa abajo) y rolido (+ inclina a la izquierda), rad */
  heave: number; pitch: number; roll: number;
  /** altura de cada mangueta respecto del reposo, m (FL FR RL RR) */
  hub: [number, number, number, number];
  /** ángulo de rueda delantera, rad, + izquierda; giro acumulado y ángulo barrido por exposición */
  steer: number; spin: [number, number, number, number]; blur: [number, number, number, number];
  steeringWheel: number;
  headYaw: number; headPitch: number; headRoll: number;
  /** 0 curva – 1 recta */
  aeroF: number; aeroR: number;
  brakeGlow: [number, number, number, number];
  compound: string; wear: number; grain: number; blister: number;
  flat: [number, number, number, number];
  wet: number; dirt: number;
  /** cortes de alerón: distancia desde el eje que sobrevive (1.2 = entero, 0 = arrancado) */
  wingL: number; wingR: number; rearWing: number;
  rain: Color; endplate: Color; mirror: number; dash: boolean;
}
export function newPose(): CarPose {
  return {
    visible: true, pos: new Vector3(), quat: new Quaternion(), heave: 0, pitch: 0, roll: 0, hub: [0, 0, 0, 0], steer: 0, spin: [0, 0, 0, 0], blur: [0, 0, 0, 0], steeringWheel: 0,
    headYaw: 0, headPitch: 0, headRoll: 0, aeroF: 0, aeroR: 0, brakeGlow: [0, 0, 0, 0], compound: 'M', wear: 0, grain: 0, blister: 0, flat: [0, 0, 0, 0], wet: 0, dirt: 0,
    wingL: 1.4, wingR: 1.4, rearWing: 1.4, rain: new Color(0, 0, 0), endplate: new Color(0, 0, 0), mirror: 0, dash: false,
  };
}

const FINISH: Record<string, [number, number]> = { gloss: [0.12, 0], satin: [0.35, 0.55], matte: [0.25, 1], metallic: [1, 0] };
interface LodMesh { geo: InstancedBufferGeometry; attr: InstancedBufferAttribute; mesh: Mesh; shadow: boolean }

export interface FleetOptions { quality: Quality; renderer: WebGLRenderer; /** carpeta pública */ base?: string }

export class Fleet {
  readonly group = new Group();
  readonly poses: CarPose[];
  readonly uniforms: CarUniforms = makeCarUniforms();
  /** matrices de mundo ya resueltas (relativas al origen flotante) para enganchar cámaras y efectos */
  private nodes: Matrix4[][];
  private origin = new Vector3();
  private tex: DataTexture;
  private lods: LodMesh[][] = [];
  private caster: LodMesh[] = [];
  private mats: Material[] = [];
  private painter: LiveryPainter;
  private low: WebGLArrayRenderTarget; private high: WebGLArrayRenderTarget | null = null;
  private hiSlots: { car: number; used: number }[] = [];
  private frame = 0;
  private lodOf: Int8Array;
  private frustum = new Frustum(); private sphere = new Sphere(new Vector3(), 3.4);
  ready: Promise<void>;
  drawn = [0, 0, 0];

  constructor(readonly model: CarModel, public visuals: CarVisual[], private o: FleetOptions) {
    const n = visuals.length, q = o.quality;
    this.poses = visuals.map(() => newPose()); this.lodOf = new Int8Array(n);
    this.nodes = visuals.map(() => Array.from({ length: NODE_COUNT }, () => new Matrix4()));
    this.tex = makeCarTexture(n); const u = this.uniforms;
    u.uCarTex.value = this.tex; u.uTyreTex.value = makeTyreStrip();
    model.wheelPos.forEach((p, i) => { u.uPivot.value[i]!.copy(p); u.uWheelR.value[i]!.set(model.wheelR[i]!, model.wheelW[i]! / 2, 0.232); });
    const dash = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat); dash.magFilter = NearestFilter; dash.needsUpdate = true; u.uDashTex.value = dash;
    const paint = makeCarMaterial('paint', u, q), parts = makeCarMaterial('parts', u, q), depth = makeCarDepthMaterial(u), glass = makeGlassMaterial(u);
    this.mats.push(paint, parts, depth, glass);
    const add = (src: BufferGeometry, mat: Material): LodMesh => {
      const geo = new InstancedBufferGeometry(); geo.index = src.index; for (const k of Object.keys(src.attributes)) geo.setAttribute(k, src.attributes[k]!);
      const attr = new InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('aCar', attr); geo.instanceCount = 0;
      const mesh = new Mesh(geo, mat); mesh.frustumCulled = false; mesh.customDepthMaterial = depth; mesh.receiveShadow = true; this.group.add(mesh);
      return { geo, attr, mesh, shadow: false };
    };
    for (const l of model.lods) {
      const set = [add(l.paint, paint), add(l.parts, parts)];
      if (l.glass && l === model.lods[0]) { const g = add(l.glass, glass); g.mesh.renderOrder = 3; g.mesh.receiveShadow = false; set.push(g); }
      this.lods.push(set);
    }
    // sombras: siempre con la malla intermedia; en la pasada normal no dibuja nada
    const sl = model.lods[Math.min(1, model.lods.length - 1)]!; const ghost = new MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.mats.push(ghost);
    for (const g of [sl.paint, sl.parts]) {
      const s = add(g, ghost); s.mesh.castShadow = true; s.mesh.receiveShadow = false; s.shadow = true; let cnt = 0;
      s.mesh.onBeforeShadow = () => { s.geo.instanceCount = cnt; }; s.mesh.onBeforeRender = () => { s.geo.instanceCount = 0; };
      Object.defineProperty(s, 'count', { set: (v: number) => { cnt = v; }, get: () => cnt }); this.caster.push(s);
    }
    this.painter = new LiveryPainter(o.renderer, model.lods[0]!.paint);
    const size = { baja: 512, media: 1024, alta: 2048, ultra: 2048 }[q], hiN = { baja: 0, media: 2, alta: 3, ultra: 4 }[q], hiS = Math.min(o.renderer.capabilities.maxTextureSize, q === 'media' ? 2048 : 4096);
    this.low = makeLiveryTarget(size, n, q === 'baja' ? 2 : 8);
    if (hiN) { this.high = makeLiveryTarget(hiS, hiN, 16); this.hiSlots = Array.from({ length: hiN }, () => ({ car: -1, used: -1 })); }
    u.uLivLow.value = this.low.texture; u.uLivHigh.value = this.high?.texture ?? this.low.texture;
    this.ready = Promise.all([ensureFonts(), this.texturas(), this.mascaras(visuals)]).then(() => { if (!this.dead) this.repaint(); });
  }
  private dead = false; private own: Texture[] = [];
  /** sombra de contacto entre piezas (AO) y relieve de juntas; en baja, sólo la primera y más chica */
  private async texturas(): Promise<void> {
    const q = this.o.quality, [ao, nor] = await Promise.all([cargarAO(q === 'baja' ? 1024 : 2048, this.o.base), q === 'baja' ? null : cargarRelieve(2048, this.o.base)]), u = this.uniforms; for (const t of [ao, nor]) if (t) { if (this.dead) t.dispose(); else this.own.push(t); } if (this.dead) return;
    if (ao) { u.uAO.value = ao; u.uAOOn.value = 1; } if (nor) { u.uNor.value = nor; u.uNorOn.value = 1; }
  }
  /** diseños de los equipos reales que estén corriendo con su decoración */
  private async mascaras(list: CarVisual[]): Promise<void> {
    const ids = [...new Set(list.filter((v) => v.livery === 'real' && DECORACION[v.teamId]).map((v) => v.teamId))].filter((id) => !this.painter.hasMask(id)), lado = { baja: 512, media: 1024, alta: 1536, ultra: 2048 }[this.o.quality];
    await Promise.all(ids.map(async (id) => { const t = await cargarMascara(id, lado, this.o.base); if (this.dead) t?.dispose(); else this.painter.setMask(id, t); }));
  }

  get painterRef(): LiveryPainter { return this.painter; }
  setDash(t: Texture): void { this.uniforms.uDashTex.value = t; }

  repaint(which?: number): void {
    const list = which === undefined ? this.visuals.map((_, i) => i) : [which];
    list.forEach((i, k) => this.painter.paint(this.low, i, this.visuals[i]!, k === list.length - 1));
    this.hiSlots.forEach((s) => { if (which === undefined || s.car === which) s.car = -1; });
  }
  setVisual(i: number, v: CarVisual): void { this.visuals[i] = v; void this.mascaras([v]).then(() => { if (!this.dead && this.visuals[i] === v) { this.repaint(i); this.onPaint?.(); } }); }
  /** avisa cuando una decoración cambiada ya está pintada */ onPaint: (() => void) | null = null;

  /** matriz de mundo de un nodo (relativa a `origin`) */
  nodeWorld(car: number, node: number, out: Matrix4): Matrix4 { out.copy(this.nodes[car]![node]!); out.elements[12]! += this.origin.x; out.elements[13]! += this.origin.y; out.elements[14]! += this.origin.z; return out; }
  /** punto del auto en reposo → mundo, siguiendo un nodo */
  toWorld(car: number, node: number, p: Vector3, out: Vector3): Vector3 { return out.copy(p).applyMatrix4(this.nodes[car]![node]!).add(this.origin); }

  private tA = new Matrix4(); private tB = new Matrix4(); private tC = new Matrix4(); private qa = new Quaternion(); private va = new Vector3(); private vb = new Vector3();
  private rot(node: number, axis: 0 | 1 | 2, ang: number, out: Matrix4): Matrix4 {
    // giro alrededor del pivote del nodo en reposo, expresado en espacio del auto: R0·Rot·R0⁻¹
    const r = this.tB; if (axis === 0) r.makeRotationX(ang); else if (axis === 1) r.makeRotationY(ang); else r.makeRotationZ(ang);
    return out.multiplyMatrices(this.model.rest[node]!, r).multiply(this.model.restInv[node]!);
  }

  private solve(i: number): void {
    const p = this.poses[i]!, M = this.nodes[i]!, m = this.model, A = this.tA, C = this.tC;
    this.vb.copy(p.pos).sub(this.origin); const root = C.compose(this.vb, p.quat, this.va.set(1, 1, 1)).clone();
    // chasis: cabeceo y rolido alrededor de un punto bajo entre ejes
    this.qa.setFromAxisAngle(this.va.set(1, 0, 0), p.pitch); A.makeRotationFromQuaternion(this.qa); this.qa.setFromAxisAngle(this.va.set(0, 0, 1), p.roll); A.multiply(this.tB.makeRotationFromQuaternion(this.qa));
    const cy = 0.12; A.elements[13] = p.heave + cy - (A.elements[5]! * cy); A.elements[12] = -A.elements[4]! * cy; A.elements[14] = -A.elements[6]! * cy;
    const body = M[N.body]!.multiplyMatrices(root, A);
    M[N.front_wing]!.copy(body); M[N.rear_wing]!.copy(body);
    M[N.fw_flap]!.multiplyMatrices(body, this.rot(N.fw_flap, 0, m.fwStraight * p.aeroF, A));
    M[N.rw_flap]!.multiplyMatrices(body, this.rot(N.rw_flap, 0, m.rwStraight * p.aeroR, A));
    M[N.steering]!.multiplyMatrices(body, this.rot(N.steering, 2, p.steeringWheel, A));
    M[N.driver]!.multiplyMatrices(body, this.rot(N.driver, 2, p.headRoll * 0.18, A));
    this.rot(N.driver, 1, p.headYaw, A); const h = M[N.helmet]!.multiplyMatrices(body, A); h.multiply(this.rot(N.driver, 0, p.headPitch, A)); h.multiply(this.rot(N.driver, 2, p.headRoll, A));
    for (let w = 0; w < 4; w++) {
      const up = M[N.upright_FL + w]!; this.tB.makeTranslation(0, p.hub[w]!, 0); up.multiplyMatrices(root, this.tB);
      if (w < 2) { const c = m.wheelPos[w]!; A.makeRotationY(p.steer * (1 + (w === 0 ? 1 : -1) * p.steer * 0.12)); A.elements[12] = c.x - (A.elements[0]! * c.x + A.elements[8]! * c.z); A.elements[14] = c.z - (A.elements[2]! * c.x + A.elements[10]! * c.z); up.multiply(A); }
      M[N.wheel_FL + w]!.multiplyMatrices(up, this.rot(N.wheel_FL + w, 0, p.spin[w]!, A));
    }
  }

  private write(i: number): void {
    const d = this.tex.image.data as Float32Array, b = i * CAR_TEX_W * 4, p = this.poses[i]!, v = this.visuals[i]!, M = this.nodes[i]!;
    for (let k = 0; k < NODE_COUNT; k++) { const e = M[k]!.elements, o = b + k * 12; for (let r = 0; r < 3; r++) { d[o + r * 4] = e[r]!; d[o + r * 4 + 1] = e[4 + r]!; d[o + r * 4 + 2] = e[8 + r]!; d[o + r * 4 + 3] = e[12 + r]!; } }
    const set = (c: number, x: number, y: number, z: number, w: number): void => { const o = b + c * 4; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = w; };
    const col = (c: number, k: Color, w = 1): void => set(c, k.r, k.g, k.b, w);
    set(COL.livery, i, this.hiSlots.findIndex((s) => s.car === i), p.wet, p.dirt);
    set(COL.brake, ...p.brakeGlow); set(COL.blur, ...p.blur); set(COL.tyre, p.wear, p.grain, p.blister, p.wet); col(COL.band, COMPOUND_COLOR[p.compound] ?? COMPOUND_COLOR.M!);
    col(COL.rain, p.rain); col(COL.endplate, p.endplate, p.mirror); set(COL.wing, p.wingL, p.wingR, p.rearWing, 0); set(COL.flat, ...p.flat); set(COL.dash, 0, 0, 0, p.dash ? 1 : 0);
    const c = this.tc; col(COL.helmA, c.set(v.helmet[0]), ((v.number * 7919) % 100) / 100); col(COL.helmB, c.set(v.helmet[1])); col(COL.helmC, c.set(v.helmet[2]));
    col(COL.suitA, c.set(v.colors.primary)); col(COL.suitB, c.set(v.colors.secondary)); const f = FINISH[v.finish ?? ''] ?? (v.livery === 'real' ? DECORACION[v.teamId]?.acabado : undefined) ?? FINISH.gloss!; set(COL.misc, f[0], f[1], v.second ? 1 : 0, 0);
  }
  private tc = new Color();

  /** resuelve matrices, decide LOD y sube la textura. `cam` ya tiene que estar en su lugar */
  update(cam: PerspectiveCamera, viewportH: number, target = -1): void {
    this.frame++;
    this.origin.copy(cam.position).round(); this.group.position.copy(this.origin); this.group.updateMatrixWorld(true);
    this.frustum.setFromProjectionMatrix(this.tA.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const q = this.o.quality, k = viewportH / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const th = { baja: [420, 90], media: [260, 60], alta: [150, 38], ultra: [90, 26] }[q] as [number, number]; const cap = { baja: 2, media: 5, alta: 12, ultra: 22 }[q];
    const lists: number[][] = [[], [], []], cast: number[] = [], px: [number, number][] = [];
    this.poses.forEach((p, i) => {
      if (!p.visible) return; this.solve(i); this.write(i);
      this.sphere.center.copy(p.pos); this.sphere.center.y += 0.5; const dist = Math.max(0.5, cam.position.distanceTo(this.sphere.center)); const size = (5.4 * k) / dist;
      const vis = this.frustum.intersectsSphere(this.sphere); if (size > 16) cast.push(i); if (vis) px.push([i, i === target ? size * 1.5 : size]);
    });
    px.sort((a, b) => b[1] - a[1]);
    px.forEach(([i, s], r) => { const prev = this.lodOf[i]!; const hy = (l: number): number => (prev <= l ? 0.88 : 1.12); let l = s > th[0] * hy(0) && r < cap ? 0 : s > th[1] * hy(1) ? 1 : 2; l = Math.min(l, this.lods.length - 1); this.lodOf[i] = l; lists[l]!.push(i); });
    if (this.high) this.assignHigh(px.filter(([, s]) => s > 520).map(([i]) => i));
    lists.forEach((l, k2) => { this.drawn[k2] = l.length; this.lods[k2]?.forEach((m) => { (m.attr.array as Float32Array).set(l); m.attr.needsUpdate = true; m.geo.instanceCount = l.length; m.mesh.visible = l.length > 0; }); });
    this.caster.forEach((m) => { (m.attr.array as Float32Array).set(cast); m.attr.needsUpdate = true; (m as unknown as { count: number }).count = cast.length; m.mesh.visible = cast.length > 0; });
    this.tex.needsUpdate = true;
  }
  /** capas de 4096 para los autos que se ven grandes; a lo sumo una pintada por cuadro */
  private assignHigh(want: number[]): void {
    const w = want.slice(0, this.hiSlots.length); let painted = false;
    this.hiSlots.forEach((s) => { if (w.includes(s.car)) s.used = this.frame; });
    for (const car of w) {
      if (painted || this.hiSlots.some((s) => s.car === car)) continue;
      const slot = this.hiSlots.reduce((a, b) => (b.used < a.used ? b : a)); if (slot.used === this.frame) break;
      this.painter.paint(this.high!, this.hiSlots.indexOf(slot), this.visuals[car]!, true); slot.car = car; slot.used = this.frame; painted = true;
      const d = this.tex.image.data as Float32Array; for (let i = 0; i < this.poses.length; i++) d[(i * CAR_TEX_W + COL.livery) * 4 + 1] = this.hiSlots.findIndex((s) => s.car === i);
    }
  }
  /** esfera de selección: índice del auto bajo el rayo, −1 si ninguno */
  pick(origin: Vector3, dir: Vector3): number {
    let best = -1, bd = Infinity;
    this.poses.forEach((p, i) => { if (!p.visible) return; this.va.copy(p.pos).sub(origin); const t = this.va.dot(dir); if (t < 0) return; const miss = this.va.addScaledVector(dir, -t).length(); const r = Math.max(2.9, t * 0.012); if (miss < r && t < bd) { bd = t; best = i; } });
    return best;
  }
  dispose(): void {
    this.dead = true; this.own.forEach((t) => t.dispose()); this.group.removeFromParent(); this.lods.flat().concat(this.caster).forEach((m) => m.geo.dispose()); this.mats.forEach((m) => m.dispose());
    this.low.dispose(); this.high?.dispose(); this.tex.dispose(); this.uniforms.uTyreTex.value?.dispose(); this.uniforms.uDashTex.value?.dispose(); this.painter.dispose();
  }
}
export type { Camera, Vector4 };
