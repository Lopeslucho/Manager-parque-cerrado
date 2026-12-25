/** Materiales del suelo: pista, escapatorias, terreno y pianos. Todos comparten clima, texturas y reflejo del piso mojado (`Shared`). */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Texture, Vector2, Vector4, type IUniform, type Material, type WebGLProgramParametersWithUniforms } from 'three';
import type { TrackGeom } from '@core/types/session';
import type { TrackStyle } from './style';
import type { GroundTextures } from './textures';

export interface Shared { [k: string]: IUniform }
export function makeShared(t: GroundTextures): Shared {
  return { tCalle: { value: null as Texture | null }, tZona: { value: null as Texture | null }, uCalleBox: { value: new Vector4() }, uCalleOn: { value: 0 }, tGC: { value: t.color }, tGN: { value: t.normal }, tNoise: { value: t.noise }, uTime: { value: 0 }, uWet: { value: 0 }, uDry: { value: 0 }, uRain: { value: 0 }, uRubber: { value: 0.4 }, uNight: { value: 0 }, uCiudad: { value: 0 }, uMirror: { value: null as Texture | null }, uMirrorM: { value: new Matrix4() }, uMirrorOn: { value: 0 }, uMirrorP: { value: new Vector4(0, 1, 0, 0) }, tFlood: { value: null as Texture | null }, uFlood: { value: 0 }, uFloodBox: { value: new Vector4(0, 0, 1, 1) }, uExpo: { value: 1 } };
}
export interface Patch { uniforms: Record<string, IUniform>; vPars?: string; vMain?: string; fPars?: string; /** tras map_fragment */ color?: string; rough?: string; normal?: string; /** tras lights_fragment_maps */ lights?: string; emissive?: string; key: string; defines?: Record<string, string | number> }
/** inserta código en un material estándar sin perder sombras, niebla ni entorno */
export function patchMaterial<T extends Material>(m: T, p: Patch): T {
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, p.uniforms); const r = (src: string, at: string, add: string, before = false): string => (add ? src.replace(at, before ? `${add}\n${at}` : `${at}\n${add}`) : src);
    let v = s.vertexShader, f = s.fragmentShader; v = r(v, '#include <common>', p.vPars ?? ''); v = r(v, '#include <begin_vertex>', p.vMain ?? ''); f = r(f, '#include <common>', p.fPars ?? ''); f = r(f, '#include <map_fragment>', p.color ?? ''); f = r(f, '#include <roughnessmap_fragment>', p.rough ?? ''); f = r(f, '#include <normal_fragment_maps>', p.normal ?? ''); f = r(f, '#include <emissivemap_fragment>', p.emissive ?? ''); f = r(f, '#include <lights_fragment_maps>', p.lights ?? ''); if (f.includes('tFlood')) f = r(f, '#include <lights_fragment_end>', '{ float fk = mix(1., texture2D(tFlood, (vWp.xz - uFloodBox.xy) / uFloodBox.zw).r * 1.275, uFlood); reflectedLight.directDiffuse *= fk; reflectedLight.directSpecular *= fk; reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.93, .97, 1.) * (fk * uFlood * .085); }'); s.vertexShader = v; s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => p.key; if (p.defines) (m as unknown as { defines: Record<string, unknown> }).defines = { ...(m as unknown as { defines?: Record<string, unknown> }).defines, ...p.defines }; return m;
}

