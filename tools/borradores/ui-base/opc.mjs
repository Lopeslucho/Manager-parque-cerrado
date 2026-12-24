import { abrir } from './lib.mjs';
const z = process.argv[2] ?? 'pc';
const { p, ir, foto, ancho, fin } = await abrir(z);
for (const t of (process.argv[3] ?? 'partida,delegar,avisos,imagen,acceso,datos').split(',')) { await ir(`?muestra=${process.argv[4] ?? 'alpine'}#opciones/${t}`, 300); await foto(`opc-${t}`, true); console.log(await ancho()); }
await fin();
