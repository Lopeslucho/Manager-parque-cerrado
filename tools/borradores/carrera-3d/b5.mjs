import { inf, salta, foto, entrar } from './b1.mjs'; import { cuadros } from './b2.mjs';
const cam = (p) => p.evaluate(() => { const w = vista3d; return JSON.stringify([w.rig.mode, vivo.codigo(w.rig.target), document.querySelector('.car').className, document.querySelector('.car-vista [aria-checked=true]')?.textContent, document.querySelector('.car3-suelta')?.textContent]); });
export default async (x) => {
  const { p, shot, log } = x; await entrar(x); await p.evaluate(() => camara3d({ vista: 'circuito' }));
  log(await salta(p, '(ev, f) => f.phase === "running" && f.lap >= 4')); await p.keyboard.press('m'); await p.keyboard.press('m'); await p.waitForTimeout(500); log('M', await p.evaluate(() => document.querySelector('.car-vista [aria-checked=true]').textContent));
  await p.evaluate(() => camara3d({ vista: 'ambos' })); await cuadros(p, 5); log('tv', await cam(p), await inf(p)); await foto(p, shot, 'g1-tv');
  for (const k of ['h', 'j', 'o']) { await p.keyboard.press(k); await cuadros(p, 3); log(k, await cam(p)); if (k === 'h') await foto(p, shot, 'g2-heli'); }
  await p.click('.car-torre li >> nth=2'); await cuadros(p, 2); log('clic en la torre', await cam(p)); await p.click('.car3-rot-m button >> nth=1'); await cuadros(p, 2); log('siguiente', await cam(p));
  await p.keyboard.press('u'); await cuadros(p, 3); await p.keyboard.press('k'); await cuadros(p, 3); log('u k', await cam(p));
  // tocar un auto en la imagen
  const xy = await p.evaluate(() => { const r = vista3d.canvas.getBoundingClientRect(); for (const s of vista3d.states) { const o = vista3d.overlay(s.idx); if (s.visible && o.visible && o.dist < 200) { const q = s.pos.clone(); q.y += 0.4; q.project(vista3d.engine.camera); return [r.left + (q.x / 2 + .5) * r.width, r.top + (.5 - q.y / 2) * r.height, vivo.codigo(s.idx)]; } } return null; });
  if (xy) { await p.mouse.click(xy[0], xy[1]); await cuadros(p, 2); log('toqué', xy[2], await cam(p)); } await foto(p, shot, 'g3-ancha');
};
