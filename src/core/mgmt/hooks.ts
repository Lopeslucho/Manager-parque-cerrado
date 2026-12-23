/**
 * Contrato de los subsistemas de gestión (tech, people, business, world).
 * Cada carpeta exporta en su index.ts: `export const subsystem: Subsystem` y su bloque de API (`techApi`, `peopleApi`, `businessApi`, `worldApi`).
 *
 * Orden de llamada siempre: tech → people → business → world.
 * - Los ganchos MUTAN el estado, son síncronos y deterministas (azar sólo con state.rng).
 * - Se aplican a TODOS los equipos (la IA juega con las mismas reglas), salvo lo que por naturaleza es del jugador (correo, agenda, prensa).
 * - Nadie de una subcarpeta importa `mgmt/api.ts`, `advance.ts` ni `newgame.ts` (evita ciclos). Entre carpetas se puede importar el index.ts del
 *   vecino, pero usándolo dentro de funciones, nunca al evaluar el módulo.
 *
 * Quién asienta cada gasto (con addLedger de common.ts, una sola vez):
 * - business: sueldos (pilotos, staff, ingenieros), bonos por resultado, factura y venta de motores, mantenimiento de instalaciones, logística,
 *   hospitalidad, inscripción, marketing, academia base, intereses, premios, patrocinadores, dueño, mercancía, multas del tope.
 * - tech: development, manufacture, crash (reparaciones y piezas rotas), facilityBuild.
 * - people: rescisiones, primas de firma, fichajes de juveniles, ojeo puntual.
 * - world: politics y multas políticas/deportivas de prensa. núcleo: multas de comisarios de la sesión.
 */
import type {
  DriverId, GameState, NewGameOptions, RawTeam, ScheduledEvent, SessionResult, TeamId,
} from '../types';

export interface InitContext {
  opts: NewGameOptions;
  /** datos crudos por equipo, incluido el del equipo propio (sintetizado según presupuesto y especialidad) */
  raw: Record<TeamId, RawTeam>;
  /** equipo creado por el jugador, si lo hay */
  customTeam?: TeamId;
}

export interface Subsystem {
  /** Partida nueva: el núcleo ya creó equipos, pilotos, staff, motoristas, calendario y reglamento con valores neutros válidos. */
  init(s: GameState, ctx: InitContext): void;
  /** Todos los días, con s.date ya en el día nuevo. */
  onDay?(s: GameState): void;
  /** Todos los lunes (después de onDay). */
  onWeek?(s: GameState): void;
  /** El día 1 de cada mes (después de onDay y onWeek). */
  onMonth?(s: GameState): void;
  /**
   * Terminó una sesión. El núcleo YA aplicó: s.season.rounds[i].results, puntos y tablas, estadísticas de carrera del piloto, puntos de
   * penalización, desgaste de PU y caja (cars[].puPool / gearboxWear), juegos de neumáticos, conocimiento de puesta a punto y de circuito, récords.
   */
  onSessionDone?(s: GameState, r: SessionResult): void;
  /** Terminó el fin de semana (después de la carrera y su informe). La fecha cerrada es s.season.rounds[s.season.current - 1]. */
  onRoundDone?(s: GameState): void;
  /** Lunes posterior a la última carrera: tablas finales listas, s.archive ya tiene el año. Premios, balance, objetivos cumplidos. */
  onSeasonEnd?(s: GameState): void;
  /** 1 de enero: s.year, s.season y s.regs ya son los del año nuevo. tech estrena auto; people activa nextContract y completa asientos. */
  onSeasonStart?(s: GameState): void;
  /** Evento de s.events cuyo type empieza con el prefijo de la carpeta ('tech:', 'people:', 'business:', 'world:'). */
  onEvent?(s: GameState, e: ScheduledEvent): void;
  /** El jugador cambió de equipo (oferta aceptada o despido y nuevo trabajo). */
  onPlayerTeamChange?(s: GameState, from: TeamId | null, to: TeamId): void;
  /** Sustitución de piloto en un asiento a mitad de temporada (lesión, suspensión, despido): el asiento ya cambió. */
  onSeatChange?(s: GameState, team: TeamId, car: 0 | 1, out: DriverId | null, inn: DriverId | null): void;
}
