/** Perillas de calibración estadística. Se ajustan con tools/balance/engine-report.ts contra calib2026.json y strategyStats.json. */
export const TUNE = {
  // adelantamientos
  passK: 0.055, passAdv: 1.35, passSkill: 0.012, attemptExtra: 0.5,
  // aire: pérdida de carga y rebufo según segundos al de adelante
  dirty: 0.125, dirtyTau: 0.85, slip: 0.30, slipTau: 0.6,
  // ruido de ritmo (en agarre): por vuelta y por curva
  lapNoise: 0.0042, cornerNoise: 0.006,
  // errores por curva y reparto
  errRate: 1, wideP: 0.30, spinP: 0.055, crashP: 0.025,
  // fallas y toques
  mechRate: 1, contact: 1,
};
