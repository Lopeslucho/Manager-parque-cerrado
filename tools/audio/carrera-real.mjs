// carrera real de la partida de muestra, con clics desde «finde»; VEL = botón de velocidad
export default async (p) => {
  await p.evaluate(async () => { const A = await import('/src/app/api.ts'); await A.loadApi(); const api = A.api, g = pc.useApp.getState().game; for (let i = 0; i < 20 && !g.weekend; i++) { if (api.startWeekend(g).ok) break; api.advanceDay(g); } const { quickSession } = await import('/src/core/mgmt/api.ts'); for (const q of g.weekend.sessions) { if (q === 'RACE') break; api.applySession(g, quickSession(api.buildSession(g, q, null))); } pc.useApp.setState((s) => ({ rev: s.rev + 1 })); pc.navigate('finde'); });
  await p.waitForTimeout(700); await p.click('.pant-acc .btn-primary'); await p.waitForSelector('.car', { timeout: 60000 }); await p.waitForTimeout(1200);
  if (process.env.GRILLA) return; await p.click('.car-antes .btn-primary'); if (process.env.LARGADA) return; await p.waitForFunction(() => window.vivo.cuadro.phase === 'running', null, { timeout: 60000 });
  if (process.env.VEL) await p.click(`.car-vel button >> nth=${process.env.VEL}`);
};
