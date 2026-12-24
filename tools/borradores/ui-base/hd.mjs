import { abrir } from './lib.mjs';
const { p, ir, foto, ancho, fin } = await abrir('hd');
for (const [n, h] of [['escritorio', 'escritorio'], ['correo', 'correo'], ['opciones', 'opciones/delegar'], ['calendario', 'calendario']]) { await ir('?muestra=cadillac#' + h, 900); await foto('hd-' + n); console.log(await ancho()); }
await fin();
