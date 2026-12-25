/** Material único para todo lo construido (muros, edificios, techos, carteles) y el atlas de publicidad ficticia. */
import { DoubleSide, MeshStandardMaterial, Texture } from 'three';
import sponsors from '@core/data/json/sponsors.json';
import { MeshBuf } from './meshbuf';
import { GROUND_PARS, patchMaterial, type Shared } from './materials';
import { canvasTexture, rng } from './textures';

/** tipo de superficie: aM = [rugosidad, metal, emisión, tipo] */
export const K = { plain: 0, concrete: 1, glass: 2, ribbed: 3, ad: 4, facade: 5, tyres: 6, tecpro: 7, seats: 8, rail: 9, scaffold: 10, lit: 11 } as const;
export const archBuf = (): MeshBuf => new MeshBuf({ aC: 3, aM: 4 });
export type Mat = number[][];
const lin = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** color css + material → atributos */
export const mat = (css: string, rough = 0.8, metal = 0, emis = 0, kind: number = K.plain): Mat => { const n = parseInt(css.slice(1), 16); return [[lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)], [rough, metal, emis, kind]]; };

export function archMaterial(S: Shared, ads: Texture, emissive: { value: number }): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, side: DoubleSide });
  return patchMaterial(m, {
    key: 'obra', uniforms: { ...S, tAds: { value: ads }, uEmis: emissive }, vPars: 'varying vec3 vWp; attribute vec3 aC; attribute vec4 aM; varying vec3 vC; varying vec4 vM; varying vec2 vU; varying float vUp;', vMain: 'vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vC = aC; vM = aM; vU = uv; vUp = (modelMatrix * vec4(objectNormal, 0.)).y;',
    fPars: `${GROUND_PARS} varying vec3 vC; varying vec4 vM; varying vec2 vU; varying float vUp; uniform sampler2D tAds; uniform float uEmis; float gR, gMe; vec3 gE; vec3 gN; float BX(float a, float b, float v, float f){ return smoothstep(a - f, a + f, v) * smoothstep(b + f, b - f, v); }`,
    color: /* glsl */ `{ int k = int(vM.w + .5); vec3 c = vC; float ro = vM.x, me = vM.y; vec3 em = k == 0 || k == 9 ? vC * vM.z : vec3(0.); gN = vec3(0.); vec2 u = vU; vec2 fw = fwidth(u); float dirt = nz(vec2(u.x * .05 + vWp.x * .01, u.y * .21)).r;
      if (k == 0 || k == 11) { c *= .9 + .14 * dirt; }
      else if (k == 1) { vec3 t = vec3(0.), n = vec3(0.); vec2 q = u / 2.4; layerS(3., q, .3, dFdx(q), dFdy(q), t, n, 1.); float st = nz(vec2(u.x * .31, u.y * .03)).g; c *= mix(vec3(1.), t, .6) * (.74 + .3 * dirt) * (1. - .22 * smoothstep(.55, .9, st)); float j = lineAA(mod(u.x, 4.) - 2., .012, fw.x); c *= 1. - .5 * j; }
      else if (k == 2) { vec2 g = vec2(fract(u.x / 1.5), fract(u.y / 3.4)); vec2 f2 = fw / vec2(1.5, 3.4); float fr = max(1. - smoothstep(0., .03 + f2.x, min(g.x, 1. - g.x)), 1. - smoothstep(0., .025 + f2.y, min(g.y, 1. - g.y))); float slab = step(g.y, .13); vec2 id = floor(vec2(u.x / 1.5, u.y / 3.4)); float r = hs2(id * 1.7 + 3.); vec3 gl = vec3(.018, .024, .03) + vec3(.05, .05, .045) * r * r; c = mix(gl, vC, max(fr * .8, slab)); ro = mix(.06, .6, max(fr, slab)); me = 0.; float on = step(r, .72); float r3 = hs2(id + 9.), far = smoothstep(.3, .9, max(f2.x, f2.y)); on = mix(step(r, .42) * (.15 + .85 * r3 * r3) * (1. - max(fr, slab)), .11, far); em = mix(vec3(1., .72, .42), vec3(.8, .92, 1.), step(.7, hs2(id * 2.1))) * on * .16 * uNight;
        if (vM.z > 0.) { float h = vM.z; vec3 nc = clamp(abs(fract(h * 7.3 + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); nc = mix(vec3(1.), nc, .8); float fin = smoothstep(.16 + fw.x, .16 - fw.x, abs(mod(u.x, 9.) - 4.5)); float wv = .55 + .45 * sin(u.y * .11 - uTime * (.6 + h) + h * 30.); fin = mix(fin, .05, smoothstep(1.5, 5., fw.x)); em += nc * (fin * 1.3 * wv + .035) * uNight; } }
      else if (k == 3) { float z = u.x * 6.2832 / .32; float a = smoothstep(2.4, .6, fwidth(z)); gN += vec3(0.); c *= .84 + .2 * dirt + .12 * cos(z) * a; ro = mix(ro, .75, dirt * .4); }
      else if (k == 4) { vec4 t = texture2D(tAds, u); c = t.rgb; ro = .55; em = t.rgb * .05 * uNight; }
      else if (k == 5) { // fachada: aM.x = pisos enteros (3,1 m de v cada uno), aM.z = semilla; ventanas, postigos, balcones, locales y cornisa
        float nf = max(1., floor(vM.x + .5)), z0 = vM.z, W = 2.7 + 1.3 * fract(z0 * 13.7), sd = floor(z0 * 97.), sW = fract(z0 * 7.3), sB = fract(z0 * 31.7), sS = fract(z0 * 57.1), sG = fract(z0 * 91.3); vec2 w = vec2(W, 3.1), g = fract(u / w), id = floor(u / w), f = max(fw * .6, vec2(.004)); vec2 p = vec2((g.x - .5) * W, g.y * 3.1);
        float ok = step(0., u.y) * step(u.y, nf * 3.1 - .02); bool shop = id.y < .5 && nf > 2.5 && sG > .3, bal = sB > .5 && nf > 2.5 && id.y > .5; float hw = min(mix(.44, .84, sW), W * .25), y0 = bal ? .16 : .9, y1 = 2.42; if (shop) { hw = W * .5 - .2; y0 = .3; y1 = 2.5; }
        float win = BX(-hw, hw, p.x, f.x) * BX(y0, y1, p.y, f.y) * ok; float gls = win * BX(-hw + .06, hw - .06, p.x, f.x) * BX(y0 + .06, y1 - .06, p.y, f.y) * (1. - BX(-.03, .03, p.x, f.x) * step(p.y, 2.0)); float r = hs2(id + sd), r2 = hs2(id * 1.3 + sd);
        vec3 t = vec3(0.), n = vec3(0.); vec2 q = u / 3.; layerS(3., q, .5, dFdx(q), dFdy(q), t, n, 1.); float H = nf * 3.1, ty = H - u.y; vec3 wall = vC * mix(vec3(1.), t, .3) * (.84 + .24 * dirt) * (.74 + .26 * smoothstep(-.3, 2.6, u.y)); wall *= 1. - .3 * smoothstep(.75, .3, ty) * step(.3, ty); wall *= 1. + .1 * step(ty, .3); if (sW > .5) wall *= 1. - .22 * BX(0., .05, p.y, f.y) + .07 * BX(.05, .2, p.y, f.y);
        if (sG > .72) wall = mix(wall, vC * vec3(1.12, 1.1, 1.06), (BX(-hw - .14, hw + .14, p.x, f.x) * BX(y0 - .14, y1 + .16, p.y, f.y)) * ok * .8); if (!bal && !shop) wall *= 1. + .16 * BX(-hw - .09, hw + .09, p.x, f.x) * BX(y0 - .1, y0, p.y, f.y) * ok;
        float shu = sS > .5 && !shop ? BX(hw + .02, hw * 1.86, abs(p.x), f.x) * BX(y0, y1, p.y, f.y) * ok : 0.; vec3 shC = sS > .87 ? vec3(.05, .11, .08) : sS > .75 ? vec3(.27, .25, .21) : sS > .63 ? vec3(.15, .08, .045) : vec3(.40, .41, .40); shC *= 1. - .3 * smoothstep(.03, .01, f.y) * step(.5, fract(p.y / .1));
        vec3 gl = mix(vec3(.028, .036, .044), vec3(.09, .088, .08), r * r) + vec3(.05, .07, .09) * smoothstep(0., 40., u.y + 6.); float cur = step(.55, r2) * smoothstep(hw * .35, hw * .4, abs(p.x)) * step(p.y, 2.36); gl = mix(gl, vec3(.36, .345, .31), cur * .7); float dn = !shop && r2 < .2 ? smoothstep(y0 + (y1 - y0) * r * 1.2 - .02, y0 + (y1 - y0) * r * 1.2, p.y) : 0.; gl = mix(gl, mix(vec3(.5), vC, .5) * .85, dn); gl *= 1. - .55 * smoothstep(y1 - .34, y1 - .04, p.y); if (shop) gl *= .7;
        vec3 frC = sS > .4 ? vec3(.55, .55, .53) : vec3(.09, .085, .08); c = mix(wall, shC, shu); c = mix(c, frC, win); c = mix(c, gl, gls); if (shop && sG > .55) { float aw = BX(-hw - .1, hw + .1, p.x, f.x) * BX(2.32, 2.86, p.y, f.y) * step(.35, hs2(vec2(id.x, sd))) * ok; vec3 ac = r > .66 ? vec3(.30, .05, .04) : r > .33 ? vec3(.05, .13, .10) : vec3(.45, .42, .36); c = mix(c, ac * (.7 + .5 * step(.5, fract(p.x / .4)) * step(.5, r2)), aw); gls *= 1. - aw; }
        if (sB > .5 && nf > 2.5) { float bw = sB > .72 ? W * .5 + 1. : hw + .42; float up = step(id.y + 1.5, nf) * ok; c *= 1. - .5 * BX(-bw, bw, p.x, f.x) * smoothstep(2.3, 3.08, p.y) * up; if (bal) { float sl = BX(-bw, bw, p.x, f.x) * BX(-.2, .17, p.y, f.y) * ok, ra = BX(-bw, bw, p.x, f.x) * BX(.17, 1.06, p.y, f.y) * ok; float br = mix(.32, smoothstep(.2, .1, abs(fract(p.x / .13) - .5)), smoothstep(.04, .015, f.x)); br = max(br, BX(.98, 1.06, p.y, f.y)); vec3 rc = sB > .9 ? vC * 1.1 : sB > .8 ? vec3(.22, .27, .29) : vec3(.05); if (sB > .8) br = sB > .9 ? 1. : .55; c = mix(c, rc * (.75 + .25 * smoothstep(.17, .9, p.y)), ra * br); c = mix(c, vC * 1.12, sl); gls *= 1. - max(ra * br, sl); } }
        float lod = smoothstep(.45, 1.5, max(fw.x, fw.y)); c = mix(c, mix(vC * .8, vec3(.075, .08, .085), 2. * hw * (y1 - y0) / (W * 3.1)), lod * ok); gls = mix(gls, .25, lod); ro = mix(.9, .1, gls * (1. - max(cur, dn) * .5)); me = 0.; em = mix(vec3(1., .68, .36), vec3(.95, .9, .8), step(.7, r2)) * mix(step(hs2(id + sd + 5.), shop ? .7 : .27), shop ? .5 : .16, lod) * gls * (.15 + .85 * r * r) * .17 * uNight + c * vec3(1., .66, .36) * .035 * uNight * smoothstep(13., 0., u.y); }
      else if (k == 10) { // andamio de tribuna desmontable, con lona en algunos tramos
        vec2 g = vec2(mod(u.x, 2.4) - 1.2, mod(u.y, 2.) - 1.), f = max(fw * .6, vec2(.003)); float tb = max(smoothstep(.045 + f.x, .045 - f.x, abs(abs(g.x) - 1.2)), smoothstep(.04 + f.y, .04 - f.y, abs(abs(g.y) - 1.))); float dg = abs(g.y * 1.2 - g.x * (mod(floor(u.x / 2.4), 2.) * 2. - 1.)) * .64; tb = max(tb, smoothstep(.03 + f.x, .03 - f.x, dg) * step(.5, fract(floor(u.x / 2.4) * .5 + floor(u.y / 2.) * .5))); tb = mix(tb, .13, smoothstep(.1, .5, fw.x)); float pan = step(.3, hs(floor(u.x / 9.6) + 3.)); float fold = nz(vec2(u.x * .9, u.y * .06)).g; vec3 cl = mix(vec3(.16, .185, .21), vec3(.30, .31, .31), step(.6, hs(floor(u.x / 9.6) + 11.))) * (.72 + .5 * fold); vec3 bk = mix(vec3(.05, .054, .058) * (.6 + .8 * nz(u / 6.).r), cl, pan); c = mix(bk, mix(vC * (.7 + .4 * dirt), cl * .8, pan * .75), tb); ro = mix(.95, .45, tb); me = tb * .4; }
      else if (k == 6) { vec2 g = vec2(fract(u.x / .62) - .5, fract(u.y / .21) - .5); float sh = 1. - 1.4 * dot(g, g); c = vC * (.55 + .5 * sh); ro = .9; }
      else if (k == 7) { float b = fract(u.x / 1.5), id = floor(u.x / 1.5); c = mix(vC, vec3(.62, .64, .66), step(.5, fract(id * .25))); float e = min(b, 1. - b) * 1.5; c *= .55 + .45 * smoothstep(.0, .07, e); float h = abs(fract(u.y / .6) - .5); c *= .8 + .2 * smoothstep(.46, .4, h); ro = .7; }
      else if (k == 8) { float z = fract(u.x / .5); float s1 = smoothstep(.5, .36, abs(z - .5)); float sec = hs(floor(u.x / 24.) + vM.z * 31.); c = vC * (.45 + .6 * s1) * (.85 + .3 * sec); ro = .6; }
      else if (k == 9) { c *= .82 + .22 * dirt; ro = .42 + .25 * dirt; }
      float w = uWet * smoothstep(-.2, .6, vUp); c *= mix(1., .62, w * step(k == 2 ? 1. : 0., .5)); ro = mix(ro, .22, w * .8); if (k == 0 && vM.z > 0.) c *= .25; diffuseColor.rgb = c; gR = ro; gMe = me; gE = em * (k == 0 || k == 9 ? .45 / uExpo : 1.); if (k == 11) gE = vC * vM.z * mix(.34, .8, uNight) / uExpo; }`,
    rough: 'roughnessFactor = gR;', emissive: 'totalEmissiveRadiance += gE;', normal: '', lights: '',
  });
}

