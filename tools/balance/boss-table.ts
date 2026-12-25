/**
 * Tabla corta de jefes de prueba: puestos, plata, tope y despidos del equipo del jugador, por semilla. Para ver la parrilla entera, business-report.ts.
 * Uso: npx tsx tools/balance/boss-table.ts [--kinds prolijo,dejado,manirroto] [--team haas] [--newteam solid] [--seed 1] [--seeds 3] [--years 6] [--grid]
 * --grid agrega el promedio por equipo rival: puesto, ingresos, parte del tope usada, margen sin usar y caja.
 */
import '../../src/core/mgmt/subsystems'; // primero: fija el orden de carga
import type { GameState, LedgerCat } from '../../src/core/types';
import { advance } from '../../src/core/mgmt/advance';
import { newGame } from '../../src/core/mgmt/newgame';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { careerOptions } from './manager-options';
import { boss, type BossKind } from './manager-bot';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const kinds = arg('kinds', 'prolijo,dejado,manirroto').split(',') as BossKind[], team = arg('team', 'haas'), nt = arg('newteam', ''), seed0 = Number(arg('seed', '1')), seeds = Number(arg('seeds', '3')), years = Number(arg('years', '6')), grid = process.argv.includes('--grid');
const IN: LedgerCat[] = ['prize', 'sponsor', 'owner', 'merch', 'engineSales', 'other_in'], f = (n: number, d = 0): string => (Math.abs(n) < 0.05 ? 0 : n).toFixed(d), mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
interface Run { s: GameState; team: string; fired: string; admin: string }
function run(kind: BossKind, seed: number): Run {
  const s = newGame(careerOptions(seed, team, nt)), id = s.playerTeam; let guard = 0, date = '', fired = '', admin = '';
  while (s.year < 2026 + years) {
    if (++guard > 200000) throw new Error(`trabado en ${s.date}`); const x = advance(s, 1); if (x.reason === 'weekend') simulateWeekend(s); if (s.date === date) continue; date = s.date;
    if (s.manager.unemployed || s.playerTeam !== id) { fired ||= s.date; } else boss(s, kind); if (!admin && s.biz!.crisis[id]?.stage === 'admin') admin = s.date;
  }
  return { s, team: id, fired, admin };
}
const income = (k: { byCat: Partial<Record<LedgerCat, number>> }): number => IN.reduce((a, c) => a + (k.byCat[c] ?? 0), 0);
const all: Run[] = [];
for (const kind of kinds) {
  const rows: Run[] = []; for (let i = 0; i < seeds; i++) {
    const r = run(kind, seed0 + i), b = r.s.biz!.books[r.team]!, t = r.s.teams[r.team]!; rows.push(r); all.push(r);
    console.log(`${nt ? `nuevo ${nt}` : team} ${kind.padEnd(9)} s${seed0 + i} · ${b.map(k => k.pos).join('-').padEnd(18)} · ing ${f(income(b[0]!))}→${f(income(b[b.length - 1]!))} · tope ${b.map(k => f(100 * k.capM / k.limitM)).join('/')} % · caja ${b.map(k => f(k.endCashM)).join('/')} · ${t.engineers} ing. · confianza ${f(t.board.confidence)}${r.fired ? ` · despedido ${r.fired}` : ''}${r.admin ? ` · administración ${r.admin}` : ''}`);
  }
  const pos = Array.from({ length: years }, (_, y) => mean(rows.map(r => r.s.biz!.books[r.team]![y]?.pos ?? 11))); console.log(`  promedio ${kind}: ${pos.map(p => f(p, 1)).join(' ')}`);
}
if (grid) {
  console.log('\nparrilla (promedio de todas las corridas, por año): puesto | ingresos | % del tope | tope sin usar | caja al cierre');
  for (const id of all[0]!.s.teamOrder) { const c = (g: (k: GameState['biz'] extends infer B ? NonNullable<B> extends { books: Record<string, (infer K)[]> } ? K : never : never) => number, d = 0): string => Array.from({ length: years }, (_, y) => f(mean(all.map(r => r.s.biz!.books[id]?.[y]).filter(k => !!k).map(k => g(k!))), d)).join(' '); console.log(`${id.padEnd(12)} ${c(k => k.pos, 1)} | ${c(income)} | ${c(k => 100 * k.capM / k.limitM)} | ${c(k => k.limitM - k.capM)} | ${c(k => k.endCashM)}`); }
  const tc = all.map(r => r.s.archive.filter(a => a.year >= 2026).sort((a, b) => a.year - b.year).map(a => a.teams[0]!.id).join('-')); console.log('campeones', tc.join(' · '));
}