export const GROUND_PARS = /* glsl */ `
uniform highp sampler2DArray tGC, tGN; uniform sampler2D tNoise; uniform float uTime, uWet, uDry, uRain, uRubber, uNight, uMirrorOn; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec4 uMirrorP; uniform sampler2D tFlood; uniform float uFlood; uniform vec4 uFloodBox; uniform float uExpo; varying vec3 vWp;
vec4 nz(vec2 p){ return texture2D(tNoise, p); }
vec2 rot2(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }
float hs(float n){ return fract(sin(n * 127.1) * 43758.5453); } float hs2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// 1 / color medio de cada capa: la textura sólo aporta detalle, el color lo pone el material
const vec3 LM[6] = vec3[6](vec3(2.67, 3.30, 3.55), vec3(2.70, 2.20, 6.6), vec3(2.89, 3.03, 3.52), vec3(2.6, 2.92, 4.2), vec3(2.35, 3.0, 4.9), vec3(2.7, 3.1, 3.74));
// color y normal de una capa a dos escalas; los gradientes van explícitos para poder saltear capas sin peso
void layerS(float l, vec2 uv, float far, vec2 dx, vec2 dy, inout vec3 c, inout vec3 n, float w){ vec2 u2 = rot2(uv, 1.13) * .217; vec3 a = textureGrad(tGC, vec3(uv, l), dx, dy).rgb, b = textureGrad(tGC, vec3(u2, l), rot2(dx, 1.13) * .217, rot2(dy, 1.13) * .217).rgb; c += w * mix(a, b, .38 + .3 * far) * LM[int(l + .5)]; vec3 t = textureGrad(tGN, vec3(uv, l), dx, dy).rgb, t2 = textureGrad(tGN, vec3(u2, l), rot2(dx, 1.13) * .217, rot2(dy, 1.13) * .217).rgb; n += w * vec3((t.xy * 2. - 1.) + (t2.xy * 2. - 1.) * .6, mix(t.z, t2.z, .4)); }
float lineAA(float d, float w, float fw){ return clamp((w - abs(d)) / max(fw, 1e-4) + .5, 0., 1.) * min(1., 2. * w / max(fw, 1e-4) + .0); }
float ripple(vec2 p, float t){ vec2 i = floor(p), f = fract(p) - .5; float h = hs2(i), k = fract(t + h); vec2 o = (vec2(hs2(i + 7.), hs2(i + 13.)) - .5) * .5; float r = length(f - o); return sin((r - k * .45) * 46.) * smoothstep(.09, .0, abs(r - k * .45)) * (1. - k); }
vec3 rainN(vec2 p, float t){ float a = 0., e = .02; float x = 0., y = 0.; for (int i = 0; i < 2; i++){ vec2 q = p * (6.4 + float(i) * 2.9) + float(i) * 5.3; float tt = t * (1.4 + float(i) * .35); float c = ripple(q, tt); x += ripple(q + vec2(e, 0.), tt) - c; y += ripple(q + vec2(0., e), tt) - c; } return vec3(x, 0., y); }
// agua: x película 0-1, y charco 0-1
vec2 waterAt(vec2 wp, float line, float bias){ float w = uWet * (1. - uDry * line * .96); float n = nz(wp / 23.).r * .6 + nz(wp / 7.3).g * .4; float pud = smoothstep(.62, .5, n - bias - (w - .55) * .55) * smoothstep(.3, .62, w); return vec2(smoothstep(.02, .45, w), pud); }
`;
export const MIRROR = /* glsl */ `
#if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )
if (uMirrorOn > 0. && gWater > .02) { vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 mu = mp.xy / mp.w; vec2 nd = (vec4(normal - normalize(vNormal), 0.) * viewMatrix).xz; mu += nd * .06; vec2 mb = min(mu, 1. - mu); float mk = smoothstep(0., .04, min(mb.x, mb.y)) * uMirrorOn * step(0., mp.w) * smoothstep(1.5, .25, abs(dot(uMirrorP.xyz, vWp) + uMirrorP.w)); if (mk > 0.) { float bl = (1. - gPud) * .03 + .0008, ju = hs2(gl_FragCoord.xy) - .5; vec4 mc = vec4(0.); for (int i = -3; i <= 3; i++) mc += texture2D(uMirror, mu + vec2(0., float(i) + ju) * bl) * (1. - abs(float(i)) * .2); mc /= 4.6; radiance = mix(radiance, mc.rgb, mk * mc.a * smoothstep(.0, .5, gWater) * mix(.78, 1., gPud)); } }
else if (gWater > .02) { vec3 rw = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition), normal), viewMatrix); radiance *= mix(1., .4 + .6 * smoothstep(.06, .42, rw.y), min(1., gWater * 1.3)); } // sin espejo: a ras del piso se reflejan árboles y tribunas, no el cielo
#endif`;
const VP = 'varying vec3 vWp;'; const VM = 'vWp = (modelMatrix * vec4(transformed, 1.)).xyz;';
const NORMAL = 'normal = normalize(normal + (viewMatrix * vec4(gN.x, 0., gN.z, 0.)).xyz);';

