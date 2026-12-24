/**
 * Juega N años con los once equipos en manos de la IA y resume la vida de la gente: medias, edades, sueldos, retiros, debuts, F2/F3, staff y butacas.
 * Uso: npx tsx tools/balance/people-report.ts [--years 20] [--seed 1] [--verbose] [--player williams]
 */
import type { DelegateRule, Driver, GameState } from '../../src/core/types';
import { advance } from '../../src/core/mgmt/advance';
import { becomeUnemployed } from '../../src/core/mgmt/career';
import { allTeams, setLogSink } from '../../src/core/mgmt/common';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { newGame } from '../../src/core/mgmt/newgame';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { ageOf, overall } from '../../src/core/mgmt/people/model';
import { roleRating } from '../../src/core/mgmt/people/gen';
import { avg } from '../../src/core/util/math';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const years = Number(arg('years', '20')), seed = Number(arg('seed', '1')), verbose = process.argv.includes('--verbose'), team = arg('player', 'williams'), asPlayer = process.argv.includes('--player');
const settings = defaultSettings();
for (const k of Object.keys(settings.delegate) as (keyof typeof settings.delegate)[]) settings.delegate[k] = { mode: 'resolve' } satisfies DelegateRule;
const s: GameState = newGame({ mode: 'career', seed, saveName: `p${seed}`, createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'engineer' }, team, settings });
const count: Record<string, number> = {};
setLogSink((d, a, m) => {
  if (a !== 'people') { if (a === 'mercado' && verbose) console.log(d, m); return; }
  const k = m.split(' ')[0]!; count[k] = (count[k] ?? 0) + 1; if (verbose) console.log(d, m);
});
if (!asPlayer) becomeUnemployed(s, 'test');

const f = (n: number, d = 1): string => n.toFixed(d), nm = (d: Driver | undefined): string => (d ? `${d.first[0]}. ${d.last}${d.fictional ? '*' : ''}` : '—');
const grid = (): Driver[] => allTeams(s).flatMap(t => t.drivers).filter((x): x is string => !!x).map(x => s.drivers[x]!);
const lineup = (): string[] => allTeams(s).flatMap(t => t.drivers.map(d => `${t.id}:${d}`)), bosses = (): string => allTeams(s).map(t => t.staff.find(i => s.staff[i]?.role === 'teamPrincipal') ?? '-').join();
let midSwaps = 0, prevLine = lineup(), bossMoves = 0, prevBoss = bosses().split(',');
let empty = 0, noContract = 0, guard = 0, prevGrid = new Set(grid().map(d => d.id));
const careers: number[] = [], debutAges: number[] = [], seen = new Set<string>(grid().map(d => d.id));

function line(): void {
  const g = grid(), o = g.map(overall).sort((a, b) => b - a), a = g.map(d => ageOf(s, d)), sal = g.map(d => d.contract?.salaryM ?? 0).sort((x, y) => y - x), lv = (js: GameState['juniors']['f2']): string => f(avg(js.teams.flatMap(t => t.drivers).map(x => overall(s.drivers[x]!))));
  console.log(`${s.year} media ${f(avg(o))} [${f(o[0]!)} … ${f(o[21] ?? 0)}] edad ${f(avg(a))} (${Math.min(...a)}-${Math.max(...a)}) sueldos tot ${f(sal.reduce((x, y) => x + y, 0), 0)} máx ${f(sal[0]!)} med ${f(sal[11]!)} mín ${f(sal[21] ?? 0, 2)} | AR en F1 ${g.filter(d => d.nat === 'AR').length} | F2 ${lv(s.juniors.f2)} F3 ${lv(s.juniors.f3)}`);
}
line();
while (s.year < 2026 + years) {
  if (++guard > 30000) throw new Error(`trabado ${s.date}`);
  const y = s.year, x = advance(s, 1); if (x.reason === 'weekend') simulateWeekend(s);
  for (const t of allTeams(s)) for (const c of [0, 1] as const) if (!t.cars[c].driverId || !t.drivers[c]) empty++;
  const ln = lineup(), out0 = ln.filter(q => !prevLine.includes(q)).length; if (s.year === y && out0) midSwaps += out0; prevLine = ln; const bo = bosses().split(','); bossMoves += bo.filter((q, i) => q !== prevBoss[i]).length; prevBoss = bo;
  if (s.year === y) continue;
  const g = grid(), now = new Set(g.map(d => d.id)), rookies = g.filter(d => !seen.has(d.id) && !d.career.starts), out = [...prevGrid].filter(i => !now.has(i));
  for (const d of rookies) debutAges.push(ageOf(s, d)); for (const d of g) seen.add(d.id);
  for (const i of out) { const d = s.drivers[i]; if (d?.series === 'RETIRED') careers.push(d.career.starts); }
  for (const d of g) if (!d.contract) noContract++;
  prevGrid = now; line();
  const champ = (k: string): Driver | undefined => s.drivers[String(s.flags[`people:champ:${k}:${y}`])], f2 = champ('F2');
  console.log(`   cambios ${out.length}  debutan: ${rookies.map(d => `${nm(d)} ${ageOf(s, d)}a ${f(overall(d), 0)}/${f(d.potential, 0)}`).join(', ') || '—'} | F2 ${y}: ${nm(f2)} → ${f2 ? f2.contract?.role ?? f2.series : ''}  F3: ${nm(champ('F3'))}`);
}
console.log('\nmovimientos', JSON.stringify(count));
console.log('cambios de titular a mitad de año', midSwaps, `(${f(midSwaps / years)} por año)`, '· cambios de jefe de equipo', bossMoves, `(${f(bossMoves / years)} por año)`, '· lesiones por año', f((count['lesión'] ?? 0) / years));
console.log('butacas vacías (auto-día)', empty, '· titulares sin contrato', noContract, '· edad de debut', f(avg(debutAges.length ? debutAges : [0])), '· largadas al retiro', f(avg(careers.length ? careers : [0]), 0), '· máx. largadas', Math.max(...Object.values(s.drivers).map(d => d.career.starts)));
const last = grid().sort((a, b) => overall(b) - overall(a));
console.log('grilla final', last.map(d => `${nm(d)} ${ageOf(s, d)} ${f(overall(d), 0)}/${f(d.potential, 0)} $${f(d.contract?.salaryM ?? 0)} ${d.contract?.team ?? '?'}`).join(' · '));
console.log('staff por equipo', allTeams(s).map(t => `${t.id} ${t.staff.length} ${f(avg(t.staff.map(i => roleRating(s.staff[i]!, s.staff[i]!.role))), 0)}`).join(' · '));
console.log('pilotos guardados', Object.keys(s.drivers).length, 'staff', Object.keys(s.staff).length, 'marcas', Object.keys(s.flags).filter(k => k.startsWith('people:')).length);
console.log('academias', allTeams(s).map(t => `${t.id} ${t.academy.length}`).join(' · '), '· boxes', allTeams(s).map(t => `${t.id} ${f(t.pit.skill, 0)}/${f(t.pit.consistency, 0)}`).join(' · '));
