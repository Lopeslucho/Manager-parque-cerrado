import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const req = createRequire('/home/user/manager-parque-cerrado/package.json'); let pw; try { pw = req('playwright'); } catch { pw = req('playwright-core'); }
const S = '/tmp/claude-0/s/446207330628/scratchpad/guion';
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const err = [];
p.on('pageerror', (e) => err.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
await p.goto('http://localhost:5317/?muestra=alpine#escritorio'); await p.waitForTimeout(3500);
await p.evaluate(async () => { const A = await import('/src/app/api.ts'); await A.loadApi(); const api = A.api, g = pc.useApp.getState().game; for (let i = 0; i < 20 && !g.weekend; i++) { if (api.startWeekend(g).ok) break; api.advanceDay(g); } const { quickSession } = await import('/src/core/mgmt/api.ts'); for (const q of g.weekend.sessions) { if (q === 'RACE') break; api.applySession(g, quickSession(api.buildSession(g, q, null))); } pc.useApp.setState((s) => ({ rev: s.rev + 1 })); pc.navigate('finde'); });
await p.waitForTimeout(900); await p.click('.pant-acc .btn-primary'); await p.waitForSelector('.car', { timeout: 60000 }); await p.waitForTimeout(1500); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo.cuadro.phase === 'running', null, { timeout: 60000 });
await p.waitForTimeout(6000);
const radio = async () => { for (const x of await p.$$('button, [role=tab], [role=radio]')) { const t = (await x.textContent())?.trim(); if (t === 'Radio' || /^Radio\b/.test(t ?? '')) { await x.click().catch(() => {}); return t; } } return 'sin solapa'; };
console.log('solapa', await radio()); await p.waitForTimeout(800); await p.screenshot({ path: `${S}/r1.png` });
// corre rápido con decisiones a favor del muro
await p.evaluate(() => { const v = window.vivo; window.__t = setInterval(() => { const u = v.loop.ui.getState(); if (u.decision) { window.__dec = (window.__dec ?? []).concat([[document.querySelector('.car-dec h3')?.textContent, document.querySelector('.car-dec header p')?.textContent]]); v.loop.decide(u.decision.id, u.decision.recommended); } }, 300); });
for (let k = 0; k < 40; k++) { const fin = await p.evaluate(async () => { const v = window.vivo; const t0 = performance.now(); while (!v.sim.finished && performance.now() - t0 < 1500) { v.loop.play?.(); await new Promise((r) => setTimeout(r, 60)); } return v.sim.finished ? 'fin' : v.cuadro.lap; }); if (fin === 'fin') break; if (k === 5) { await p.screenshot({ path: `${S}/r2.png` }); console.log('vuelta', fin, await p.evaluate(() => Object.keys(window.vivo.loop.__proto__ ? Object.getOwnPropertyDescriptors(window.vivo.loop.__proto__) : {}).join(' '))); await p.evaluate(() => { const v = window.vivo; (v.loop.toEnd ?? v.loop.jumpToEnd ?? (() => {})).call(v.loop); }); } }
await p.waitForTimeout(1500); await p.screenshot({ path: `${S}/r3.png` });
const L = await p.evaluate(() => ({ l: window.vivo.lineas.map((x) => `V${x.lap} ${x.voz.slice(0, 3)} ${x.car === undefined ? '-' : window.vivo.codigo(x.car)} [${x.k ?? ''}] ${x.texto}`), dec: window.__dec, fin: window.vivo.sim.finished }));
writeFileSync(`${S}/navegador.txt`, L.l.join('\n')); console.log('fin', L.fin, 'lineas', L.l.length, JSON.stringify(L.dec?.slice(0, 12), null, 0)); console.log('errores', err.slice(0, 5)); await b.close();
