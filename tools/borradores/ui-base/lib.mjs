import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
const V = { pc: [1440, 900], m: [390, 844], xs: [360, 740], mid: [1024, 768], hd: [1920, 1080] };
process.on('uncaughtException', (e) => { console.log('FALLA', String(e.message).split('\n')[0]); process.exit(1); });
process.on('unhandledRejection', (e) => { console.log('FALLA', String(e.message).split('\n').slice(0, 3).join(' ')); process.exit(1); });
export async function abrir(z = 'pc', o = {}) {
  const [width, height] = V[z], mob = z === 'm' || z === 'xs';
  const op = { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--renderer-process-limit=1'] };
  const ctx = { viewport: { width, height }, isMobile: mob, hasTouch: mob, locale: 'es-AR' };
  const b = o.perfil ? null : await chromium.launch(op), c = o.perfil ? await chromium.launchPersistentContext(`/tmp/claude-0/s/446207330628/scratchpad/interfaz/perfil-${o.perfil}`, { ...op, ...ctx, acceptDownloads: true }) : await b.newContext(ctx), p = c.pages()[0] ?? await c.newPage(), errs = [];
  p.setDefaultTimeout(o.t ?? 25000);
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 500)));
  const listo = () => p.waitForFunction(() => !document.getElementById('arranque') && !document.querySelector('.cargando') && document.getElementById('raiz')?.children.length, null, { timeout: 60000 }).catch(() => errs.push('NO CARGÓ'));
  const ir = async (url, ms = 900) => { await p.goto('http://localhost:5317/' + url, { waitUntil: 'load' }); await listo(); await p.waitForTimeout(ms); };
  const foto = async (n, full) => { await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/claude-0/s/446207330628/scratchpad/interfaz/shots/${n}-${z}.png`, fullPage: !!full }); console.log('foto', n, z, new URL(p.url()).hash); };
  const ancho = () => p.evaluate(() => { const w = document.documentElement.clientWidth; return document.documentElement.scrollWidth > w ? 'DESBORDE ' + document.documentElement.scrollWidth : 'ancho ok'; });
  const fin = async () => { if (errs.length) console.log('ERRORES\n' + [...new Set(errs)].slice(0, 8).join('\n')); else console.log('consola limpia'); await (b ?? c).close(); };
  return { b, c, p, errs, ir, foto, ancho, listo, fin };
}
