/**
 * Juega N temporadas seguidas y reporta campeones, puntos, dinero, tope, mercado, edades y despidos.
 * Uso: npx tsx tools/balance/season-report.ts [--years 10] [--seed 1] [--seeds 1] [--team williams] [--engine] [--verbose]
 * Con --engine las carreras y los sprints se corren con el motor completo (1-2 s cada una); las prácticas y la clasificación, con el modelo rápido.
 */
import { performance } from 'node:perf_hooks';
import type { GameState, NewGameOptions } from '../../src/core/types';
import { advance } from '../../src/core/mgmt/advance';
import { acceptJob } from '../../src/core/mgmt/career';
import { setLogSink } from '../../src/core/mgmt/common';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { newGame } from '../../src/core/mgmt/newgame';
import { isClassified } from '../../src/core/mgmt/standings';
import { ageAt } from '../../src/core/util/dates';
import { packSave } from '../../src/core/mgmt/save';
import { simulateWeekend, type SessionRunner } from '../../src/core/mgmt/weekend';
import { quickSession } from '../../src/core/mgmt/quickResult';
import { Session } from '../../src/core/engine/session';
import { geom } from './common';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const years = Number(arg('years', '10')), seeds = Number(arg('seeds', '1')), seed0 = Number(arg('seed', '1')), team = arg('team', 'williams'), verbose = process.argv.includes('--verbose');

/** Corre la sesión con el motor real si hay trazado; si no, con el modelo rápido. */
export const engineRunner: SessionRunner = cfg => {
  const g = cfg.kind === 'RACE' || cfg.kind === 'SPRINT' ? geom(cfg.circuit.id) : null; if (!g) return quickSession(cfg); const x = new Session({ ...cfg, geom: g }); x.runToEnd(); return x.result();
};
const runner: SessionRunner = process.argv.includes('--engine') ? engineRunner : quickSession;

