import { inf, salta, foto, entrar } from './b1.mjs'; import { cuadros } from './b2.mjs';
export default async (x) => {
  const { p, shot, log } = x; await entrar(x, process.env.SES ?? 'Q'); await p.waitForTimeout(2000); log(await inf(p)); await foto(p, shot, 'f0-garaje'); await p.evaluate(() => { for (const car of vivo.mios) vivo.loop.command({ type: 'autoStrategy', car, on: true }); }); await p.evaluate(() => camara3d({ vista: 'circuito' }));
  log(await salta(p, '(ev, f) => vivo.mios.some((i) => f.cars[i].status === "track" && f.cars[i].v > 40)')); await p.evaluate(() => camara3d({ vista: 'ambos', modo: 'tv' })); log('c', await cuadros(p, 10), await inf(p)); await foto(p, shot, 'f1-vuelta');
  await p.evaluate(() => camara3d({ ancha: true, modo: 'cockpit' })); await cuadros(p, 4); log(await inf(p)); await foto(p, shot, 'f2-ancha');
  // fugas: salir y mirar lo que quedó en la placa
  await p.evaluate(() => { window.__w = vista3d; }); await p.evaluate(async () => { (await import('/src/app/router.ts')).navigate('finde', undefined, { force: true }); }); await p.waitForTimeout(1500);
  log('al salir', await p.evaluate(() => JSON.stringify({ m: __w.engine.renderer.info.memory, perdido: __w.engine.renderer.getContext().isContextLost(), lienzos: document.querySelectorAll('canvas').length, sucesos: vivo.oyentes.size, pintores: vivo.pintores.size })));
};
