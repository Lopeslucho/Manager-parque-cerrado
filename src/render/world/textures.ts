/** Texturas del mundo: tiras de suelo CC0 (public/tracks/comun, ver tools/render/texturas.py) y lo que se genera por código. */
import { CanvasTexture, DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, Texture, UnsignedByteType } from 'three';

export const LAYER = { asphalt: 0, grass: 1, gravel: 2, concrete: 3, forest: 4, sand: 5 } as const;
export interface GroundTextures { color: DataArrayTexture; normal: DataArrayTexture; noise: DataTexture; dispose(): void }

async function strip(url: string, size: number, srgb: boolean, aniso: number): Promise<DataArrayTexture> {
  const r = await fetch(url); if (!r.ok) throw new Error(`No se pudo leer ${url}`); const bmp = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const n = Math.round(bmp.height / bmp.width);
  const c = document.createElement('canvas'); c.width = size; c.height = size * n; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, size, size * n); bmp.close(); const d = g.getImageData(0, 0, size, size * n).data;
  const t = new DataArrayTexture(new Uint8Array(d.buffer), size, size, n); t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export const rng = (seed: number) => { let a = seed >>> 0; return (): number => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** ruido repetible: r y g = fractal suave, b = grano, a = manchas celulares */
export function noiseTexture(n = 256): DataTexture {
  const R = rng(7), d = new Uint8Array(n * n * 4); const lay = (oct: number, base: number): Float32Array => { const o = new Float32Array(n * n); let amp = 1, sum = 0; for (let k = 0; k < oct; k++) { const m = base << k, g = Float32Array.from({ length: m * m }, () => R()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = (x / n) * m, fy = (y / n) * m, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i: number, j: number): number => g[((j % m) * m + (i % m))]!; o[y * n + x]! += amp * ((q(ix, iy) * (1 - a) + q(ix + 1, iy) * a) * (1 - b) + (q(ix, iy + 1) * (1 - a) + q(ix + 1, iy + 1) * a) * b); } sum += amp; amp *= 0.55; } let lo = 9, hi = -9; for (const v of o) { lo = Math.min(lo, v / sum); hi = Math.max(hi, v / sum); } return o.map((v) => (v / sum - lo) / (hi - lo)); };
  const a = lay(5, 4), b = lay(4, 8), P = Array.from({ length: 40 }, () => [R() * n, R() * n]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; let m = 1e9; for (const [px, py] of P) { let dx = Math.abs(px! - x), dy = Math.abs(py! - y); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); m = Math.min(m, dx * dx + dy * dy); } d[i * 4] = a[i]! * 255; d[i * 4 + 1] = b[i]! * 255; d[i * 4 + 2] = R() * 255; d[i * 4 + 3] = Math.min(255, Math.sqrt(m) * 7); }
  const t = new DataTexture(d, n, n, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let shared: Promise<{ c: DataArrayTexture; n: DataArrayTexture }> | null = null; let sharedKey = '';
export async function loadGround(base: string, size: number, aniso: number): Promise<GroundTextures> {
  const k = `${size}`; if (!shared || sharedKey !== k) { sharedKey = k; shared = Promise.all([strip(`${base}tracks/comun/suelo_c.webp`, size, true, aniso), strip(`${base}tracks/comun/suelo_n.webp`, size, false, aniso)]).then(([c, n]) => ({ c, n })); shared.catch(() => { shared = null; }); }
  const s = await shared, noise = noiseTexture(); return { color: s.c, normal: s.n, noise, dispose() { s.c.dispose(); s.n.dispose(); noise.dispose(); } };
}
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, o: { srgb?: boolean; repeat?: boolean; aniso?: number } = {}): Texture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h); const t = new CanvasTexture(c); t.colorSpace = o.srgb === false ? NoColorSpace : SRGBColorSpace; if (o.repeat !== false) t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = o.aniso ?? 8; t.minFilter = LinearMipmapLinearFilter; return t;
}
