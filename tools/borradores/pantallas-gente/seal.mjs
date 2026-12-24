// uso: node shot.mjs etiqueta "pantalla/param,…" [pc,hd,m,xs] [fixture] [accionJS]   (FULL=1 para página entera)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
const [,, tag, routes, sizes = 'pc', fx = 'alpine-jul', act = ''] = process.argv;
const HERE = '/tmp/claude-0/s/446207330628/scratchpad/pantallas-gente', V = { pc: [1440, 900], m: [390, 844], xs: [360, 740], mid: [1024, 768], hd: [1920, 1080] };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1'] });
try {
  for (const z of sizes.split(',')) {
    const [width, height] = V[z], mob = z === 'm' || z === 'xs';
    const c = await b.newContext({ viewport: { width, height }, isMobile: mob, hasTouch: mob, locale: 'es-AR', reducedMotion: 'reduce' });
    const p = await c.newPage(), errs = [];
    p.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /glosario|consulta/.test(m.text()))) errs.push(m.text().slice(0, 500)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 600)));
    await p.route('**/__fx.json', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(`${HERE}/fx/${fx}.json`) }));
    await p.goto('http://localhost:5317/?muestra', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    await p.evaluate(async () => {
      const res = performance.getEntriesByType('resource').map((e) => e.name), url = (n) => res.find((r) => r.includes(n)) ?? n;
      const st = await import(url('/src/app/store.ts')), ap = await import(url('/src/app/api.ts')), rt = await import(url('/src/app/router.ts'));
      await ap.loadApi(); const g = await (await fetch('/__fx.json')).json();
      window.T = { st, ap, rt, s: g, run: st.run, api: ap.api, nav: (a, b) => rt.navigate(a, b, { force: true }), adv: (n = 1) => { const x = ap.api.advance(st.game(), n); st.bump(); return x; }, wait: (ms) => new Promise((r) => setTimeout(r, ms)), click: (t, sel = 'button') => { const e = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent !== null || x.closest('dialog[open]')).find((x) => x.textContent.trim().startsWith(t)); if (!e) throw new Error('sin botón: ' + t); e.click(); return true; } };
      st.openGame(g, { dev: true, go: 'escritorio' });
    });
    for (const r of routes.split(',')) {
      const [s, ...q] = r.split('/');
      await p.evaluate(([s, q]) => { window.T.nav('escritorio'); window.T.nav(s, q || undefined); scrollTo(0, 0); }, [s, q.join('/')]); await p.waitForTimeout(900);
      if (act) { try { const o = await p.evaluate(async (a) => await (new Function('return (async()=>{' + a + '})()'))(), act); if (o !== undefined) console.log('ACT →', JSON.stringify(o)?.slice(0, 1500)); } catch (e) { errs.push('ACT ' + e); } await p.waitForTimeout(700); }
      if (process.env.SEAL) { const h = p.locator('.precinto button, .precinto [role=button], [class*=precinto-tir]').first(); console.log('seal', await p.locator('[class^=precinto]').first().getAttribute('class')); await h.scrollIntoViewIfNeeded(); const q = await h.boundingBox(); await p.mouse.move(q.x + 10, q.y + q.height / 2); await p.mouse.down(); await p.waitForTimeout(2600); await p.mouse.up(); await p.waitForTimeout(2600); console.log('TRAS', JSON.stringify(await p.evaluate(() => { const d = window.T.s.drivers[window.__id]; return [window.__id, d.nextContract, location.hash, document.querySelector('h1')?.textContent, window.T.s.market.negotiations.filter((n) => n.target === window.__id).length]; }))); }
      const o = await p.evaluate(() => { const w = document.documentElement.clientWidth, bad = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > w + 1) { let q = e.parentElement, ok = false; while (q && q !== document.body) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(q).overflowX)) { ok = true; break; } q = q.parentElement; } if (!ok) bad.push(e.tagName + '.' + String(e.className?.baseVal ?? e.className).slice(0, 40) + ' ' + Math.round(r.right)); } } return { sw: document.documentElement.scrollWidth, w, bad: bad.slice(0, 5), h: document.documentElement.scrollHeight }; });
      const f = `${HERE}/shots/${tag}-${r.replace(/\W/g, '_')}-${z}.png`;
      await p.screenshot({ path: f, fullPage: !!process.env.FULL });
      console.log(z, r, 'alto', o.h, o.sw > o.w ? 'DESBORDE ' + o.sw : 'ok', o.bad.join(' | '));
    }
    if (errs.length) console.log([...new Set(errs)].slice(0, 8).join('\n'));
    await c.close();
  }
} finally { await b.close(); }
