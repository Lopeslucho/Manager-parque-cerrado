/** Corre clasificaciones y prácticas completas y muestra tiempos, cortes, tandas y uso de gomas.
 *  Uso: npx tsx tools/balance/strat-quali.ts Q|SQ|FP1|FP2|FP3 [semillas] [circuitos] [--wet] [-v] */
import { Session } from '../../src/core/engine/session';
import { stubModules } from '../../src/core/engine/stubs';
import { createPlanner } from '../../src/core/engine/planner';
import { createRaceControl } from '../../src/core/engine/racecontrol';
import { createSetupModel } from '../../src/core/engine/setup';
import { createWeather } from '../../src/core/engine/weather';
import { calib, geom } from './common';
import { raceConfig, rounds, teams } from './strat-common';
import type { SessionKey } from '../../src/core/types/data';

const a = process.argv.slice(2).filter((x) => !x.startsWith('-')), has = (f: string): boolean => process.argv.includes(f), kind = (a[0] ?? 'Q') as SessionKey, n = Number(a[1] ?? 2), ids = a[2]?.split(',') ?? rounds.map((r) => r.circuit).filter((c) => geom(c)).slice(0, 6);
const mods = { ...stubModules, weather: createWeather, control: createRaceControl, setup: createSetupModel, planner: createPlanner };
let ms = 0, k = 0; const gapP = [0, 0, 0, 0], poleErr: number[] = []; let improved = 0, runs = 0, noTime = 0;
for (const id of ids) for (let s = 1; s <= n; s++) {
  const cfg = raceConfig(id, { kind, seed: s, dry: !has('--wet') }), t0 = performance.now(), ses = new Session(cfg, mods); ses.runToEnd(); const dt = performance.now() - t0; ms += dt; k++; const r = ses.result(), c = r.classification, P = c[0]!;
  const seg = (i: number): string => (c[i]?.segmentTimes ?? []).map((x) => x.toFixed(2)).join('/');
  const out = (i: number): number => { const t = c[i]!.segmentTimes ?? []; return (t.filter((x) => x > 0).at(-1) ?? 0) - (P.segmentTimes?.[t.length - 1] ?? 0); };
  if (kind === 'Q') { [4, 9, 14, 19].forEach((i, q) => { gapP[q]! += out(i) / (cfg.circuit.refPole / 85); }); poleErr.push((P.bestLap / (calib.races.find((x) => x.circuit === id)?.pole ?? P.bestLap) - 1) * 100); }
  const ev = r.events, rn = ev.filter((e) => e.type === 'pitOut').length; runs += rn; noTime += c.filter((x) => !x.bestLap).length; const q1 = c.filter((x) => x.segmentTimes?.[0]); improved += q1.length;
  console.log(id.padEnd(13), s, `pole ${P.driverId} ${P.bestLap.toFixed(3)} [${seg(0)}] ref ${cfg.circuit.refPole}`, `P5 +${out(4).toFixed(2)} P10 +${out(9).toFixed(2)} P15 +${out(14).toFixed(2)} P20 +${out(19).toFixed(2)}`, `tandas ${rn}`, `rojas ${r.red}`, `sin tiempo ${c.filter((x) => !x.bestLap).length}`, `dur ${(r.duration / 60).toFixed(0)} min`, `${dt.toFixed(0)} ms`);
  if (has('-v')) { for (const x of c.slice(0, 22)) console.log('   ', String(x.pos).padStart(2), x.driverId.padEnd(22), (x.segmentTimes ?? []).map((q) => q.toFixed(3)).join('  '), x.stints.map((q) => q.kind).join(''), x.practice ? JSON.stringify(x.practice) : ''); for (const e of ev) if (['eliminated', 'segmentEnd', 'penalty', 'redFlag', 'message'].includes(e.type) && e.weight >= 2) console.log('     ', Math.round(e.t), e.type, e.car !== undefined ? cfg.entries[e.car]!.code : '', JSON.stringify(e.data)); }
}
if (kind === 'Q') console.log(`\nmedia normalizada a 85 s: P5 +${(gapP[0]! / k).toFixed(2)} P10 +${(gapP[1]! / k).toFixed(2)} P15 +${(gapP[2]! / k).toFixed(2)} P20 +${(gapP[3]! / k).toFixed(2)} (mismo segmento) · pole vs real ${(poleErr.reduce((x, y) => x + y, 0) / poleErr.length).toFixed(2)} %`);
console.log(`tandas por sesión ${(runs / k).toFixed(0)}, sin tiempo ${(noTime / k).toFixed(1)}, ${(ms / k).toFixed(0)} ms por sesión; equipos ${teams.length}`);
