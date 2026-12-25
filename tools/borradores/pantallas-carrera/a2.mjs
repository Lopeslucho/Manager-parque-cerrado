import { finde } from './f1.mjs';
export default async (x) => {
  const { p, shot, log, est } = x; log(await finde(x, 'RACE')); log('boton', await p.innerText('.avz-btn')); await p.click('.avz-mas'); await p.waitForTimeout(200); log((await p.innerText('.avz-menu')).replace(/\n/g, ' / ')); await p.keyboard.press('Escape'); await p.click('.avz-btn'); await p.waitForSelector('.car-antes .btn-primary', { timeout: 60000 }); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo?.cuadro.phase === 'running', null, { timeout: 30000 });
  await p.evaluate(async () => { for (let k = 0; k < 40 && vivo.cuadro.lap < 20; k++) { const d = vivo.loop.ui.getState().decision; if (d) vivo.loop.decide(d.id, d.recommended ?? d.options[0].id); await vivo.loop.jumpLaps(3); } const d = vivo.loop.ui.getState().decision; if (d) vivo.loop.decide(d.id, d.recommended ?? d.options[0].id); vivo.loop.play(); });
  await p.click('.car-lado .solapas >> text=Estrategia'); await p.waitForTimeout(2500); await p.evaluate(() => { const e = document.querySelector('.car-est'); e.scrollTop = 1e4; }); await p.waitForTimeout(300); await shot('a2');
  await p.click('.car-salto .btn-ic'); await p.waitForTimeout(200); await p.click('text=Hasta la bandera'); await p.waitForSelector('.car-final', { timeout: 120000 }); await p.waitForTimeout(500); await shot('a2-final'); log((await p.innerText('.car-final')).replace(/\n/g, ' / '));
  await p.click('.car-final .btn-primary'); await p.waitForTimeout(900); await shot('a2-inf'); log('boton', await p.innerText('.avz-btn'));
};
