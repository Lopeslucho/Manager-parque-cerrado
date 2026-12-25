/** Lo que comparten las piezas del audio. */
export type Bus = 'music' | 'sfx' | 'engines' | 'radio' | 'voice' | 'ambience';
export type Volumenes = Record<'master' | Bus, number>;

/** Un auto tal como lo oye el que escucha. Lo arma `RaceView.audioCars()` o `src/audio/carrera.ts` cuando hay mapa 2D. */
export interface AutoSonoro { idx: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; rpm: number; gear: number; throttle: number; brake: number; ers: number; slip: number; visible: boolean; /** timbre de motorista, 0-5 */ timbre?: number; limitador?: boolean }
export interface Oyente { x: number; y: number; z: number; /** hacia dónde mira, normalizado */ dx: number; dy: number; dz: number; /** auto desde el que se oye, o -1 */ aBordo: number; /** cambio de cámara: los sonidos saltan, sin deslizarse */ corte?: boolean }

export type Persona = 'ing1' | 'ing2' | 'ing3' | 'pil1' | 'pil2' | 'pil3' | 'pil4' | 'dir' | 'rel';
export type Rol = 'ingeniero' | 'piloto' | 'muro' | 'direccion' | 'relator';
/** posición de un clip dentro de su paquete: [desde byte, largo en bytes, segundos] */
export type Trozo = [number, number, number];
export interface Indice { v: 1; fx: Record<string, Trozo>; lazos: Record<string, { f: string; seg: number }>; musica: Record<string, { f: string; seg: number; lazo: boolean }>; voz: Partial<Record<Persona, Record<string, Trozo>>> }
