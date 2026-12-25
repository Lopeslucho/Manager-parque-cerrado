/**
 * API pública del mundo: lo que necesitan autos, cámaras y efectos.
 * Pura (no crea nada en la GPU): se puede usar antes de que exista TrackWorld.
 *
 *   const api = createTrackApi(geom);            // sola
 *   const world = await TrackWorld.load('monza', opts); world.api   // con terreno y obstáculos
 *
 * Unidades en metros, mismos ejes que TrackGeom (x este, y arriba, z sur). d + = izquierda.
 */
import { Vector3 } from 'three';
import type { TrackGeom } from '@core/types/session';
import { makePathPoint, PathIndex, pitPath, trackPath, type Locate, type PathPoint } from './path';
import { buildCorridor, type Corridor } from './corridor';
import { findCameraSpots } from './cameraSpots';

export { makePathPoint, type PathPoint, type Locate } from './path';

export interface PitBoxInfo {
  team: number;            // 0..10, orden de geom.pit.boxS
  pitS: number;            // m en la calle de boxes donde queda el centro del auto
  d: number;               // desplazamiento lateral del auto detenido (hacia los garajes)
  stop: PathPoint;         // auto detenido
  /** centro de la puerta del garaje, a nivel del piso */
  garage: Vector3;
  /** unitario: de la puerta del garaje hacia la calle */
  facing: Vector3;
  /** ancho y fondo útil del garaje vacío */
  width: number; depth: number; height: number;
}
export interface GridSlotInfo { slot: number; s: number; d: number; at: PathPoint }

export type CameraSpotKind = 'torre' | 'baja' | 'grua' | 'largada' | 'boxes' | 'aerea';
export interface CameraSpot {
  id: string; kind: CameraSpotKind;
  pos: Vector3;            // altura del lente
  /** tramo que cubre bien (puede cruzar la meta: s1 < s0) */
  s0: number; s1: number;
  /** punto natural de encuadre */
  sFocus: number;
  side: 'L' | 'R';
  /** fov vertical sugerido (°) en el punto más cercano y en el más lejano */
  fovNear: number; fovFar: number;
  /** 0-1: calidad de la toma (visión libre, contraluz, interés de la curva) */
  score: number;
  corner?: number;
}

export interface PitLaneDims {
  /** desplazamientos laterales desde el eje de la calle, + izquierda */
  fast: number;            // eje del carril rápido
  stop: number;            // eje del auto en su cajón
  garage: number;          // línea de puertas
  wall: number;            // muro de boxes (lado pista)
  /** signo del lado de garajes: +1 izquierda, −1 derecha */
  side: 1 | -1;
}

export interface TrackApi {
  readonly geom: TrackGeom;
  readonly length: number;
  /** punto sobre el asfalto. `out` se reutiliza si se pasa */
  trackPoint(s: number, d: number, out?: PathPoint): PathPoint;
  /** punto en la calle de boxes, ps = metros desde el inicio de la calle */
  pitPoint(ps: number, d: number, out?: PathPoint): PathPoint;
  /** altura del suelo visible (asfalto, escapatoria o terreno) */
  heightAt(x: number, z: number): number;
  /** proyección a la pista; null si está a más de maxR metros */
  locate(x: number, z: number, maxR?: number): Locate | null;
  /** medio ancho de pista (m) hacia un lado en s */
  halfWidth(s: number, side: 'L' | 'R'): number;
  /** distancia del EJE a la barrera hacia un lado en s */
  barrier(s: number, side: 'L' | 'R'): number;
  /** desplazamiento de la trazada (+ izquierda) */
  racingLine(s: number): number;
  readonly pitLane: PitLaneDims;
  readonly pitBoxes: PitBoxInfo[];
  pitBox(team: number): PitBoxInfo;
  gridSlot(slot: number): GridSlotInfo;   // 0 = pole
  readonly cameraSpots: CameraSpot[];
  readonly corridor: Corridor;
}

export interface TrackApiExtras {
  /** altura del terreno fuera del corredor */
  terrain?: (x: number, z: number) => number;
  /** true si algo sólido tapa el segmento a-b (edificios, relieve) */
  blocked?: (a: Vector3, b: Vector3) => boolean;
}

export const GRID_SLOTS = 22;

export function createTrackApi(geom: TrackGeom, extras: TrackApiExtras = {}): TrackApi {
  const track = trackPath(geom);
  const pit = pitPath(geom);
  const index = new PathIndex(track);
  const pitIndex = new PathIndex(pit);
  const corridor = buildCorridor(geom, track, index, pit, pitIndex);
  const pitLane = corridor.pitLane;
  const tmp = makePathPoint();

  // fuera del asfalto se sigue el suelo real de la escapatoria, no el plano peraltado de la pista
  const trackPoint = (s: number, d: number, out: PathPoint = makePathPoint()): PathPoint => {
    track.sample(s, d, out); if (Math.abs(d) > track.value(d >= 0 ? geom.wl : geom.wr, s)) out.pos.y = corridor.baseY(s, d); return out;
  };
  const pitPoint = (ps: number, d: number, out: PathPoint = makePathPoint()): PathPoint => pit.sample(ps, d, out);

  const boxW = geom.pit.boxS.length > 1 ? Math.abs(geom.pit.boxS[1]! - geom.pit.boxS[0]!) : 14;
  const pitBoxes: PitBoxInfo[] = geom.pit.boxS.map((ps, team) => {
    const stop = pitPoint(ps, pitLane.stop);
    const door = pitPoint(ps, pitLane.garage);
    return {
      team, pitS: ps, d: pitLane.stop, stop, garage: door.pos.clone(),
      facing: door.left.clone().multiplyScalar(-pitLane.side).setY(0).normalize(),
      width: Math.min(boxW - 1.2, 16), depth: corridor.pit.depth, height: 4.6,
    };
  });

  const heightAt = (x: number, z: number): number => {
    const l = index.locate(x, z, 120);
    if (l && Math.abs(l.d) <= corridor.barrier(l.s, l.d >= 0 ? 'L' : 'R') + 1.5) return corridor.surfaceY(l.s, l.d);
    const p = pitIndex.locate(x, z, 30);
    if (p && Math.abs(p.d) < 24) return pit.value(pit.y, p.s);
    if (extras.terrain) return extras.terrain(x, z);
    return l ? track.value(track.y, l.s) : 0;
  };

  let spots: CameraSpot[] | null = null;
  const api: TrackApi = {
    geom, length: geom.lengthM, trackPoint, pitPoint, heightAt, corridor, pitLane, pitBoxes,
    locate: (x, z, r) => index.locate(x, z, r),
    halfWidth: (s, side) => track.value(side === 'L' ? geom.wl : geom.wr, s),
    barrier: (s, side) => corridor.barrier(s, side),
    racingLine: (s) => track.value(geom.rl, s),
    pitBox: (team) => pitBoxes[((team % pitBoxes.length) + pitBoxes.length) % pitBoxes.length]!,
    gridSlot(slot) {
      const pole = geom.grid.poleSide === 'L' ? 1 : -1;
      const s = geom.grid.slot0 - slot * geom.grid.spacing;
      track.sample(s, 0, tmp);
      const half = Math.min(track.value(geom.wl, s), track.value(geom.wr, s));
      const d = pole * (slot % 2 === 0 ? 1 : -1) * Math.min(3.6, half * 0.52);
      return { slot, s: ((s % geom.lengthM) + geom.lengthM) % geom.lengthM, d, at: trackPoint(s, d) };
    },
    get cameraSpots() { return (spots ??= findCameraSpots(api, extras.blocked)); },
  };
  return api;
}
