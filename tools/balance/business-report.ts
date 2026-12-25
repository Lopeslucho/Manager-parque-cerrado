/**
 * Economía de la parrilla durante N años: caja, ingresos por origen, gasto contra el tope, crisis, ventas y despidos.
 * Uso: npx tsx tools/balance/business-report.ts [--years 10] [--seed 1] [--seeds 1] [--team haas] [--newteam solid] [--detail haas] [--bot]
 * --bot [prolijo|dejado|manirroto]: un jefe de prueba dirige el equipo del jugador con las acciones de la API (ver manager-bot.ts). Sin --bot nadie decide nada.
 */
import '../../src/core/mgmt/subsystems'; // primero: fija el orden de carga (people importa subsystems)
import type { GameState, LedgerCat, NewGameOptions } from '../../src/core/types';
import { advance } from '../../src/core/mgmt/advance';
import { newGame } from '../../src/core/mgmt/newgame';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { boss as bossWeek, type BossKind } from './manager-bot';
import { careerOptions } from './manager-options';
import { heat } from '../../src/core/mgmt/business/sponsors';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const years = Number(arg('years', '10')), seed0 = Number(arg('seed', '1')), seeds = Number(arg('seeds', '1')), team = arg('team', 'haas'), nt = arg('newteam', ''), detail = arg('detail', ''), f = (n: number, w = 6, d = 0): string => (Math.abs(n) < 0.05 && d === 0 ? '0' : n.toFixed(d)).padStart(w);

const botKind: BossKind | null = process.argv.includes('--bot') ? (['prolijo', 'dejado', 'manirroto'] as const).find(k => k === arg('bot', 'prolijo')) ?? 'prolijo' : null;

export const options = (seed: number): NewGameOptions => careerOptions(seed, team, nt);
const IN: LedgerCat[] = ['prize', 'sponsor', 'owner', 'merch', 'engineSales', 'other_in'], OUT: LedgerCat[] = ['salDrivers', 'salStaff', 'salEngineers', 'development', 'manufacture', 'crash', 'pu', 'facilities', 'facilityBuild', 'logistics', 'hospitality', 'marketing', 'academy', 'scouting', 'politics', 'entryFee', 'interest', 'fines', 'other_out'];
interface Tally { sacked: number; crisis: Set<string>; admin: Set<string>; sales: number; caps: string[]; warnings: number; ultimatums: number; fired: number }
function run(seed: number): { s: GameState; t: Tally } {
  const s = newGame(options(seed)), t: Tally = { sacked: 0, crisis: new Set(), admin: new Set(), sales: 0, caps: [], warnings: 0, ultimatums: 0, fired: 0 }; let guard = 0, date = ''; const boss = { ...s.biz!.bossSince }, owner = Object.fromEntries(s.teamOrder.map(x => [x, s.biz!.owners[x]!.name])); let warn = new Set<string>(), ult = new Set<string>();
  while (s.year < 2026 + years) {
    if (++guard > 200000) throw new Error(`trabado en ${s.date}`); const x = advance(s, 1); if (x.reason === 'weekend') simulateWeekend(s); if (s.date === date) continue; date = s.date; if (botKind) bossWeek(s, botKind); const b = s.biz!;
    for (const id of s.teamOrder) {
      if (b.owners[id]!.name !== owner[id]) { owner[id] = b.owners[id]!.name; t.sales++; boss[id] = b.bossSince[id]!; } else if (b.bossSince[id] !== boss[id]) { boss[id] = b.bossSince[id]!; t.sacked++; }
      const c = b.crisis[id]; if (c?.stage === 'arrears') t.crisis.add(`${id} ${s.year}`); if (c?.stage === 'admin') t.admin.add(`${id} ${s.year}`);
    }
    if (s.flags['business:fired'] === s.date) t.fired++; const w = new Set(Object.keys(b.warnings)), u = new Set(Object.keys(b.ultimatums)); for (const k of w) if (!warn.has(k)) t.warnings++; for (const k of u) if (!ult.has(k)) t.ultimatums++; warn = w; ult = u;
  }
  for (const id of s.teamOrder) for (const r of s.teams[id]!.finance.capReports) if (r.verdict !== 'ok') t.caps.push(`${id} ${r.year} ${r.verdict} ${(100 * (r.spentM / r.limitM - 1)).toFixed(2)} %`); return { s, t };
}
for (let i = 0; i < seeds; i++) {
  const { s, t } = run(seed0 + i), b = s.biz!; console.log(`\n═══ semilla ${seed0 + i} ═══`);
  for (const y of [2026, 2027, 2026 + Math.floor(years / 2), 2025 + years].filter((v, k, a) => a.indexOf(v) === k && v < 2026 + years)) {
    console.log(`\n${y}  ${'equipo'.padEnd(12)} pos ${[...IN, 'total'].map(c => c.slice(0, 7).padStart(8)).join('')}   gasto   tope  %tope   caja  resultado`);
    for (const id of s.teamOrder) { const k = b.books[id]!.find(x => x.year === y); if (!k) continue; const v = (c: LedgerCat): number => k.byCat[c] ?? 0, inc = IN.reduce((a, c) => a + v(c), 0), out = OUT.reduce((a, c) => a + v(c), 0); console.log(`      ${id.padEnd(12)} ${f(k.pos, 3)} ${IN.map(c => f(v(c), 8)).join('')}${f(inc, 8)}${f(-out, 8)}${f(k.capM, 7)}${f(100 * k.capM / k.limitM, 7, 1)}${f(k.endCashM, 7)}${f(inc + out, 9)}`); }
  }
  if (detail) for (const k of b.books[detail] ?? []) console.log(k.year, `pos ${k.pos}`, [...IN, ...OUT].filter(c => k.byCat[c]).map(c => `${c}:${f(k.byCat[c]!, 0, 1)}`).join(' '), `caja ${f(k.endCashM, 0, 1)}`);
  console.log('\ncaja al 31/12 por año'); for (const id of s.teamOrder) { const T = s.teams[id]!; console.log(`  ${id.padEnd(12)} ${b.books[id]!.map(k => f(k.endCashM, 6)).join('')}   puestos ${b.books[id]!.map(k => f(k.pos, 3)).join('')}   rep ${f(T.reputation, 3)} afición ${f(T.fanbase, 3)} atractivo ${f(heat(s, id), 3)} ing ${T.engineers} confianza ${f(T.board.confidence, 3)} (${b.owners[id]!.kind})`); }
  console.log(`\njefes echados ${t.sacked} · jugador echado ${t.fired} · avisos ${t.warnings} · plazos ${t.ultimatums} · ventas ${t.sales}\npagos atrasados: ${[...t.crisis].join(', ') || 'ninguno'}\nadministración: ${[...t.admin].join(', ') || 'ninguna'}\ntope: ${t.caps.join(', ') || 'sin infracciones'}`);
}
