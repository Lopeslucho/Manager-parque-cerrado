import { abrir } from './lib.mjs';
const { p, ir, foto, ancho, fin } = await abrir('pc', { perfil: 'williams' }); await ir('#titulo', 1000); await p.click('.tit-seguir'); await p.waitForSelector('.avz-btn'); await p.waitForTimeout(500);
const donde = () => p.evaluate(() => location.hash);
// recorrido y fijadas
await p.click('.riel-lista >> text=Calendario'); await p.waitForTimeout(400); await p.click('.cal-fila:has-text("Mónaco")'); await p.waitForTimeout(400); await p.keyboard.press('p'); await p.waitForTimeout(300);
await p.click('.riel-lista >> text=Correo'); await p.waitForTimeout(500); await p.click('[aria-label="Fijar esta pantalla"]'); const l = [await donde()];
await p.click('[aria-label=Volver]'); await p.waitForTimeout(300); l.push(await donde()); await p.click('[aria-label=Volver]'); await p.waitForTimeout(300); l.push(await donde()); await p.click('[aria-label=Adelante]'); await p.waitForTimeout(300); l.push(await donde()); console.log('recorrido', l.join(' → ')); console.log('fijadas', (await p.innerText('.fijadas')).replace(/\n+/g, ' | '));
await p.click('.fijadas >> text=Correo'); await p.waitForTimeout(400); console.log('fijada lleva a', await donde());
// comparar desde la ficha
await p.click('.riel-lista >> text=Escritorio'); await p.waitForTimeout(700); await p.evaluate(() => { location.hash = '#correo'; }); await p.waitForTimeout(600);
const n = p.locator('main .entidad').first(); console.log('nombre', await n.innerText()); await n.hover(); await p.waitForSelector('.ficha-caja .btn', { timeout: 5000 }); await p.click('.ficha-caja .btn'); await p.waitForSelector('.cmp'); await p.waitForTimeout(400); await foto('cmp'); console.log(await p.innerText('.cmp-frase')); await p.keyboard.press('Escape');
// avanzar y ver qué cambió
await p.evaluate(() => { location.hash = '#escritorio'; }); await p.waitForTimeout(500);
for (let i = 0; i < 3; i++) { const b = p.locator('.avz-btn'); const t = await b.innerText(); if (/respuesta/i.test(t)) { await b.click(); await p.waitForTimeout(700); const o = p.locator('.opcs button').first(); if (await o.count()) { await o.click(); await p.click('button:has-text("Decidir")'); await p.waitForTimeout(500); } } else { await b.click(); await p.waitForFunction(() => !document.querySelector('.dias.es-corriendo'), null, { timeout: 40000 }); await p.waitForTimeout(500); break; } }
await foto('dias'); console.log('cambios', (await p.innerText('.dias .cambios').catch(() => 'nada')).replace(/\n+/g, ' | ')); await p.keyboard.press('Escape'); await p.evaluate(() => { location.hash = '#escritorio'; }); await p.waitForTimeout(900); await foto('esc-cambios', true); console.log(await ancho());
await fin();
