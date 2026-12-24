import { abrir } from './lib.mjs';
const { p, ir, foto, fin } = await abrir('m'); await ir('?muestra=ferrari#auto', 1200); await p.evaluate(() => { location.hash = '#calendario/albert-park'; }); await p.waitForTimeout(900);
const n = p.locator('.cal-autos p .entidad').nth(1); await n.click(); await p.waitForTimeout(700); console.log(await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.className + ' ' + d.innerHTML.slice(0, 900)).join('\n---\n'))); await foto('hoja'); await fin();
