import { alMuro } from './g2.mjs';
export const saltar = async (p, n) => { await p.evaluate(async (n) => { const L = vivo.loop, fin = vivo.cuadro.lap + n; for (let k = 0; k < 60 && vivo.cuadro.lap < fin && !vivo.sim.finished; k++) { const d = L.ui.getState().decision; if (d) L.decide(d.id, d.recommended ?? d.options[0].id); await L.jumpLaps(Math.max(1, fin - vivo.cuadro.lap)); } L.pause(); }, n); };
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 }); await saltar(p, 14); log(await est()); await p.waitForTimeout(500);
  for (const t of ['Estrategia', 'Ritmo', 'Vueltas', 'Clima']) { await p.click(`.car-lado .solapas >> text=${t}`); await p.waitForTimeout(700); if (t === 'Estrategia') { await p.click('.car-ysi .btn >> nth=0'); await p.waitForTimeout(700); } await shot('lado-' + t); }
  await p.click('.car-t-cab >> text=Gomas'); await p.click('.car-vista >> text=Diferencias'); await p.waitForTimeout(500); await p.click('.car-auto .btn-primary'); await p.waitForTimeout(1200); await shot('parar');
};
