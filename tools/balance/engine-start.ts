/**
 * Vuelta 1 por puesto de largada, contra lo real (129 carreras en seco de 2019-25, f1db + TracingInsights).
 * Uso: engine-start.ts [semillas: 1-4] [circuitos] · TUNE='{"lap1Pass":0.4}' prueba perillas sin tocar el motor
 */
import { circuitIds } from './common';
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';
import { TUNE } from '../../src/core/engine/tune';
const avg = (x: number[]): number => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
/** por grupo de largada: desde, hasta, conserva el puesto, cambio medio en valor absoluto */
const REAL: [number, number, number, number][] = [[1, 1, 0.72, 0.64], [2, 2, 0.52, 0.84], [3, 4, 0.48, 0.77], [5, 8, 0.33, 1.5], [9, 12, 0.28, 1.66], [13, 16, 0.16, 2.01], [17, 20, 0.19, 2.05]];
const PTS = [4, 7, 12, 20, 35, 60];
export interface Starts { n: number; /** cambio medio de puestos en la vuelta 1 */ move: number; /** el segundo termina la vuelta adelante */ second: number; /** la pole sigue primera a los PTS segundos */ led: number[]; rows: { from: number; to: number; keep: number; move: number; net: number }[] }
export function starts(list: [id: string, seed: number][]): Starts {
  const led = PTS.map(() => [] as number[]), x: number[][] = Array.from({ length: 24 }, () => []), all: number[] = [];
  for (const [id, seed] of list) {
    const s = new Session(raceConfig(id, { seed, weatherSeed: seed, dry: true })), S = s.sim; for (const c of S.cars) c.auto = true; S.skipPre(); while (S.phase !== 'running') S.step(); const pole = S.cars.find((c) => c.entry.gridPos === 1)!;
    PTS.forEach((p, j) => { while (S.t < S.raceStart + p) S.step(); led[j]!.push(+(pole.pos === 1)); }); while (S.t < S.raceStart + 400 && !S.cars.every((c) => c.retired || c.positions.length > 0)) S.step();
    const d: number[] = []; for (const c of S.cars) if (c.positions.length) { const g = c.entry.gridPos!, y = c.positions[0]! - g; x[g]!.push(y); d.push(Math.abs(y)); } all.push(avg(d));
  }
  return { n: all.length, move: avg(all), second: avg(x[2]!.map((y) => +(y === -1))), led: led.map(avg), rows: REAL.map(([from, to]) => { const y = x.slice(from, to + 1).flat(); return { from, to, keep: avg(y.map((v) => +(v === 0))), move: avg(y.map(Math.abs)), net: avg(y) }; }) };
}
if (process.argv[1]?.includes('start')) {
  Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}'));
  const [a, b] = (process.argv[2] ?? '1-4').split('-').map(Number), ids = process.argv[3]?.split(',') ?? circuitIds(), list: [string, number][] = []; for (let k = a!; k <= (b ?? a!); k++) for (const id of ids) list.push([id, k]);
  const r = starts(list); console.log(`${r.n} largadas · |Δ| medio ${r.move.toFixed(2)} (real 1,58) · el 2.º lidera ${r.second.toFixed(2)} (0,24) · pole 1.ª a los ${PTS.map((p, j) => `${p} s ${r.led[j]!.toFixed(2)}`).join(', ')}`);
  r.rows.forEach((o, i) => console.log(`larga ${`${o.from}-${o.to}`.padEnd(6)} conserva ${o.keep.toFixed(2)} (${REAL[i]![2]})  |Δ| ${o.move.toFixed(2)} (${REAL[i]![3]})  neto ${o.net.toFixed(2)}`));
}
