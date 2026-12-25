/**
 * Reporte del subsistema técnico. Uso: npx tsx tools/balance/tech-report.ts [modo] [n] [equipo]
 *   temporadas  n años de una partida (5): ritmo por equipo, gasto contra tope, aciertos y túnel usado
 *   parrilla    n partidas de 2026 (6): brecha por tramo contra la calibración real, éxito de las piezas y campeones
 *   concepto    n partidas (8): qué rinde cada filosofía del auto nuevo para un mismo equipo
 */
import { readFileSync } from 'node:fs';
import type { GameState } from '../../src/core/types';
import { newGame } from '../../src/core/mgmt/newgame';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { passDay } from '../../src/core/mgmt/advance';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { knowledgeAvg, REF_LAP_S, techApi, teamPace } from '../../src/core/mgmt/tech';

const [mode = 'temporadas', nRaw, team = 'haas', seed0 = '500'] = process.argv.slice(2);
const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), sd = (l: number[]): number => Math.sqrt(mean(l.map(x => (x - mean(l)) ** 2)));
const f = (v: number, d = 2): string => v.toFixed(d);
function start(seed: number): GameState {
  const s = newGame({ mode: 'career', seed, saveName: 'reporte', createdOn: '2026-01-01', manager: { name: 'Reporte', nat: 'AR', avatar: 'a', background: 'engineer' }, team, settings: defaultSettings() } as unknown as Parameters<typeof newGame>[0]);
  s.settings.delegate.parts = { mode: 'resolve' }; s.settings.delegate.manufacture = { mode: 'resolve' }; return s; // el equipo del jugador lo maneja su dirección técnica
}
const run = (s: GameState, to: string, each?: (s: GameState) => void): void => { while (s.date < to) { const r = s.season.rounds.find(x => x.status === 'future'); if (r && s.date >= r.dates[0]) simulateWeekend(s); else passDay(s); each?.(s); } };
const paces = (s: GameState): Record<string, number> => Object.fromEntries(s.teamOrder.map(t => [t, teamPace(s, t)]));
const gapPct = (p: Record<string, number>, t: string): number => ((Math.max(...Object.values(p)) - p[t]!) / REF_LAP_S) * 100;

