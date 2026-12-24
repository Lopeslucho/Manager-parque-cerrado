import { alMuro } from './g2.mjs';
export default async (x) => {
  const { p, shot, log, est } = x; await alMuro(x); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 }); await p.waitForTimeout(500);
  log(await p.evaluate(() => vivo.cuadro.cars.map((c) => vivo.codigo(c.idx) + ' ' + c.fuelDelta.toFixed(1) + '/' + c.fuelKg.toFixed(0)).join(' ')));
  await p.click('.car-salto .btn-ic'); await p.waitForTimeout(200); await shot('menu'); await p.click('text=Hasta la bandera'); await p.waitForTimeout(2500); await shot('salto'); await p.waitForSelector('.car-final', { timeout: 90000 }); await p.waitForTimeout(600); await shot('final'); log(await est());
  await p.click('.car-final .btn-primary'); await p.waitForTimeout(700); await shot('informe'); log(await p.evaluate(() => { const g = pc.useApp.getState().game; return [location.hash, g.date, g.weekend?.stage, !!g.weekend?.liveSave, g.teams.alpine ? g.season.teams.find((t) => t.id === 'alpine').points : 0]; }));
  await p.click('text=Volver a la fábrica'); await p.waitForTimeout(900); await shot('fabrica'); log(await p.evaluate(() => { const g = pc.useApp.getState().game; return [location.hash, g.date, g.weekend, g.season.current]; }));
};
