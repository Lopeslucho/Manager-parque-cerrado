import { alMuro } from './g2.mjs'; import { saltar } from './g5.mjs';
export default async (x) => {
  const { p, shot, log } = x; await alMuro(x); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 });
  log(await p.evaluate(() => JSON.stringify(vivo.mios.map((i) => vivo.plan(i)?.stints.map((s) => s.kind + s.endLap)))));
  await saltar(p, 10); await saltar(p, 14); const n = await p.evaluate(() => { const m = vivo.reg.momentos; return JSON.stringify(m.map((q) => [q.ev.type, q.lap, q.cars, q.n])); }); log(n.slice(0, 700));
  await p.click('.car-lado .solapas >> text=Radio'); await p.waitForTimeout(400); await p.click('text=Verlo de nuevo >> nth=0'); await p.waitForTimeout(2500); await shot('rep'); log(await p.evaluate(() => JSON.stringify({ ...vivo.rep.getState(), m: vivo.rep.getState().m?.ev.type })));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400); log('sale con escape', await p.evaluate(() => vivo.rep.getState().m === null)); await p.keyboard.press('?'); await p.waitForTimeout(400); await shot('teclas');
};
