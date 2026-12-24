export default async ({ p, shot, log, abrir, est }) => {
  await abrir(); log(await p.evaluate(() => { const g = pc.useApp.getState().game; return [g.date, g.weekend?.round, g.season.rounds.find((r) => r.status !== 'done')?.dates]; }));
  // avanza hasta el fin de semana con la API que usa la interfaz
  await p.evaluate(async () => { const { api } = await import('/src/app/api.ts'), g = pc.useApp.getState().game; for (let i = 0; i < 20 && !g.weekend; i++) { if (api.startWeekend(g).ok) break; api.advanceDay(g); } const { quickSession } = await import('/src/core/mgmt/api.ts'); for (const k of g.weekend.sessions) if (k !== 'RACE') api.applySession(g, quickSession(api.buildSession(g, k, null))); pc.useApp.setState((s) => ({ rev: s.rev + 1 })); pc.navigate('finde'); });
  await p.waitForTimeout(800); await shot('finde'); await p.click('text=Al muro'); await p.waitForSelector('.car', { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1200); await shot('antes'); log(await est());
  await p.click('.car-antes .btn'); await p.waitForTimeout(6000); await shot('largada'); log(await est());
};
