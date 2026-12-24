import { alMuro } from './g2.mjs';
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 });
  await p.click('.car-salto .btn-ic'); await p.click('text=Hasta la bandera'); await p.waitForSelector('.car-final', { timeout: 90000 }); await p.waitForTimeout(300);
  log(await p.evaluate(() => { const r = vivo.sim.result(), f = vivo.cuadro; return r.classification.map((c) => `${c.pos} ${vivo.codigo(c.idx)} fpos${f.cars[c.idx].pos} t${c.time.toFixed(1)} gap${c.gap.toFixed(1)} ld${c.lapsDown} pen${c.penaltyS} fpen${f.cars[c.idx].penaltyS} ${c.status} v${c.laps}`).join('\n') + '\n' + r.events.filter((e) => e.type === 'penalty').map((e) => e.lap + ' ' + e.car + JSON.stringify(e.data)).join('\n'); }));
};
