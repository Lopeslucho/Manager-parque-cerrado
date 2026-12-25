/**
 * Prueba en el juego de verdad (Chromium, servidor en http://localhost:5317): entra a una pantalla, hace un gesto, graba lo que sale
 * por la mezcla y lo deja en wav. GUION=archivo.mjs (export default async (p) => …) maneja la página antes de grabar. Uso: node tools/audio/probar.mjs <salida.wav> <segundos> "<ruta>" ["js para correr en la página"]
 */
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const [sal, seg = '8', url = '/?muestra#escritorio', js = ''] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader'] });
const p = await b.newPage({ viewport: { width: 1400, height: 860 } }); await p.routeWebSocket(/.*/, () => {}); /* sin recargas de Vite si otro edita */ const vistos = new Set();
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { const t = m.text().slice(0, 220); if (!vistos.has(t)) { vistos.add(t); console.log(`[${m.type()}]`, t); } } }); p.on('pageerror', (e) => console.log('[pageerror]', e.message));
try {
  await p.goto((process.env.URL_BASE || 'http://localhost:5317') + url, { waitUntil: 'load' }); await p.waitForTimeout(+(process.env.ANTES || 2500)); await p.mouse.click(700, 6); if (process.env.GUION) await (await import(pathToFileURL(process.env.GUION).href)).default(p); await p.waitForFunction(() => window.audioDirector?.m.indice, null, { timeout: 15000 }); await p.waitForTimeout(600);
  const r = await p.evaluate(async ([seg, js]) => {
    const d = window.audioDirector, c = d.m.ctx; const cod = 'registerProcessor("graba",class extends AudioWorkletProcessor{process(i){const a=i[0];if(a.length)this.port.postMessage([a[0].slice(),(a[1]||a[0]).slice()]);return true}})';
    await c.audioWorklet.addModule(URL.createObjectURL(new Blob([cod], { type: 'text/javascript' }))); const n = new AudioWorkletNode(c, 'graba', { numberOfOutputs: 0 }), L = [], R = []; n.port.onmessage = (e) => { L.push(e.data[0]); R.push(e.data[1]); };
    // el último nodo antes del parlante
    const viejo = AudioNode.prototype.connect; void viejo; d.m.salida.connect(n); const notas = [], t0 = performance.now(); d.radio.alHablar = (x) => { if (x) notas.push([+((performance.now() - t0) / 1000).toFixed(1), x.persona, x.claves.join('+')]); };
    if (js) await (0, eval)(`(async()=>{${js}})()`); await new Promise((k) => setTimeout(k, seg * 1000)); const N = L.length * 128, o = new Int16Array(N * 2); for (let i = 0; i < L.length; i++) for (let j = 0; j < 128; j++) { o[(i * 128 + j) * 2] = Math.max(-1, Math.min(1, L[i][j])) * 32767; o[(i * 128 + j) * 2 + 1] = Math.max(-1, Math.min(1, R[i][j])) * 32767; }
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { b64: btoa(s), sr: c.sampleRate, notas, estado: c.state, base: c.baseLatency };
  }, [+seg, js]);
  const d = Buffer.from(r.b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.sr, 24); h.writeUInt32LE(r.sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); writeFileSync(sal, Buffer.concat([h, d]));
  console.log('grabado', (d.length / 4 / r.sr).toFixed(1) + ' s', r.sr, r.estado); for (const x of r.notas) console.log('  radio', ...x); if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
} finally { await b.close(); }
