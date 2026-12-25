import { salta, foto, entrar } from './b1.mjs'; import { cuadros } from './b2.mjs';
export default async (x) => {
  const { p, shot, log } = x; await entrar(x); await p.evaluate(() => camara3d({ vista: 'circuito' })); log(await salta(p, '(ev, f) => f.phase === "running" && f.lap >= 5'));
  await p.evaluate(() => camara3d({ vista: 'ambos', modo: 'onboard' })); await cuadros(p, 4); await foto(p, shot, 'k1'); log('desborde', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
};
