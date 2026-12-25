/**
 * Decoración propia de cada equipo real en 3D: la misma que los renders de `public/img/car` (tools/blender/librea.py).
 * Patrocinadores ficticios de sponsors.json, del principal al menor (los mismos que pinta `patro()` en ese guion).
 */
import { ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, RGBAFormat, RGFormat, Texture, UnsignedByteType, UnsignedShort4444Type, type PixelFormat, type TextureDataType } from 'three';

export interface Decoracion { nombre: string; patro: string[]; /** [metalizado 0-1, mate 0-1] */ acabado: [number, number] }
export const DECORACION: Record<string, Decoracion> = {
  mclaren: { nombre: 'McLaren', patro: ['Halcyra', 'Telvanta', 'Zolvenda', 'Nodaxis'], acabado: [0.12, 0] },
  mercedes: { nombre: 'Mercedes', patro: ['Sundrift', 'Hexalane', 'Maruvell', 'Ostravik'], acabado: [1, 0] },
  redbull: { nombre: 'Red Bull', patro: ['Caldrexa', 'Brasuno', 'Tarkessa', 'Vellorum'], acabado: [0, 0.8] },
  ferrari: { nombre: 'Ferrari', patro: ['Pravendo', 'Nimbarak', 'Jadeport', 'Ferrovante'], acabado: [0, 0.5] },
  williams: { nombre: 'Williams', patro: ['Curavelle', 'Umbrasol', 'Voltanza', 'Xantivo'], acabado: [0.25, 0] },
  racingbulls: { nombre: 'Racing Bulls', patro: ['Trellwood', 'Yerbanor', 'Kintorva', 'Lumenquist'], acabado: [0, 0.05] },
  astonmartin: { nombre: 'Aston Martin', patro: ['Kazentro', 'Astrolane', 'Andesur', 'Cielonix'], acabado: [0.65, 0] },
  haas: { nombre: 'Haas', patro: ['Fintorra', 'Hanzori', 'Mistralia', 'Neviska'], acabado: [0, 0.2] },
  audi: { nombre: 'Audi', patro: ['Oryntek', 'Quillenor', 'Salvanta', 'Uyarix'], acabado: [0.95, 0.35] },
  alpine: { nombre: 'Alpine', patro: ['Verdemonte', 'Karbonori', 'Iberlub', 'Halcyra'], acabado: [0.4, 0] },
  cadillac: { nombre: 'Cadillac', patro: ['Telvanta', 'Zolvenda', 'Nodaxis', 'Sundrift'], acabado: [0, 0.2] },
};
/** equipo real por su nombre: la vista previa de la interfaz sólo conoce el nombre */
export const equipoPorNombre = (n: string | undefined): string | undefined => Object.keys(DECORACION).find((k) => DECORACION[k]!.nombre === n);

/** Textura de datos desde un webp, sin voltear y con el formato más chico que alcanza. null si no está. */
async function datos(url: string, lado: number, format: PixelFormat, type: TextureDataType, aniso: number): Promise<Texture | null> {
  const L = new ImageBitmapLoader(); L.setOptions({ resizeWidth: lado, resizeHeight: lado, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  try {
    const bmp = await L.loadAsync(url), t = new Texture(bmp as unknown as HTMLImageElement); t.format = format; t.type = type; t.colorSpace = NoColorSpace; t.flipY = false; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = aniso; t.unpackAlignment = 1; t.needsUpdate = true;
    t.addEventListener('dispose', () => bmp.close()); return t; // no se cierra antes: si se pierde el contexto, three la vuelve a subir
  } catch { return null; }
}
const base = (b?: string): string => `${b ?? import.meta.env.BASE_URL}models/`;
/** pesos del diseño: R secundario, G acento, B fibra vista. 4 bits por canal alcanzan para el borde y ocupan la mitad */
export const cargarMascara = (equipo: string, lado: number, b?: string): Promise<Texture | null> => datos(`${base(b)}liveries/${equipo}.webp`, lado, RGBAFormat, UnsignedShort4444Type, 1);
export const cargarAO = (lado: number, b?: string): Promise<Texture | null> => datos(`${base(b)}car_ao.webp`, lado, RedFormat, UnsignedByteType, 2);
/** relieve de juntas, tornillos y rejillas en UV0 (sólo x e y; z se deduce) */
export const cargarRelieve = (lado: number, b?: string): Promise<Texture | null> => datos(`${base(b)}car_normal.webp`, lado, RGFormat, UnsignedByteType, 8);
