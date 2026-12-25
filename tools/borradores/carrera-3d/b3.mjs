import { inf, salta, foto, entrar } from './b1.mjs'; import { cuadros } from './b2.mjs';
export default async (x) => {
  const { p, shot, log } = x; await entrar(x); await p.evaluate(() => camara3d({ vista: 'circuito' }));
  log(await salta(p, '(ev, f) => vivo.mios.some((i) => f.cars[i].status === "pitEntry" && f.lap > 1)')); 
  // hasta 45 m del cajón, a paso del motor
  log(await p.evaluate(async () => { const P = vivo.geom.pit, i = vivo.mios.find((i) => vivo.sim.frame().cars[i].pitS >= 0), caja = vista3d.anim.garageOf(i); let n = 0; while (n++ < 600) { const c = vivo.sim.frame().cars[i]; if (P.boxS[caja % P.boxS.length] - c.pitS < 45) break; vivo.sim.step(0.1); vivo.sim.drainEvents(); } const c = vivo.sim.frame().cars[i]; vivo.foco.setState({ car: i }); vivo.loop.pull(true); vivo.loop.viewT = vivo.sim.time; return JSON.stringify([vivo.codigo(i), c.pitS, P.boxS[caja % P.boxS.length], c.status, c.v]); }));
  await p.evaluate(() => camara3d({ vista: 'ambos', modo: 'tv' })); log('c', await cuadros(p, 8), await inf(p)); await foto(p, shot, 'e1-entra');
  for (let k = 0; k < 12; k++) { log('c', await cuadros(p, 6), await inf(p)); if (await p.evaluate(() => vivo.mios.some((i) => vivo.cuadro.cars[i].status === 'pitBox'))) break; }
  await cuadros(p, 8); await foto(p, shot, 'e2-parado'); await p.evaluate(() => { vista3d.rig.pitView = 0; camara3d({ modo: 'pit', sigue: vivo.foco.getState().car }); }); await cuadros(p, 3); log(await inf(p)); await foto(p, shot, 'e3-boxes');
};
