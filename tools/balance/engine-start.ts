/**
 * Vuelta 1 por puesto de largada, contra lo real (129 carreras en seco de 2019-25, f1db + TracingInsights).
 * Uso: engine-start.ts [semillas: 1-4] [circuitos]
 */
import { circuitIds } from './common';
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';
import { TUNE } from '../../src/core/engine/tune';
Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}')); // para probar perillas sin tocar el motor
const avg = (x: number[]): number => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
/** por grupo de largada: [conserva el puesto, cambio medio en valor absoluto] */
const REAL: [string, number, number, number, number][] = [['1', 1, 1, 0.72, 0.64], ['2', 2, 2, 0.52, 0.84], ['3-4', 3, 4, 0.48, 0.77], ['5-8', 5, 8, 0.33, 1.5], ['9-12', 9, 12, 0.28, 1.66], ['13-16', 13, 16, 0.16, 2.01], ['17-20', 17, 20, 0.19, 2.05]];
const pts = [4, 7, 12, 20, 35, 60], led = pts.map(() => [] as number[]), keep: number[][] = Array.from({ length: 24 }, () => []), mv: number[][] = Array.from({ length: 24 }, () => []), net: number[][] = Array.from({ length: 24 }, () => []), all: number[] = [], lead2: number[] = [];
const [a, b] = (process.argv[2] ?? '1-4').split('-').map(Number), ids = process.argv[3]?.split(',') ?? circuitIds();
for (let k = a!; k <= (b ?? a!); k++) for (const id of ids) {
  const s = new Session(raceConfig(id, { seed: k, weatherSeed: k, dry: true })), S = s.sim; for (const c of S.cars) c.auto = true; S.skipPre(); while (S.phase !== 'running') S.step(); const pole = S.cars.find((c) => c.entry.gridPos === 1)!;
  pts.forEach((p, j) => { while (S.t < S.raceStart + p) S.step(); led[j]!.push(+(pole.pos === 1)); }); while (S.t < S.raceStart + 400 && !S.cars.every((c) => c.retired || c.positions.length > 0)) S.step();
  const one = S.cars.filter((c) => c.positions.length), d: number[] = []; for (const c of one) { const g = c.entry.gridPos!, x = c.positions[0]! - g; keep[g]!.push(+(x === 0)); mv[g]!.push(Math.abs(x)); net[g]!.push(x); d.push(Math.abs(x)); if (g === 2) lead2.push(+(c.positions[0] === 1)); } all.push(avg(d));
}
console.log(`${all.length} largadas · |Δ| medio ${avg(all).toFixed(2)} (real 1,58) · el 2.º lidera ${avg(lead2).toFixed(2)} (0,24) · pole 1.ª a los ${pts.map((p, j) => `${p} s ${avg(led[j]!).toFixed(2)}`).join(', ')}`);
for (const [n, x, y, rk, rm] of REAL) { const g = Array.from({ length: y - x + 1 }, (_, i) => x + i); console.log(`larga ${n.padEnd(6)} conserva ${avg(g.flatMap((i) => keep[i]!)).toFixed(2)} (${rk})  |Δ| ${avg(g.flatMap((i) => mv[i]!)).toFixed(2)} (${rm})  neto ${avg(g.flatMap((i) => net[i]!)).toFixed(2)}`); }
