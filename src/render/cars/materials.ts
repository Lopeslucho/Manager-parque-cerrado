/**
 * Sombreadores de los autos. Un material de pintura y uno de «piezas» que resuelve todas las demás superficies
 * (fibra, goma, llantas, frenos, luces, buzo, visor) según aSkin.w, para no pagar una llamada por material.
 * Técnica de pintura: base con escamas (normal perturbada por celda) + barniz (clearcoat) que conserva la normal limpia.
 */
import {
  Color, DataTexture, DoubleSide, FloatType, FrontSide, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NearestFilter, RGBADepthPacking, RGBAFormat,
  ShaderChunk, Texture, Vector3, type IUniform, type Material, type WebGLProgramParametersWithUniforms,
} from 'three';
import type { Quality } from './types';

export const CAR_TEX_W = 64;
/** columnas de la textura por auto (0-47 = 16 nodos × 3 filas) */
export const COL = {
  livery: 48, brake: 49, blur: 50, tyre: 51, band: 52, rain: 53, endplate: 54, helmA: 55, helmB: 56, helmC: 57,
  suitA: 58, suitB: 59, wing: 60, flat: 61, dash: 62, misc: 63,
} as const;

export function makeCarTexture(cars: number): DataTexture {
  const t = new DataTexture(new Float32Array(CAR_TEX_W * cars * 4), CAR_TEX_W, cars, RGBAFormat, FloatType);
  t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

export interface CarUniforms {
  uCarTex: IUniform<Texture | null>; uLivLow: IUniform<Texture | null>; uLivHigh: IUniform<Texture | null>;
  uAO: IUniform<Texture | null>; uAOOn: IUniform<number>; uNor: IUniform<Texture | null>; uNorOn: IUniform<number>; uTyreTex: IUniform<Texture | null>; uDashTex: IUniform<Texture | null>;
  uEnvB: IUniform<Texture | null>; uEnvMix: IUniform<number>;
  uPivot: IUniform<Vector3[]>; uWheelR: IUniform<Vector3[]>; uTime: IUniform<number>; uSunK: IUniform<number>;
  [k: string]: IUniform;
}
export function makeCarUniforms(): CarUniforms {
  return {
    uCarTex: { value: null }, uLivLow: { value: null }, uLivHigh: { value: null }, uAO: { value: null }, uAOOn: { value: 0 }, uNor: { value: null }, uNorOn: { value: 0 },
    uTyreTex: { value: null }, uDashTex: { value: null }, uEnvB: { value: null }, uEnvMix: { value: 0 },
    uPivot: { value: [new Vector3(), new Vector3(), new Vector3(), new Vector3()] },
    /** x = radio, y = medio ancho, z = radio interno del flanco */
    uWheelR: { value: [new Vector3(), new Vector3(), new Vector3(), new Vector3()] },
    uTime: { value: 0 }, uSunK: { value: 1 },
  };
}

const VERT_PARS = /* glsl */ `
attribute vec4 aSkin; attribute float aCar; attribute vec2 uv1x;
uniform highp sampler2D uCarTex; uniform vec3 uPivot[4]; uniform vec3 uWheelR[4];
flat varying float vCar; flat varying float vKind; flat varying float vNode;
varying vec3 vRest; varying vec3 vRestN; varying vec2 vUvA; varying vec2 vUvB;
vec4 carTex(int x){ return texelFetch(uCarTex, ivec2(x, int(aCar + .5)), 0); }
void nodeRows(int n, out vec4 a, out vec4 b, out vec4 c){ a = carTex(n*3); b = carTex(n*3+1); c = carTex(n*3+2); }
vec3 mulRows(vec4 a, vec4 b, vec4 c, vec4 p){ return vec3(dot(a,p), dot(b,p), dot(c,p)); }
`;
const VERT_NORMAL = /* glsl */ `
vec4 ra, rb, rc; nodeRows(int(aSkin.x + .5), ra, rb, rc);
if (aSkin.z > 0.) { vec4 qa, qb, qc; nodeRows(int(aSkin.y + .5), qa, qb, qc); float w = aSkin.z / 255.; ra = mix(ra, qa, w); rb = mix(rb, qb, w); rc = mix(rc, qc, w); }
vec3 objectNormal = mulRows(ra, rb, rc, vec4(normal, 0.));
`;
const VERT_POS = /* glsl */ `
vec3 transformed = mulRows(ra, rb, rc, vec4(position, 1.));
vCar = aCar; vKind = aSkin.w; vNode = aSkin.x; vRest = position; vRestN = normal; vUvA = uv; vUvB = uv1x;
if (aSkin.x > 11.5 && (aSkin.w > 6.5 && aSkin.w < 8.5)) {
  int w = int(aSkin.x - 11.5); vec4 ua, ub, uc; nodeRows(8 + w, ua, ub, uc);
  vec3 up = normalize(vec3(ua.y, ub.y, uc.y)), ax = normalize(vec3(ua.x, ub.x, uc.x));
  vec3 ce = mulRows(ua, ub, uc, vec4(uPivot[w], 1.));
  float fl = carTex(${COL.flat})[w], R = uWheelR[w].x, lr = R - .006 - fl * .062;
  vec3 rel = transformed - ce; float al = dot(rel, up), ex = max(0., -lr - al), sx = dot(rel, ax) / uWheelR[w].y;
  transformed += up * ex + ax * sx * smoothstep(0., .06, ex + max(0., .05 + (-lr - al))) * (.008 + fl * .05) * step(.6 * R, length(rel));
}
`;

const FRAG_PARS = /* glsl */ `
precision highp sampler2DArray;
uniform highp sampler2D uCarTex; uniform sampler2DArray uLivLow; uniform sampler2DArray uLivHigh; uniform sampler2D uAO; uniform float uAOOn; uniform sampler2D uNor; uniform float uNorOn;
uniform sampler2D uTyreTex; uniform sampler2D uDashTex; uniform vec3 uPivot[4]; uniform vec3 uWheelR[4]; uniform float uTime; uniform float uSunK;
flat varying float vCar; flat varying float vKind; flat varying float vNode;
varying vec3 vRest; varying vec3 vRestN; varying vec2 vUvA; varying vec2 vUvB;
vec4 carTex(int x){ return texelFetch(uCarTex, ivec2(x, int(vCar + .5)), 0); }
float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vnoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h13(i), h13(i+vec3(1,0,0)), f.x), mix(h13(i+vec3(0,1,0)), h13(i+vec3(1,1,0)), f.x), f.y),
    mix(mix(h13(i+vec3(0,0,1)), h13(i+vec3(1,0,1)), f.x), mix(h13(i+vec3(0,1,1)), h13(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return vnoise(p)*.5 + vnoise(p*2.03)*.27 + vnoise(p*4.1)*.15 + vnoise(p*8.3)*.08; }
vec3 kEmis = vec3(0.); float kRough = .5, kMetal = 0., kCC = 0., kCCR = .05, kAO = 1.; vec3 kNPert = vec3(0.); vec3 kCCPert = vec3(0.); float kSmear = 0.;
// base tangente de vista a partir de las derivadas de un par de coordenadas
void frameOf(vec2 st, out vec3 T, out vec3 B){ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 sx = dFdx(st), sy = dFdy(st);
  T = normalize(dx * sy.y - dy * sx.y + 1e-9); B = normalize(-dx * sy.x + dy * sx.x + 1e-9); }
void carbon(inout vec3 c){
  vec2 g = vUvA * 4. / .0032; float fw = max(length(dFdx(g)), length(dFdy(g))); float k = 1. - smoothstep(.25, .9, fw);
  vec2 id = floor(g); float tw = step(1.5, mod(id.x + id.y, 4.)); vec2 f = fract(g) - .5;
  c = mix(vec3(.0165), vec3(.010, .0105, .012) + .016 * tw, k); kRough = mix(.42, tw > .5 ? .34 : .5, k);
  if (k > .01) { vec3 T, B; frameOf(g, T, B); kNPert += k * (tw > .5 ? T * f.x : B * f.y) * .42; }
  kCC = .55; kCCR = .16;
}
`;

/** superficie de la pintura (kind 0 y 1) */
const PAINT_SURFACE = /* glsl */ `
vec4 mLiv = carTex(${COL.livery}); vec4 mMisc = carTex(${COL.misc}); int nodeI = int(vNode + .5);
vec4 wing = carTex(${COL.wing});
if (nodeI == 1 || nodeI == 2) { float j = (vnoise(vec3(vRest.yz * 26., 1.)) - .5) * .09; if (vRest.x > wing.x + j || -vRest.x > wing.y + j) discard; }
if (nodeI == 3 || nodeI == 4) { float j = (vnoise(vec3(vRest.yz * 22., 5.)) - .5) * .08; if (vRest.y > wing.z + j) discard; }
vec3 c; float met = mMisc.x, fin = mMisc.y; // fin: 0 brillante, 1 mate
if (vKind < .5) {
  vec4 l = mLiv.y >= 0. ? texture(uLivHigh, vec3(vUvA, mLiv.y)) : texture(uLivLow, vec3(vUvA, mLiv.x));
  c = l.rgb;
  if (uNorOn > .5) { // juntas de carrocería, tornillos y rejillas: hunden el barniz y juntan sombra
    vec2 j = texture2D(uNor, vUvA).rg * 2. - 1.; j *= step(.012, abs(j)); float m = length(j); if (m > .012) { vec3 T, B; frameOf(vUvA, T, B); vec3 q = (T * j.x - B * j.y) * 1.25; kNPert += q; kCCPert += q; c *= 1. - .55 * smoothstep(.05, .45, m); } }
  if (l.a < .5) { carbon(c); met = 0.; fin = .35; }
  else { kRough = mix(mix(.5, .36, met), .46, fin); kMetal = met * .72; kCC = mix(1., .16, fin); kCCR = mix(.028, .34, fin); }
} else {
  vec4 a = carTex(${COL.helmA}), b = carTex(${COL.helmB}), d = carTex(${COL.helmC}); vec3 q = vRest - vec3(0., .746, .024);
  float ang = atan(q.x, q.z), pat = a.a; float e = max(fwidth(q.y), 1e-4);
  float band = smoothstep(-e, e, .021 - abs(q.y - .045 - .05 * q.z * (pat > .5 ? 1. : -1.)));
  float top = smoothstep(-e, e, q.y - .082); float back = smoothstep(-e*2., e*2., -q.z - .055 - abs(q.x) * (pat > .3 ? .9 : .2));
  float spine = smoothstep(-e, e, (pat > .6 ? .019 : .032) - abs(q.x)) * step(.02, q.y);
  c = a.rgb; c = mix(c, b.rgb, top); c = mix(c, d.rgb, band); c = mix(c, b.rgb, back * (1. - top)); c = mix(c, d.rgb, spine * step(.45, pat));
  kRough = .4; kCC = 1.; kCCR = .03; met = .3; kMetal = .2; fin = 0.;
}
if (met > .02 && fin < .8) {
  // escamas: dos tamaños, se apagan cuando la celda baja del píxel
  vec3 g = vRest / .0011; float fw = length(fwidth(g)); float k = met * (1. - smoothstep(.5, 1.8, fw));
  if (k > .01) { vec3 r = h33(floor(g)) - .5; float s = h13(floor(g) + 7.); kNPert += r * k * .55; kRough = mix(kRough, .22, k * step(.8, s)); }
}
`;

const DIRT = /* glsl */ `
{ float wet = mLiv.z, dirt = mLiv.w; float up = vRestN.y, fr = vRestN.z;
  float dn = fbm(vRest * vec3(9., 9., 3.5)); float low = 1. - smoothstep(.05, .75, vRest.y);
  float dz = dirt * clamp(low * .55 + max(fr, 0.) * .35 + (vRest.z < -.4 ? .25 : 0.) + .1, 0., 1.) * smoothstep(.25, .85, dn + dirt * .35);
  if (vKind < 8.5) { c = mix(c, vec3(.045, .042, .038), dz * .55); kRough = mix(kRough, .8, dz * .6); kCC *= 1. - dz * .5; kCCR = mix(kCCR, .4, dz * .6); }
  if (wet > .02 && (vKind < 5.5 || vKind == 12.)) { // gotas pegadas y lámina de agua
    vec3 g = vRest / .009; float fw = length(fwidth(g)); float k = wet * (1. - smoothstep(.6, 2., fw));
    vec3 id = floor(g), r = h33(id), q = fract(g) - .5 - (r - .5) * .5; float d2 = length(q); float drop = step(.45, r.z) * smoothstep(.32, .12, d2);
    c *= mix(1., .82, wet); kCC = max(kCC, wet * .9); kCCR = mix(kCCR, .04, wet * .8); kCCPert += q * drop * k * 1.6; kNPert += q * drop * k * .8;
    kCCR = mix(kCCR, .16, wet * smoothstep(.6, 2., fw) * .5);
  } }
`;

const PARTS_SURFACE = /* glsl */ `
vec4 mLiv = carTex(${COL.livery}); int K = int(vKind + .5); int nodeI = int(vNode + .5); vec3 c = vec3(.02);
vec4 wing = carTex(${COL.wing});
if (nodeI == 1 || nodeI == 2) { float j = (vnoise(vec3(vRest.yz * 26., 1.)) - .5) * .09; if (vRest.x > wing.x + j || -vRest.x > wing.y + j) discard; }
if (nodeI == 3 || nodeI == 4) { float j = (vnoise(vec3(vRest.yz * 22., 5.)) - .5) * .08; if (vRest.y > wing.z + j) discard; }
int wI = nodeI - 12; vec3 wl = vec3(0.); float wr = 0., wth = 0., wblur = 0.;
if (wI >= 0) { wl = vRest - uPivot[wI]; wr = length(wl.yz); wth = atan(wl.y, wl.z); wblur = carTex(${COL.blur})[wI]; }
if (K == 2) carbon(c);
else if (K == 3) { c = vec3(.42, .42, .43); kMetal = 1.; kRough = .34; }
else if (K == 4) { c = vec3(.013); kRough = .42; kCC = .6; kCCR = .12; }
else if (K == 5) { // buzo: tela con trama y costuras suaves
  vec4 a = carTex(${COL.suitA}), b = carTex(${COL.suitB}); c = nodeI == 5 ? vec3(.02) : mix(a.rgb, b.rgb, smoothstep(.0, .01, abs(vRest.x) - .13));
  float n = vnoise(vRest * 900.); kRough = .92; c *= .8 + .3 * n; }
else if (K == 6) { // llanta con tapacubos: al girar, la normal se promedia alrededor del eje
  c = vec3(.028, .028, .03); kMetal = .75; kRough = .38; float sm = smoothstep(.05, .5, wblur); kSmear = sm;
  float ring = smoothstep(.006, .003, abs(wr - .2)); vec4 a = carTex(${COL.suitA}); c = mix(c, a.rgb * .8, ring * .0); kRough = mix(kRough, .46, sm); }
else if (K == 7 || K == 8) {
  vec4 ty = carTex(${COL.tyre}); float R = uWheelR[wI].x, hw = uWheelR[wI].y; float ax = abs(wl.x) / hw; float tread = smoothstep(.72, .8, ax) ; tread = (1. - tread) * smoothstep(R - .03, R - .012, wr);
  float sm = smoothstep(.02, .25, wblur);
  vec3 tp = vec3(wl.x * 60., wth * 6., 0.); float gr = mix(vnoise(vec3(wl.x * 190., wl.yz * 60.)), .5, sm); float line = vnoise(vec3(wl.x * 130., 2., 3.));
  c = mix(vec3(.0135, .0135, .0145), mix(vec3(.018), vec3(.034, .032, .03), smoothstep(0., .25, ty.x)) * (.75 + .5 * gr) * (.85 + .3 * line), tread);
  kRough = mix(.56, mix(.62, .86, smoothstep(0., .15, ty.x)), tread);
  // graneado y ampollas
  float grn = ty.y * tread * smoothstep(.55, .75, vnoise(vec3(wl.x * 90., wl.yz * 45.))) * (1. - sm * .7); c = mix(c, vec3(.05, .048, .046), grn * .8);
  if (tread > .5) { vec3 T, B; frameOf(vec2(wl.x, wth * R), T, B); kNPert += T * (line - .5) * .25 * smoothstep(0., .2, ty.x) + (B * (gr - .5) + T * (vnoise(tp + 9.) - .5)) * .5 * (1. - sm) * (.3 + grn); }
  if (mLiv.z > .02) { c *= .75; kRough = mix(kRough, .22, mLiv.z * .85); kCC = mLiv.z * .7; kCCR = .12; }
  float rr = (wr - uWheelR[wI].z) / (R - uWheelR[wI].z);
  if (ax > .55 && rr > .05 && rr < .98) { // banda del compuesto y leyenda, ya difuminadas por giro en la textura
    float lv = clamp(log2(max(wblur, .02) / .02) / 6., 0., 1.) * 7.; float u = (wl.x > 0. ? wth : -wth) / 6.2831853 + .5; float vv = clamp(rr, .01, .99);
    float l0 = floor(lv), fl = lv - l0; vec2 gx = vec2(dFdx(wl.y), dFdy(wl.y));
    vec2 s0 = vec2(u, 1. - (l0 + 1. - vv) / 8.), s1 = vec2(u, 1. - (min(l0 + 1., 7.) + 1. - vv) / 8.);
    float gl = clamp(length(fwidth(wl)) * 300., 0., 4.);
    vec2 t = mix(textureLod(uTyreTex, s0, gl).rg, textureLod(uTyreTex, s1, gl).rg, fl);
    vec4 bd = carTex(${COL.band}); c = mix(c, bd.rgb, t.r * .92); c = mix(c, vec3(.62), t.g * .9); kRough = mix(kRough, .5, max(t.r, t.g));
  }
}
else if (K == 9) { // disco de freno: negro de carbono a incandescente
  float T = carTex(${COL.brake})[wI]; c = vec3(.05); kRough = .5; float g = smoothstep(.06, .1, wr) ;
  vec3 bb = vec3(smoothstep(0., .45, T), smoothstep(.25, 1., T) * .55, smoothstep(.75, 1.4, T) * .25); kEmis = bb * T * T * 9. * (.7 + .3 * g); }
else if (K == 10) { vec4 r = carTex(${COL.rain}); c = vec3(.09, .012, .012); kRough = .3; kCC = 1.;
  vec2 g = fract(vRest.xy / .011) - .5; float led = smoothstep(.45, .1, length(g)); float far = smoothstep(.3, 1., length(fwidth(vRest.xy / .011)));
  kEmis = r.rgb * mix(led * 1.8, .8, far); }
else if (K == 11) { vec4 r = carTex(${COL.endplate}); c = vec3(.08, .01, .01); kRough = .3; kCC = 1.; kEmis = r.rgb; }
else if (K == 14) { float r = carTex(${COL.endplate}).a; c = vec3(.09, .05, .01); kRough = .3; kCC = 1.; kEmis = vec3(1., .42, .02) * r; }
else if (K == 12) { c = vec3(.012, .012, .014); kRough = .12; kMetal = .1; kCC = 1.; kCCR = .02; vec4 a = carTex(${COL.helmC}); c = mix(c, a.rgb, smoothstep(.0, .004, vRest.y - .905)); }
else if (K == 15) { c = vec3(.09, .065, .045); kRough = .8; }
else if (K == 16) { vec2 q = vUvB; c = vec3(.004); kRough = .15; kCC = 1.; kEmis = texture(uDashTex, vUvA).rgb * 1.6 * step(.5, carTex(${COL.dash}).w); }
`;

const NORMAL_SMEAR = /* glsl */ `
if (kSmear > 0.) { // quita la componente tangencial de la normal en llantas que giran
  vec3 q = vec3(0., wl.y, wl.z) / max(wr, 1e-3); vec3 tg = vec3(0., -q.z, q.y); vec3 rn = vRestN; float tc = dot(normalize(rn), tg);
  vec3 T, B; frameOf(vec2(wr, wth), T, B); normal = normalize(normal - B * tc * kSmear * .9);
}
`;

const envChunk = ShaderChunk.envmap_physical_pars_fragment
  .replace('#ifdef USE_ENVMAP', '#ifdef USE_ENVMAP\n\t#ifdef CAR_PROBES\n\tuniform samplerCube uEnvB; uniform float uEnvMix;\n\tvec4 envTap(vec3 d, float l){ vec4 a = textureLod(envMap, envMapRotation * d, l); return uEnvMix > .001 ? mix(a, textureLod(uEnvB, envMapRotation * d, l), uEnvMix) : a; }\n\t#else\n\tvec4 envTap(vec3 d, float l){ return textureLod(envMap, envMapRotation * d, l); }\n\t#endif')
  .replace(/textureLod\( envMap, envMapRotation \* (\w+), /g, 'envTap( $1, ');

function patchVertex(s: WebGLProgramParametersWithUniforms): void {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
    .replace('#include <beginnormal_vertex>', VERT_NORMAL)
    .replace('#include <begin_vertex>', VERT_POS);
}

export type CarMatKind = 'paint' | 'parts';
/** Material físico parcheado. `lite` usa MeshStandard sin barniz (calidad baja). */
export function makeCarMaterial(kind: CarMatKind, u: CarUniforms, q: Quality): MeshPhysicalMaterial | MeshStandardMaterial {
  const lite = q === 'baja';
  const m = lite ? new MeshStandardMaterial({ side: kind === 'parts' ? DoubleSide : FrontSide }) : new MeshPhysicalMaterial({ side: kind === 'parts' ? DoubleSide : FrontSide, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.name = `car-${kind}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    patchVertex(s);
    const surf = (kind === 'paint' ? PAINT_SURFACE : PARTS_SURFACE) + DIRT + 'diffuseColor.rgb = c;';
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <envmap_physical_pars_fragment>', envChunk)
      .replace('#include <map_fragment>', surf)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMetal;')
      .replace('#include <normal_fragment_maps>', (kind === 'parts' ? NORMAL_SMEAR : '') + 'normal = normalize(normal + kNPert);')
      .replace('#include <clearcoat_normal_fragment_maps>', lite ? '' : 'clearcoatNormal = normalize(clearcoatNormal + kCCPert);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = kEmis;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = kCC; material.clearcoatRoughness = clamp(kCCR + geometryRoughness, .0525, 1.);\n#endif')
      .replace('#include <aomap_fragment>', /* glsl */ `
        float ao0 = uAOOn > .5 ? pow(texture2D(uAO, vUvB).r, .62) : 1.; // el horneado es a cielo cerrado: sin aclararlo, la panza de los pontones queda negra
        reflectedLight.indirectDiffuse *= ao0; reflectedLight.directDiffuse *= mix(1., ao0, .35);
        #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect *= smoothstep(0., .75, ao0);
        #endif
        #ifdef USE_ENVMAP
        reflectedLight.indirectSpecular *= computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), ao0, material.roughness);
        #endif`);
  };
  m.customProgramCacheKey = () => `car-${kind}-${lite ? 'l' : 'p'}`;
  return m;
}

export function makeCarDepthMaterial(u: CarUniforms): MeshDepthMaterial {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', VERT_NORMAL + VERT_POS);
  };
  m.customProgramCacheKey = () => 'car-depth';
  return m;
}

