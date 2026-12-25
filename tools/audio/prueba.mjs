/** Prueba automática del audio en Chromium: dibuja el motor fuera de línea (barrido, pasada, pelotón) y comprueba nivel, armónicos y Doppler;
    después revisa que estén todos los archivos del índice. Uso: node tools/audio/prueba.mjs   (necesita el servidor de desarrollo; URL_BASE lo cambia) */
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const base = process.env.URL_BASE || 'http://localhost:5317', b = await chromium.launch(), p = await b.newPage(); let mal = 0; const ok = (t, c, v) => { if (!c) mal++; console.log(c ? 'bien' : 'MAL ', t, v); };
/** energía en una frecuencia (Goertzel con ventana) */
const en = (x, sr, f, a, n) => { const w = (2 * Math.PI * f) / sr, k = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = 0; i < n; i++) { const s = x[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)) + k * s1 - s2; s2 = s1; s1 = s; } return Math.sqrt(s1 * s1 + s2 * s2 - k * s1 * s2) / n; };
const pico = (x, sr, f0, f1, t) => { let m = [0, 0]; for (let f = f0; f < f1; f += 1) { const e = en(x, sr, f, Math.round(t * sr), Math.round(sr * 0.15)); if (e > m[1]) m = [f, e]; } return m[0]; };
const db = (x, a, n) => { let e = 0; for (let i = a; i < a + n; i++) e += x[i] ** 2; return 10 * Math.log10(e / n + 1e-12); };
try {
  await p.routeWebSocket(/.*/, () => {}); await p.goto(base + '/tools/audio/demo.html'); await p.waitForFunction(() => window.dibujar);
  for (const c of ['barrido', 'pasada', 'peloton']) {
    const r = await p.evaluate((c) => window.dibujar(c), c), sr = r.sr, pk = Math.max(...[r.L, r.R].map((x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0))); ok(`${c}: suena y no hay valores rotos`, pk > 0.05 && Number.isFinite(pk), `pico ${pk.toFixed(2)}, ${((r.ms / r.seg) / 10).toFixed(1)} % de un núcleo`);
    if (c === 'barrido') for (const t of [1, 3, 5]) { const rpm = 5000 + 7500 * Math.min(1, (t + 0.075) / 5.5), f = (rpm / 60) * 1.5, h = pico(r.L, sr, f * 0.9, f * 1.1, t), a = Math.round(t * sr), n = Math.round(sr * 0.15), arm = en(r.L, sr, h, a, n) + en(r.L, sr, h * 2, a, n), entre = en(r.L, sr, h * 1.5, a, n); ok(`barrido ${Math.round(rpm)} rpm: armónico de orden 1,5`, Math.abs(h / f - 1) < 0.04, `${h.toFixed(0)} Hz, esperado ${f.toFixed(0)}; ${(20 * Math.log10(arm / entre)).toFixed(0)} dB sobre el hueco`); }
    if (c === 'pasada') { const f = (10800 / 60) * 1.5, q = (343 - 78) / (343 + 78), va = pico(r.L, sr, f * 1.1, f * 1.45, 1), vb = pico(r.L, sr, f * 0.7, f * 0.95, 5.5); ok('pasada: Doppler', Math.abs(vb / va / q - 1) < 0.04, `${va} → ${vb} Hz, relación ${(vb / va).toFixed(3)}, esperada ${q.toFixed(3)}`); const n = sr / 5, izq = db(r.L, sr * 2.4, n) - db(r.R, sr * 2.4, n), der = db(r.R, sr * 3.8, n) - db(r.L, sr * 3.8, n); ok('pasada: cruza de izquierda a derecha', izq > 6 && der > 6, `${izq.toFixed(0)} y ${der.toFixed(0)} dB`); }
  }
  const f = await p.evaluate(async () => { const I = await (await fetch('/audio/indice.json')).json(), S = JSON.stringify(I), L = new Set([...S.matchAll(/"([\w/-]+\.(?:pak|ogg))"/g)].map((m) => m[1])); for (const v of Object.keys(I.voces ?? {})) L.add(`voz/${v}.pak`); const o = []; for (const x of L) { const r = await fetch('/audio/' + x); o.push([x, r.ok && !/html/.test(r.headers.get('content-type') ?? ''), (await r.arrayBuffer()).byteLength]); } return { claves: Object.keys(I), o }; });
  ok('archivos del índice', f.o.every((x) => x[1]), `${f.o.length} archivos, ${(f.o.reduce((a, x) => a + x[2], 0) / 1e6).toFixed(1)} MB; secciones ${f.claves.join(', ')}`); for (const x of f.o) if (!x[1]) console.log('   falta', x[0]);
} finally { await b.close(); }
console.log(mal ? `${mal} pruebas fallaron` : 'todo bien'); process.exit(mal ? 1 : 0);
