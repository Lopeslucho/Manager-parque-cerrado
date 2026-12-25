/** Clasificación completa contra refPole y la curva real 2026. Uso: engine-quali.ts [circuitos] [semillas] */
import { circuitIds } from './common';
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';
import { TUNE } from '../../src/core/engine/tune';
Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}'));
const ids = (process.argv[2] && process.argv[2] !== 'todas' ? process.argv[2].split(',') : process.argv[2] ? circuitIds() : ['monza', 'monaco', 'barcelona', 'spa']); const N = +(process.argv[3] ?? 2); const curve: number[][] = []; const real = [0, .17, .36, .41, .52, .57, .69, .96, 1.29, 1.52, 1.67, 1.8, 2.04, 2.24, 2.46, 2.74, 3.12, 3.4, 3.74, 3.93, 4.54, 5.17];
for (const id of ids) for (let k = 1; k <= N; k++) { const cfg = raceConfig(id, { kind: 'Q', seed: k, weatherSeed: k, dry: true } as any); const c0 = process.cpuUsage().user; const s = new Session(cfg); s.runToEnd(); const r = s.result(); const ms = (process.cpuUsage().user - c0) / 1000; const p = r.classification[0]!; const best = (c: any) => Math.min(...(c.segmentTimes ?? []).filter((x: number) => x > 0));
  r.classification.forEach((c, i) => { const g = (best(c) / best(p) - 1) * 100; if (isFinite(g)) (curve[i] ??= []).push(g); });
  console.log(id.padEnd(10), k, 'T', s.time.toFixed(0), 'ms', ms.toFixed(0), 'pole', p.time.toFixed(3), 'ref', cfg.circuit.refPole, 'dif', (p.time - cfg.circuit.refPole).toFixed(2), r.classification.slice(0, 5).map(c => c.driverId.split('-').pop()).join(' '), 'sin tiempo', r.classification.filter(c => !c.bestLap).length, 'roja', r.red); }
console.log('pos  sim%  real%'); console.log(curve.map((x, i) => `P${i + 1} ${(x.reduce((a, b) => a + b, 0) / x.length).toFixed(2)}/${real[i]}`).join('  '));
