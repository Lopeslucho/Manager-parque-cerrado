import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
export const V = { pc: [1440, 900], m: [390, 844], xs: [360, 740], mid: [1024, 768], hd: [1920, 1080] };
export const DIR = '/tmp/claude-0/s/446207330628/scratchpad/pantallas-mundo';
export const open = async (z = 'pc') => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--renderer-process-limit=1'] });
  const [width, height] = V[z], mob = z === 'm' || z === 'xs', c = await b.newContext({ viewport: { width, height }, isMobile: mob, hasTouch: mob, locale: 'es-AR' }), p = await c.newPage(), errs = [];
  p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite/.test(m.text())) errs.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 500)));
  // mientras guion-prensa escribe, su módulo puede estar a medias: suplente sólo en este navegador
  if (process.env.SINPRENSA) await p.route(/content\/press\/index\.ts/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const PREGUNTAS=[];export const PRESS=[];' }));
  return { b, p, errs };
};
export const ready = async (p, q = '?muestra') => { await p.goto(`http://localhost:5317/${q}#titulo`, { waitUntil: 'load' }); await p.waitForFunction(() => !document.getElementById('arranque') && !document.querySelector('.cargando') && document.getElementById('raiz')?.children.length, null, { timeout: 60000 }); };
export const load = async (p, fx) => { const j = readFileSync(`${DIR}/fx/${fx}.json`, 'utf8'); await p.waitForFunction(() => !!window.pc); await p.evaluate((j) => { const g = JSON.parse(j); g.id = 'fx'; window.pc.useApp.setState((s) => ({ game: g, rev: s.rev + 1, dev: true })); window.pc.navigate('opciones', undefined, { force: true }); }, j); };
export const alive = (p) => p.evaluate(() => window.pc?.useApp.getState().game?.id === 'fx').catch(() => false);
export const go = async (p, r) => { await p.evaluate((r) => { const [a, ...b] = r.split('/'); window.pc.navigate(a, b.length ? b.join('/') : undefined, { force: true }); }, r); await p.waitForFunction(() => !document.querySelector('.cargando'), null, { timeout: 30000 }); await p.waitForTimeout(900); };
/** va a la pantalla y, si el servidor recargó la página, vuelve a cargar la partida */
export const visit = async (p, fx, r) => { for (let k = 0; k < 5; k++) { if (!(await alive(p))) { await ready(p, '').catch(() => 0); await load(p, fx).catch(() => 0); } await go(p, r).catch(() => 0); if (await alive(p)) return; await p.waitForTimeout(1200); } throw new Error('no se pudo abrir ' + r); };
