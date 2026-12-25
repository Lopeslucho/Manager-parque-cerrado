/**
 * Tiñe un render por capas con tres colores. La base (negra, con reflejos) y la capa (R, G y B = cuánta luz recibe cada color)
 * salen de Blender en sRGB a la mitad de exposición; acá se suman en luz lineal, así el brillo de la pintura queda como en el render.
 */
import { asset } from '@app/assets';

const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return 2 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); });
/** revelado: recto hasta 0,76 y hombro suave después; tabla de 0 a 6 */
const N = 4096, TOPE = 6, REV = new Uint8ClampedArray(N + 1).map((_, i) => { const x = (i / N) * TOPE, y = x < 0.76 ? x : 1 - 0.0576 / (x - 0.76 + 0.24); return 255 * (y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055); });
const lineal = (h: string): [number, number, number] => { const v = (i: number): number => LIN[parseInt(h.slice(i, i + 2), 16)]! / 2; return [v(1), v(3), v(5)]; };

const pixeles = new Map<string, Promise<ImageData>>();
function leer(p: string, ancho: number): Promise<ImageData> {
  const k = `${p}@${ancho}`; let q = pixeles.get(k);
  if (!q) {
    q = (async () => {
      const im = new Image(); im.decoding = 'async'; im.src = asset(p); await im.decode();
      const w = Math.min(ancho, im.naturalWidth), h = Math.round((im.naturalHeight * w) / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h);
    })();
    q.catch(() => pixeles.delete(k)); pixeles.set(k, q);
  }
  return q;
}
const hechos = new Map<string, Promise<string>>();
/** devuelve una URL lista para <img>. `base` y `capa` son rutas de public/ */
export function tenir(base: string, capa: string, colores: readonly [string, string, string], ancho: number): Promise<string> {
  const k = [base, capa, ...colores, ancho].join('|'); let r = hechos.get(k);
  if (!r) {
    r = (async () => {
      const [b, m] = await Promise.all([leer(base, ancho), leer(capa, ancho)]), [A, B, C] = colores.map(lineal) as [[number, number, number], [number, number, number], [number, number, number]], o = new ImageData(b.width, b.height), d = o.data, x = b.data, y = m.data;
      for (let i = 0; i < d.length; i += 4) {
        const a = x[i + 3]!; if (!a) continue;
        const r0 = LIN[x[i]!]!, g0 = LIN[x[i + 1]!]!, b0 = LIN[x[i + 2]!]!, p = Math.max(0, LIN[y[i]!]! - r0), q = Math.max(0, LIN[y[i + 1]!]! - g0), s = Math.max(0, LIN[y[i + 2]!]! - b0);
        for (let c = 0; c < 3; c++) d[i + c] = REV[Math.min(N, (((c === 0 ? r0 : c === 1 ? g0 : b0) + p * A[c]! + q * B[c]! + s * C[c]!) / TOPE) * N) | 0]!;
        d[i + 3] = a;
      }
      const c = document.createElement('canvas'); c.width = o.width; c.height = o.height; c.getContext('2d')!.putImageData(o, 0, 0);
      return new Promise<string>((ok, no) => c.toBlob((z) => (z ? ok(URL.createObjectURL(z)) : no(new Error('sin imagen'))), 'image/webp', 0.92));
    })();
    r.catch(() => hechos.delete(k)); hechos.set(k, r);
  }
  return r;
}
