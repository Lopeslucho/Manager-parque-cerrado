// node ui.mjs <pc|hd|m> pantalla …   → visual/ui/<pantalla>-<z>.png
import { abrir } from '../interfaz/lib.mjs'; import { mkdirSync } from 'node:fs';
const [z, ...ps] = process.argv.slice(2), D = '/tmp/claude-0/s/446207330628/scratchpad/visual/ui'; mkdirSync(D, { recursive: true });
const x = await abrir(z, { t: 60000 });
for (const s of ps) { const [h, q = 'muestra=alpine'] = s.split('@'); await x.ir(h === 'titulo' ? '' : `?${q}#${h}`, h === 'titulo' ? 6000 : 2500); await x.p.waitForLoadState('networkidle').catch(() => {}); await x.p.screenshot({ path: `${D}/${h.replace(/\W/g, '_')}-${z}.png`, timeout: 60000 }); console.log(h, z, await x.ancho()); }
await x.fin();