function temporadas(years: number): void {
  const s = start(7);
  for (let y = 0; y < years; y++) {
    const spent: Record<string, Record<string, number>> = {}, seen = new Set<unknown>();
    // el libro contable se resume cada mes: se suma cada asiento apenas aparece
    const watch = (x: GameState): void => { for (const t of x.teamOrder) for (const e of x.teams[t]!.finance.ledger.slice(-60)) if (!seen.has(e) && e.date.startsWith(String(x.year))) { seen.add(e); const c = (spent[t] ??= {}); c[e.cat] = (c[e.cat] ?? 0) - e.amountM; } };
    watch(s); run(s, s.season.rounds[0]!.dates[0], watch); const p0 = paces(s); run(s, s.season.rounds.at(-1)!.dates[1], watch); const p1 = paces(s); run(s, `${s.year}-12-31`, watch);
    console.log(`\n${s.year}  equipo        brecha % ini → fin   mejora s   desarrollo  piezas  choques  obras   tope usado     piezas ok/parcial/mal  estrenos  saber  concepto  ing.  inst.`);
    for (const t of [...s.teamOrder].sort((a, b) => p1[b]! - p1[a]!)) {
      const T = s.teams[t]!, c = spent[t] ?? {}, l = T.tech!.tally?.year === s.year ? T.tech!.tally : undefined, g = techApi.gridAudit(s).find(x => x.team === t)!;
      console.log('     ', t.padEnd(13), f(gapPct(p0, t)).padStart(6), '→', f(gapPct(p1, t)).padEnd(6), f(p1[t]! - p0[t]!).padStart(11), f(c.development ?? 0, 0).padStart(11), f(c.manufacture ?? 0, 0).padStart(8), f(c.crash ?? 0, 0).padStart(8), f(c.facilityBuild ?? 0, 0).padStart(7), `${f(T.finance.capSpentM, 0)}/${f(T.finance.capLimitM, 0)}`.padStart(13), (l ? `${l.ok}/${l.partial}/${l.fail}` : '-').padStart(18), String(g.partsIntroduced).padStart(12), f(knowledgeAvg(T), 0).padStart(7), (T.nextCar.concept?.id ?? '-').padStart(9), String(T.engineers).padStart(5), String(Object.values(T.facilities).reduce((a, x) => a + x.level, 0)).padStart(5));
    }
    run(s, `${s.year + 1}-01-02`);
    console.log(`  presentación ${s.year}:`, s.teamOrder.map(t => `${t} ${s.teams[t]!.tech!.launch!.lapS >= 0 ? '+' : ''}${f(s.teams[t]!.tech!.launch!.lapS)}`).join('  '));
  }
}
function parrilla(n: number): void {
  const cal = (JSON.parse(readFileSync(new URL('../../src/core/data/json/calib2026.json', import.meta.url), 'utf8')) as { summary: { teamGap: Record<string, Record<string, number>> } }).summary.teamGap;
  const at = [3, 9, 15, 21], acc: Record<string, number[][]> = {}, tally = { ok: 0, partial: 0, fail: 0 }, champ: Record<string, number> = {}, final: { t: string; d: number }[] = [];
  for (let i = 0; i < n; i++) {
    const s = start(100 + i); at.forEach((r, k) => { run(s, s.season.rounds[r - 1]!.dates[0]); const p = paces(s); for (const t of s.teamOrder) (acc[t] ??= [[], [], [], []])[k]!.push(gapPct(p, t)); });
    run(s, s.season.rounds.at(-1)!.dates[1]); const w = [...s.season.teams].sort((a, b) => b.points - a.points)[0]!.id; champ[w] = (champ[w] ?? 0) + 1;
    for (const t of s.teamOrder) { const y = s.teams[t]!.tech!.tally; if (y) for (const k of ['ok', 'partial', 'fail'] as const) tally[k] += y[k]; }
  }
  console.log(`2026, ${n} partidas. Brecha % por tramo del año: juego (± entre partidas) y real`);
  for (const t in acc) { const real = ['r1_6', 'r7_12', 'r13_18', 'r19_23'].map(k => cal[t]?.[k] ?? 0); console.log(' ', t.padEnd(13), acc[t]!.map((l, k) => `${f(mean(l))}±${f(sd(l))} (${f(real[k]!)})`.padEnd(20)).join('')); final.push({ t, d: mean(acc[t]![3]!) - real[3]! }); }
  const tot = tally.ok + tally.partial + tally.fail;
  console.log(`  error medio en el cierre ${f(mean(final.map(x => Math.abs(x.d))))} puntos · piezas: ${f((tally.ok / tot) * 100, 0)} % cumplen, ${f((tally.partial / tot) * 100, 0)} % a medias, ${f((tally.fail / tot) * 100, 0)} % fracasan · campeones`, champ);
}
function concepto(n: number): void {
  const out: Record<string, { ini: number[]; fin: number[] }> = {};
  for (let i = 0; i < n; i++) {
    const base = start(Number(seed0) + i); base.teams[team]!.nextCar.focusPct = 30; run(base, '2026-08-03'); base.teams[team]!.finance.cashM = Math.max(40, base.teams[team]!.finance.cashM);
    for (const id of ['bold', 'balanced', 'safe'] as const) {
      const s = structuredClone(base), r = techApi.chooseConcept(s, id); if (!r.ok) { console.log(r.reason); continue; }
      const rel = (): number => teamPace(s, team) - mean(s.teamOrder.filter(t => t !== team).map(t => teamPace(s, t))), o = (out[id] ??= { ini: [], fin: [] });
      run(s, '2027-03-01'); o.ini.push(rel()); run(s, '2027-11-15'); o.fin.push(rel());
    }
  }
  console.log(`${team}: ritmo de 2027 contra el promedio de la parrilla, s/vuelta (${n} partidas)`);
  for (const id in out) { const o = out[id]!; console.log(' ', id.padEnd(9), `arranque ${f(mean(o.ini))} ± ${f(sd(o.ini))}   cierre ${f(mean(o.fin))} ± ${f(sd(o.fin))}   de ${f(Math.min(...o.fin))} a ${f(Math.max(...o.fin))}`); }
}
if (mode === 'parrilla') parrilla(Number(nRaw) || 6); else if (mode === 'concepto') concepto(Number(nRaw) || 8); else temporadas(Number(nRaw) || 5);