export function trackMaterial(S: Shared, g: TrackGeom, st: TrackStyle, aniso: number): MeshStandardMaterial {
  void aniso; const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); const pole = g.grid.poleSide === 'L' ? 1 : -1; const half = Math.min(g.wl[0]!, g.wr[0]!);
  return patchMaterial(m, {
    key: 'pista', uniforms: { ...S, uL: { value: g.lengthM }, uGrid: { value: new Vector4(g.grid.slot0, g.grid.spacing, pole * Math.min(3.6, half * 0.52), 22) }, uStart: { value: g.startOffset ?? 0 }, uTone: { value: st.asphalt } },
    vPars: `${VP} attribute vec4 aT; attribute vec4 aW; varying vec4 vT; varying vec4 vW;`, vMain: `${VM} vT = aT; vW = aW;`,
    fPars: `${GROUND_PARS} varying vec4 vT; varying vec4 vW; uniform float uL, uStart, uTone; uniform vec4 uGrid; float gRough, gWater, gPud; vec3 gN;`,
    color: /* glsl */ `{
      vec2 wp = vWp.xz; float s = vT.x, d = vT.y, rl = vT.z, brk = vT.w; float dist = length(vViewPosition), far = smoothstep(20., 160., dist); vec2 fw2 = vec2(fwidth(s), fwidth(d)); if (fw2.x > 60.) fw2.x = .1;
      vec3 c = vec3(0.), n = vec3(0.); vec2 uv = wp / 1.25; layerS(0., uv, far, dFdx(uv), dFdy(uv), c, n, 1.); c = mix(vec3(1.), c, .62); // grano fino: las cámaras a bordo van a menos de 1 m del piso
      float m1 = nz(wp / 71.).r, m2 = nz(vec2(s * .004, d * .09)).g, m3 = nz(wp / 9.7).g; float strip = floor((d + 1.7) / 4.1), seg = floor(s / 187. + strip * .37);
      float tone = .118 * uTone * (.86 + .2 * m1 + .12 * m2) * (1. + (hs2(vec2(strip, seg)) - .5) * .13);
      vec2 pc = vec2(floor(s / 31.), strip); float ph = hs2(pc + 3.); if (ph < .06) { vec2 q = vec2(fract(s / 31.) * 31., fract((d + 1.7) / 4.1) * 4.1); float in1 = step(4., q.x) * step(q.x, 9. + 60. * ph) * step(.12, q.y) * step(q.y, 3.9); tone *= 1. - .2 * in1; }
      float jd = (fract((d + 1.7) / 4.1) - .5) * 4.1; float joint = lineAA(2.05 - abs(jd), .014, fw2.y) * (.5 + .5 * m3) ; tone *= 1. - .35 * joint;
      // goma: dos huellas, banda ancha y vetas a lo largo
      float x = d - rl; float stre = nz(vec2(s * .0052, d * .83)).r * .55 + nz(vec2(s * .019, d * 2.3)).g * .45; float tw = exp(-pow((abs(x) - .8) / .34, 2.)), wide = exp(-pow(x / 1.75, 2.)); float rub = (.25 + .75 * uRubber); float r = clamp((tw * .5 + wide * .5) * (.55 + .7 * stre) * rub * (.85 + brk * .75), 0., 1.);
      // frenadas: pares de marcas cortas y oscuras
      for (int i = 0; i < 3; i++){ float ck = 43. + float(i) * 19.; float cs = floor(s / ck), h = hs2(vec2(cs, float(i) * 7.)); float o = rl + (h - .5) * 3.4, u = fract(s / ck); float len = smoothstep(.02 + h * .3, .12 + h * .3, u) * smoothstep(.98, .72, u); float wob = (nz(vec2(s * .01, h)).r - .5) * .5; float sk = max(lineAA(d - o - wob - .78, .11, fw2.y), lineAA(d - o - wob + .78, .11, fw2.y)) * len; r = max(r, sk * smoothstep(.15, .7, brk) * (.45 + .4 * h)); }
      tone = mix(tone, .026, r * .8); float edge = min(vW.x - d, vW.y + d); float off = smoothstep(2.2, 5., abs(x)); vec3 col = vec3(1., .99, .975) * tone; col *= mix(vec3(1.), vec3(1.16, 1.11, 1.02), off * .7 * (1. - uWet)); 
      float marb = step(.93, nz(wp * 1.9).b) * off * smoothstep(.0, .5, brk + abs(vW.z) * 40.) * (1. - far); col = mix(col, vec3(.03), marb * .5 * uRubber);
      col *= mix(vec3(1.), c, .85); float ro = clamp(.82 + (n.z - .83) * .5 - r * .2, .35, 1.); float bump = .34;
      // pintura
      float wear = .72 + .28 * smoothstep(.25, .6, nz(wp / 3.1).g + nz(wp * .9).b * .25); float p = lineAA(edge - .1, .075, fw2.y); 
      float gs = mod(s - uGrid.x + uL * .5, uL) - uL * .5; // m adelante del primer cajón
      { float fr = 2.75 - gs; float k = floor(fr / uGrid.y); for (float j = 0.; j < 2.; j++){ float kk = k - j; if (kk < 0. || kk >= uGrid.w) continue; float a = fr - kk * uGrid.y; float sd = mod(kk, 2.) < .5 ? 1. : -1.; float b = d - sd * uGrid.z; if (abs(b) > 1.6) continue; p = max(p, lineAA(a - .1, .1, fw2.x) * step(abs(b), 1.35)); p = max(p, lineAA(abs(b) - 1.27, .08, fw2.y) * step(0., a) * step(a, 1.15)); } }
      float ls = mod(s - uStart + uL * .5, uL) - uL * .5; p = max(p, lineAA(ls, .16, fw2.x)); float cz = mod(s + uL * .5, uL) - uL * .5; float chk = step(abs(cz), .9) * step(0., edge); vec3 pc3 = vec3(.74, .74, .72);
      if (chk > 0. && fw2.x < 1.2) { vec2 q = floor(vec2((cz + .9) / .6, d / .6)); float ck2 = mod(q.x + q.y, 2.); vec3 cc = mix(vec3(.035), pc3, mix(ck2, .5, smoothstep(.15, .6, max(fw2.x, fw2.y)))); col = mix(col, cc * (.8 + .2 * c.g), wear * chk); p = 0.; }
      p *= wear * (1. - r * .35); col = mix(col, pc3 * (.85 + .15 * c.g), p); ro = mix(ro, .55, p); bump *= 1. - p * .5;
      vec2 wa = waterAt(wp, wide, (abs(vW.z) < .004 ? 0. : 0.) - smoothstep(2.5, 0., edge) * .12 + tw * .02); gWater = wa.x; gPud = wa.y; col *= mix(1., .42, wa.x * (1. - p * .5)); ro = mix(ro, .3, wa.x); ro = mix(ro, .045, wa.y); bump *= 1. - wa.x * .6; bump *= 1. - wa.y;
      gN = vec3(n.x, 0., -n.y) * bump * (1. - far * .8); if (uRain > .02) gN += rainN(wp, uTime) * wa.x * min(1., uRain) * .26 * (1. - smoothstep(5., 26., dist)); gRough = ro; diffuseColor.rgb = col; }`,
    rough: 'roughnessFactor = gRough;', normal: NORMAL, lights: MIRROR,
  });
}

