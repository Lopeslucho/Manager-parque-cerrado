/** Cómo se mira la pista: lo que eligió el jugador (queda guardado en el aparato) y el estado de la vista 3D. */
import { create } from 'zustand';
import type { CameraMode, RaceView } from '@render/index';
import type { Prefs } from '@app/prefs';
import { prefersLessMotion } from '@app/prefs';
import type { IconName } from '@ui/kit';
import type { ModoMapa } from './dibujo';

export type VistaPista = ModoMapa | '3d' | 'ambos';
export type ModoCam = Extract<CameraMode, 'tv' | 'onboard' | 'cockpit' | 'chase' | 'helicopter' | 'pit' | 'trackside' | 'orbit'>;
export type ABordo = 'tcam' | 'rear' | 'nose' | 'face' | 'wheel';
export const CAMARAS: { id: ModoCam; t: string; tecla?: string; que: string }[] = [
  { id: 'tv', t: 'Transmisión', tecla: 'u', que: 'Elige sola el auto y la toma, como la dirección de TV' }, { id: 'onboard', t: 'A bordo', tecla: 'o', que: 'La cámara sobre el casco' }, { id: 'chase', t: 'Persecución', tecla: 'j', que: 'Detrás del auto' },
  { id: 'helicopter', t: 'Helicóptero', tecla: 'h', que: 'Desde arriba, con los autos de alrededor' }, { id: 'pit', t: 'Boxes', tecla: 'y', que: 'El cajón del equipo' }, { id: 'trackside', t: 'Borde de pista', que: 'Las cámaras fijas, siempre sobre el mismo auto' }, { id: 'orbit', t: 'Alrededor', que: 'Arrastrá para girar, rueda para acercar' },
];
export const A_BORDO: { value: ABordo | 'cockpit'; label: string }[] = [{ value: 'tcam', label: 'Toma de aire' }, { value: 'cockpit', label: 'Ojos del piloto' }, { value: 'nose', label: 'Trompa' }, { value: 'rear', label: 'Hacia atrás' }, { value: 'face', label: 'Casco' }, { value: 'wheel', label: 'Rueda delantera' }];
export const ICONO_CAM: Partial<Record<ModoCam, IconName>> = { tv: 'monitor' };

interface Elegido { vista: VistaPista; modo: ModoCam; aBordo: ABordo; nombres: boolean; ancha: boolean; /** seguir en 3D aunque vaya lento */ insiste: boolean }
export interface Camara extends Elegido {
  /** auto fijado; null = el de la transmisión o el que mira el muro */ sigue: number | null;
  estado: 'no' | 'carga' | 'lista'; carga: number; view: RaceView | null; /** auto en pantalla */ target: number; toma: string; ms: number;
}
const LLAVE = 'pc-vista-pista';
/** Sin placa de video el 3D va a los saltos: ahí se arranca con el mapa, y el 3D queda a un clic. */
const conPlaca = (): boolean => {
  try { const c = document.createElement('canvas'), gl = c.getContext('webgl2'); if (!gl) return false; const e = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|software|basic render/i.test(n); } catch { return false; }
};
const inicial = (): Elegido => {
  let g: Partial<Elegido> = {}; try { g = JSON.parse(localStorage.getItem(LLAVE) ?? '{}') as Partial<Elegido>; } catch { /* sin guardar */ }
  return { vista: g.vista ?? (matchMedia('(min-width: 760px)').matches && conPlaca() ? 'ambos' : 'circuito'), modo: CAMARAS.some((c) => c.id === g.modo) || g.modo === 'cockpit' ? g.modo! : 'tv', aBordo: g.aBordo ?? 'tcam', nombres: g.nombres ?? true, ancha: g.ancha ?? false, insiste: g.insiste ?? false };
};
export const useCamara = create<Camara>()(() => ({ ...inicial(), sigue: null, estado: 'no', carga: 0, view: null, target: 0, toma: '', ms: 16 }));
export const elegir = (p: Partial<Camara>): void => {
  useCamara.setState(p); const { vista, modo, aBordo, nombres, ancha, insiste } = useCamara.getState();
  try { localStorage.setItem(LLAVE, JSON.stringify({ vista, modo, aBordo, nombres, ancha, insiste })); } catch { /* sin espacio: vale por esta sesión */ }
};
export const es3d = (v: VistaPista): boolean => v === '3d' || v === 'ambos';
export const calidadDe = (q: Prefs['quality']): 'auto' | 'baja' | 'media' | 'alta' | 'ultra' => ({ auto: 'auto', low: 'baja', medium: 'media', high: 'alta', ultra: 'ultra' } as const)[q];
export const ajustesDe = (p: Prefs): { shake: number; blur: number; fpsCap: number } => { const menos = prefersLessMotion(p); return { shake: menos ? 0 : p.cameraShake, blur: menos || !p.motionBlur ? 0 : 1, fpsCap: p.fpsCap }; };
