/** Campos y consultas que el núcleo agrega a los tipos comunes. Todos opcionales en el estado: una partida vieja sigue cargando. */
import type { PuElementState } from '../types';

export interface PuAllowanceRow { type: PuElementState['type']; /** elementos usados en el año */ used: number; /** cupo del año */ limit: number; /** puestos de sanción si montás uno nuevo hoy */ nextPenalty: number }
declare module '../types/session' {
  interface PuElementState { /** kilómetros recorridos */ km?: number; /** número de fecha en la que se montó */ since?: number }
}
declare module '../types/api' {
  interface CoreApi { /** cupo de la unidad de potencia del auto del jugador, por elemento */ puAllowance(s: import('../types').GameState, car: 0 | 1): PuAllowanceRow[] }
}