const hex = (c: string): Color => new Color(c);
/** el pasto visto por TV es más oliva y oscuro que el color puro */
export const grassCol = (c: string): Color => { const k = new Color(c), l = k.r * 0.3 + k.g * 0.6 + k.b * 0.1; return k.lerp(new Color(l, l, l), 0.24).multiply(new Color(0.4, 0.5, 0.56)); };
/** Suelo fuera de la pista. Con corredor (aG/aMix) o terreno abierto (mapa de clases por mundo). */
export function groundMaterial(S: Shared, st: TrackStyle, o: { terrain: boolean; land?: Texture | null; landBox?: number; photo?: Texture | null }): MeshStandardMaterial {
  S.uCiudad!.value = st.glow > 0.75 ? Math.min(1.3, st.glow) : 0;
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); const paint = [0, 1, 2].map((i) => hex(st.paint[i % Math.max(1, st.paint.length)] ?? '#888888')); const T = o.terrain;
  return patchMaterial(m, {
    key: `suelo${T ? 't' : 'c'}${o.land ? 'l' : ''}${o.photo ? 'f' : ''}`, defines: { ...(T ? { TERRENO: 1 } : {}), CALLES: 1, ...(o.land ? { CLASES: 1 } : {}), ...(o.photo ? { FOTO: 1 } : {}) },
    uniforms: { ...S, uAcera: { value: hex(st.acera ?? '#a5a29b') }, uRaya: { value: hex(st.raya ?? '#e2e0d8') }, uCiudad: S.uCiudad!, uGrass: { value: grassCol(st.grass) }, uDryG: { value: st.dry }, uBare: { value: st.bare === 'arena' ? 1 : st.bare === 'ciudad' ? 2 : 0 }, uPaint: { value: paint }, uPaintN: { value: st.paint.length }, uLand: { value: o.land ?? null }, uPhoto: { value: o.photo ?? null }, uBox: { value: o.landBox ?? 2500 } },
    vPars: T ? VP : `${VP} attribute vec4 aG; attribute vec4 aMix; varying vec4 vG; varying vec4 vMix;`, vMain: T ? VM : `${VM} vG = aG; vMix = aMix;`,
    fPars: `${GROUND_PARS} uniform vec3 uGrass; uniform float uDryG, uBare, uBox; uniform vec3 uPaint[3]; uniform float uPaintN; uniform sampler2D uLand, uPhoto, tCalle, tZona; uniform vec4 uCalleBox; uniform float uCalleOn, uCiudad; uniform vec3 uAcera, uRaya; float gRough, gWater, gPud; vec3 gN, gE;
      #ifndef TERRENO
      varying vec4 vG; varying vec4 vMix;
      #endif`,
    color: /* glsl */ `{
      vec2 wp = vWp.xz; float dist = length(vViewPosition), far = smoothstep(25., 220., dist); vec4 N1 = nz(wp / 83.), N2 = nz(wp / 11.), N3 = nz(wp / 2.7); float jag = (N2.g - .5) * .9 + (N3.r - .5) * .55;
      float wa = 0., wg = 0., wv = 0., wc = 0., wf = 0., ws = 0.; float e = 1e3, s = 0.; float mow = 0.;
      #ifndef TERRENO
        s = vG.x; e = vG.y; float bd = vG.z; // e: m desde el borde; bd: m hasta la barrera (negativo = detrás)
        vec4 M = vMix; M += vec4(jag, -jag, jag * .7, 0.) * .34 * step(.02, min(1., M.x * M.y + M.y * M.z + M.x * M.z)); float mx = max(max(M.x, M.y), max(M.z, M.w)); wa = smoothstep(.06, 0., mx - M.x); wg = smoothstep(.06, 0., mx - M.y); wv = smoothstep(.06, 0., mx - M.z); ws = smoothstep(.06, 0., mx - M.w);
        float kb = vG.w; float strip = smoothstep(.12, -.12, e - 1.9 - jag * .35); wg = mix(wg, max(wg, wv), strip); wv *= 1. - strip; // franja de pasto antes de la grava
        float skirt = smoothstep(.05, -.05, e - (.28 + jag * .12) - kb * .0); wa = max(wa, skirt); wg *= 1. - skirt; wv *= 1. - skirt; ws *= 1. - skirt;
        float back = smoothstep(.35, -.35, bd + jag * .3); float aBack = wa * back; wa -= aBack; wg += aBack * step(uBare, 1.5); wc += aBack * step(1.5, uBare); float gb = wv * back; wv -= gb; wg += gb; mow = sin(e * 6.2832 / 5.2) ;
      #else
        wg = 1.;
      #endif
      float openG = 0.;
      #ifdef CLASES
        vec4 K = texture2D(uLand, vec2(wp.x, wp.y) / (2. * uBox) + .5 + (vec2(N2.r, N2.g) - .5) * .0016); // r bosque, g ciudad, b seco/arena, a = 1 − agua
        float op = 1.;
        #ifdef TERRENO
          if (texture2D(uLand, wp / (2. * uBox) + .5).a < .5) discard;
        #endif
        #ifndef TERRENO
          op = smoothstep(-.5, -4., bd); if (bd < -5. && texture2D(uLand, wp / (2. * uBox) + .5).a < .5) discard;
        #endif
        float g0 = wg * op; wf += g0 * smoothstep(.35, .65, K.r + jag * .2); { float pv = smoothstep(.4, .6, K.g + jag * .12), gen = 0.;
          #ifdef FOTO
          if (uBare < 1.5) { gen = 1. - smoothstep(.8, .93, K.g); vec3 pq = texture2D(uPhoto, wp / (2. * uBox) + .5).rgb; float lu = dot(pq, vec3(.3, .6, .1)) + 1e-3, gris = smoothstep(.34, .16, (max(pq.r, max(pq.g, pq.b)) - min(pq.r, min(pq.g, pq.b))) / lu) * smoothstep(.04, .11, lu); gen *= 1. - smoothstep(.35, .65, gris + jag * .35 + (N1.r - .5) * .5); } // «construido» genérico: sólo es pavimento donde la foto es gris
          #endif
          wc += g0 * pv * (1. - gen); ws += g0 * pv * gen * smoothstep(.35, .95, N1.b * .5 + N2.g * .35 + N3.r * .25) * .5; } ws += g0 * smoothstep(.35, .65, K.b + jag * .2); wg = max(0., wg - g0 * clamp(wf + wc + ws, 0., 1.)); openG = op;
      #endif
      if (uBare > .5) { float q = wg; if (uBare > 1.5) { wc += q; } else { ws += q * .92; } wg = uBare > 1.5 ? 0. : q * .08; }
      // calles de verdad: cq = m hacia adentro del borde, desvío del eje, tipo y m hasta el cruce (streets.ts)
      float wr = 0., cAce = 0., cPla = 0., fwC = max(length(dFdx(wp)), length(dFdy(wp))), ed = .04 + fwC * .75; vec4 cq = vec4(-16., 100., 3., 400.);
      if (uCalleOn > .5) { vec2 cu0 = (wp - uCalleBox.xy) * uCalleBox.zw, cm = min(cu0, 1. - cu0); float cin = smoothstep(0., .012, min(cm.x, cm.y));
        #ifndef TERRENO
        cin *= smoothstep(.1, -.5, bd);
        #endif
        if (cin > .01) { cq = texture2D(tCalle, cu0); vec3 zo = texture2D(tZona, cu0).rgb; float tot = wg + wv + wc + wf + ws, gv = smoothstep(.35, .65, zo.r + jag * .12) * cin, ar = smoothstep(.4, .6, zo.b) * cin, mv = (wc + ws) * gv; wc *= 1. - gv; ws *= 1. - gv; wg += mv; mv = (wc + wg) * ar; wc *= 1. - ar; wg *= 1. - ar; ws += mv;
          #ifdef FOTO
          if (uBare > 1.5) { vec3 pq = texture2D(uPhoto, wp / (2. * uBox) + .5).rgb; mv = wc * .85 * cin * smoothstep(1.02, 1.22, pq.g / (max(pq.r, pq.b) + .002) + (N1.r - .5) * .12); wc -= mv; wg += mv; } // en la ciudad el fondo es pavimento: lo que el satélite ve verde, es verde
          #endif
          wr = smoothstep(-ed, ed, cq.x) * cin; float sw = 2.3 + 1.5 * smoothstep(1.3, .3, cq.z); cAce = uCiudad * smoothstep(-ed, ed, cq.x + sw) * step(cq.z, 1.6) * cin * (1. - wr); cPla = smoothstep(.4, .6, zo.g) * cin * (1. - wr) * (1. - cAce); mv = max(wr, max(cAce, cPla)); float kp = 1. - mv; wg *= kp; wv *= kp; wf *= kp; ws *= kp; wc = wc * kp + tot * mv; } }
      float sum = wa + wg + wv + wc + wf + ws + 1e-4; wa /= sum; wg /= sum; wv /= sum; wc /= sum; wf /= sum; ws /= sum;
      vec3 col = vec3(0.), n = vec3(0.); vec2 dx = dFdx(wp), dy = dFdy(wp); float ro = 0.;
      if (wa > .01) { vec3 c = vec3(0.), k = vec3(0.); layerS(0., wp / 2.3, far, dx / 2.3, dy / 2.3, c, k, 1.); vec3 b = vec3(1., .985, .96) * .135 * (.85 + .25 * N1.r + .1 * N2.g);
        #ifndef TERRENO
        if (uPaintN > .5 && kbPaint(e) ) { float bw = 1.15; float i = floor((e - 2.1) / bw); if (i >= 0. && i < uPaintN) { vec3 pc = i < .5 ? uPaint[0] : i < 1.5 ? uPaint[1] : uPaint[2]; float w = smoothstep(.2, .5, N3.g + N2.r * .35) * .88 * vMix.x; b = mix(b, pc * .8, w); } }
        { float sk = nz(vec2(s * .013, e * .31)).r; b *= 1. - .35 * smoothstep(.6, .85, sk) * smoothstep(14., 2., e) * step(0., bd); }
        #endif
        col += wa * b * mix(vec3(1.), c, .8); n += wa * k * .55; ro += wa * .9; }
      if (wg > .01) { vec3 c = vec3(0.), k = vec3(0.); layerS(1., wp / 1.55, far, dx / 1.55, dy / 1.55, c, k, 1.); vec3 b = mix(uGrass, vec3(.33, .27, .11), clamp(uDryG * (.35 + 1.1 * N1.g) + smoothstep(.45, 1., N2.r * .5 + N3.g * .5) * .14, 0., 1.)); b *= .72 + .34 * N1.r + .22 * N2.g; b *= 1. + mow * .055; 
        #ifndef TERRENO
        b = mix(b, vec3(.17, .125, .075), smoothstep(1.5, .3, e + jag * 1.3) * .55); // borde pisado
        #endif
        col += wg * b * mix(vec3(1.), c, .82 - .25 * far); n += wg * k * vec3(1.1, 1.1, 0.); ro += wg * .96; }
      if (wv > .01) { vec3 c = vec3(0.), k = vec3(0.); layerS(2., wp / 1.9, far, dx / 1.9, dy / 1.9, c, k, 1.); float rake = nz(vec2(e * .9, s * .03)).g; col += wv * vec3(.47, .405, .30) * (.8 + .2 * N2.r + .16 * rake) * mix(vec3(1.), c, .9); n += wv * k * 1.4; ro += wv * .97; }
      if (wc > .01) { vec3 c = vec3(0.), k = vec3(0.); { float lz = wr > .5 ? 1. / 2.3 : 1. / 3.1; layerS(wr > .5 ? 0. : 3., wp * lz, far, dx * lz, dy * lz, c, k, 1.); } vec3 b = mix(vec3(.175, .17, .162), vec3(.115, .115, .117), smoothstep(.25, .75, N1.a * .6 + N2.b * .4)); { vec2 lz = wp / vec2(27., 19.) + (N1.rg - .5) * .025; float pa = hs2(floor(lz)); b *= .8 + .42 * pa; vec2 jt = abs(fract(lz) - .5); b *= 1. - .3 * smoothstep(.493, .499, max(jt.x, jt.y)) * (1. - far); float ol = nz(wp / 9.7).g; b *= 1. - .16 * smoothstep(.55, .95, ol); } 
        if (cAce + cPla > .01) { bool ac = cAce > cPla; float ts = ac ? .6 : 1.2; vec2 tu = (ac ? vec2(cq.x, cq.w) : rot2(wp, .37)) / ts, tg = abs(fract(tu) - .5); float tf = fwC / ts, det = 1. - smoothstep(.12, .5, tf), jn = smoothstep(.478 - tf, .49, max(tg.x, tg.y)) * det; vec3 bt = uAcera * ((ac ? .60 : .46) + .13 * hs2(floor(tu)) * det + .26 * (N2.g - .3) + .10 * N1.r); bt *= 1. - .34 * jn; if (!ac) { vec2 bg = abs(fract(tu / 6.) - .5); bt *= 1. - .22 * step(.42, max(bg.x, bg.y)); } float co = smoothstep(-.19 - ed, -.19 + ed, cq.x) * step(.01, cAce); bt = mix(bt, vec3(.34, .335, .32) * (.85 + .2 * N3.r), co); b = mix(b, bt, max(cAce, cPla)); }
        if (wr > .01) { float dl = cq.y, j = cq.w, hw = cq.x + abs(dl), sl = length(vec2(dFdx(dl), dFdy(dl))) / max(fwC, 1e-4); vec3 as = vec3(.094, .094, .098) * (.80 + .34 * N1.r + .2 * N2.g); vec2 pz = floor(vec2(j + 40., dl + 20.) / vec2(7.3, 2.4)); as *= 1. - .17 * step(.87, hs2(pz)) * smoothstep(3., .4, fwC); as *= 1. - .28 * smoothstep(.55, .05, cq.x);
          float n = cq.z < .5 ? max(2., floor(hw / 1.65 + .3)) : 2., lw = 2. * hw / n, lp = (dl + hw) / lw, id = floor(lp + .5), dd = abs(lp - id) * lw, px = max(fwC, .012), cen = step(abs(id - n * .5), .25), ph = abs(fract(j / 9.) - .5) * 9.; float da = max(clamp((1.75 - ph) / px + .5, 0., 1.), cen * max(step(j, 15.), step(3.5, n)));
          float ln = clamp((.07 - dd) / px + .5, 0., 1.) * min(1., .14 / px) * step(.5, id) * step(id, n - .5) * da; if (cq.z < .5) ln = max(ln, clamp((.065 - abs(cq.x - .4)) / px + .5, 0., 1.) * min(1., .13 / px)); ln *= smoothstep(5.6, 6., j) * step(cq.z, 1.5) * step(2.6, hw) * (1. - smoothstep(1.3, 1.8, sl));
          float ze = smoothstep(1.4, 1.4 + px, j) * smoothstep(4.6, 4.6 - px, j) * mix(step(.5, fract(dl / 1.05)), .5, smoothstep(.2, .6, px)) * uCiudad * step(cq.z, 1.2) * step(.3, cq.x); ze = max(ze, smoothstep(5.2, 5.2 + px, j) * smoothstep(5.65, 5.65 - px, j) * step(0., dl) * uCiudad * step(cq.z, 1.2)); float us = .62 + .5 * N3.g;
          as = mix(as, mix(vec3(.62, .61, .58), uRaya, cen * step(cq.x, 99.) * step(ze, .01)), clamp(max(ln, ze) * us, 0., .92)); b = mix(b, as, wr); }
        col += wc * b * (.88 + .24 * N1.g) * mix(vec3(1.), c, .7); n += wc * k * .4; ro += wc * .9; }
      if (wf > .01) { vec3 c = vec3(0.), k = vec3(0.); layerS(4., wp / 2.6, far, dx / 2.6, dy / 2.6, c, k, 1.); col += wf * mix(vec3(.095, .075, .042), uGrass * .42, smoothstep(.35, .7, N2.r)) * c; n += wf * k; ro += wf * .97; }
      if (ws > .01) { vec3 c = vec3(0.), k = vec3(0.); layerS(5., wp / 3.3, far, dx / 3.3, dy / 3.3, c, k, 1.); col += ws * mix(vec3(.45, .345, .215), vec3(.36, .29, .195), N1.g) * (.85 + .3 * N2.g) * mix(vec3(1.), c, .8); n += ws * k; ro += ws * .95; }
      { vec3 gn = normalize(cross(dFdx(vWp), dFdy(vWp))); float cu = smoothstep(.86, .72, abs(gn.y));
        #ifndef TERRENO
          cu *= smoothstep(-.1, -.8, bd);
        #endif
        if (cu > .01) { vec2 q = vec2(abs(gn.x) > abs(gn.z) ? wp.y : wp.x, vWp.y); vec3 c = vec3(0.), k = vec3(0.); layerS(3., q / 2.6, far, dFdx(q) / 2.6, dFdy(q) / 2.6, c, k, 1.); vec3 b; if (uBare > 1.5) { vec2 z = vec2(q.x / .8 + .5 * mod(floor(q.y / .38), 2.), q.y / .38); vec2 zg = abs(fract(z) - .5); float jn = max(smoothstep(.485, .5, zg.x), smoothstep(.45, .5, zg.y)) * (1. - far); b = vec3(.33, .30, .25) * (.86 + .22 * hs2(floor(z))) * (1. - .35 * jn) * (.75 + .4 * N1.g);
          #ifdef TERRENO
          { vec4 r1 = nz(q / 17.), r2 = nz(q / 4.1); vec3 roc = mix(vec3(.23, .205, .17), vec3(.37, .345, .30), r1.r) * (.55 + .8 * r2.g); b = mix(roc, uGrass * vec3(.62, .60, .6) * (.55 + .8 * r2.r), smoothstep(.40, .56, r1.g * .7 + r2.b * .3)); }
          #endif
        } else b = mix(vec3(.17, .135, .09), uGrass * .7, smoothstep(.4, .62, N2.g + N3.r * .25)); col = mix(col, b * mix(vec3(1.), c, .7), cu); n *= 1. - cu; ro = mix(ro, .95, cu); } }
      #ifdef FOTO
        { vec3 ph = texture2D(uPhoto, wp / (2. * uBox) + .5).rgb; float q = smoothstep(60., 340., dist) * (1. - .45 * max(wr, cAce) * smoothstep(1400., 500., dist));
        #ifndef TERRENO
          q *= smoothstep(-1., -6., bd);
        #endif
        col = mix(col, ph, q * .75); }
      #endif
      vec2 w2 = waterAt(wp, 0., wa > .5 ? .0 : -.03); gWater = w2.x * (wa + wc * mix(.3, 1., wr)); gPud = w2.y * max(wa + wc * .45, wv * .4) * (1. - .6 * wc * far); col *= mix(1., .55, w2.x * (1. - wg * .5)); ro = mix(ro, .34, gWater); ro = mix(ro, .06, gPud);
      gN = vec3(n.x, 0., -n.y) * .8 * (1. - far * .75) * (1. - gPud); if (uRain > .02) gN += rainN(wp, uTime) * gWater * min(1., uRain) * .3 * (1. - smoothstep(6., 28., dist)); gRough = ro; { float sl = smoothstep(.45, .85, nz(wp / 190.).g * .6 + nz(wp / 61.).r * .5); gE = col * vec3(1., .66, .36) * uNight * (wc * (.02 + .10 * sl) + .004) * (uBare > 1.5 ? 1.6 : 1.); if (uCiudad > .5 && cq.z < 1.6) { float al = smoothstep(-13., -1., cq.x), po = .62 + .38 * cos((cq.w + 6.) * .2327); gE += col * mix(vec3(1., .70, .40), vec3(.86, .92, 1.), step(.62, nz(wp / 260.).b)) * uNight * al * po * .13; } } gE += col * vec3(1., .74, .50) * uNight * uCiudad * .011; diffuseColor.rgb = col; }`.replace('kbPaint(e)', 'e > 2.1'),
    rough: 'roughnessFactor = gRough;', normal: NORMAL, lights: MIRROR, emissive: 'totalEmissiveRadiance += gE;',
  });
}

