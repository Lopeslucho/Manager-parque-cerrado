// uso: SZ=pc|hd|m Q=muestra=alpine node j.mjs guion.mjs   (guion exporta default async ({p, shot, log, errs}))
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/opt/node22/lib/node_modules/playwright/')('playwright');
const V = { pc: [1440, 900], hd: [1920, 1080], m: [390, 844], mid: [1024, 768] }, z = process.env.SZ ?? 'pc', OUT = '/tmp/claude-0/s/446207330628/scratchpad/pantallas-carrera/cap';
(await import('node:fs')).mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--renderer-process-limit=1'] }), [width, height] = V[z];
const c = await b.newContext({ viewport: { width, height }, isMobile: z === 'm', hasTouch: z === 'm', locale: 'es-AR' }), p = await c.newPage(), errs = [], t0 = Date.now();
await p.addInitScript(() => { const W = window.WebSocket; window.WebSocket = class { constructor() { this.readyState = 0; } addEventListener() {} removeEventListener() {} send() {} close() {} }; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 }); void W; });
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 500)); }); p.on('pageerror', (e) => errs.push('PAGE ' + String(e.stack).slice(0, 600)));
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a), shot = async (n) => { await p.screenshot({ path: `${OUT}/${n}-${z}.png`, timeout: 60000 }); log('captura', n); };
const abrir = async (hash = 'escritorio', q = process.env.Q ?? 'muestra=alpine') => { await p.goto(`http://localhost:5317/?${q}#${hash}`, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction(() => !document.getElementById('arranque') && window.pc?.useApp.getState().game, null, { timeout: 60000 }); };
const est = () => p.evaluate(() => { const v = window.vivo; if (!v) return null; const f = v.cuadro, u = v.loop.ui.getState(); return { fase: f.phase, lap: f.lap, t: +f.t.toFixed(0), vel: u.speed, base: u.base, why: u.why, juega: u.playing, por: u.pausedBy, dec: u.decision?.textKey, fin: u.finished, pos: v.mios.map((i) => f.cars[i].pos) }; });
try { await (await import(pathToFileURL(process.argv[2]).href)).default({ p, shot, log, errs, abrir, est }); } catch (e) { console.log('GUION', String(e.stack).slice(0, 900)); await shot('falla').catch(() => {}); }
if (errs.length) console.log('CONSOLA\n' + [...new Set(errs)].slice(0, 10).join('\n')); await b.close();