export const options = (seed: number, t: string, over: Partial<NewGameOptions> = {}): NewGameOptions => {
  const settings = defaultSettings(); for (const a of Object.values(settings.delegate)) { a.mode = 'resolve'; delete a.maxM; delete a.notIf; }
  return { mode: 'career', seed, saveName: `s${seed}`, createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'engineer' }, team: t, settings, ...over };
};
/** Busca números rotos en todo el estado. */
export function findNaN(o: unknown, path = 's', out: string[] = [], seen = new Set<unknown>()): string[] {
  if (out.length > 8) return out; if (typeof o === 'number') { if (!Number.isFinite(o)) out.push(path); return out; }
  if (o && typeof o === 'object' && !seen.has(o)) { seen.add(o); for (const [k, v] of Object.entries(o)) findNaN(v, `${path}.${k}`, out, seen); } return out;
}
/** Juega hasta el 1 de enero del año `until`. Si el jugador queda sin equipo, toma la mejor oferta que aparezca. `onRound` recibe cada fecha terminada. */
export function play(s: GameState, until: number, onRound?: (s: GameState, i: number) => void): void {
  let guard = 0, seen = s.season.current, y = s.year;
  while (s.year < until) {
    if (++guard > 20000) throw new Error(`trabado en ${s.date}`); const x = advance(s, 7); if (x.reason === 'weekend') simulateWeekend(s, runner);
    if (s.year !== y) { y = s.year; seen = 0; } while (seen < s.season.current) { onRound?.(s, seen); seen++; }
    if (s.manager.unemployed && s.manager.jobOffers.length) acceptJob(s, [...s.manager.jobOffers].sort((a, b) => b.salaryM - a.salaryM)[0]!.team);
  }
}
const fmt = (n: number, d = 0): string => n.toFixed(d);
function report(seed: number): void {
  const s = newGame(options(seed, team)), t0 = performance.now(); const logs: string[] = []; setLogSink((d, a, m) => { if (verbose) logs.push(`${d} [${a}] ${m}`); });
  const champs: string[] = [], tChamps: string[] = [];
  for (let y = 2026; y < 2026 + years; y++) {
    const st = { races: 0, starts: 0, mech: 0, crash: 0, stops: 0, ov: 0, pole: 0, sc: 0, vsc: 0, red: 0, wet: 0, win: new Map<string, number>(), hot: 0 }, qgap = new Map<string, number[]>();
    play(s, y + 1, (g, i) => {
      const r = g.season.rounds[i]!, x = r.results.RACE!, q = r.results.Q!; st.races++; st.sc += x.sc ? 1 : 0; st.vsc += x.vsc ? 1 : 0; st.red += x.red ? 1 : 0; st.wet += x.weatherSummary.rainShare > 0.1 ? 1 : 0;
      for (const c of x.classification) { st.starts++; if (c.status === 'dnf') c.dnfKind === 'mechanical' ? st.mech++ : st.crash++; st.ov += c.overtakes; if (isClassified(x, c)) st.stops += c.stops; }
      if (x.classification[0]!.gridPos === 1) st.pole++; const w = x.classification[0]!.teamId; st.win.set(w, (st.win.get(w) ?? 0) + 1);
      const best = new Map<string, number>(); for (const c of q.classification) { const t = Math.min(...(c.segmentTimes ?? []).filter(v => v > 0), c.bestLap || 1e9); if (t < (best.get(c.teamId) ?? 1e9)) best.set(c.teamId, t); } const p = Math.min(...best.values()); for (const [t, v] of best) qgap.set(t, [...(qgap.get(t) ?? []), (v / p - 1) * 100]);
    });
    const a = s.archive.find(z => z.year === y)!, n = st.races; champs.push(a.drivers[0]!.id); tChamps.push(a.teams[0]!.id);
    console.log(`\n${y} · ${n} carreras · campeón ${a.drivers[0]!.id} (${a.drivers[0]!.points}) vs ${a.drivers[1]!.id} (${a.drivers[1]!.points}) · ganadores ${[...st.win].map(([k, v]) => `${k} ${v}`).join(', ')}`);
    console.log('  equipos  ', a.teams.map(t => `${t.id} ${t.points}`).join(' · '));
    const med = (l: number[]): number => [...l].sort((x, z) => x - z)[Math.floor(l.length / 2)] ?? 0; console.log('  brecha Q ', [...qgap].map(([k, v]) => [k, med(v)] as const).sort((x, z) => x[1] - z[1]).map(([k, v]) => `${k} ${fmt(v, 2)}`).join(' · '));
    console.log(`  abandonos ${fmt((100 * (st.mech + st.crash)) / st.starts, 1)} % (${fmt((100 * st.mech) / st.starts, 1)} mec, ${fmt((100 * st.crash) / st.starts, 1)} acc) · paradas ${fmt(st.stops / Math.max(1, st.starts - st.mech - st.crash), 2)} · adelant. ${fmt(st.ov / n)} · pole gana ${fmt((100 * st.pole) / n)} % · SC ${fmt((100 * st.sc) / n)} VSC ${fmt((100 * st.vsc) / n)} roja ${fmt((100 * st.red) / n)} lluvia ${fmt((100 * st.wet) / n)}`);
    const T = s.teamOrder.map(id => s.teams[id]!), nan = findNaN(s); console.log(`  caja      ${T.map(t => `${t.shortCode} ${fmt(t.finance.cashM)}`).join(' ')}`); const cap = T.map(t => t.finance.capReports.find(c => c.year === y)).filter(c => c && c.verdict !== 'ok').length, ages = T.flatMap(t => t.drivers).filter(Boolean).map(d => ageAt(s.drivers[d!]!.birth, s.date)); console.log(`  jefe en ${s.manager.unemployed ? 'la calle' : s.playerTeam} · ${s.manager.career.filter(c => c.year === y).map(c => `${c.team} ${c.pos}.º${c.reason ? ` ${c.reason}` : ''}`).join(', ')} · pasados del tope ${cap} · edad media ${fmt(ages.reduce((q, w) => q + w, 0) / ages.length, 1)} (${Math.min(...ages)}-${Math.max(...ages)})`); console.log(`  fichajes ${s.market.transferLog.filter(l => l.date.startsWith(String(y))).length} · retirados ${Object.values(s.drivers).filter(d => d.series === 'RETIRED').length} · correo ${s.inbox.length} · guardado ${fmt(packSave(s).length / 1024)} KB${nan.length ? ` · NaN: ${nan.join(', ')}` : ''}`);
  }
  console.log(`\nsemilla ${seed}: pilotos ${new Set(champs).size} campeones (${champs.join(', ')}) · equipos ${new Set(tChamps).size} (${tChamps.join(', ')}) · ${fmt((performance.now() - t0) / 1000, 1)} s`); if (verbose) console.log(logs.slice(-200).join('\n'));
}
if (process.argv[1]?.endsWith('season-report.ts')) for (let i = 0; i < seeds; i++) report(seed0 + i);
