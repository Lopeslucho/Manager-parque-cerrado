// carreras mojadas de verdad: VSC, SC y roja. wv.ts semilla0 cuántas valor
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { circuitIds } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { CROSS, Weather, lineWater, weatherOpts } from '/home/user/manager-parque-cerrado/src/core/engine/weather';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
import { TUNE } from '/home/user/manager-parque-cerrado/src/core/engine/tune';
const [s0, n, v] = process.argv.slice(2).map(Number) as [number, number, number]; (TUNE as any).wetVsc = v; let k = 0, V = 0, C = 0, R = 0, nv = 0;
for (let seed = s0; k < n; seed++) for (const id of circuitIds()) { if (k >= n) break;
  const cfg = JSON.parse(JSON.stringify(raceConfig(id, { seed, weatherSeed: seed, dry: false } as never))); const W = new Weather(weatherOpts(cfg)); const T = cfg.circuit.laps * cfg.circuit.refPole * 1.07; let wet = 0; for (let t = 0; t <= T; t += 4) { W.step(t, 4, 20); if (lineWater(W) > CROSS.inter) wet += 4; } if (wet / T < 0.05) continue; k++;
  const s = new Session(cfg), S = s.sim as any; for (const c of S.cars) c.auto = true; S.skipPre(); while (!S.done && S.tick < 260000) S.step(); const r = s.result() as any; V += +(r.vsc > 0); C += +(r.sc > 0); R += +(r.red > 0); nv += r.vsc; }
console.log(`wetVsc ${v}: ${k} carreras mojadas · con VSC ${(100 * V / k).toFixed(0)} % (${(nv / k).toFixed(2)} por carrera) · SC ${(100 * C / k).toFixed(0)} % · roja ${(100 * R / k).toFixed(0)} %`);
