import { abrir } from './lib.mjs';
const [, , z = 'pc', ps = ',monza,albert-park', t = 'alpine'] = process.argv;
const { p, ir, foto, ancho, fin } = await abrir(z);
for (const c of ps.split(',')) { await ir(`?muestra=${t}#calendario${c ? '/' + c : ''}`, 900); await foto(`cal-${c || 'inicio'}`, z === 'm' || process.env.FULL); console.log(await ancho()); }
await fin();
