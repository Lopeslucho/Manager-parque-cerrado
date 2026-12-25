/** Perillas de calibración estadística. Se ajustan con tools/balance/engine-report.ts contra calib2026.json y strategyStats.json. */
export const TUNE = {
  // adelantamientos
  /** s al de adelante desde donde se puede intentar; empuje máximo creíble (m/s²): rebufo + energía extra */ reachT: 0.85, passAcc: 2.8,
  passK: 0.26, passAdv: 2.7, passSkill: 0.012, attemptExtra: 0.5,
  // aire: pérdida de carga y rebufo según segundos al de adelante
  dirty: 0.125, dirtyTau: 0.85, slip: 0.30, slipTau: 0.6,
  // ruido de ritmo (en agarre): por vuelta y por curva
  lapNoise: 0.0042, cornerNoise: 0.006,
  /** forma del fin de semana en % de vuelta: equipo (con lo del circuito da el 0,30-0,40 real) y piloto */ dayTeam: 0.22, dayDriver: 0.1,
  // errores por curva y reparto
  errRate: 1, wideP: 0.30, spinP: 0.055, crashP: 0.025,
  // fallas y toques
  mechRate: 1.42, contact: 2.4,
};
/**
 * Corrección por pista para que los pases del motor den los de verdad (2026, llevado hacia el índice histórico `overtaking` porque es una sola carrera por pista).
 * Multiplica el índice sólo en la pelea; la estrategia usa el índice tal cual. Se rehace con engine-batch: factor nuevo = factor × objetivo / simulado.
 */
export const PASS_FIT: Record<string, number> = {
  'albert-park': 0.93, shanghai: 1.99, suzuka: 0.73, miami: 1.5, montreal: 1.1, monaco: 0.47, barcelona: 0.53, 'red-bull-ring': 1.02, silverstone: 1.12, spa: 1.06, hungaroring: 1.49, zandvoort: 1.2, monza: 1.56, madring: 0.6, baku: 1.32, singapore: 0.67, cota: 1.38, mexico: 1.57, interlagos: 1.94, 'las-vegas': 3.08, lusail: 0.59, 'yas-marina': 1.17,
};
