import { abrir } from './lib.mjs';
for (const z of ['m']) {
  const { p, ir, foto, ancho, fin } = await abrir(z); await ir('?muestra=ferrari#auto', 1200);
  const abrirCmp = async (sel) => { const n = p.locator(sel).first(); if (z === 'm') { await n.click(); await p.waitForSelector('dialog[open] .ficha + .btn'); await p.click('dialog[open] .ficha + .btn'); } else { await n.hover(); await p.click('.ficha-caja .btn'); } await p.waitForSelector('.cmp'); await p.waitForTimeout(500); };
  await p.evaluate(() => { location.hash = '#calendario/albert-park'; }); await p.waitForTimeout(900);
  await abrirCmp('.cal-autos p .entidad >> nth=1'); await foto('cmp-eq'); console.log(await p.innerText('.cmp-frase')); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await abrirCmp('.cal-autos p .entidad >> nth=0'); await foto('cmp-pil'); console.log(await p.innerText('.cmp-frase')); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  if (z === 'm') { await p.click('.nav >> text=Más'); await p.waitForTimeout(400); await p.click('.fijar-aca'); await p.waitForTimeout(400); await foto('mas'); }
  console.log(await ancho()); await fin();
}
