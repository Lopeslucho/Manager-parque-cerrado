/**
 * Pintor de libreas en GPU. Dibuja la malla del auto desplegada en UV0 sobre una capa de textura y colorea cada texel
 * según su posición real en 3D: las franjas cruzan las costuras sin cortes y las leyendas se proyectan sobre la chapa.
 * Los equipos con decoración 'real' usan su máscara de public/models/liveries (RGB = secundario, acento, fibra) en lugar del patrón.
 */
import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, Scene, ShaderMaterial, SRGBColorSpace,
  Texture, Vector2, Vector3, Vector4, Matrix4, WebGLArrayRenderTarget, type WebGLRenderer,
} from 'three';
import type { CarVisual } from './types';
import { LIVERIES } from '../liveries';
import { DECORACION } from './decoracion';

const MAX_DECALS = 40;
interface DecalDef { text: string; c: [number, number, number]; n: [number, number, number]; up: [number, number, number]; w: number; h: number; depth: number; style: 'num' | 'word' | 'code' | 'small'; color?: string }

const FONT = '"Archivo Variable", Archivo, "Helvetica Neue", Arial, sans-serif';
let fontReady: Promise<unknown> | null = null;
/** la tipografía tiene que estar lista antes de pintar el lienzo */
export function ensureFonts(): Promise<unknown> {
  return (fontReady ??= Promise.race([
    Promise.all(['800 80px "Archivo Variable"', '600 80px "Archivo Variable"'].map((f) => document.fonts.load(f, 'ABC 123').catch(() => null))),
    new Promise((r) => setTimeout(r, 2500)),
  ]));
}

/** Leyendas en los mismos lugares que `leyendas()` de tools/blender/librea.py, más el número y el código del piloto. */
function decalsFor(v: CarVisual): DecalDef[] {
  const num = String(v.number), out: DecalDef[] = [], real = v.livery === 'real' ? DECORACION[v.teamId] : undefined;
  const sp = (real?.patro ?? v.sponsors ?? []).map((x) => x.toUpperCase()), nombre = v.teamName.toUpperCase(), main = sp[0] ?? nombre;
  const side = (sx: 1 | -1): void => {
    const n: [number, number, number] = [sx, 0, 0], up: [number, number, number] = [0, 1, 0];
    const add = (text: string | undefined, c: [number, number, number], w: number, h: number, depth: number, style: DecalDef['style']): void => { if (text) out.push({ text, c: [sx * c[0], c[1], c[2]], n, up, w, h, depth, style }); };
    add(num, [0.05, 0.82, -1.02], 0.26, 0.15, 0.4, 'num'); add(main, [0.55, 0.47, -0.32], 0.98, 0.125, 0.5, 'word'); if (sp.length) add(nombre, [0.2, 0.665, -0.66], 0.6, 0.085, 0.45, 'word');
    add(sp[1], [0.3, 0.5, 0.98], 0.4, 0.055, 0.3, 'word'); add(v.code, [0.2, 0.44, 1.5], 0.16, 0.05, 0.3, 'code'); add(sp[2], [0.3, 0.305, -0.62], 0.44, 0.042, 0.5, 'small'); add(sp[3], [0.95, 0.19, 2.33], 0.27, 0.05, 0.22, 'small'); add(main, [0.6, 0.66, -2.265], 0.26, 0.055, 0.2, 'small');
  };
  side(1); side(-1);
  out.push({ text: num, c: [0, 0.4, 2.42], n: [0, 1, 0], up: [0, 0, -1], w: 0.2, h: 0.18, depth: 0.45, style: 'num' });
  out.push({ text: main, c: [0, 0.87, -2.35], n: [0, 0.35, -1], up: [0, 1, 0], w: 0.84, h: 0.11, depth: 0.35, style: 'word' }, { text: main, c: [0, 0.87, -2.2], n: [0, 0.45, 1], up: [0, 1, 0], w: 0.84, h: 0.11, depth: 0.35, style: 'word' });
  return out;
}

