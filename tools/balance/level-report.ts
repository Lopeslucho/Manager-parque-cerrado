/** Nivel de cada equipo en clasificación, motor completo y `quickResult`, contra 2026 real por tramo del año.
 *  Los valores de teams.json son el auto de las primeras fechas (la partida arranca en enero): se comparan con las fechas 1 a 6.
 *  Uso: npx tsx tools/balance/level-report.ts [semillas=2] [circuitos|todas] [--quick] [--races] [--from N]   (calib2026 sólo para medir) */
import { circuitIds, calib } from './common';
import { raceConfig, teams } from './strat-common';
import { Session } from '../../src/core/engine/session';
import { quickSession } from '../../src/core/mgmt/quickResult';
import type { SessionResult } from '../../src/core/types/session';

import { TUNE } from '../../src/core/engine/tune';
Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}')); // probar perillas del motor sin tocarlo
const a = process.argv.slice(2).filter(x => !x.startsWith('-')), has = (f: string): boolean => process.argv.includes(f);
const n = Number(a[0] ?? 2), from = Number(process.env.FROM ?? 1), ids = !a[1] || a[1] === 'todas' ? circuitIds() : a[1].split(','), quick = has('--quick');
const mean = (x: number[]): number => x.reduce((p, q) => p + q, 0) / (x.length || 1), f = (x: number): string => x.toFixed(2).padStart(6);
type Row = Record<string, [number[], number[]]>; const sim: Row = {}, curve: number[][] = []; let poleWin = 0, races = 0; const poles: Record<string, number> = {};
const best = (t?: number[]): number => Math.min(...(t ?? []).filter(x => x > 0));
function add(r: SessionResult): void {
  const c = r.classification, p = c[0]!, pt = p.segmentTimes!.at(-1)!, seg = [0, 1, 2].map(i => Math.min(...c.map(x => x.segmentTimes?.[i] ?? 0).filter(x => x > 0)));
  poles[p.teamId] = (poles[p.teamId] ?? 0) + 1;
  c.forEach((x, i) => { const t = x.segmentTimes?.at(-1) ?? 0; if (t > 0) (curve[i] ??= []).push((t / pt - 1) * 100); });
  for (const t of teams) { const l = c.filter(x => x.teamId === t.id && best(x.segmentTimes) < 1e9); if (!l.length) continue; const top = l[0]!, k = top.segmentTimes!.length - 1, v = top.segmentTimes![k]!; if (!(v > 0)) continue; const o = (sim[t.id] ??= [[], []]); o[0].push((v / pt - 1) * 100); o[1].push((v / seg[k]! - 1) * 100); }
}
for (const id of ids) for (let k = from; k < from + n; k++) {
  const cfg = raceConfig(id, { kind: 'Q', seed: k, weatherSeed: k, dry: true } as never);
  if (quick) add(quickSession(cfg)); else { const s = new Session(cfg); s.runToEnd(); add(s.result()); }
  if (has('--races') && quick) { const rc = raceConfig(id, { seed: k, dry: true }); const r = quickSession(rc); races++; if (r.classification[0]!.gridPos === 1) poleWin++; }
}
const R = calib.races as unknown as { round: number; quali: string; teamGap: Record<string, [number, number]>; pGap: number[] }[];
const span = (x: number, y: number): typeof R => R.filter(r => r.quali === 'dry' && r.round >= x && r.round <= y), g = (rs: typeof R, t: string, i: 0 | 1): number => mean(rs.flatMap(r => (r.teamGap[t] ? [r.teamGap[t]![i]] : [])));
const S = [span(1, 6), span(1, 23)];
console.log(`${quick ? 'quickResult' : 'motor'}: ${ids.length} pistas × ${n}\nequipo        contra la pole (juego, real 1-6, real año)   contra el mejor de su tanda (juego, real 1-6, real año)`);
for (const t of [...teams].sort((x, y) => mean(sim[x.id]![0]) - mean(sim[y.id]![0]))) console.log(t.id.padEnd(13), f(mean(sim[t.id]![0])), ...S.map(s => f(g(s, t.id, 0))), '    ', f(mean(sim[t.id]![1])), ...S.map(s => f(g(s, t.id, 1))), '   poles', poles[t.id] ?? 0);
const pg = (rs: typeof R, i: number): number => mean(rs.flatMap(r => (r.pGap[i] ? [r.pGap[i]!] : [])));
console.log('puesto: juego/real 1-6/real año  ' + [1, 2, 3, 4, 7, 9, 14, 19].map(i => `P${i + 1} ${mean(curve[i]!).toFixed(2)}/${pg(S[0]!, i).toFixed(2)}/${pg(S[1]!, i).toFixed(2)}`).join('  '));
if (races) console.log(`gana la pole (quick, ${races}): ${(100 * poleWin / races).toFixed(0)} %`);
