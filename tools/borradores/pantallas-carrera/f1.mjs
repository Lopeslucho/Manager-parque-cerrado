// recorre el fin de semana hasta `hasta` con quickSession y abre #finde
export const finde = async ({ p, abrir }, hasta = 'FP1') => {
  await abrir(); const e = await p.evaluate(async (hasta) => { const A = await import('/src/app/api.ts'); await A.loadApi(); const api = A.api, { quickSession } = await import('/src/core/mgmt/api.ts'); const g = pc.useApp.getState().game; for (let i = 0; i < 20 && !g.weekend; i++) if (!api.startWeekend(g).ok) api.advanceDay(g); while (g.weekend && g.weekend.nextSession !== hasta && !(hasta === 'fin' && g.weekend.stage === 'debrief')) api.applySession(g, quickSession(api.buildSession(g, g.weekend.nextSession, null))); return [g.date, g.weekend?.nextSession, g.weekend?.stage].join(' '); }, hasta);
  await p.evaluate(() => { location.hash = '#correo'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#finde'; }); await p.waitForSelector('.fin-reco', { timeout: 20000 }); await p.waitForTimeout(1200); return e;
};
export default async (x) => {
  const { p, shot, log } = x; log(await finde(x)); await shot('f-previa'); await p.click('.fin-cinta button >> nth=3'); await p.waitForTimeout(300); await shot('f-tanda');
  for (const [t, n] of [['Puesta a punto', 'puesta'], ['Plan de carrera', 'plan'], ['ratos libres', 'jefe'], ['Novedades', 'parrilla']]) { await p.click(`.solapas >> text=${t}`); await p.waitForTimeout(n === 'plan' ? 3500 : 600); await shot('f-' + n); }
};
