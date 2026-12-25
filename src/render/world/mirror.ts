/** Reflejo real del piso mojado: dibuja lo que está sobre la pista desde una cámara espejada en el plano local del asfalto. */
import { HalfFloatType, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget, type Object3D, type Scene, type WebGLRenderer } from 'three';
import type { Shared } from './materials';

export class WetMirror {
  private rt: WebGLRenderTarget; private cam = new PerspectiveCamera(); private N = new Vector3(0, 1, 0); private P = new Vector3(); private v = new Vector3(); private q = new Vector4(); private clip = new Vector4(); private plane = new Plane(); private M = new Matrix4(); private look = new Vector3(); private hidden: Object3D[] = [];
  constructor(private S: Shared, private scale: number) { this.rt = new WebGLRenderTarget(16, 16, { type: HalfFloatType, samples: 0 }); this.rt.texture.name = 'espejo'; }
  /** `hide`: lo que está a ras del plano y el cielo (de eso se encarga el mapa de entorno) */
  render(r: WebGLRenderer, scene: Scene, cam: PerspectiveCamera, at: Vector3, up: Vector3, w: number, h: number, hide: Object3D[]): void {
    const W = Math.max(16, Math.round(w * this.scale)), H = Math.max(16, Math.round(h * this.scale)); if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H); const N = this.N.copy(up).normalize(), P = this.P.copy(at), v = this.v; cam.updateMatrixWorld(); const cp = cam.getWorldPosition(new Vector3()); if (v.copy(cp).sub(P).dot(N) < 0.05) { this.off(); return; }
    const view = v.copy(P).sub(cp).reflect(N).negate().add(P); const c = this.cam; c.position.copy(view); cam.getWorldDirection(this.look); const tgt = this.look.add(cp); const t2 = new Vector3().copy(P).sub(tgt).reflect(N).negate().add(P); c.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(N); c.lookAt(t2); c.far = Math.min(1600, cam.far); c.near = cam.near; c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    this.M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); (this.S.uMirrorM!.value as Matrix4).copy(this.M);
    // plano de recorte oblicuo: nada por debajo del asfalto entra en el reflejo
    this.plane.setFromNormalAndCoplanarPoint(N, P).applyMatrix4(c.matrixWorldInverse); const k = this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant), e = c.projectionMatrix.elements; const q = this.q; q.x = (Math.sign(k.x) + e[8]!) / e[0]!; q.y = (Math.sign(k.y) + e[9]!) / e[5]!; q.z = -1; q.w = (1 + e[10]!) / e[14]!; k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1 - 0.002; e[14] = k.w;
    this.hidden.length = 0; for (const o of hide) if (o.visible) { o.visible = false; this.hidden.push(o); } const on = this.S.uMirrorOn!.value as number; this.S.uMirrorOn!.value = 0; const auto = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate, prev = r.getRenderTarget(), ca = r.getClearAlpha(), bg = scene.background; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; scene.background = null; r.setRenderTarget(this.rt); r.setClearAlpha(0); r.clear(); r.render(scene, c); r.setRenderTarget(prev); r.setClearAlpha(ca); scene.background = bg; r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = need; for (const o of this.hidden) o.visible = true; void on;
    this.S.uMirror!.value = this.rt.texture; (this.S.uMirrorP!.value as Vector4).set(N.x, N.y, N.z, -N.dot(P)); this.S.uMirrorOn!.value = 1;
  }
  off(): void { this.S.uMirrorOn!.value = 0; }
  dispose(): void { this.rt.dispose(); this.S.uMirror!.value = null; this.S.uMirrorOn!.value = 0; }
}
