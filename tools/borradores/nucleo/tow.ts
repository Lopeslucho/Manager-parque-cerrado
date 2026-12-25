import { writeFileSync } from 'node:fs';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
import { TUNE } from '/home/user/manager-parque-cerrado/src/core/engine/tune';
Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}')); const O: any = {};
for (const id of (process.argv[3] ?? 'monza,spa,mexico,shanghai,barcelona,hungaroring,baku,las-vegas').split(',')) { O[id] = [[], []];
 for (const seed of [201, 202]) { const cfg = raceConfig(id, { seed, weatherSeed: seed, dry: true }), ss = new Session(cfg), S = ss.sim as any; for (const c of S.cars) c.auto = true; S.skipPre(); const g = S.track.geom, L = S.track.L, sec = g.sectors as number[], ps = S.cars.map((c: any) => c.s); const tmp: any[] = [];
  while (!S.done && S.tick < 200000) { S.step(); for (const c of S.cars) { const a = ps[c.idx], b = c.s; ps[c.idx] = b; if (S.busy || c.zone !== 2) continue; for (let k = 0; k < 2; k++) { const x = sec[k]! < 1.5 ? sec[k]! * L : sec[k]!; if (a < x && b >= x && b - a < 60) O[id][k].push([c.idx + seed * 100, c.lap + seed * 1000, +(S.t - (b - x) / Math.max(5, c.v) + seed * 1e5).toFixed(3), Math.round(c.v * 3.6), 0]); } } }
  // tiempo de vuelta para el filtro
  for (const k of [0, 1]) for (const r of O[id][k]) if (Math.floor(r[1] / 1000) === seed) { const c = S.cars[r[0] - seed * 100]; r[4] = c.lapTimes[r[1] - seed * 1000 - 1] ?? 999; } } }
writeFileSync(process.argv[2]!, JSON.stringify(O));
