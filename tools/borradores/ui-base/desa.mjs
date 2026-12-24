import { abrir } from './lib.mjs';
const z = process.argv[2] ?? 'pc';
const { p, ir, foto, ancho, fin } = await abrir(z, { perfil: 'desafio-' + z }); await ir('#titulo', 1200);
await p.click('.tit-menu >> text=Desafíos'); await p.waitForSelector('.dsf-lista'); await p.waitForTimeout(900); await foto('dsf-lista', z === 'm'); console.log(await ancho());
await p.click('.dsf-lista >> text=La caja vacía'); await p.waitForTimeout(900); await foto('dsf-caja', true); console.log(await ancho());
await p.fill('.dsf-nombre input', 'Vera Lamas'); await p.click('button:has-text("Empezar con")'); await p.waitForSelector('.esc, .avz-btn', { timeout: 20000 }); await p.waitForTimeout(1500); await foto('dsf-esc', z === 'm'); console.log(await ancho());
console.log(await p.evaluate(() => { const s = window.pc.useApp.getState().game; return JSON.stringify([s.mode, s.scenario, s.manager.name, s.teams[s.playerTeam].finance.cashM, s.manager.background]); }));
await fin();
