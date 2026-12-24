/** Campos que el núcleo agrega a los tipos de sesión (types/session.ts es del motor). Opcionales: una partida vieja sigue cargando. */
declare module '../types/session' {
  interface PuElementState { /** kilómetros recorridos */ km?: number; /** número de fecha en la que se montó */ since?: number }
}
export {};
