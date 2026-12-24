import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
const OUT = process.env.OUT, z = process.argv[2] ?? 'pc', [w, h] = z === 'pc' ? [1440, 900] : [390, 844];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--renderer-process-limit=1'] });
const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: z !== 'pc', hasTouch: z !== 'pc', locale: 'es-AR' }), p = await c.newPage(), errs = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 500)));
const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/f-${n}-${z}.png` }); console.log(n, p.url().split('#')[1]); };
await p.goto('http://localhost:5317/#titulo'); await p.waitForSelector('.tit-menu button', { timeout: 60000 }); await p.click('.tit-menu >> text=Nueva partida'); await p.waitForSelector('.nue-parrilla'); await p.click('[data-id=williams]'); await shot('1');
await p.click('.nue-pie .btn'); await p.fill('.nue-form input', 'Alex Moreno'); await p.click('.nue-origen button:nth-child(4)'); await shot('2');
await p.click('.nue-pie .btn'); await shot('3'); await p.click('.nue-pie .btn'); await p.waitForSelector('.hoja, .nue-firma .aviso', { timeout: 60000 }); await shot('4');
const s = await p.$('.precinto, [class*=precinto]'); console.log('precinto', await s?.getAttribute('class'));
const box = await p.locator('.hoja-pie button, .hoja-pie [role=button], .hoja-pie [tabindex]').first().boundingBox(); console.log(box);
if (box) { await p.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(700); await shot('5'); await p.waitForTimeout(1600); await p.mouse.up(); await p.waitForTimeout(1600); await shot('6'); }
const q = p.locator('dialog[open] button', { hasText: 'Ir a la fábrica' }); if (await q.count()) { await q.click(); await p.waitForTimeout(2500); await shot('7'); console.log(await p.evaluate(() => { const g = window.pc.useApp.getState(); return [g.game?.date, g.game?.playerTeam, g.lastSaved, g.saveError]; })); }
console.log([...new Set(errs)].slice(0, 8).join('\n')); await b.close();