/** Paisaje lejano: foto real de satélite, con el agua recortada */
export function farMaterial(S: Shared, photo: Texture, half: number): MeshStandardMaterial {
  return patchMaterial(new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), { key: 'lejos', uniforms: { ...S, uPhoto: { value: photo }, uBox: { value: half } }, vPars: VP, vMain: VM, fPars: `${GROUND_PARS} uniform sampler2D uPhoto; uniform float uBox;`, color: `{ vec4 p = texture2D(uPhoto, vWp.xz / (2. * uBox) + .5); if (p.a < .5) discard; diffuseColor.rgb = p.rgb * (.82 + .36 * nz(vWp.xz / 310.).r) * (1. - .3 * uWet); }` });
}

export function kerbMaterial(S: Shared, st: TrackStyle): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, side: DoubleSide }); const n = st.kerb.length;
  return patchMaterial(m, {
    key: `piano${n}`, defines: { NK: n }, uniforms: { ...S, uK: { value: st.kerb.map(hex) }, uKL: { value: st.kerbLen } }, vPars: `${VP} attribute vec4 aG; varying vec4 vG;`, vMain: `${VM} vG = aG;`, fPars: `${GROUND_PARS} uniform vec3 uK[NK]; uniform float uKL; varying vec4 vG; float gRough, gWater, gPud; vec3 gN;`,
    color: /* glsl */ `{ vec2 wp = vWp.xz; float s = vG.x, u = vG.y; float dist = length(vViewPosition), far = smoothstep(15., 90., dist); float q = s / uKL; float fw = fwidth(q); int i = int(mod(floor(q), float(NK))), j = int(mod(floor(q) + 1., float(NK))); vec3 a = uK[i], b = uK[j]; float f = fract(q); vec3 c = mix(a, b, clamp((f - 1.) / max(fw, 1e-4) + 1., 0., 1.) * .5 + 0.); if (fw > .7) { vec3 av = vec3(0.); for (int k = 0; k < NK; k++) av += uK[k]; c = mix(c, av / float(NK), smoothstep(.7, 1.6, fw)); }
      vec3 t = vec3(0.), n = vec3(0.); vec2 uv = wp / 1.9; layerS(3., uv, far, dFdx(uv), dFdy(uv), t, n, 1.); float g = nz(wp / 5.).g, g2 = nz(vec2(s * .05, u * 2.)).r; c *= .82; c *= mix(vec3(1.), t, .45); float rub = smoothstep(.35, .8, g2) * smoothstep(.95, .3, u); c = mix(c, vec3(.035), rub * (.28 + .4 * uRubber)); c = mix(c, vec3(.16, .15, .13), smoothstep(.55, .9, g) * .3);
      vec2 wa = waterAt(wp, 0., 0.); gWater = wa.x; gPud = wa.y * smoothstep(.35, .0, u); c *= mix(1., .62, wa.x); gRough = mix(mix(.62, .5, rub), .16, wa.x);
      // dientes: resalto cada 25 cm a lo largo
      float z = s * 25.13; float fz = fwidth(z); float rid = cos(z) * .3 * smoothstep(1.4, .5, fz) * smoothstep(.02, .15, u) * smoothstep(1., .85, u); gN = vec3(n.x, 0., -n.y) * .4 * (1. - far) + vec3(vG.z, 0., vG.w) * rid; diffuseColor.rgb = c; }`,
    rough: 'roughnessFactor = gRough;', normal: NORMAL, lights: MIRROR,
  });
}
export { Vector2 };
