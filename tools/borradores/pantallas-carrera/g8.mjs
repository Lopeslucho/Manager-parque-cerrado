import { alMuro } from './g2.mjs';
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x, 'Q'); await p.click('.car-antes .btn-primary'); await p.waitForTimeout(800); log(await est());
  await p.click('.car-auto .btn-primary'); await p.waitForTimeout(500); await shot('q-armar'); await p.click('.ventana footer .btn-primary, .ventana-pie .btn-primary'); await p.click('.car-auto >> nth=1 >> text=Lo maneja el ingeniero'); await p.click('.car-vel button >> nth=5');
  for (let i = 0; i < 26; i++) { await p.waitForTimeout(2500); const e = await est(); if (i % 3 === 0) log(JSON.stringify(e), await p.evaluate(() => JSON.stringify(vivo.mios.map((i) => [vivo.auto(i).status, vivo.auto(i).bestLap, vivo.auto(i).eliminated])))); if (i === 5) await shot('q-1'); if (e.fin) break; if (i === 12) await shot('q-2'); if (!e.juega && !e.fin) { log('parado', e.por); await p.click('.car-play').catch(() => {}); } }
  await shot('q-3'); await p.evaluate(() => vivo.loop.jumpToEnd()); await p.waitForSelector('.car-final', { timeout: 60000 }); await p.waitForTimeout(400); await shot('q-4');
};
