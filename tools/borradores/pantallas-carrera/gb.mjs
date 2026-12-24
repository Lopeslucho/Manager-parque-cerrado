import { alMuro } from './g2.mjs'; import { saltar } from './g5.mjs';
export default async (x) => {
  const { p, log } = x; await alMuro(x); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 }); await saltar(p, 18);
  for (let k = 0; k < 10; k++) { await saltar(p, 1); log(await p.evaluate(() => { const i = vivo.mios[1], c = vivo.auto(i), n = vivo.sim.insight(i); return JSON.stringify([c.lap, c.tyre.set, c.tyre.age, +c.tyre.wear.toFixed(3), 'cae', n.tyreCliffLap, n.pitWindow, 'muro', vivo.muro.get(i).tyreCliffLap, vivo.caida(i)]); })); }
};
