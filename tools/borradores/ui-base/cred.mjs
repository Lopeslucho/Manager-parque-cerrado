import { abrir } from './lib.mjs';
for (const z of ['pc', 'm']) { const { p, ir, foto, ancho, fin } = await abrir(z); await ir('#creditos', 700); await foto('creditos', true); console.log(await ancho()); if (z === 'pc') { await p.click('.crd summary'); await p.keyboard.press('Escape'); await p.waitForSelector('.tit-menu'); console.log('escape vuelve al menú'); } await fin(); }
