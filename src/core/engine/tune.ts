/** Perillas de calibración estadística. Se ajustan con tools/balance/engine-report.ts contra calib2026.json y strategyStats.json. */
export const TUNE = {
  // adelantamientos
  /** s al de adelante desde donde se puede intentar; empuje máximo creíble (m/s²): rebufo + energía extra */ reachT: 0.85, passAcc: 2.8,
  passK: 0.12, passAdv: 2.7, passSkill: 0.012, attemptExtra: 0.5, /** cuánto cuenta en la pelea la diferencia de energía de los dos (1 = lo que vale en tiempo de vuelta) */ passMJ: 1,
  /** largada: dispersión de la reacción (s) y de la tracción, largada mala, lado sucio, y cuánto pesan los pases en la vuelta 1 */ launchReact: 0.03, launchGrip: 0.02, launchBad: 0.03, dirtySide: 0.004, lap1Pass: 0.35,
  /** separación (s) que busca el que va en fila: entre estos dos valores, cambiando a lo largo de la carrera */ headMin: 0.05, headMax: 0.75,
  // aire: pérdida de carga y rebufo según segundos al de adelante
  dirty: 0.125, dirtyTau: 0.85, slip: 0.38, slipTau: 1.2,
  // ruido de ritmo (en agarre): por vuelta y por curva
  lapNoise: 0.0042, cornerNoise: 0.006,
  /** forma del fin de semana en % de vuelta: equipo (con lo del circuito da el 0,30-0,40 real) y piloto */ dayTeam: 0.22, dayDriver: 0.1,
  /** qué parte de lo que le sobra se guarda un piloto en Q1 y Q2 */ qHold: 0.45,
  // errores por curva y reparto
  errRate: 1, wideP: 0.30, spinP: 0.055, crashP: 0.034,
  /** con la pista mojada, dirección de carrera usa menos el VSC: 38 % de las carreras contra 70 en seco (2019-26) */ wetVsc: 0.3,
  // fallas y toques
  mechRate: 1.55, contact: 2.6,
};
/**
 * Corrección por pista para que los pases del motor den los de verdad (mitad 2026, mitad 2019-25 a escala 2026: una sola carrera por pista es muy ruidosa).
 * Multiplica el índice sólo en la pelea; la estrategia usa el índice tal cual. Se rehace con engine-batch: los pases responden poco al factor (×20 da ×1,6), así que no hay que perseguir cada pista.
 */
export const PASS_FIT: Record<string, number> = {
  'albert-park': 0.12, shanghai: 0.83, suzuka: 0.16, miami: 0.13, montreal: 0.35, monaco: 0.12, barcelona: 0.2, 'red-bull-ring': 0.16, silverstone: 0.13, spa: 0.12, hungaroring: 0.6, zandvoort: 0.38, monza: 0.12, madring: 0.13, baku: 0.25, singapore: 0.24, cota: 0.97, mexico: 0.5, interlagos: 2.22, 'las-vegas': 3, lusail: 0.13, 'yas-marina': 0.24,
};
