/** Tablas por tramo derivadas de TrackGeom. (en construcción) */
export interface TrackTables {
  readonly L: number; readonly ds: number; readonly n: number;
  /** sector 0-2 de un punto */
  sectorOf(s: number): 0 | 1 | 2;
  /** posición s de la línea de meta de cada sector y de la entrada/salida de boxes */
  readonly sector1: number; readonly sector2: number; readonly pitEntryS: number; readonly pitExitS: number;
  /** velocidad de referencia en seco (m/s) de un auto tipo en carrera en `s` y tiempo acumulado (s) desde meta */
  vRef(s: number): number; tRef(s: number): number; readonly lapRef: number;
}
