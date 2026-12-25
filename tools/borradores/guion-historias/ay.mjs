import { abrir } from '/home/user/manager-parque-cerrado/tools/borradores/ui-base/lib.mjs';
const a = await abrir('pc'); const S = '/tmp/claude-0/s/446207330628/scratchpad/guion';
for (const [h, n] of [['finanzas/tope', 'finanzas'], ['desarrollo', 'desarrollo']]) { await a.ir(`?muestra=alpine#${h}`, 1800); const b = await a.p.$$('.termino, .btn-ayuda'); console.log(n, b.length); if (b[0]) { await b[0].click(); await a.p.waitForTimeout(500); await a.p.screenshot({ path: `${S}/ay-${n}.png` }); console.log(await a.p.$eval('dialog[open]', (e) => e.textContent)); } }
await a.fin();