interface Sp { name: string; colors: string[] }
export const ADS_N = 32;
const lum = (c: string): number => { const n = parseInt(c.slice(1), 16); return 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255); };
/** 32 carteles de 8:1 en un atlas de 2 × 16, con las marcas inventadas del juego */
export function adsTexture(seed: number, event: string): Texture {
  const R = rng(seed), L = [...(sponsors as unknown as Sp[])].sort(() => R() - 0.5).slice(0, ADS_N);
  return canvasTexture(2048, 2048, (g) => {
    for (let i = 0; i < ADS_N; i++) {
      const s = L[i % L.length]!, x = (i % 2) * 1024, y = (i >> 1) * 128, A = s.colors[0] ?? '#1d2f55', B = s.colors[1] ?? '#ffffff'; const inv = R() < 0.35; const bg = inv ? '#f1f1ee' : A; let fg = inv ? A : lum(A) > 140 ? '#121416' : '#f7f7f4'; if (inv && lum(A) > 190) fg = '#17191c'; const ac = Math.abs(lum(B) - lum(bg)) > 40 ? B : fg;
      g.save(); g.beginPath(); g.rect(x, y, 1024, 128); g.clip(); g.fillStyle = bg; g.fillRect(x, y, 1024, 128); const k = Math.floor(R() * 5), name = i % 11 === 7 ? event : s.name; g.fillStyle = ac;
      if (k === 0) { g.beginPath(); g.moveTo(x + 40, y + 98); g.lineTo(x + 84, y + 30); g.lineTo(x + 104, y + 30); g.lineTo(x + 60, y + 98); g.fill(); } else if (k === 1) { g.beginPath(); g.arc(x + 72, y + 64, 32, 0, 7); g.arc(x + 84, y + 58, 20, 0, 7, true); g.fill('evenodd'); } else if (k === 2) { for (let q = 0; q < 3; q++) g.fillRect(x + 40, y + 34 + q * 23, 64 - q * 16, 13); } else if (k === 3) { g.fillRect(x, y + 112, 1024, 16); } else { g.beginPath(); g.moveTo(x + 890, y); g.lineTo(x + 1024, y); g.lineTo(x + 1024, y + 128); g.lineTo(x + 830, y + 128); g.fill(); }
      const st = ['800 78px', '600 74px', '900 80px', 'italic 800 78px', '700 72px'][Math.floor(R() * 5)]!; g.fillStyle = fg; g.font = `${st} "Archivo Variable", "Archivo", Arial, sans-serif`; (g as unknown as { fontStretch: string }).fontStretch = R() < 0.5 ? 'expanded' : 'normal'; g.textBaseline = 'middle'; const t = R() < 0.4 ? name.toUpperCase() : name; const mw = k < 3 ? 860 : 780, w = g.measureText(t).width, sc = Math.min(1, mw / w); g.translate(x + (k < 3 ? 132 : 60), y + 68); g.scale(sc, 1); g.fillText(t, 0, 0); g.restore();
    }
  }, { aniso: 16, repeat: false });
}
/** uv de un cartel: [u0, v0, u1, v1] con margen para que no sangre el vecino */
export const adUV = (i: number): [number, number, number, number] => { const a = ((i % ADS_N) + ADS_N) % ADS_N, x = a % 2, y = a >> 1; return [x * 0.5 + 0.003, 1 - (y + 1) / 16 + 0.002, x * 0.5 + 0.497, 1 - y / 16 - 0.002]; };
