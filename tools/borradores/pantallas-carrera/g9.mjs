import { alMuro } from './g2.mjs'; import { saltar } from './g5.mjs';
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 });
  for (let k = 0; k < 8; k++) { await saltar(p, 3); log(await p.evaluate(() => JSON.stringify([vivo.cuadro.lap, vivo.mios.map((i) => [+vivo.auto(i).fuelDelta.toFixed(1), +vivo.nafta(i).toFixed(1), vivo.auto(i).stops, vivo.tramo(i), JSON.stringify(vivo.proxima(i)), vivo.reg.vueltas[i].length, vivo.reg.paradas.filter((q) => q.car === i).map((q) => q.lap + q.from + q.kind + (q.roja ? 'R' : '')).join()])]))); }
  await p.click('.car-lado .solapas >> text=Estrategia'); await p.waitForTimeout(700); await p.evaluate(async () => { vivo.loop.play(); for (let k = 0; k < 400 && !vivo.loop.ui.getState().decision; k++) { vivo.loop.setSpeed(32); await new Promise((r) => setTimeout(r, 100)); } }); await p.waitForTimeout(700); log(JSON.stringify(await est())); await shot('mecha');
};
