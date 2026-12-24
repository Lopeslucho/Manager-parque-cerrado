/** Campos y consultas que el núcleo agrega a los tipos comunes. Todos opcionales en el estado: una partida vieja sigue cargando. */
import type { PuElementState } from '../types';

export interface PuAllowanceRow { type: PuElementState['type']; /** elementos usados en el año */ used: number; /** cupo del año */ limit: number; /** puestos de sanción si montás uno nuevo hoy */ nextPenalty: number }
declare module '../types/session' {
  interface PuElementState { /** kilómetros recorridos */ km?: number; /** número de fecha en la que se montó */ since?: number }
  interface SessionConfig { /** M3: reglas internas de cada equipo; las respeta el cerebro de estrategia */ houseRules?: Record<string, Pick<import('../types/game').HouseRules, 'pitPriority' | 'swapBackAfterBadStop' | 'racing'>> }
}
declare module '../types/api' {
  interface CoreApi { /** cupo de la unidad de potencia del auto del jugador, por elemento */ puAllowance(s: import('../types').GameState, car: 0 | 1): PuAllowanceRow[];
    /** rompe el parque cerrado: libera la puesta a punto a cambio de largar desde boxes */ breakParcFerme(s: import('../types').GameState, car: 0 | 1): import('../types').ActionResult;
    /** M6: publica el resultado definitivo y aplica las exclusiones técnicas */ finalizeResult(s: import('../types').GameState): void;
    /** I10: anota un simulacro terminado */ countDrill(s: import('../types').GameState): void;
    /** guarda la sesión en vivo dentro de la partida; sin dato, la borra */ setLiveSave(s: import('../types').GameState, data?: unknown): void;
  }
}
