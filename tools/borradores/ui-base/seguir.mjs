import { abrir } from './lib.mjs';
const [, , team = 'williams', n = '5'] = process.argv;
const { p, ir, foto, fin } = await abrir('pc', { perfil: team }); await ir('#titulo', 1500);
await foto('tit-cont'); console.log((await p.innerText('.tit-seguir')).replace(/\n/g, ' | ')); await p.click('.tit-seguir'); await p.waitForSelector('.avz-btn', { timeout: 30000 });
const est = () => p.evaluate(() => { const g = window.pc.useApp.getState(); return [g.game.date, g.game.inbox.filter((i) => i.choices?.length && !i.chosen).length, !!g.lastSaved].join(' '); });
console.log('abierta', await est());
for (let i = 0; i < Number(n); i++) {
  const pend = await p.evaluate(() => window.pc.useApp.getState().game.inbox.filter((i) => i.choices?.length && !i.chosen).length);
  if (pend) { if (await p.locator('.dias .btn-ic').count()) await p.click('.dias .btn-ic'); await p.keyboard.press('c'); await p.waitForSelector('.cor-decidir .opc'); if (i < 2) await foto(`real-${i}-a`); await p.click('.cor-decidir .opc >> nth=1'); if (i < 2) await foto(`real-${i}-b`); console.log('  pregunta:', (await p.innerText('.cor-texto > h1, .hoja-tit')).slice(0, 80), '|', (await p.innerText('.cor-decidir footer p').catch(() => '')).slice(0, 120)); await p.click('.cor-decidir .opcs footer .btn'); await p.waitForTimeout(700); if (i < 2) await foto(`real-${i}-c`); console.log('  después:', (await p.innerText('.cor-decidir.es-hecha').catch(() => 'NO QUEDÓ HECHA')).replace(/\n/g, ' | ').slice(0, 260)); continue; }
  const t = (await p.innerText('.avz-btn')).replace(/\n/g, ' | '); if (/circuito/i.test(t)) { console.log('llegó', t); break; }
  await p.click('.avz-btn'); await p.waitForFunction(() => !document.querySelector('.avz.es-corriendo'), null, { timeout: 40000 }); await p.waitForTimeout(300); console.log('avanza:', t, '→', await est());
}
await p.waitForTimeout(3500); await fin();
