// uso: OUT=dir node shot.mjs etiqueta equipo "ruta1,ruta2" [pc,m,xs,hd,mid] [accionJS]   · FULL=1 página entera · MUT="js sobre g" cambia la partida
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
const D = '/tmp/claude-0/s/446207330628/scratchpad/pantallas-equipo';
const [,, tag, team, routes, sizes = 'pc', act = ''] = process.argv, json = readFileSync(`${D}/fx/${team}.json`, 'utf8');
const V = { pc: [1440, 900], m: [390, 844], xs: [360, 740], mid: [1024, 768], hd: [1920, 1080] };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--renderer-process-limit=1'] });
try { for (const z of sizes.split(',')) {
  const [width, height] = V[z], mob = z === 'm' || z === 'xs';
  const c = await b.newContext({ viewport: { width, height }, isMobile: mob, hasTouch: mob, locale: 'es-AR', reducedMotion: 'reduce' });
  const p = await c.newPage(), errs = [];
  // sólo en este navegador: si el archivo de prensa está a medio escribir (500), se usa un módulo vacío
  await p.route(/\/src\/content\/press\/index\.ts/, async (rt) => { const x = await rt.fetch().catch(() => null); if (x && x.ok()) return rt.fulfill({ response: x }); console.log('(prensa: módulo vacío)'); return rt.fulfill({ status: 200, contentType: 'text/javascript', body: "export const PREGUNTAS=[],PRESS=[];export const pressVars=()=>({});export const pickPress=()=>[];export const pressHeadline=()=>null;export const pressArticle=(h,t)=>({outlet:'',headline:h,body:'',tone:t});" }); });
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 500)));
  await p.goto(`http://localhost:5317/?muestra=${team.split("-")[0]}#escritorio`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.pc && !document.getElementById('arranque') && !document.querySelector('.cargando'), null, { timeout: 90000 }).catch(() => errs.push('NO CARGÓ'));
  const ready = () => p.waitForFunction(() => window.pc && !document.getElementById('arranque') && !document.querySelector('.cargando') && document.querySelector('main'), null, { timeout: 90000 }); // Vite recarga la página si otro agente edita
  for (const r of routes.split(',')) {
    await ready();
const pone = () => p.evaluate(([j, mut, r]) => { const g = JSON.parse(j); if (mut) new Function('g', 't', mut)(g, g.teams[g.playerTeam]); window.pc.useApp.setState((s) => ({ game: g, rev: s.rev + 1, dev: true })); const [a, ...q] = r.split('/'); window.pc.navigate('escritorio'); window.pc.navigate(a, q.join('/') || undefined); scrollTo(0, 0); window.__fx = 1; }, [json, process.env.MUT ?? '', r]);
    await pone();
    await p.waitForTimeout(Number(process.env.W ?? 1500));
    await ready();
    if (!(await p.evaluate(() => window.__fx))) { await pone(); await p.waitForTimeout(1200); console.log('(recargó: repuse la partida)'); }
    if (act) { try { const o = await p.evaluate(async (a) => { const T = (x, n = 0) => [...document.querySelectorAll('button,[role=tab],[role=radio]')].filter((e) => e.textContent.includes(x))[n]; const W = (ms) => new Promise((k) => setTimeout(k, ms)); const G = () => window.pc.useApp.getState().game; return await (new Function('T', 'W', 'G', 'return (async()=>{' + a + '})()'))(T, W, G); }, act); if (o !== undefined) console.log('=>', typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) { errs.push('ACT ' + e); } await p.waitForTimeout(600); }
    const quita = () => p.evaluate(() => document.querySelectorAll('vite-error-overlay').forEach((e) => e.remove())); await quita();
    if (process.env.SEAL) { const h = p.locator('.precinto-via').first(); await h.scrollIntoViewIfNeeded(); const q = await h.boundingBox(); await p.mouse.move(q.x + 20, q.y + q.height / 2); await p.mouse.down(); await p.waitForTimeout(1700); await p.mouse.up(); await p.waitForTimeout(1600); }
    if (process.env.AFTER) { try { console.log('AFTER', JSON.stringify(await p.evaluate((a) => { const G = () => window.pc.useApp.getState().game; return new Function('G', 'return ' + a)(G); }, process.env.AFTER))?.slice(0, 900)); } catch (e) { errs.push('AFTER ' + e); } }
    const o = await p.evaluate(() => { const w = document.documentElement.clientWidth, bad = [], cut = []; for (const e of document.querySelectorAll('main *')) { const q0 = e.getBoundingClientRect(); if (q0.width && q0.right > w + 1) { let q = e.parentElement, ok = false; while (q && q !== document.body) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(q).overflowX)) { ok = true; break; } q = q.parentElement; } if (!ok) bad.push(e.tagName + '.' + String(e.className?.baseVal ?? e.className).slice(0, 40) + ' ' + Math.round(q0.right)); } if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis') cut.push(e.textContent.slice(0, 40)); const fs = parseFloat(getComputedStyle(e).fontSize); if (e.children.length === 0 && e.textContent.trim() && fs < 12) bad.push('LETRA ' + fs + ' ' + e.textContent.slice(0, 20)); } return { sw: document.documentElement.scrollWidth, w, bad: [...new Set(bad)].slice(0, 5), cut: [...new Set(cut)].slice(0, 8), h: document.documentElement.scrollHeight }; });
    await p.evaluate(() => document.querySelectorAll('vite-error-overlay').forEach((e) => e.remove()));
    if (!(await p.evaluate(() => window.__fx))) console.log('OJO: la página recargó, la captura es de la muestra');
    await p.screenshot({ path: `${process.env.OUT ?? D + '/shots'}/${tag}-${team}-${r.replace(/\W/g, '_')}-${z}.png`, fullPage: !!process.env.FULL, timeout: 90000 });
    console.log(z, r, 'alto', o.h, o.sw > o.w ? 'DESBORDE ' + o.sw : 'ok', o.bad.join(' | '), o.cut.length ? 'CORTADOS: ' + o.cut.join(' | ') : '');
  }
  if (errs.length) console.log([...new Set(errs)].slice(0, 6).join('\n'));
  await c.close();
} } finally { await b.close(); }
