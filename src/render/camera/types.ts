import type { Quaternion, Vector3 } from 'three';
import type { Flag, SessionFrame, SimEvent } from '../../core/types/session';
import type { CarModel } from '../cars/carModel';
import type { CarState } from '../cars/animator';
import type { Fleet } from '../cars/fleet';
import type { TrackApi } from '../world/api';

export type CameraMode = 'tv' | 'onboard' | 'cockpit' | 'chase' | 'helicopter' | 'trackside' | 'pit' | 'orbit' | 'free' | 'start' | 'podium' | 'photo';
export const CAMERA_MODES: { id: CameraMode; name: string }[] = [
  { id: 'tv', name: 'Transmisión' }, { id: 'onboard', name: 'A bordo' }, { id: 'cockpit', name: 'Ojos del piloto' }, { id: 'chase', name: 'Persecución' }, { id: 'helicopter', name: 'Helicóptero' },
  { id: 'trackside', name: 'Borde de pista' }, { id: 'pit', name: 'Boxes' }, { id: 'orbit', name: 'Alrededor del auto' }, { id: 'free', name: 'Libre' }, { id: 'start', name: 'Largada' }, { id: 'podium', name: 'Vuelta de honor' },
];
/** Salida de una toma. La escribe la toma activa, la consume RaceView. */
export interface CamOut {
  pos: Vector3; quat: Quaternion; fov: number; near: number;
  /** distancia de foco (m) y apertura 0-1 para profundidad de campo */
  focus: number; aperture: number;
  /** 0-1 desenfoque radial por velocidad */
  blur: number;
  /** amplitud de vibración, rad */
  shake: number;
  /** autos que no se dibujan (p. ej. cámara dentro del casco) */
  hideHelmet: number;
  /** la toma va fija al auto: sus partes tapan la cámara */
  attached: boolean;
}
export interface CamCtx {
  api: TrackApi; fleet: Fleet; model: CarModel; states: CarState[]; frame: SessionFrame; flag: Flag;
  target: number; time: number;
  /** segundos reales y simulados desde el cuadro anterior; ritmo = simulados por real */
  dt: number; simDt: number; rate: number; aspect: number; wall: number;
  events: SimEvent[]; player: number[];
  /** altura mínima segura en x,z */
  ground: (x: number, z: number) => number;
  /** garaje (0..n) de un auto */
  garage?: (car: number) => number;
}
export interface Shot {
  readonly kind: string; readonly label: string;
  begin(c: CamCtx): void;
  update(c: CamCtx, o: CamOut): void;
  /** segundos reales de cobertura útil que le quedan; Infinity si no vence */
  left(c: CamCtx): number;
}
