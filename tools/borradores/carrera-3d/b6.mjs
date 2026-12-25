import { inf, salta, foto, entrar } from './b1.mjs'; import { cuadros } from './b2.mjs';
export default async (x) => {
  const { p, shot, log } = x, n = process.env.N ?? 'h'; await entrar(x); await p.evaluate(() => camara3d({ vista: 'circuito' }));
  log(await salta(p, '(ev, f) => f.phase === "running" && f.lap >= 5')); await p.evaluate(() => camara3d({ vista: '3d', modo: 'chase' })); await cuadros(p, 4);
  const xy = await p.evaluate(() => { const r = vista3d.canvas.getBoundingClientRect(); for (const s of vista3d.states) { const o = vista3d.overlay(s.idx); if (s.visible && o.visible && o.dist < 200 && s.idx !== vista3d.rig.target) { const q = s.pos.clone(); q.y += 0.4; q.project(vista3d.engine.camera); return [r.left + (q.x / 2 + .5) * r.width, r.top + (.5 - q.y / 2) * r.height, vivo.codigo(s.idx), s.idx]; } } return null; });
  if (xy) { await p.mouse.click(xy[0], xy[1]); await cuadros(p, 2); log('toqué', xy[2], await p.evaluate(() => vivo.codigo(vista3d.rig.target))); }
  await foto(p, shot, n + '1-caza'); await p.evaluate(() => camara3d({ modo: 'tv', sigue: null })); await cuadros(p, 3); log(await inf(p)); await foto(p, shot, n + '2-tv'); await p.evaluate(() => camara3d({ modo: 'helicopter' })); await cuadros(p, 3); await foto(p, shot, n + '3-heli');
};
