/** Perillas de calibración estadística. Se ajustan con tools/balance/engine-report.ts contra calib2026.json y strategyStats.json. */
export const TUNE = {
  // adelantamientos
  /** s al de adelante desde donde se puede intentar; empuje máximo creíble (m/s²): rebufo + energía extra */ reachT: 0.85, passAcc: 2.8,
  passK: 0.185, passAdv: 2.7, passSkill: 0.012, attemptExtra: 0.5,
  // aire: pérdida de carga y rebufo según segundos al de adelante
  dirty: 0.125, dirtyTau: 0.85, slip: 0.30, slipTau: 0.6,
  // ruido de ritmo (en agarre): por vuelta y por curva
  lapNoise: 0.0042, cornerNoise: 0.006,
  /** forma del fin de semana en % de vuelta: equipo (con lo del circuito da el 0,30-0,40 real) y piloto */ dayTeam: 0.22, dayDriver: 0.1,
  // errores por curva y reparto
  errRate: 1, wideP: 0.30, spinP: 0.055, crashP: 0.025,
  // fallas y toques
  mechRate: 1.55, contact: 2.4,
};
