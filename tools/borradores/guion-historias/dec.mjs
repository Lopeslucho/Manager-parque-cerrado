import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const req = createRequire('/home/user/manager-parque-cerrado/package.json'); let pw; try { pw = req('playwright'); } catch { pw = req('playwright-core'); }
const S = '/tmp/claude-0/s/446207330628/scratchpad/guion';
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const err = [];
p.on('pageerror', (e) => err.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
await p.goto('http://localhost:5317/?muestra=alpine#escritorio'); await p.waitForTimeout(3500);
await p.evaluate(async () => { const A = await import('/src/app/api.ts'); await A.loadApi(); const api = A.api, g = pc.useApp.getState().game; for (let i = 0; i < 20 && !g.weekend; i++) { if (api.startWeekend(g).ok) break; api.advanceDay(g); } const { quickSession } = await import('/src/core/mgmt/api.ts'); for (const q of g.weekend.sessions) { if (q === 'RACE') break; api.applySession(g, quickSession(api.buildSession(g, q, null))); } pc.useApp.setState((s) => ({ rev: s.rev + 1 })); pc.navigate('finde'); });
await p.waitForTimeout(900); await p.click('.pant-acc .btn-primary'); await p.waitForSelector('.car', { timeout: 60000 }); await p.waitForTimeout(1500); await p.click('.car-antes .btn-primary'); await p.waitForFunction(() => window.vivo.cuadro.phase === 'running', null, { timeout: 60000 });
await p.waitForTimeout(1500); await p.evaluate(() => { const l = window.vivo.loop; (l.setSpeed ?? l.velocidad ?? (() => {})).call(l, 60); });
const radio = async () => { for (const x of await p.$$('button, [role=tab], [role=radio]')) { const t = (await x.textContent())?.trim(); if (t === 'Radio' || /^Radio\b/.test(t ?? '')) { await x.click().catch(() => {}); return t; } } return 'sin solapa'; };
console.log('solapa', await radio()); await p.waitForTimeout(800); await p.screenshot({ path: `${S}/r1.png` });

let n = 0; const vistas = [];
for (let k = 0; k < 400 && n < 6; k++) {
  const e = await p.evaluate(() => { const v = window.vivo, u = v.loop.ui.getState(); if (!u.decision && !v.sim.finished && !u.playing) v.loop.play?.(); return { d: !!u.decision, id: u.decision?.id, f: v.sim.finished }; });
  if (e.f) break;
  if (e.d) { await p.waitForTimeout(350); const t = await p.evaluate(() => document.querySelector('.car-dec')?.innerText); if (t) { vistas.push(t.replace(/\n+/g, ' | ')); if (n === 0) await p.screenshot({ path: `${S}/dec.png` }); n++; } await p.evaluate(() => { const v = window.vivo, u = v.loop.ui.getState(); if (u.decision) v.loop.decide(u.decision.id, u.decision.recommended); }); }
  await p.waitForTimeout(120);
}
console.log(vistas.join('\n')); console.log('errores', err.slice(0, 5)); await b.close();
