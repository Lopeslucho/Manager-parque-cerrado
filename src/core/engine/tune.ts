/** Perillas de calibración estadística. Se ajustan con tools/balance/engine-report.ts contra calib2026.json y strategyStats.json. */
export const TUNE = {
  // adelantamientos
  /** s al de adelante desde donde se puede intentar; empuje máximo creíble (m/s²): rebufo + energía extra */ reachT: 0.85, passAcc: 2.8,
  passK: 0.26, passAdv: 2.7, passSkill: 0.012, attemptExtra: 0.5, /** cuánto cuenta en la pelea la diferencia de energía de los dos (1 = lo que vale en tiempo de vuelta) */ passMJ: 1,
  /** largada: dispersión de la reacción (s) y de la tracción, largada mala, lado sucio, y cuánto pesan los pases en la vuelta 1 */ launchReact: 0.03, launchGrip: 0.02, launchBad: 0.03, dirtySide: 0.004, lap1Pass: 0.35,
  // aire: pérdida de carga y rebufo según segundos al de adelante
  dirty: 0.125, dirtyTau: 0.85, slip: 0.30, slipTau: 0.6,
  // ruido de ritmo (en agarre): por vuelta y por curva
  lapNoise: 0.0042, cornerNoise: 0.006,
  /** forma del fin de semana en % de vuelta: equipo (con lo del circuito da el 0,30-0,40 real) y piloto */ dayTeam: 0.22, dayDriver: 0.1,
  /** qué parte de lo que le sobra se guarda un piloto en Q1 y Q2 */ qHold: 0.35,
  // errores por curva y reparto
  errRate: 1, wideP: 0.30, spinP: 0.055, crashP: 0.025,
  // fallas y toques
  mechRate: 1.42, contact: 2.4,
};
/**
 * Corrección por pista para que los pases del motor den los de verdad (mitad 2026, mitad 2019-25 a escala 2026: una sola carrera por pista es muy ruidosa).
 * Multiplica el índice sólo en la pelea; la estrategia usa el índice tal cual. Se rehace con engine-batch: los pases responden poco al factor (×20 da ×1,6), así que no hay que perseguir cada pista.
 */
export const PASS_FIT: Record<string, number> = {
  'albert-park': 0.47, shanghai: 2.89, suzuka: 0.96, miami: 1.56, montreal: 0.65, monaco: 0.32, barcelona: 0.64, 'red-bull-ring': 1.43, silverstone: 0.95, spa: 0.96, hungaroring: 2.02, zandvoort: 1.58, monza: 1.38, madring: 0.42, baku: 1.13, singapore: 0.81, cota: 1.67, mexico: 1.62, interlagos: 2.16, 'las-vegas': 3, lusail: 0.66, 'yas-marina': 1.32,
};
