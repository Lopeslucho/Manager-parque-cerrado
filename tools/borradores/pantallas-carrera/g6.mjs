import { alMuro } from './g2.mjs';
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x, 'FP1'); await shot('fp-0'); await p.click('.car-antes .btn-primary'); await p.click('.car-vel button >> nth=5');
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(3000); if (i === 3) await shot('fp-1'); if (i % 3 === 0) log(JSON.stringify(await est()), await p.evaluate(() => JSON.stringify(vivo.mios.map((i) => [vivo.auto(i).status, vivo.garaje.getState().cola[i].length, vivo.garaje.getState().hechas[i].length])))); }
  await shot('fp-2'); await p.click('.car-salto .btn-ic'); await p.click('text=Hasta la bandera'); await p.waitForSelector('.car-final', { timeout: 60000 }); await p.waitForTimeout(400); await shot('fp-3'); await p.click('.car-final .btn-primary'); await p.waitForTimeout(500);
  log(await p.evaluate(() => { const g = pc.useApp.getState().game, w = g.weekend; return JSON.stringify([location.hash, w.done, w.practiceGain]); }));
};
