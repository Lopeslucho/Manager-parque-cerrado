/**
 * Resultado rápido (`quickResult`) contra la temporada real de 2026, usando sólo carreras secas.
 *   npx tsx tools/balance/quick-report.ts [partidas=4] [equipo=haas]
 * Lee calib2026.json, que es únicamente para medir: el juego nunca lo importa.
 */
import { readFileSync } from 'node:fs';
import type { GameState } from '../../src/core/types';
import { advance } from '../../src/core/mgmt/advance';
import { newGame } from '../../src/core/mgmt/newgame';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { options } from './season-report';

type Real = { summary: Record<string, number>; standings: { constructors: [string, number][]; drivers: [string, number][] }; races: { quali: string; race: string; teamGap: Record<string, [number, number]>; pGap: number[]; winnerTeam: string; dnf: { type: string }[] }[] };
const cal = JSON.parse(readFileSync(new URL('../../src/core/data/json/calib2026.json', import.meta.url), 'utf8')) as Real;
const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / (a.length || 1), sd = (a: number[]): number => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const [n = '4', team = 'haas'] = process.argv.slice(2);
interface Acc { pole: number[]; wGrid: number[]; dnf: number[]; acc: number[]; over: number[]; lead: number[]; stops: number[]; sc: number[]; vsc: number[]; red: number[]; gap: Record<string, number[][]>; pGap: number[][]; champWins: number[]; pts: Record<string, number[]>; mate: number[] }
const A: Acc = { pole: [], wGrid: [], dnf: [], acc: [], over: [], lead: [], stops: [], sc: [], vsc: [], red: [], gap: {}, pGap: [], champWins: [], pts: {}, mate: [] };
const top: string[] = [];
for (let seed = 1; seed <= Number(n); seed++) {
  const s: GameState = newGame(options(seed, team)); while (s.season.current < s.season.rounds.length) if (advance(s, 30).reason === 'weekend') simulateWeekend(s);
  const wins: Record<string, number> = {}, gaps: Record<string, number[]> = {};
  for (const r of s.season.rounds) {
    const q = r.results.Q!, x = r.results.RACE!, c = x.classification, w = c[0]!; wins[w.teamId] = (wins[w.teamId] ?? 0) + 1;
    if (!q.weatherSummary.rainShare) { const l = q.classification.map(y => y.time).sort((a, b) => a - b), best: Record<string, number> = {}; A.pGap.push(l.map(t => (t / l[0]! - 1) * 100)); for (const y of q.classification) { const seg = Math.min(...(y.segmentTimes ?? [y.time])); best[y.teamId] = Math.min(best[y.teamId] ?? 1e9, seg); } const m = Math.min(...Object.values(best)); for (const t in best) (gaps[t] ??= []).push((best[t]! / m - 1) * 100); }
    if (x.weatherSummary.rainShare) continue;
    A.pole.push(w.gridPos === 1 ? 100 : 0); A.wGrid.push(w.gridPos); const d = c.filter(y => y.status === 'dnf'); A.dnf.push(100 * d.length / c.length); A.acc.push(100 * d.filter(y => y.dnfKind !== 'mechanical').length / c.length);
    A.over.push(c.reduce((a, y) => a + y.overtakes, 0)); A.lead.push(Math.max(0, x.leaders.length - 1)); A.stops.push(mean(c.filter(y => y.status === 'finished').map(y => y.stops))); A.sc.push(x.sc ? 100 : 0); A.vsc.push(x.vsc ? 100 : 0); A.red.push(x.red ? 100 : 0);
  }
  for (const t in gaps) (A.gap[t] ??= []).push(gaps[t]!); for (const t of s.season.teams) (A.pts[t.id] ??= []).push(t.points); A.champWins.push(wins[s.season.teams[0]!.id] ?? 0); top.push(`${s.season.teams[0]!.id}/${s.season.drivers[0]!.id} ${s.season.drivers[0]!.points}`);
}
const S = cal.summary, f = (x: number, d = 1): string => x.toFixed(d), row = (name: string, game: number, real: number, d = 1): void => console.log(name.padEnd(34), f(game, d).padStart(8), f(real, d).padStart(8));
/** variación de una carrera a otra, sin la tendencia del año: desvío de la diferencia entre fechas seguidas / √2 */
const jitter = (a: number[]): number => { const d = a.slice(1).map((x, i) => x - a[i]!); return sd(d) / Math.SQRT2; };
const realGap: Record<string, number[]> = {}; for (const r of cal.races) if (r.quali === 'dry') for (const t in r.teamGap) (realGap[t] ??= []).push(r.teamGap[t]![1]);
console.log(`${n} temporadas 2026 rápidas (${A.pole.length} carreras secas)`.padEnd(34), 'juego'.padStart(8), 'real'.padStart(8));
row('gana la pole, %', mean(A.pole), S.p1WinPct!); row('grilla media del ganador', mean(A.wGrid), S.avgWinnerGrid!); row('abandonos, %', mean(A.dnf), S.dnfPct!); row('  por accidente, %', mean(A.acc), S.dnfAccPct!); row('adelantamientos', mean(A.over), S.overtakesPerRace!); row('cambios de líder', mean(A.lead), S.leadChanges!); row('paradas', mean(A.stops), S.stopsAvg!, 2);
row('con SC, %', mean(A.sc), S.scPct!); row('con VSC, %', mean(A.vsc), S.vscPct!); row('con roja, %', mean(A.red), S.redPct!); row('triunfos del campeón', mean(A.champWins), 13);
row('variación de fecha a fecha, %', mean(Object.values(A.gap).flatMap(l => l.map(jitter))), mean(Object.values(realGap).map(jitter)), 2);
const cur = (i: number): number => mean(A.pGap.map(l => l[i]!)), real = S.curve as unknown as number[]; console.log('brecha por puesto, %'.padEnd(34), [1, 2, 5, 9, 14, 19, 21].map(i => `P${i + 1} ${f(cur(i), 2)}/${f(real[i]!, 2)}`).join('  '));
console.log('puntos (juego: media y rango)'); for (const [t, p] of cal.standings.constructors) { const l = A.pts[t] ?? [0]; console.log(' ', t.padEnd(13), f(mean(l), 0).padStart(5), `${Math.min(...l)}-${Math.max(...l)}`.padStart(9), String(p).padStart(6)); }
console.log('campeones:', top.join(' · '));
