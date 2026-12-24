import { circuitIds } from '/home/user/manager-parque-cerrado/tools/balance/common.ts';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
const x: number[] = []; for (const id of circuitIds()) for (let k = 1; k <= 2; k++) { const s = new Session(raceConfig(id, { seed: k, weatherSeed: k, dry: true } as any)); for (const c of s.sim.cars) x.push((c.setupFx as any).plank); }
x.sort((a, b) => a - b); const q = (p: number) => x[Math.min(x.length - 1, Math.floor(p * x.length))]!.toFixed(3); console.log('n', x.length, 'p1', q(.01), 'p50', q(.5), 'p95', q(.95), 'p99', q(.99), 'p99.5', q(.995), 'max', q(1), '>1', (100 * x.filter(v => v > 1).length / x.length).toFixed(2) + '%');
for (const f of [.8, .7, .6, .5, .4]) console.log('factor', f, 'arriba de 1:', (100 * x.filter(v => .7 + (v - .7) * f > 1).length / x.length).toFixed(2) + '%', 'máx', (.7 + (x[x.length - 1]! - .7) * f).toFixed(2), 'caso extremo 1,6 →', (.7 + .9 * f).toFixed(2));
