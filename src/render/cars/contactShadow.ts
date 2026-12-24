/** Sombra de contacto: oclusión suave pegada al asfalto debajo de cada auto. Una llamada para todos. */
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, CustomBlending, ZeroFactor, OneMinusSrcAlphaFactor, UniformsUtils, UniformsLib } from 'three';

export interface ContactShadow { mesh: Mesh; set(i: number, pos: Vector3, quat: Quaternion, k: number): void; commit(origin: Vector3): void; dispose(): void }
export function makeContactShadow(n: number): ContactShadow {
  const src = new PlaneGeometry(3.2, 7.4); src.rotateX(-Math.PI / 2);
  const g = new InstancedBufferGeometry(); g.index = src.index; g.setAttribute('position', src.getAttribute('position'));
  const ip = new InstancedBufferAttribute(new Float32Array(n * 4), 4), iq = new InstancedBufferAttribute(new Float32Array(n * 4), 4); ip.setUsage(DynamicDrawUsage); iq.setUsage(DynamicDrawUsage); g.setAttribute('iP', ip); g.setAttribute('iQ', iq);
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: UniformsUtils.clone(UniformsLib.fog), fog: false,
    vertexShader: /* glsl */ `attribute vec4 iP; attribute vec4 iQ; varying vec2 q; varying float k;
      vec3 rot(vec4 a, vec3 v){ return v + 2. * cross(a.xyz, cross(a.xyz, v) + a.w * v); }
      void main(){ q = position.xz; k = iP.w; vec3 p = rot(iQ, position + vec3(0., .012, 0.)) + iP.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 q; varying float k;
      float box(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
      float sh(float d, float s){ return smoothstep(s, -s, d); }
      void main(){ vec2 p = vec2(abs(q.x), q.y);
        float a = sh(box(p - vec2(0., -.15), vec2(.72, 1.75), .3), .26) * .93;
        a = max(a, sh(box(p - vec2(0., 2.55), vec2(.88, .3), .1), .2) * .62);
        a = max(a, sh(box(p - vec2(0., 1.9), vec2(.16, .8), .1), .24) * .6);
        a = max(a, sh(box(p - vec2(0., -2.3), vec2(.5, .3), .1), .35) * .4);
        float w = max(sh(box(p - vec2(.8, 1.7), vec2(.15, .17), .04), .1), sh(box(p - vec2(.75, -1.7), vec2(.2, .18), .04), .11)); a = max(a, w * .97);
        a = max(a, max(sh(box(p - vec2(.8, 1.7), vec2(.2, .42), .1), .25), sh(box(p - vec2(.75, -1.7), vec2(.24, .45), .1), .28)) * .6);
        gl_FragColor = vec4(0., 0., 0., a * k); }`,
  });
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1;
  const P: { p: Vector3; q: Quaternion; k: number }[] = Array.from({ length: n }, () => ({ p: new Vector3(), q: new Quaternion(), k: 0 }));
  return {
    mesh,
    set(i, pos, quat, k) { const s = P[i]!; s.p.copy(pos); s.q.copy(quat); s.k = k; },
    commit(origin) { mesh.position.copy(origin); mesh.updateMatrixWorld(); let c = 0; for (const s of P) { if (s.k <= 0) continue; ip.setXYZW(c, s.p.x - origin.x, s.p.y - origin.y, s.p.z - origin.z, s.k); iq.setXYZW(c, s.q.x, s.q.y, s.q.z, s.q.w); c++; } g.instanceCount = c; mesh.visible = c > 0; ip.needsUpdate = iq.needsUpdate = true; },
    dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); },
  };
}
