import { appendFileSync, writeFileSync } from 'node:fs';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
import { TUNE } from '/home/user/manager-parque-cerrado/src/core/engine/tune';
Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}'));
const [out, seeds, idl] = process.argv.slice(2) as [string, string, string]; const [a, b] = seeds.split('-').map(Number) as [number, number]; writeFileSync(out, '');
for (let seed = a; seed <= (b ?? a); seed++) for (const id of idl.split(',')) {
  const cfg = raceConfig(id, { seed, weatherSeed: seed, dry: true }), ss = new Session(cfg), S = ss.sim as any; for (const c of S.cars) c.auto = true; S.skipPre();
  const D: Record<string, any> = {}, nl = S.cars.map(() => 0), pit = S.cars.map(() => false), busy = S.cars.map(() => false); const socs: number[][] = []; let om = 0, tk = 0, near = 0;
  const wins: any[] = []; const lastAtk = new Map<number, number>();
  while (!S.done && S.tick < 200000) { S.step(); for (const c of S.cars) { if (c.zone !== 2) pit[c.idx] = true; if (S.busy) busy[c.idx] = true; if (c.lapTimes.length > nl[c.idx]) { nl[c.idx] = c.lapTimes.length; (D[c.idx] ??= {})[c.lapTimes.length] = [+S.t.toFixed(1), +c.lapTimes[c.lapTimes.length - 1].toFixed(2), pit[c.idx], !busy[c.idx], +c.soc.toFixed(2), +c.net.toFixed(2)]; pit[c.idx] = false; busy[c.idx] = false; } }
    for (const c of S.cars) if (c.atk >= 0) { const k = c.idx * 32 + c.atk; if (!lastAtk.has(k) || S.t - lastAtk.get(k)! > 5) { const x = S.cars[c.atk]; if (!c.lapped) wins.push([c.idx, c.atk, c.lap, c.atkWin, Math.round(c.s), +c.soc.toFixed(2), +x.soc.toFixed(2), +(c.net ?? 0).toFixed(2), +(x.net ?? 0).toFixed(2), +c.overtakeMode, +x.overtakeMode, +(x.estPace - c.estPace).toFixed(2)]); } lastAtk.set(k, S.t); } }
  const r = ss.result(); appendFileSync(out, JSON.stringify({ id, seed, k: cfg.circuit.refPole / 85, D, wins, ov: r.classification.reduce((q: number, c: any) => q + c.overtakes, 0) }) + '\n');
}
