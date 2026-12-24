import { abrir } from './lib.mjs';
const { p, ir, foto, fin } = await abrir('pc', { perfil: 'desafio-pc' });
for (const h of ['cargar', 'opciones', 'desafios', 'creditos']) { await ir('#' + h, 700); console.log('sin partida', h, 'fuera', await p.locator('.fuera').count(), 'riel', await p.locator('.riel').count()); }
await ir('#titulo', 900); await p.click('.tit-seguir'); await p.waitForSelector('.avz-btn'); await p.evaluate(() => { window.pc.useApp.getState().game.settings.rookieHelp = true; });
for (const h of ['cargar', 'opciones', 'desafios', 'creditos']) { await p.evaluate((x) => { location.hash = '#' + x; }, h); await p.waitForTimeout(900); console.log('con partida', h, 'fuera', await p.locator('.fuera').count(), 'riel', await p.locator('.riel').count()); if (h === 'desafios') await foto('dsf-curso'); }
await p.evaluate(() => { location.hash = '#escritorio'; }); await p.waitForTimeout(700); console.log('globo correo', await p.locator('.riel .globo').first().innerText());
// medalla: se simula el cierre ganado y se mira que quede en el aparato
await p.evaluate(() => { const A = window.pc.useApp, g = A.getState().game; g.scenario.status = 'won'; g.scenario.medal = 'silver'; A.setState((s) => ({ rev: s.rev + 1 })); }); console.log('medallas', await p.evaluate(() => JSON.parse(localStorage.getItem('pc:prefs')).medals));
await fin();
