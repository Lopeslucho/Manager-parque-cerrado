import { abrir } from './lib.mjs';
const z = process.argv[2] ?? 'pc';
const { p, ir, foto, ancho, fin } = await abrir(z, { perfil: 'desafio-' + z }); await ir('#titulo', 1000); await p.click('.tit-seguir'); await p.waitForSelector('.avz-btn, .nav'); await p.waitForTimeout(600);
await p.evaluate(() => { const g = window.pc.useApp.getState().game; g.settings.rookieHelp = true; location.hash = '#calendario'; }); await p.waitForTimeout(700);
const fallar = () => p.evaluate(async () => { const m = await import(performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/src/app/store.ts'))); m.run(() => ({ ok: false, reason: 'No hay caja para eso.' })); });
await fallar(); await p.waitForTimeout(400); console.log('tras 1 fallo:', await p.locator('.guia').count()); await fallar(); await p.waitForTimeout(500); console.log('tras 2:', (await p.innerText('.guia')).replace(/\n+/g, ' | ')); await foto('guia2'); console.log(await ancho());
await p.click('text=No me ayudes más'); await p.waitForTimeout(300); console.log('ayuda prendida:', await p.evaluate(() => window.pc.useApp.getState().game.settings.rookieHelp), 'en pantalla:', await p.locator('.guia').count()); await fallar(); await fallar(); await p.waitForTimeout(400); console.log('apagada y falla de nuevo:', await p.locator('.guia').count());
await fin();
