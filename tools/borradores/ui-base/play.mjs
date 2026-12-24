import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
const OUT = process.env.OUT, z = process.argv[2] ?? 'pc', [w, h] = z === 'pc' ? [1440, 900] : [390, 844];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--renderer-process-limit=1'] });
const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: z !== 'pc', hasTouch: z !== 'pc', locale: 'es-AR' }), p = await c.newPage(), errs = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 700)));
const shot = async (n) => { await p.screenshot({ path: `${OUT}/p-${n}-${z}.png` }); console.log(n, p.url().split('#')[1], await p.evaluate(() => window.pc?.useApp.getState().game?.date)); };
await p.goto('http://localhost:5317/?muestra=alpine#escritorio'); await p.waitForSelector('.opc', { timeout: 60000 });
await p.click('.opc >> nth=1'); await p.waitForTimeout(200); await shot('1'); await p.click('.opcs footer .btn'); await p.waitForTimeout(700); await shot('2');
const go = z === 'pc' ? '.avz-btn' : '.nav-avanzar'; console.log(await p.innerText(go));
await p.click(go); await p.waitForTimeout(350); await shot('3'); await p.waitForTimeout(1500); await shot('4');
for (let i = 0; i < 6 && !(await p.locator('.dias footer >> text=Que lo corra tu gente').count()); i++) { console.log(' >', (await p.innerText(go)).replace(/\n/g, ' | ')); if (await p.locator('.dias footer .btn-primary, .dias .btn-ic').count()) await p.keyboard.press('Escape'); await p.click(go); await p.waitForTimeout(1800); }
await shot('5'); const t0 = Date.now(); await p.click('.dias footer >> text=Que lo corra tu gente'); await p.waitForSelector('.dias-autos', { timeout: 40000 }); console.log('fin de semana', Date.now() - t0, 'ms'); await p.waitForTimeout(300); await shot('6');
await p.click('.dias footer >> text=Ver qué pasó'); await p.waitForTimeout(900); await shot('7');
console.log([...new Set(errs)].slice(0, 8).join('\n')); await b.close();
