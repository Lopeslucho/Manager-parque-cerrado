// node shot.mjs fixture "ruta1,ruta2" [pc,m] [js] → cap/<tag>-<ruta>-<z>.png ; TAG, FULL
import { open, visit, DIR } from './lib.mjs';
const [,, fx, routes, sizes = 'pc', act = ''] = process.argv;
for (const z of sizes.split(',')) { const { b, p, errs } = await open(z);
  try { 
    for (const r of routes.split(',')) { await visit(p, fx, r); if (act) { try { const v = await p.evaluate((a) => (new Function('return (async()=>{' + a + '})()'))(), act); if (v !== undefined) console.log(JSON.stringify(v)); } catch (e) { errs.push('ACT ' + e); } await p.waitForTimeout(600); }
      const o = await p.evaluate(() => { const w = document.documentElement.clientWidth, bad = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > w + 1) { let q = e.parentElement, ok = false; while (q && q !== document.body) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(q).overflowX)) { ok = true; break; } q = q.parentElement; } if (!ok) bad.push(e.tagName + '.' + String(e.className?.baseVal ?? e.className).slice(0, 40) + ' ' + Math.round(r.right)); } } return { w, sw: document.documentElement.scrollWidth, bad: bad.slice(0, 4), h: document.documentElement.scrollHeight, m: window.pc.useApp.getState().game?.date }; });
      await p.evaluate(() => document.querySelectorAll('vite-error-overlay').forEach((e) => e.remove())); await p.screenshot({ path: `${DIR}/cap/${process.env.TAG ?? fx}-${r.replace(/\W/g, '_')}-${z}.png`, fullPage: !!process.env.FULL }); console.log(z, r, o.m, 'alto', o.h, o.sw > o.w ? 'DESBORDE ' + o.sw : 'ok', o.bad.join(' | ')); }
  } catch (e) { console.log('FALLÓ', String(e).slice(0, 300)); }
  if (errs.length) console.log([...new Set(errs)].slice(0, 6).join('\n')); await b.close(); }