const VERT = /* glsl */ `
in vec4 aSkin; uniform vec2 uOff; out vec3 vP; out vec3 vN; out vec2 vUv2; flat out float vK; flat out float vNo;
void main(){ vP = position; vN = normal; vUv2 = uv; vK = aSkin.w; vNo = aSkin.x; gl_Position = aSkin.w > .5 ? vec4(2., 2., 2., 1.) : vec4(uv * 2. - 1. + uOff, 0., 1.); }`;
const FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec3 vP; in vec3 vN; in vec2 vUv2; flat in float vK; flat in float vNo; out vec4 o;
uniform vec3 A, B, C, TX; uniform int uPat; uniform float uMaskOn; uniform sampler2D uMask; uniform sampler2D uAtlas; uniform int uNd;
uniform mat4 uDM[${MAX_DECALS}]; uniform vec3 uDN[${MAX_DECALS}]; uniform vec4 uDR[${MAX_DECALS}]; uniform vec4 uDC[${MAX_DECALS}]; uniform vec3 uDP[${MAX_DECALS}];
float aa(float d){ float w = max(fwidth(d), 1e-5); return smoothstep(-w, w, d); }
float band(float d, float h){ return aa(h - abs(d)); }
// devuelve pesos: x secundario, y acento, z fibra vista
vec3 pat(vec3 p, vec3 n, int no){
  float x = abs(p.x), y = p.y, z = p.z; vec3 r = vec3(0.); bool wingF = no == 1 || no == 2, wingR = no == 3 || no == 4;
  if (uPat == 0) { float d = -.35 - z - 1.15 * abs(y - .47); r.x = aa(d); r.y = band(d + .035, .03); if (wingF) { r.x = aa(x - .62); r.y = band(x - .6, .02); } if (wingR) r.x = 1.; }
  else if (uPat == 1) { float t = aa(.085 - x) * step(.25, n.y); r.x = t; r.y = band(x - .112, .012) * step(.2, n.y); float l = band(y - .5, .045) * step(.3, abs(n.x)) * step(z, .9); r.x = max(r.x, l); r.y = max(r.y, band(y - .565, .009) * step(.3, abs(n.x)) * step(z, .9)); if (wingF || wingR) { r = vec3(0.); r.x = aa(x - .5); r.y = band(x - .48, .012); } }
  else if (uPat == 2) { float d = -.45 - z + 1.9 * (y - .45); r.x = aa(d); r.y = band(d + .06, .022) + band(d + .13, .01); if (wingF) { r.x = aa(p.x * .6 + (z - 2.4)); } if (wingR) r.x = 1.; }
  else if (uPat == 3) { float d = .425 + .05 * z - y; r.x = aa(d); r.y = band(d, .011); if (wingF) { r.x = 0.; r.y = 0.; } if (wingR) { r.x = aa(.62 - y); r.y = band(y - .62, .01); } }
  else if (uPat == 4) { float d = .5 + .11 * sin(z * 1.75 + .9) - .07 * z - y; r.x = aa(d); r.y = band(d - .04, .022); if (wingF) { r.x = aa(x - .55 - .1 * sin(z * 9.)); r.y = 0.; } if (wingR) r = vec3(aa(.7 + .08 * sin(p.x * 5.) - y), 0., 0.); }
  else if (uPat == 5) { r.x = max(aa(z - 2.02), aa(-1.25 - z)); r.y = band(z - 1.98, .025) + band(z + 1.21, .03); if (wingF) { r.x = 1.; r.y = aa(x - .8); } if (wingR) { r.x = 1.; r.y = aa(x - .55); } }
  else if (uPat == 6) { float d = y - .6 - .12 * smoothstep(-.4, .5, z) - .16 * smoothstep(.2, 2.6, z) * -1.; d = min(d, .13 + .25 * smoothstep(.6, -1.2, z) - x); r.x = aa(d); r.y = band(d, .009); if (wingF) { r.x = 0.; r.y = aa(x - .8); } if (wingR) r.x = 1.; }
  else { float d = .3 - y; r.z = aa(d) * step(no == 0 ? 0. : 1., .5); r.y = band(d, .012); if (wingF) { r.y = aa(x - .84); r.x = aa(.32 - x); } if (wingR) { r.y = aa(x - .56); r.x = 0.; } }
  return clamp(r, 0., 1.);
}
void main(){
  int no = int(vNo + .5);
  vec3 w = uMaskOn > .5 ? clamp((texture(uMask, vUv2).rgb - .5) * uMaskOn + .5, 0., 1.) : pat(vP, normalize(vN), no);
  vec3 c = mix(mix(A, B, w.x), C, w.y); float a = 1. - w.z;
  vec3 n = normalize(vN);
  for (int i = 0; i < uNd; i++) {
    vec3 q = (uDM[i] * vec4(vP, 1.)).xyz; if (abs(q.x) > .5 || abs(q.y) > .5 || abs(q.z) > 1. || dot(n, uDN[i]) < .3) continue;
    vec4 r = uDR[i]; float m = texture(uAtlas, r.xy + (q.xy + .5) * r.zw).r; if (m < .004) continue;
    vec3 wc = uMaskOn > .5 ? w : pat(uDP[i], uDN[i], no); vec3 under = mix(mix(A, B, wc.x), C, wc.y); vec3 lw = vec3(.2126, .7152, .0722); float lu = dot(under, lw);
    vec3 k = uDC[i].a > .5 ? uDC[i].rgb : TX; float ct = (max(dot(k, lw), lu) + .05) / (min(dot(k, lw), lu) + .05); if (ct < 2.6 || (dot(k, lw) < .2 && lu < .27)) k = lu > .27 ? vec3(.010) : vec3(.9); // sobre rojo o azul, blanco
    c = mix(c, k, m); a = max(a, m);
  }
  o = vec4(c, a);
}`;

export class LiveryPainter {
  private scene = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat: ShaderMaterial;
  private mesh: Mesh;
  private canvas = document.createElement('canvas');
  private atlas: CanvasTexture;
  private masks = new Map<string, Texture | null>();
  constructor(private renderer: WebGLRenderer, paint: BufferGeometry) {
    this.canvas.width = 2048; this.canvas.height = 2048;
    this.atlas = new CanvasTexture(this.canvas); this.atlas.colorSpace = NoColorSpace; this.atlas.minFilter = LinearMipmapLinearFilter; this.atlas.anisotropy = 8;
    const arr = <T,>(f: () => T): T[] => Array.from({ length: MAX_DECALS }, f);
    this.mat = new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
      uniforms: {
        uOff: { value: new Vector2() }, A: { value: new Color() }, B: { value: new Color() }, C: { value: new Color() }, TX: { value: new Color() }, uPat: { value: 0 }, uMaskOn: { value: 0 }, uMask: { value: null },
        uAtlas: { value: this.atlas }, uNd: { value: 0 }, uDM: { value: arr(() => new Matrix4()) }, uDN: { value: arr(() => new Vector3()) }, uDR: { value: arr(() => new Vector4()) }, uDC: { value: arr(() => new Vector4()) }, uDP: { value: arr(() => new Vector3()) },
      },
    });
    this.mesh = new Mesh(paint, this.mat); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }
  /** diseño de un equipo real (`public/models/liveries`); null = no está, sale con el patrón propio */
  setMask(id: string, t: Texture | null): void { this.masks.get(id)?.dispose(); this.masks.set(id, t); }
  hasMask(id: string): boolean { return this.masks.has(id); }

  private drawAtlas(list: DecalDef[]): void {
    const g = this.canvas.getContext('2d')!; const W = this.canvas.width;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    const seen = new Map<string, Vector4>(); let x = 0, y = 0, row = 0;
    const u = this.mat.uniforms;
    list.forEach((d, i) => {
      const key = `${d.text}|${d.style}|${(d.w / d.h).toFixed(2)}`; let r = seen.get(key);
      if (!r) {
        const h = d.style === 'num' ? 400 : 150, w = Math.min(W - 8, Math.round(h * d.w / d.h));
        const hh = Math.round(w * d.h / d.w);
        if (x + w > W) { x = 0; y += row + 6; row = 0; }
        g.save(); g.translate(x + w / 2, y + hh / 2);
        g.font = `${d.style === 'num' ? 'italic 800' : d.style === 'word' ? 800 : 700} ${Math.round(hh * (d.style === 'num' ? 1.02 : 0.86))}px ${FONT}`;
        try { (g as unknown as { fontStretch: string }).fontStretch = d.style === 'word' ? 'expanded' : 'normal'; } catch { /* navegadores sin fontStretch */ }
        const m = g.measureText(d.text).width; const k = Math.min(1, (w * 0.97) / m); g.scale(k, d.style === 'num' ? Math.max(k, 0.8) : k); g.fillText(d.text, 0, hh * 0.04); g.restore();
        r = new Vector4(x / W, 1 - (y + hh) / W, w / W, hh / W); seen.set(key, r); x += w + 6; row = Math.max(row, hh);
      }
      (u.uDR!.value as Vector4[])[i]!.copy(r);
      const n = new Vector3(...d.n).normalize(), up = new Vector3(...d.up); up.addScaledVector(n, -up.dot(n)).normalize(); const ri = new Vector3().crossVectors(up, n);
      const c = new Vector3(...d.c);
      (u.uDM!.value as Matrix4[])[i]!.set(ri.x / d.w, ri.y / d.w, ri.z / d.w, -c.dot(ri) / d.w, up.x / d.h, up.y / d.h, up.z / d.h, -c.dot(up) / d.h, n.x / d.depth, n.y / d.depth, n.z / d.depth, -c.dot(n) / d.depth, 0, 0, 0, 1);
      (u.uDN!.value as Vector3[])[i]!.copy(n); (u.uDP!.value as Vector3[])[i]!.copy(c);
      const col = d.color ? new Color(d.color) : null; (u.uDC!.value as Vector4[])[i]!.set(col?.r ?? 0, col?.g ?? 0, col?.b ?? 0, col ? 1 : 0);
    });
    u.uNd!.value = list.length; this.atlas.needsUpdate = true;
  }

  /** pinta una capa. `mips` = false mientras se encadenan varias; true en la última */
  paint(rt: WebGLArrayRenderTarget, layer: number, v: CarVisual, mips = true): void {
    const list = decalsFor(v).slice(0, MAX_DECALS); this.drawAtlas(list);
    const u = this.mat.uniforms; (u.A!.value as Color).set(v.colors.primary); (u.B!.value as Color).set(v.colors.secondary); (u.C!.value as Color).set(v.colors.accent); (u.TX!.value as Color).set(v.colors.text);
    const i = LIVERIES.findIndex((l) => l.id === v.livery); u.uPat!.value = Math.max(0, i) % 8;
    const mk = v.livery === 'real' ? this.masks.get(v.teamId) ?? null : null; u.uMask!.value = mk; u.uMaskOn!.value = mk ? Math.max(1, Math.min(3, rt.width / (mk.image as { width: number }).width)) : 0; // pintar más grande que la máscara: se afila el borde
    const r = this.renderer, prev = r.getRenderTarget(), pf = r.getActiveCubeFace(), pm = r.getActiveMipmapLevel(), ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const tex = rt.texture; tex.generateMipmaps = false;
    r.setRenderTarget(rt, layer); r.autoClear = false; const cc = r.getClearColor(new Color()), ca = r.getClearAlpha(); r.setClearColor(new Color(v.colors.primary), 1); r.clear(true, false, false);
    // márgenes: primero desplazado, al final en su lugar
    const px = 2 / rt.width; const off: [number, number][] = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]];
    off.forEach(([a, b], k) => { (u.uOff!.value as Vector2).set(a * px, b * px); if (k === off.length - 1) tex.generateMipmaps = mips; r.render(this.scene, this.cam); });
    r.setClearColor(cc, ca); r.setRenderTarget(prev, pf, pm); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  }
  dispose(): void { this.mat.dispose(); this.atlas.dispose(); this.masks.forEach((t) => t?.dispose()); }
}

export function makeLiveryTarget(size: number, layers: number, aniso = 8): WebGLArrayRenderTarget {
  const rt = new WebGLArrayRenderTarget(size, size, layers, { depthBuffer: false, stencilBuffer: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, colorSpace: SRGBColorSpace, anisotropy: aniso });
  return rt;
}
