/** Lee la escena real de un circuito (tools/geo/scene.py; formato en tools/geo/FORMATO.md). Devuelve null si el circuito todavía no la tiene. */
import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, SRGBColorSpace, Texture } from 'three';
import type { HeightGrid } from '../world/terrain';

export interface Rings { count: number; /** puntos x,z en m del anillo i */ ring(i: number): Float32Array }
/** [ax, az, bx, bz, fondo, alto|0, nombre]: a→b es el frente, con el fondo hacia (tz, −tx) */
export type RawStand = [number, number, number, number, number, number, string];
/** [s, ancho, vx, vz, tipo de camino] */
export type RawBridge = [number, number, number, number, string];
export interface SceneData {
  id: string; half: number; far: number; near: HeightGrid; farGrid: HeightGrid; /** nivel del mar visible */ sea: number | null; stands: RawStand[]; bridges: RawBridge[];
  buildings: Rings; bHeight: Float32Array; bKind: Uint8Array; water: Rings; /** bit 0 = mar, bit 1 = isla */ waterKind: Uint8Array; pools: Rings; piers: Rings; /** x,z */ trees: Float32Array; /** x,z,ángulo */ cars: Float32Array;
  /** r bosque, g pavimento, b seco; a = 1 − agua. Fila 0 = norte */ land: Texture; landData: Uint8ClampedArray; landN: number; photo: Texture; photoFar: Texture; dispose(): void;
}
/** clases del suelo en un punto, 0-1 */
export const landAt = (s: SceneData, x: number, z: number, ch: 0 | 1 | 2 | 3): number => { const n = s.landN, i = Math.min(n - 1, Math.max(0, Math.floor((x / (2 * s.half) + 0.5) * n))), j = Math.min(n - 1, Math.max(0, Math.floor((z / (2 * s.half) + 0.5) * n))); return s.landData[(j * n + i) * 4 + ch]! / 255; };

async function image(url: string, srgb: boolean, aniso: number): Promise<{ t: Texture; b: ImageBitmap }> {
  const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const t = new Texture(b as unknown as HTMLImageElement); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return { t, b };
}
export async function loadScene(id: string, base: string, aniso: number): Promise<SceneData | null> {
  let raw: ArrayBuffer; try { const r = await fetch(`${base}tracks/${id}/escena.bin`); if (!r.ok) return null; raw = await r.arrayBuffer(); const u = new Uint8Array(raw, 0, 2); if (u[0] === 0x1f && u[1] === 0x8b) raw = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch { return null; }
  const dv = new DataView(raw); if (raw.byteLength < 16 || dv.getUint32(0, false) !== 0x50434531) return null; const hl = dv.getUint32(4, true); const H = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 8, hl))) as { h: number; far: number; nn: number; nf: number; mar: number | null; tribunas: RawStand[]; puentes: RawBridge[]; sec: Record<string, [string, number, number]> }; const o0 = 8 + hl;
  const sec = (k: string): Int16Array | Uint16Array | Uint8Array => { const [ty, off, n] = H.sec[k]!; const C = ty === 'u1' ? Uint8Array : ty === '<u2' ? Uint16Array : Int16Array; return new C(raw.slice(o0 + off, o0 + off + n * C.BYTES_PER_ELEMENT)); };
  const grid = (k: string, n: number, half: number): HeightGrid => { const d = sec(k), h = new Float32Array(n * n); for (let j = 0; j < n; j++) { let a = 0; for (let i = 0; i < n; i++) { a += d[j * n + i]!; h[j * n + i] = a / 10; } } return { half, n, h }; };
  const rings = (k: string): Rings => { const N = sec(`${k}N`), V = sec(`${k}V`), off = new Uint32Array(N.length + 1); for (let i = 0; i < N.length; i++) off[i + 1] = off[i]! + N[i]!; const f = Float32Array.from(V, (v) => v / 4); return { count: N.length, ring: (i) => f.subarray(off[i]! * 2, off[i + 1]! * 2) }; };
  const [land, photo, far] = await Promise.all([image(`${base}tracks/${id}/suelo.webp`, false, aniso), image(`${base}tracks/${id}/foto.webp`, true, aniso), image(`${base}tracks/${id}/lejos.webp`, true, aniso)]);
  const c = document.createElement('canvas'); c.width = land.b.width; c.height = land.b.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(land.b, 0, 0); const landData = g.getImageData(0, 0, c.width, c.height).data; const cars = Float32Array.from(sec('autos'), (v, i) => (i % 3 === 2 ? v / 1000 : v / 4));
  return { id, half: H.h, far: H.far, near: grid('cerca', H.nn, H.h), farGrid: grid('lejos', H.nf, H.far), sea: H.mar, stands: H.tribunas, bridges: H.puentes, buildings: rings('edif'), bHeight: Float32Array.from(sec('edifH'), (v) => v / 10), bKind: sec('edifC') as Uint8Array, water: rings('agua'), waterKind: sec('aguaT') as Uint8Array, pools: rings('pile'), piers: rings('muelle'), trees: Float32Array.from(sec('arbol'), (v) => v / 4), cars, land: land.t, landData, landN: c.width, photo: photo.t, photoFar: far.t, dispose() { land.t.dispose(); photo.t.dispose(); far.t.dispose(); land.b.close(); photo.b.close(); far.b.close(); } };
}
