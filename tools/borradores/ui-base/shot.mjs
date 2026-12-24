// uso: node shot.mjs base etiqueta "ruta1,ruta2" [pc|m|xs|mid] [accionJS]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
const [,, tag, routes, sizes = 'pc,m', act = '', q = process.env.Q ?? 'muestra'] = process.argv;
const V = { pc: [1440, 900], m: [390, 844], xs: [360, 740], mid: [1024, 768], hd: [1920, 1080] };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--renderer-process-limit=1'] });
for (const z of sizes.split(',')) {
  const [width, height] = V[z];
  const c = await b.newContext({ viewport: { width, height }, isMobile: z === 'm' || z === 'xs', hasTouch: z === 'm' || z === 'xs', locale: 'es-AR' });
  const p = await c.newPage(); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 500)));
  for (const r of routes.split(',')) {
    await p.goto(`http://localhost:5317/${q ? '?' + q : ''}#${r}`, { waitUntil: 'load' }); await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => !document.getElementById('arranque') && !document.querySelector('.cargando') && document.getElementById('raiz')?.children.length, null, { timeout: 60000 }).catch(() => errs.push('NO CARGÓ')); await p.waitForTimeout(Number(process.env.W ?? 1500));
    if (act) { try { await p.evaluate(async (a) => { await (new Function('return (async()=>{' + a + '})()'))(); }, act); } catch (e) { errs.push('ACT ' + e); } await p.waitForTimeout(700); }
    const o = await p.evaluate(() => { const w = document.documentElement.clientWidth, bad = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > w + 1) { let q = e.parentElement, ok = false; while (q && q !== document.body) { const s = getComputedStyle(q); if (/auto|scroll|hidden|clip/.test(s.overflowX)) { ok = true; break; } q = q.parentElement; } if (!ok) bad.push(e.tagName + '.' + String(e.className?.baseVal ?? e.className).slice(0, 40) + ' ' + Math.round(r.right)); } } return { sw: document.documentElement.scrollWidth, w, bad: bad.slice(0, 5), h: document.documentElement.scrollHeight }; });
    await p.screenshot({ path: `${process.env.OUT}/${tag}-${r.replace(/\W/g, '_')}-${z}.png`, fullPage: !!process.env.FULL, timeout: 90000 });
    console.log(z, r, 'alto', o.h, o.sw > o.w ? 'DESBORDE ' + o.sw : 'ok', o.bad.join(' | '));
  }
  if (errs.length) console.log([...new Set(errs)].slice(0, 6).join('\n'));
  await c.close();
}
await b.close();
