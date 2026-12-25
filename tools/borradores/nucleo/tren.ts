import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
import { TUNE } from '/home/user/manager-parque-cerrado/src/core/engine/tune';
import { timeGap } from '/home/user/manager-parque-cerrado/src/core/engine/fight';
Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}'));
for (const id of (process.argv[2] ?? 'las-vegas').split(',')) {
  const cfg = raceConfig(id, { seed: 101, weatherSeed: 101, dry: true }), ss = new Session(cfg), S = ss.sim as any; for (const c of S.cars) c.auto = true; S.skipPre(); const N = 24, B = Array.from({ length: N }, () => ({ n: 0, tg: 0, h: 0, v: 0, al: 0, sl: 0, p: 0, lo: 0 }));
  while (!S.done && S.tick < 200000) { S.step(); if (S.busy || S.lap < 4) continue; for (let q = 0; q < S.nRing; q++) { const c = S.cars[S.ring[q]], o = S.cars[S.ring[(q + 1) % S.nRing]]; if (c === o || c.zone !== 2 || o.zone !== 2 || c.atk >= 0 || o.pos !== c.pos - 1) continue; let g = o.s - c.s; if (g < 0) g += S.track.L; const tg = timeGap(g, c.v, o.v); if (tg > 1.1) continue; const b = B[Math.min(N - 1, Math.floor(c.s / S.track.L * N))]!; b.n++; b.tg += tg; b.h += c.head; b.v += c.v; b.al += c.aeroLoss; b.sl += c.slip; b.p += o.estPace - c.estPace; b.lo += +(tg < 0.4); } }
  console.log(id, S.cal?.sens); console.log(B.map((b, i) => `${(i / N).toFixed(2)} n${b.n} tg ${(b.tg / b.n).toFixed(2)} <0,4 ${(100 * b.lo / b.n).toFixed(0)}% h ${(b.h / b.n).toFixed(2)} v ${(b.v / b.n * 3.6).toFixed(0)} sucio ${(100 * b.al / b.n).toFixed(1)}% rebufo ${(100 * b.sl / b.n).toFixed(0)}% dp ${(b.p / b.n).toFixed(2)}`).join('\n'));
}
