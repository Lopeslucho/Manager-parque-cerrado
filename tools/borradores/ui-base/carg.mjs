import { abrir } from './lib.mjs';
for (const z of ['m', 'hd']) { const { p, ir, ancho, foto, fin } = await abrir(z, { perfil: 'desafio-' + (z === 'm' ? 'm' : 'pc') }); await ir('#cargar', 900); await foto('cargar'); console.log(await ancho());
  if (z === 'hd') { await p.evaluate(() => { location.hash = '#titulo'; }); await p.waitForTimeout(600); await p.click('.tit-seguir'); await p.waitForSelector('.avz-btn'); await p.evaluate(() => { location.hash = '#carrera/simulacro'; }); await p.waitForTimeout(7000); await foto('simulacro'); console.log('simulacro:', (await p.innerText('body')).replace(/\n+/g, ' | ').slice(0, 260)); }
  await fin(); }
