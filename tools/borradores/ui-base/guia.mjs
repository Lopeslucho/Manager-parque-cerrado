import { abrir } from './lib.mjs';
const z = process.argv[2] ?? 'pc';
const { p, ir, foto, ancho, fin } = await abrir(z, { perfil: 'desafio-' + z }); await ir('#titulo', 1000); await p.click('.tit-seguir'); await p.waitForSelector('.esc'); await p.waitForTimeout(800);
await p.evaluate(() => { const P = window.pc.useApp.getState().game; P.settings.rookieHelp = true; location.hash = '#opciones/partida'; }); await p.waitForTimeout(500);
await p.evaluate(() => { location.hash = '#calendario'; });
const t0 = Date.now(); await p.waitForSelector('.guia', { timeout: 60000 }); console.log('apareció a los', Math.round((Date.now() - t0) / 1000), 's:', await p.innerText('.guia')); await p.waitForTimeout(400); await foto('guia'); console.log(await ancho());
await p.click('.guia .btn-primary'); await p.waitForTimeout(600); console.log('fue a', p.url().split('#')[1], 'quedan', await p.locator('.guia').count());
// segundo intento fallido
const run = () => p.evaluate(() => { const m = window.pc; m.run((a, s) => ({ ok: false, reason: 'No hay caja para eso.' })); }); 
if (await p.evaluate(() => !!window.pc.run)) { await run(); await p.waitForTimeout(300); console.log('tras 1:', await p.locator('.guia').count()); await run(); await p.waitForTimeout(400); console.log('tras 2:', await p.innerText('.guia').catch(() => 'nada')); await p.click('text=No me ayudes más'); await p.waitForTimeout(300); console.log('ayuda', await p.evaluate(() => window.pc.useApp.getState().game.settings.rookieHelp), await p.locator('.guia').count()); }
await fin();
