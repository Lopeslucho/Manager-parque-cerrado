import { abrir } from './lib.mjs';
for (const z of ['xs', 'pc']) { const { p, ir, ancho, foto, fin } = await abrir(z); await ir('?muestra=alpine#escritorio', 900);
  for (const h of ['escritorio', 'correo', 'calendario', 'opciones', 'cargar', 'desafios/dos-novatos', 'creditos', 'auto', 'desarrollo', 'mercado', 'finde', 'agenda']) { await p.evaluate((x) => { location.hash = '#' + x; }, h); await p.waitForTimeout(800); const a = await ancho(); if (a !== 'ancho ok') console.log(z, h, a); if (z === 'xs' && h === 'desarrollo') await foto('humo-des'); }
  console.log(z, 'recorridas 12'); await fin(); }
