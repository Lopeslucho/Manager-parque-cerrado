/**
 * Cielo físico horneado a un cubo HDR: atmósfera (Hillaire 2020: dispersión de Rayleigh, Mie y ozono con tablas en GPU) y nubes volumétricas.
 * Se hornea de a una cara por cuadro y se acumulan pasadas con distinto ruido, así el costo se reparte y no quedan estelas en los cortes de cámara.
 * El canal alfa guarda cuánto deja pasar la nube: con eso se dibujan el disco del sol, la luna y las estrellas.
 */
import {
  AddEquation, BackSide, ClampToEdgeWrapping, Color, CubeCamera, CustomBlending, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, PMREMGenerator, RGBAFormat, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SrcAlphaFactor,
  Texture, UnsignedByteType, Vector2, Vector3, WebGL3DRenderTarget, WebGLCubeRenderTarget, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { sunTransmittance } from './sun';

export const SUN_E = 12;
export interface SkyState { /** dirección al sol */ sun: Vector3; /** 0-1 */ cloud: number; /** mm/h */ rain: number; /** 1 limpio – 4 bruma */ haze: number; /** resplandor de ciudad de noche, radiancia */ glow: Color; /** semilla de nubes */ seed: number; /** color medio del suelo */ ground: Color }

const ATMOS = /* glsl */ `
#define PI 3.14159265359
const float Rg = 6360., Rt = 6460.; const vec3 bR = vec3(5.802, 13.558, 33.1) * 1e-3; const vec3 bO = vec3(.650, 1.881, .085) * 1e-3; const float bMs = 3.996e-3, bMe = 4.44e-3; uniform float uHaze;
void medium(float h, out vec3 sR, out float sM, out vec3 ext){ float r = exp(-h / 8.), m = exp(-h / 1.2) * uHaze, o = max(0., 1. - abs(h - 25.) / 15.); sR = bR * r; sM = bMs * m; ext = sR + bMe * m + bO * o; }
float raySphere(vec3 o, vec3 d, float R){ float b = dot(o, d), c = dot(o, o) - R * R, q = b * b - c; if (q < 0.) return -1.; q = sqrt(q); return -b - q > 0. ? -b - q : (-b + q > 0. ? -b + q : -1.); }
vec2 transUV(float h, float mu){ float H = sqrt(Rt*Rt - Rg*Rg), r = Rg + h, rho = sqrt(max(0., r*r - Rg*Rg)); float disc = r*r*(mu*mu - 1.) + Rt*Rt; float d = max(0., -r*mu + sqrt(max(0., disc))); float dmin = Rt - r, dmax = rho + H; return vec2((d - dmin) / (dmax - dmin), rho / H); }
float phR(float c){ return 3. / (16. * PI) * (1. + c*c); }
float phM(float c, float g){ float k = 3. / (8. * PI) * (1. - g*g) / (2. + g*g); return k * (1. + c*c) / pow(max(1e-4, 1. + g*g - 2.*g*c), 1.5); }
`;
const FSQ = 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const TRANS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; ${ATMOS}
void main(){ float H = sqrt(Rt*Rt - Rg*Rg), rho = H * vUv.y, r = sqrt(rho*rho + Rg*Rg), dmin = Rt - r, dmax = rho + H, d = dmin + vUv.x * (dmax - dmin); float mu = d == 0. ? 1. : (H*H - rho*rho - d*d) / (2.*r*d); mu = clamp(mu, -1., 1.);
  vec3 p = vec3(0., r, 0.), v = vec3(sqrt(1. - mu*mu), mu, 0.); float L = raySphere(p, v, Rt); vec3 t = vec3(0.); for (int i = 0; i < 40; i++){ vec3 q = p + v * L * (float(i) + .5) / 40.; vec3 a, e; float m; medium(length(q) - Rg, a, m, e); t += e * L / 40.; } o = vec4(exp(-t), 1.); }`;
const MULTI = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; ${ATMOS} uniform sampler2D uTrans;
vec3 T(vec3 p, vec3 s){ float r = length(p), mu = dot(p, s) / r; if (raySphere(p, s, Rg) > 0.) return vec3(0.); return texture(uTrans, transUV(r - Rg, mu)).rgb; }
void main(){ float mu = vUv.x * 2. - 1., h = max(.01, vUv.y * (Rt - Rg)); vec3 s = vec3(sqrt(1. - mu*mu), mu, 0.), p0 = vec3(0., Rg + h, 0.); vec3 L2 = vec3(0.), f = vec3(0.);
  for (int i = 0; i < 8; i++) for (int j = 0; j < 8; j++){ float th = PI * (float(i) + .5) / 8., ph = 2. * PI * (float(j) + .5) / 8.; vec3 d = vec3(sin(th)*cos(ph), cos(th), sin(th)*sin(ph)); float w = sin(th) * (PI / 8.) * (2. * PI / 8.);
    float tg = raySphere(p0, d, Rg), tt = raySphere(p0, d, Rt), L = tg > 0. ? tg : tt; vec3 tr = vec3(1.), l = vec3(0.), ff = vec3(0.); for (int k = 0; k < 20; k++){ vec3 q = p0 + d * L * (float(k) + .3) / 20.; vec3 a, e; float m; medium(length(q) - Rg, a, m, e); vec3 st = exp(-e * L / 20.); vec3 sc = a + m; vec3 S = sc * T(q, s) / (4. * PI); l += tr * (S - S * st) / max(e, 1e-7); ff += tr * (sc - sc * st) / max(e, 1e-7); tr *= st; }
    if (tg > 0.){ vec3 q = p0 + d * tg; vec3 n = normalize(q); l += tr * T(n * (Rg + .001), s) * max(0., dot(n, s)) * .3 / PI; } L2 += l * w / (4. * PI); f += ff * w / (4. * PI); }
  o = vec4(L2 / (1. - f), 1.); }`;

const NOISE = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform float uZ; uniform float uMode;
vec3 h3(vec3 p, float n){ p = mod(p, n); uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u); q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u); return vec3(q) / float(0xffffffffu); }
float worley(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i; float d = 1.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){ vec3 g = vec3(x, y, z); vec3 r = g + h3(i + g + n, n) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
float perlin(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i, u = f*f*f*(f*(f*6.-15.)+10.); float r = 0.; float v[8]; for (int k = 0; k < 8; k++){ vec3 c = vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1); v[k] = dot(h3(i + c + n, n) * 2. - 1., f - c); } return mix(mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y), mix(mix(v[4], v[5], u.x), mix(v[6], v[7], u.x), u.y), u.z); }
float wf(vec3 p, float n){ return worley(p, n) * .625 + worley(p, n * 2.) * .25 + worley(p, n * 4.) * .125; }
void main(){ vec3 p = vec3(vUv, uZ); if (uMode < .5){ float a = 0., w = 1., s = 0.; float n = 4.; for (int i = 0; i < 4; i++){ a += perlin(p, n) * w; s += w; w *= .5; n *= 2.; } float pf = clamp(a / s * 1.6 + .5, 0., 1.); pf = abs(pf * 2. - 1.) * .35 + pf * .65; float w0 = wf(p, 4.); float pw = clamp((pf - (w0 - 1.)) / (2. - w0), 0., 1.); o = vec4(pw, w0, wf(p, 8.), wf(p, 14.)); } else o = vec4(wf(p, 3.), wf(p, 6.), wf(p, 10.), 1.); }`;

const SKY = /* glsl */ `precision highp float; precision highp sampler3D; in vec3 vD; out vec4 o; ${ATMOS}
uniform sampler2D uTrans, uMulti; uniform sampler3D uShape, uDetail; uniform vec3 uSun, uMoon, uGlow, uGround; uniform float uE, uCov, uOver, uRain, uPass, uAlpha, uSeed, uClouds; uniform int uSteps;
vec3 T(vec3 p, vec3 s){ float r = length(p), mu = dot(p, s) / r; float cg = -sqrt(max(0., 1. - (Rg/r)*(Rg/r))); return texture(uTrans, transUV(max(0., r - Rg), mu)).rgb * smoothstep(cg - .006, cg + .006, mu); }
vec3 MS(float h, float mu){ return texture(uMulti, vec2(mu * .5 + .5, clamp(h / (Rt - Rg), 0., 1.))).rgb; }
// integra luz dispersada entre a y b
void march(vec3 p, vec3 d, float a, float b, int n, vec3 s, inout vec3 L, inout vec3 tr){ float c = dot(d, s), pr = phR(c), pm = phM(c, .8); float dt = (b - a) / float(n); for (int i = 0; i < n; i++){ vec3 q = p + d * (a + dt * (float(i) + .4)); float r = length(q); vec3 sR, e; float sM; medium(r - Rg, sR, sM, e); vec3 st = exp(-e * dt); vec3 t = T(q, s); vec3 S = t * (sR * pr + sM * pm) + MS(r - Rg, dot(q, s) / r) * (sR + sM); L += tr * (S - S * st) / max(e, 1e-7); tr *= st; } }
float rm(float v, float a, float b, float c, float d){ return c + clamp((v - a) / (b - a), 0., 1.) * (d - c); }
float hn(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float base0, top0;
float weather(vec2 p){ vec3 q = vec3(p * .021 + uSeed, .37 + uSeed); float a = texture(uShape, q).r * .62 + texture(uShape, q * 2.7 + .3).r * .38; return a; }
float dens(vec3 q, float h, bool hi){ float f = (h - base0) / (top0 - base0); if (f <= 0. || f >= 1.) return 0.; vec2 p = q.xz; float w = weather(p);
  // cúmulos aislados y, con mucha nubosidad, capa pareja
  float cov = uCov; vec3 dq = normalize(q - vec3(0., Rg, 0.)); float near = smoothstep(.93, .995, dot(dq, uSun)) * (1. - uOver); cov *= 1. - near * .85;
  float c = clamp((w - (1. - cov) * .78 - .12) / .24, 0., 1.); if (c <= 0.) return 0.; float tw = clamp(c * 1.2, 0., 1.); float hg = smoothstep(0., .1, f) * smoothstep(mix(.35, 1., tw), mix(.12, .55, tw), f); hg = mix(hg, smoothstep(0., .15, f) * smoothstep(1., .6, f), uOver);
  vec4 n = texture(uShape, q * vec3(.145, .19, .145) + uSeed); float fb = n.g * .625 + n.b * .25 + n.a * .125; float b = rm(n.r, fb - 1., 1., 0., 1.); b = rm(b * hg, 1. - c, 1., 0., 1.) * c; b = mix(b, c * hg * (.55 + .45 * n.r), uOver * .85);
  if (b > 0. && hi){ vec3 e = texture(uDetail, q * .92 + uSeed).rgb; float k = e.r * .625 + e.g * .25 + e.b * .125; k = mix(1. - k, k, clamp(f * 6., 0., 1.)); b = rm(b, k * .42 * (1. - uOver * .6), 1., 0., 1.); } return b; }
float hg(float c, float g){ return (1. - g*g) / (4. * PI * pow(1. + g*g - 2.*g*c, 1.5)); }
void main(){
  vec3 d0 = normalize(vD), d = d0; d.y = max(d.y, .0008); d = normalize(d); vec3 p = vec3(0., Rg + .35, 0.); float tt = raySphere(p, d, Rt); bool night = uSun.y < -.12; vec3 s = uSun; float E = uE;
  vec3 L = vec3(0.), tr = vec3(1.); float alpha = 1.; float jit = fract(hn(gl_FragCoord.xy + floor(d0 * 7.) * 17.) + uPass * .61803);
  base0 = mix(1.35, .9, uOver); top0 = base0 + mix(1.5, 1.7, uOver); vec3 moonE = vec3(.55, .7, 1.) * .0006 * uE;
  if (uClouds > .5 && d.y > .012) {
    float ta = raySphere(p, d, Rg + base0), tb = raySphere(p, d, Rg + top0); int n = uSteps; float seg = min((tb - ta), 9.) / float(n); float t = ta + seg * jit; float Tc = 1.; vec3 Lc = vec3(0.); float tw = 0., td = 0.; float c = dot(d, s); float sig = mix(26., 20., uOver);
    vec3 sl = night ? uMoon : s; vec3 sunC = night ? moonE : E * T(vec3(0., Rg + top0, 0.), s); float cl = dot(d, sl); vec3 amb = E * MS(1.5, s.y) * 2.4 + vec3(.0006) ; vec3 gl = uGlow * 1.6;
    for (int i = 0; i < n; i++){ vec3 q = p + d * t; float r = length(q), h = r - Rg; vec3 q2 = vec3(q.x, h, q.z); float de = dens(q2 + vec3(0., 0., 0.), h, true);
      if (de > .002){ float od = 0., st = .09; vec3 lp = q2; float ph = 1.; for (int k = 0; k < 5; k++){ lp += sl * st; od += dens(lp, lp.y, k < 2) * st; st *= 1.75; }
        float f = clamp((h - base0) / (top0 - base0), 0., 1.); vec3 S = vec3(0.); float a = 1., b = 1., g = 1.; for (int k = 0; k < 3; k++){ float phs = mix(hg(cl, .78 * g), hg(cl, -.22 * g), .42); S += sunC * a * exp(-od * sig * b) * phs; a *= .55; b *= .32; g *= .5; } S *= mix(1., 1. - exp(-de * sig * .55), .45) * 1.35;
        S += (amb * (.28 + .72 * f) + gl * (1. - f)) * mix(.85, .42, clamp(de * 1.5, 0., 1.)) / (1. + uOver * (1.2 + uRain * .6) * (1. - f)); float e = exp(-de * sig * seg); Lc += Tc * S * (1. - e); tw += Tc * (1. - e) * t; td += Tc * (1. - e); Tc *= e; if (Tc < .01) break; }
      t += seg; }
    float tc = td > 0. ? tw / td : ta; march(p, d, 0., tc, 10, s, L, tr); L *= E; vec3 L0 = L; vec3 trc = tr; vec3 L1 = vec3(0.); march(p, d, tc, tt, 14, s, L1, tr); L = L0 + trc * Lc + Tc * L1 * E; alpha = Tc; float fade = smoothstep(.012, .05, d.y); vec3 clear = L0 + L1 * E; vec3 far = mix(clear, L0 + trc * (sunC * .035 + amb * .5), uOver * .8); L = mix(far, L, fade); alpha = mix(mix(1., .0, uOver), alpha, fade);
  } else { march(p, d, 0., tt, 26, s, L, tr); L *= E; vec3 amb = E * MS(1.5, s.y) * 2.4; L = mix(L, amb * .55 + E * T(vec3(0., Rg + 1., 0.), s) * .012, uOver * .85); alpha = 1. - uOver; }
  float gy = max(d0.y, 0.); L += uGlow * (exp(-gy * 5.) * .55 + exp(-gy * 18.) * .9) * (1. + uCov * .8); L += vec3(.00012, .00018, .0003) * uE * .12;
  if (d0.y < 0.) { vec3 irr = E * T(vec3(0., Rg + .2, 0.), s) * max(0., s.y) * (1. - uOver * .97) + E * PI * MS(.3, s.y) * (1.6 - uOver * .9) + uGlow * PI; vec3 g = uGround * irr / PI; L = mix(L, g, smoothstep(0., -.16, d0.y)); alpha = 0.; }
  o = vec4(min(L, vec3(60.)), alpha); if (any(isnan(o)) || any(isinf(o))) o = vec4(0., 0., 0., 1.); }`;
const SKYV = 'out vec3 vD; uniform mat3 uFace; void main(){ vD = uFace * vec3(position.xy, 1.); gl_Position = vec4(position.xy, 0., 1.); }';

const DOMEF = /* glsl */ `varying vec3 p; uniform samplerCube uA, uB; uniform float uMix, uStars, uFlash; uniform vec3 uSun, uSunC, uMoon;
float h31(vec3 a){ a = fract(a * .1031); a += dot(a, a.zyx + 31.32); return fract((a.x + a.y) * a.z); }
void main(){ vec3 d = normalize(p); vec4 c = textureCube(uA, d); if (uMix > 0.) c = mix(c, textureCube(uB, d), uMix); float cs = dot(d, uSun);
  float disc = smoothstep(.999955, .999972, cs); vec3 sc = uSunC * (disc * 900. + exp(-(1. - cs) * 5200.) * 14. + exp(-(1. - cs) * 520.) * .5); c.rgb += sc * c.a * c.a * step(-.02, d.y);
  if (uStars > 0. && d.y > 0.){ vec3 q = d * 210.; vec3 i = floor(q); float r = h31(i); vec3 f = fract(q) - .5; float st = step(.9965, r) * smoothstep(.22, .0, length(f)) * (.3 + 2.4 * fract(r * 911.)); c.rgb += vec3(.75, .85, 1.) * st * uStars * c.a * smoothstep(0., .3, d.y) * .02; float m = dot(d, uMoon); c.rgb += vec3(.95, .95, .9) * (smoothstep(.99995, .99997, m) * .9 + exp(-(1. - m) * 900.) * .012) * uStars * c.a; }
  c.rgb += uFlash * vec3(.8, .85, 1.) * (.15 + .85 * exp(-d.y * 3.)); gl_FragColor = vec4(c.rgb, 1.); }`;

const q1 = (m: ShaderMaterial): Mesh => { const h = new Mesh(new PlaneGeometry(2, 2), m); h.frustumCulled = false; return h; };
export class SkySystem {
  readonly dome: Mesh; private domeMat: ShaderMaterial; private trans: WebGLRenderTarget; private multi: WebGLRenderTarget; private shape: WebGL3DRenderTarget; private detail: WebGL3DRenderTarget; private cubes: [WebGLCubeRenderTarget, WebGLCubeRenderTarget]; private front = 0;
  private sky: ShaderMaterial; private skyScene = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private pm: PMREMGenerator; private envRT: WebGLRenderTarget | null = null; private job: { face: number; pass: number; passes: number } | null = null; private fade = 1; private lutHaze = -1; private key = '';
  readonly sunColor = new Color(); /** 0-1: cuánto sol directo dejan pasar las nubes */ sunVis = 1; readonly sun = new Vector3(0, 1, 0); private faces: number[][];
  /** se llama cuando hay un entorno nuevo para reflejos y luz ambiente */
  onEnv: ((t: Texture) => void) | null = null;
  constructor(private r: WebGLRenderer, private size = 768, private passes = 8, steps = 40) {
    const lut = (w: number, h: number): WebGLRenderTarget => new WebGLRenderTarget(w, h, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false });
    this.trans = lut(256, 64); this.multi = lut(32, 32); this.pm = new PMREMGenerator(r);
    const n3 = (n: number, mode: number): WebGL3DRenderTarget => { const t = new WebGL3DRenderTarget(n, n, n, { type: UnsignedByteType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }); t.texture.wrapS = t.texture.wrapT = t.texture.wrapR = RepeatWrapping; const m = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: FSQ, fragmentShader: NOISE, uniforms: { uZ: { value: 0 }, uMode: { value: mode } }, depthTest: false, depthWrite: false, blending: NoBlending }), q = q1(m), s = new Scene(); s.add(q); const old = r.getRenderTarget(); for (let i = 0; i < n; i++) { m.uniforms.uZ!.value = (i + 0.5) / n; r.setRenderTarget(t, i); r.render(s, this.cam); } r.setRenderTarget(old); m.dispose(); q.geometry.dispose(); return t; };
    this.shape = n3(size >= 512 ? 96 : 64, 0); this.detail = n3(32, 1);
    this.cubes = [0, 1].map(() => new WebGLCubeRenderTarget(size, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })) as [WebGLCubeRenderTarget, WebGLCubeRenderTarget];
    // base de cada cara (GL: s, t, eje mayor) para que textureCube devuelva la dirección correcta
    this.faces = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
    this.sky = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: SKYV, fragmentShader: SKY, depthTest: false, depthWrite: false, uniforms: { uTrans: { value: this.trans.texture }, uMulti: { value: this.multi.texture }, uShape: { value: this.shape.texture }, uDetail: { value: this.detail.texture }, uSun: { value: new Vector3() }, uMoon: { value: new Vector3(0.35, 0.72, -0.5).normalize() }, uGlow: { value: new Color(0) }, uGround: { value: new Color(0.08, 0.1, 0.05) }, uE: { value: SUN_E }, uCov: { value: 0.4 }, uOver: { value: 0 }, uRain: { value: 0 }, uPass: { value: 0 }, uAlpha: { value: 1 }, uSeed: { value: 0 }, uClouds: { value: 1 }, uSteps: { value: steps }, uHaze: { value: 1 }, uFace: { value: null } },
      blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
    this.skyScene.add(q1(this.sky));
    this.domeMat = new ShaderMaterial({ side: BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { uA: { value: this.cubes[0].texture }, uB: { value: this.cubes[1].texture }, uMix: { value: 0 }, uSun: { value: this.sun }, uSunC: { value: new Color() }, uMoon: this.sky.uniforms.uMoon!, uStars: { value: 0 }, uFlash: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p = position; vec4 q = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = q.xyww; }', fragmentShader: DOMEF });
    this.dome = new Mesh(new SphereGeometry(100, 48, 24), this.domeMat); this.dome.frustumCulled = false; this.dome.renderOrder = 900; this.dome.name = 'cielo';
  }
  get env(): Texture | null { return this.envRT?.texture ?? null; }
  set flash(v: number) { this.domeMat.uniforms.uFlash!.value = v; }
  private quad(m: ShaderMaterial, t: WebGLRenderTarget): void { const s = new Scene(), q = q1(m); s.add(q); const o = this.r.getRenderTarget(); this.r.setRenderTarget(t); this.r.render(s, this.cam); this.r.setRenderTarget(o); q.geometry.dispose(); m.dispose(); }
  private luts(haze: number): void { if (Math.abs(haze - this.lutHaze) < 0.05) return; this.lutHaze = haze; const base = { glslVersion: GLSL3, vertexShader: FSQ, depthTest: false, depthWrite: false, blending: NoBlending } as const; this.quad(new ShaderMaterial({ ...base, fragmentShader: TRANS, uniforms: { uHaze: { value: haze } } }), this.trans); this.quad(new ShaderMaterial({ ...base, fragmentShader: MULTI, uniforms: { uHaze: { value: haze }, uTrans: { value: this.trans.texture } } }), this.multi); }

  /** true si el estado cambió lo suficiente como para hornear de nuevo */
  set(st: SkyState): boolean {
    const k = [st.sun.x, st.sun.y, st.sun.z].map((v) => Math.round(v * 70)).join() + '|' + Math.round(st.cloud * 14) + '|' + Math.round(Math.min(6, st.rain) * 2) + '|' + st.haze.toFixed(1) + '|' + st.glow.getHexString(); const over = smooth01((st.cloud - 0.72) / 0.22), rain = Math.min(1, st.rain / 5); this.sunVis = (1 - over * 0.985) * (1 - 0.25 * smooth01((st.cloud - 0.35) / 0.4));
    sunTransmittance(st.sun.y, st.haze, this.sunColor); if (k === this.key) return false; this.key = k; const u = this.sky.uniforms; (u.uSun!.value as Vector3).copy(st.sun); u.uCov!.value = Math.min(1, 0.12 + st.cloud * 0.95); u.uOver!.value = over; u.uRain!.value = rain; u.uSeed!.value = st.seed; u.uHaze!.value = st.haze; (u.uGlow!.value as Color).copy(st.glow); (u.uGround!.value as Color).copy(st.ground); u.uClouds!.value = st.cloud > 0.015 ? 1 : 0; this.luts(st.haze); this.sun.copy(st.sun);
    (this.domeMat.uniforms.uSunC!.value as Color).copy(this.sunColor).multiplyScalar(this.sunVis); this.domeMat.uniforms.uStars!.value = smooth01((-st.sun.y - 0.06) / 0.12); this.job = { face: 0, pass: 0, passes: this.passes }; return true;
  }
  private face(f: number, pass: number, rt: WebGLCubeRenderTarget): void {
    const u = this.sky.uniforms, a = this.faces[f]!; u.uFace!.value = { elements: a, isMatrix3: true, toArray: (x: number[], o = 0) => { a.forEach((v, i) => { x[o + i] = v; }); return x; } }; u.uPass!.value = pass; const o = this.r.getRenderTarget(), ac = this.r.autoClear; this.r.autoClear = false; this.sky.blending = pass === 0 ? NoBlending : CustomBlending; this.sky.opacity = 1;
    // promedio progresivo: resultado = previo·(1−1/k) + nuevo/k, con constante de mezcla
    const gl = this.r.getContext() as WebGL2RenderingContext; this.r.setRenderTarget(rt, f); if (pass > 0) { this.sky.blendSrc = 211 as never; this.sky.blendDst = 212 as never; this.sky.blendSrcAlpha = 211; this.sky.blendDstAlpha = 212; this.sky.blendColor.setScalar(1 / (pass + 1)); this.sky.blendAlpha = 1 / (pass + 1); } this.r.render(this.skyScene, this.cam); void gl; this.r.setRenderTarget(o); this.r.autoClear = ac;
  }
  /** hornea todo ya (al cargar). passes bajo = más grano, se completa después con update() */
  bakeNow(passes = 3): void { if (!this.job) return; const j = this.job, back = this.cubes[1 - this.front]!; for (let p = 0; p < passes; p++) for (let f = 0; f < 6; f++) this.face(f, p, back); this.swap(0); if (passes < j.passes) this.job = { face: 0, pass: passes, passes: j.passes }; else this.job = null; this.inPlace = true; }
  private inPlace = false;
  private swap(fade: number): void { this.front = 1 - this.front; const u = this.domeMat.uniforms; u.uA!.value = this.cubes[1 - this.front]!.texture; u.uB!.value = this.cubes[this.front]!.texture; this.fade = fade > 0 ? 0 : 1; u.uMix!.value = fade > 0 ? 0 : 1; this.env_(); }
  private env_(): void { const old = this.envRT; this.envRT = this.pm.fromCubemap(this.cubes[this.front]!.texture as never) as unknown as WebGLRenderTarget; this.onEnv?.(this.envRT.texture); old?.dispose(); }
  /** una cara por cuadro; dt en segundos reales */
  update(dt: number, cam: Vector3): void {
    this.dome.position.copy(cam); const u = this.domeMat.uniforms; if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / 2.5); u.uMix!.value = this.fade * this.fade * (3 - 2 * this.fade); }
    const j = this.job; if (!j || this.fade < 1) return; const tgt = this.inPlace ? this.cubes[this.front]! : this.cubes[1 - this.front]!; this.face(j.face, j.pass, tgt); if (++j.face === 6) { j.face = 0; j.pass++; } if (j.pass >= j.passes) { this.job = null; if (this.inPlace) { this.inPlace = false; this.env_(); } else this.swap(1); }
  }
  /** cambios nuevos durante un horneado en el lugar arrancan de cero en el cubo de atrás */
  retarget(): void { this.inPlace = false; }
  dispose(): void { [this.trans, this.multi, this.shape, this.detail, ...this.cubes].forEach((t) => t.dispose()); this.envRT?.dispose(); this.pm.dispose(); this.sky.dispose(); this.domeMat.dispose(); this.dome.geometry.dispose(); this.dome.removeFromParent(); }
}
export const smooth01 = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
export { Vector2, CubeCamera, LinearMipmapLinearFilter };