export function makeGlassMaterial(u: CarUniforms): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ color: new Color(0x9fb0b8), transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, side: DoubleSide, depthWrite: false, envMapIntensity: 1.4 });
  m.name = 'car-glass';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); patchVertex(s); };
  m.customProgramCacheKey = () => 'car-glass';
  return m;
}

/** Tira del flanco: R = banda de color, G = leyenda blanca. 8 filas con el giro ya integrado (difuminado angular ×2 por fila). */
export function makeTyreStrip(): Texture {
  const W = 2048, H = 128, rows = 8;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  // v=0 llanta (abajo del lienzo), v=1 banda de rodadura
  const line = (x0: number, x1: number, y: number, h: number): void => { g.fillStyle = '#f00'; g.beginPath(); g.moveTo(x0 + 10, y); g.lineTo(x1 - 10, y); g.lineTo(x1, y + h); g.lineTo(x0, y + h); g.fill(); };
  for (let k = 0; k < 2; k++) {
    const o = k * W / 2;
    line(o + 30, o + 380, 34, 17); line(o + 30, o + 380, 60, 7);
    g.globalCompositeOperation = 'lighter';
    g.font = '800 62px "Archivo Variable", "Archivo", "Arial Narrow", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillStyle = '#0f0'; g.save(); g.translate(o + 700, 56); g.scale(1.55, 1); g.fillText('PARQUE CERRADO', 0, 0); g.restore();
    g.globalCompositeOperation = 'source-over';
  }
  const src = g.getImageData(0, 0, W, H).data;
  const out = document.createElement('canvas'); out.width = W; out.height = H * rows;
  const og = out.getContext('2d')!; const img = og.createImageData(W, H * rows);
  for (let r = 0; r < rows; r++) {
    const rad = r === 0 ? 0 : 0.02 * 2 ** ((r / 7) * 6); const half = Math.min(W / 2 - 1, Math.round((rad / (2 * Math.PI)) * W / 2));
    for (let y = 0; y < H; y++) for (let ch = 0; ch < 2; ch++) {
      let acc = 0; for (let x = -half; x <= half; x++) acc += src[(y * W + ((x + W) % W)) * 4 + ch]!;
      for (let x = 0; x < W; x++) {
        img.data[((r * H + y) * W + x) * 4 + ch] = acc / (2 * half + 1);
        acc += src[(y * W + ((x + half + 1) % W)) * 4 + ch]! - src[(y * W + ((x - half + W) % W)) * 4 + ch]!;
      }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) img.data[((r * H + y) * W + x) * 4 + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  const t = new Texture(out); t.wrapS = 1000; t.anisotropy = 4; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Colores reales de compuesto, lineales */
export const COMPOUND_COLOR: Record<string, Color> = {
  S: new Color('#e2231a'), M: new Color('#ffd12e'), H: new Color('#f2f2f2'), I: new Color('#2fb457'), W: new Color('#1f73e0'),
};
export const disposeMaterial = (m: Material): void => m.dispose();
