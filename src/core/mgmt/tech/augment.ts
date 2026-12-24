/**
 * Campos opcionales que la técnica agrega al estado de la partida (JSON puro, todos opcionales).
 *
 * Reglas de lectura para las pantallas:
 * - De una pieza se muestra `measured ?? expected`. `stats`, `correlated` y lo marcado OCULTO son la verdad física que el equipo todavía no
 *   conoce: nunca se muestran.
 * - En PartDesign, `stats`/`expected`/`measured` son el APORTE TOTAL de la pieza (sumadas dan el auto). En DevProject y en `previewProject`,
 *   `expected` es la MEJORA (delta a nivel de auto) contra la mejor especificación actual. `designDelta()` da la diferencia lista para mostrar.
 */
import type { ISODate, Id, PartStats, PartType, ProjectFocus } from '../../types/game';
import type { DriverId, PuId } from '../../types/data';

/** Paquete previsto para una fecha concreta. Lo usan la IA y el tablero de mejoras previstas. */
export interface PlannedPackage {
  /** temporada */
  year: number;
  /** número de fecha de estreno */
  round: number;
  /** circuito de estreno */
  circuit: string;
  /** proyectos que lo integran (ids de DevProject; vacío = todavía no se lanzó) */
  projects: Id[];
}
/** Lo aprendido de una pieza que falló: baja el riesgo del próximo intento y recupera parte de lo prometido. */
export interface Lesson {
  type: PartType;
  /** 0-1 */
  strength: number;
  /** puntos que quedaron sin encontrar, por área */
  latent: PartStats;
  on: ISODate;
}
/** Obra contratada. Los edificios quedan fuera del tope; el equipamiento cuenta por amortización. */
export interface CapexEntry { year: number; key: string; propertyM: number; equipmentM: number }
/** Programa propio de unidad de potencia. */
export interface OwnPuProgram {
  startedOn: ISODate;
  /** primer año en que puede correr */
  entryYear: number;
  /** inversión total prevista, M USD */
  totalM: number;
  /** inversión ya hecha, M USD */
  investedM: number;
  /** 0-1 */
  progress: number;
  /** semanas sin poder pagar: atrasan el programa */
  stalledWeeks: number;
  /** id del motorista que nace al terminar */
  makerId: PuId;
  /** ya corre */
  done?: boolean;
}
/** Desigualdad de material entre los dos autos: quién estrena primero la mejora. Lo lee `personas` para los celos. */
export interface UpgradeAsymmetry {
  ahead: DriverId; behind: DriverId;
  /** ventaja creída, s/vuelta */
  lapS: number;
  /** piezas distintas */
  parts: PartType[];
  since: ISODate;
  /** fechas corridas con la diferencia */
  rounds: number;
}
export interface TeamTech {
  /** OCULTO. Techo del concepto actual por área, a nivel de auto. */
  ceiling: PartStats;
  /** OCULTO. Qué tan bueno salió el concepto de este año (1 = normal). */
  concept: number;
  /** lecciones vigentes de piezas que no anduvieron */
  lessons: Lesson[];
  /** paquetes previstos */
  plan: PlannedPackage[];
  /** obras contratadas */
  capex: CapexEntry[];
  /** 0-1: calidad de datos e integración con el motorista (embalaje, mapas, corridas en banco) */
  puFidelity: number;
  /** programa de motor propio, si se lanzó */
  ownPu?: OwnPuProgram;
  /** empuje temporal al desarrollo (reunión técnica, fichaje, crisis): suma al rendimiento hasta la fecha */
  boost?: { value: number; until: ISODate };
  /** nivel del auto al inicio de la temporada, por área (para gráficos de evolución) */
  seasonStart?: PartStats;
  /** evolución: una muestra por fecha disputada. lapS = ganancia acumulada en s/vuelta desde el arranque, según lo que el equipo cree */
  trace?: { year: number; round: number; lapS: number }[];
  /** última presentación: qué salió mejor o peor que lo previsto por área, y total en s/vuelta (+ = más rápido) */
  launch?: { year: number; surprise: PartStats; lapS: number; revealed: boolean };
  /** modo de motor elegido por auto: 0 cuidar, 0,5 normal, 1 a fondo */
  puMode?: [number, number];
  /** diferencia de material vigente entre los dos autos */
  asym?: UpgradeAsymmetry;
  /** piezas aprobadas o fallidas del año: { ok, partial, fail } */
  tally?: { year: number; ok: number; partial: number; fail: number };
  /** estilo de la dirección técnica, 0 a 1: riesgo, gasto, paciencia (pocos paquetes grandes o goteo) y apuro por el auto siguiente */
  style?: { risk: number; spend: number; patience: number; next: number };
  /** una línea por mejora validada en pista (últimas 60): queda aunque el diseño viejo se descarte */
  log?: { designId: Id; type: PartType; name: string; year: number; round: number | null; promisedS: number; measuredS: number; verdict: 'ok' | 'partial' | 'fail'; ambition: 'minor' | 'major' | 'concept' }[];
  /** piezas estrenadas en el año (los diseños viejos se descartan, esta cuenta no) */
  introduced?: { year: number; n: number };
}

declare module '../../types/game' {
  interface PartDesign {
    /** 0-1: cuánto se validó en pista. Con 1 hay veredicto. */
    verified?: number;
    /** resultado de la validación: anda, anda a medias, o no anda */
    verdict?: 'ok' | 'partial' | 'fail';
    /** lo medido en pista (aporte total, como `stats`). Es lo que se muestra cuando existe. */
    measured?: PartStats;
    /** enfoque con que se diseñó */
    focus?: ProjectFocus;
    /** ambición con que se diseñó */
    ambition?: 'minor' | 'major' | 'concept';
    /** fecha de homologación (ensayos de choque de trompa y monocasco) */
    homologatedOn?: ISODate;
    /** diseño retirado por ilegal u obsoleto: no se puede montar ni fabricar */
    withdrawn?: boolean;
    /** diseño del que evoluciona */
    baseId?: Id;
    /** se diseñó o fabricó apurado */
    rushed?: boolean;
  }
  interface PartUnit {
    /** rota: no se puede montar hasta repararla */
    broken?: boolean;
  }
  interface DevProject {
    /** corridas de túnel ya consumidas */
    runsUsed?: number;
    /** cálculos de CFD ya consumidos */
    cfdUsed?: number;
    /** 0-1: cuánto se estira el reglamento */
    legalityRisk?: number;
    /** unidades que se fabrican al terminar el diseño */
    qty?: number;
    /** OCULTO: la verdad física del proyecto, fijada al empezar */
    hidden?: { mult: number; corr: 'ok' | 'partial' | 'fail'; factor: number };
    /** fecha para la que se apunta el estreno */
    targetRound?: number;
    /** motivo por el que está frenado hoy, si lo está */
    blocked?: 'noRuns' | 'noCfd' | 'noMoney' | 'shutdown' | 'homologation';
    /** día en que terminó o se canceló */
    closedOn?: ISODate;
  }
  interface Team {
    /** estado técnico extendido; lo crea tech.init */
    tech?: TeamTech;
  }
}
