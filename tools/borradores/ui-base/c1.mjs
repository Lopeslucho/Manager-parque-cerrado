import { abrir } from './lib.mjs';
const z = process.argv[2] ?? 'pc';
const { p, ir, foto, ancho, fin } = await abrir(z); await ir('?muestra=alpine#correo');
await foto('cor-1'); console.log(await ancho());
if (z === 'm') { await p.click('.cor-fila >> nth=0'); await p.waitForTimeout(500); await foto('cor-2', true); console.log(await ancho()); }
else { await p.click('.cor-fila >> nth=1'); await p.waitForTimeout(700); await foto('cor-2');
  await p.click('.cor-fila:has-text("Telvanta pide") >> nth=0'); await p.waitForTimeout(500); await foto('cor-3'); }
await fin();
