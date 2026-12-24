/** Campos que el núcleo agrega a los tipos de sesión (types/session.ts es del motor). Opcionales: una partida vieja sigue cargando. */
declare module '../types/session' {
  interface PuElementState { /** kilómetros recorridos */ km?: number; /** número de fecha en la que se montó */ since?: number }
  interface SessionConfig { /** M3: reglas internas de cada equipo; las respeta el cerebro de estrategia */ houseRules?: Record<string, Pick<import('../types/game').HouseRules, 'pitPriority' | 'swapBackAfterBadStop' | 'racing'>> }
}
export {};
