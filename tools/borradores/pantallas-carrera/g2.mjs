// carrera entera en Baréin con clics
export const alMuro = async ({ p, abrir }, k = 'RACE') => {
  await abrir();
  await p.evaluate(async (k) => { const A = await import('/src/app/api.ts'); await A.loadApi(); const api = A.api, g = pc.useApp.getState().game; for (let i = 0; i < 20 && !g.weekend; i++) { if (api.startWeekend(g).ok) break; api.advanceDay(g); } const { quickSession } = await import('/src/core/mgmt/api.ts'); for (const q of g.weekend.sessions) { if (q === k) break; api.applySession(g, quickSession(api.buildSession(g, q, null))); } pc.useApp.setState((s) => ({ rev: s.rev + 1 })); pc.navigate('finde'); }, k);
  await p.waitForTimeout(500); await p.click('.pant-acc .btn-primary'); await p.waitForSelector('.car', { timeout: 60000 }); await p.waitForTimeout(700);
};
export const fps = (p, ms = 4000) => p.evaluate((ms) => new Promise((r) => { let n = 0, t0 = performance.now(), l = t0, peor = 0; const f = (t) => { n++; peor = Math.max(peor, t - l); l = t; if (t - t0 < ms) requestAnimationFrame(f); else r({ fps: +(n / ((t - t0) / 1000)).toFixed(1), peor: +peor.toFixed(0) }); }; requestAnimationFrame(f); }), ms);
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x); await shot('r0');
  await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo.cuadro.phase === 'running', null, { timeout: 30000 }); await p.waitForTimeout(9000); await shot('r1-largada'); log(await est(), await fps(p));
  await p.click('.car-vel button >> nth=5'); await p.waitForTimeout(300); let n = 0;
  await p.click('.car-vel button >> nth=5'); for (let i = 0; i < 105; i++) {
    const e = await est(); if (i % 6 === 0) log(JSON.stringify(e)); if (e.fin) break;
    if (e.dec) { await shot('dec' + n++); log('DECIDE', e.dec, await p.innerText('.car-dec h3')); await p.click('.car-dec .es-rec, .car-dec li button'); }
    else if (!e.juega && e.por) await p.click('.car-play').catch(() => {});
    if (i === 25) { await shot('r2-medio'); log('fps', await fps(p)); }
    await p.waitForTimeout(700);
  }
};
