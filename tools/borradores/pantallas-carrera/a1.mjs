import { alMuro } from './g2.mjs';
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 });
  await p.evaluate(async () => { for (let k = 0; k < 40 && vivo.cuadro.lap < 14; k++) { const d = vivo.loop.ui.getState().decision; if (d) vivo.loop.decide(d.id, d.recommended ?? d.options[0].id); await vivo.loop.jumpLaps(3); } const d = vivo.loop.ui.getState().decision; if (d) vivo.loop.decide(d.id, d.recommended ?? d.options[0].id); vivo.loop.play(); });
  await p.waitForTimeout(2500); await shot('a1'); log(JSON.stringify(await est())); log(await p.evaluate(() => JSON.stringify([...vivo.muro.entries()])));
  await p.click('.car-lado .solapas >> text=Estrategia'); await p.waitForTimeout(1300); await shot('a1-est');
};
