/** Dibuja el motor sin navegador: node tools/audio/motor-prueba.mjs <carpeta>. Deja barrido, pasada, a bordo, vuelta con cambios y pelotón en wav. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { Mezcla } from '../../public/audio/motor.js';
const SR = 48000, out = process.argv[2] ?? '.', solo = process.argv[3]; mkdirSync(out, { recursive: true });
const GEAR = [0, 126, 92, 72, 59, 49.5, 43, 38.2, 34.2];
const wav = (f, ch) => { const n = ch[0].length, b = Buffer.alloc(44 + n * 2 * ch.length); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * ch.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch.length, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2 * ch.length, 28); b.writeUInt16LE(2 * ch.length, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * ch.length, 40); for (let i = 0; i < n; i++) ch.forEach((c, k) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(c[i] * 32767))), 44 + (i * ch.length + k) * 2)); writeFileSync(f, b); };
export function hacer(nombre, seg, cuadro, voces = 8) {
  if (solo && solo !== nombre) return; const m = new Mezcla(SR, voces), n = Math.round(seg * SR), L = new Float32Array(n), R = new Float32Array(n), V = new Float32Array(n), paso = 800; const t0 = performance.now();
  for (let i = 0; i < n; i += 128) { if (Math.floor(i / paso) !== Math.floor((i - 128) / paso)) { const r = cuadro(i / SR); m.datos({ n: r.length, d: Float32Array.from(r.flat()) }); } const k = Math.min(128, n - i); m.procesar(L.subarray(i, i + k), R.subarray(i, i + k), V.subarray(i, i + k), k); }
  let pk = 0, e = 0; for (let i = 0; i < n; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); e += L[i] * L[i]; } console.log(nombre, 'pico', pk.toFixed(2), 'rms', (10 * Math.log10(e / n)).toFixed(1), 'cpu', ((performance.now() - t0) / (seg * 10)).toFixed(2) + ' %'); wav(`${out}/${nombre}.wav`, [L, R]);
}
const auto = (o) => [o.id ?? 0, o.rpm ?? 11000, o.acel ?? 1, o.ers ?? 0.5, o.g ?? 5, o.v ?? 60, o.dist ?? 12, o.pan ?? 0, o.atr ?? 1, o.ob ?? 0, o.tb ?? 0, o.pat ?? 0, o.niv ?? 1, o.lim ?? 0];
const marcha = (st, v) => { const k = v * 3.6; let r = k * GEAR[st.g]; if (r > 11900 && st.g < 8) r = k * GEAR[++st.g]; else if (r < 8300 && st.g > 1) r = k * GEAR[--st.g]; return Math.max(4500, r); };
hacer('barrido', 8, (t) => [auto({ rpm: 4500 + 8300 * Math.min(1, t / 7), v: 20 + 8 * t, dist: 8 })]);
hacer('fijo', 3, () => [auto({ rpm: 11060, v: 75, dist: 25 })]);
const st1 = { g: 6 }; hacer('pasada', 7, (t) => { const v = 78, x = (t - 3.2) * v, d = Math.hypot(x, 14), rpm = marcha(st1, v); return [auto({ rpm, g: st1.g, v, dist: d, pan: x / d, atr: x / d })]; });
const pista = (st, t) => { const T = t % 14; let v, a, f; if (T < 7.5) { v = 22 + 66 * (1 - Math.exp(-T / 3.1)); a = 1; f = 0.9; } else if (T < 9.6) { v = 82 - 28 * (T - 7.5); a = 0; f = -1; } else if (T < 11) { v = 23.2; a = 0.35; f = 0; } else { v = 23 + (T - 11) * 4; a = 0.7; f = 0.4; } return { v, acel: a, ers: f, rpm: marcha(st, v), g: st.g }; };
const st2 = { g: 2 }; hacer('abordo', 14, (t) => [auto({ ...pista(st2, t), ob: 1, dist: 0 })]);
const st3 = { g: 2 }; hacer('fuera', 14, (t) => [auto({ ...pista(st3, t), dist: 22, atr: 0.7 })]);
const sts = Array.from({ length: 8 }, () => ({ g: 7 })); hacer('peloton', 9, (t) => sts.map((s, i) => { const v = 80, x = (t - 3 - i * 0.42) * v, d = Math.hypot(x, 12), rpm = marcha(s, v - (i % 3) * 2); return auto({ id: i, tb: i, rpm, g: s.g, v, dist: d, pan: x / d, atr: x / d }); }));
// rumor del circuito: autos lejos, cada uno en su vuelta, para el ambiente de cámara rápida. efectos.py lo cierra en bucle.
const lejos = Array.from({ length: 7 }, (_, i) => ({ g: 3, o: i * 5.3, k: 0.9 + 0.04 * i }));
hacer('rumor', 34, (t) => lejos.map((s, i) => { const T = t + s.o, p = pista(s, T * s.k), q = (T / 17 + i * 0.37) * Math.PI * 2; return auto({ id: i, tb: i, ...p, dist: 230 + 150 * Math.sin(q), pan: 0.9 * Math.cos(q * 0.7 + i), atr: Math.sin(q + 1) }); }), 7);
