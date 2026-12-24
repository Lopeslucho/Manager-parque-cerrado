/**
 * Economía de la parrilla durante N años: caja, ingresos por origen, gasto contra el tope, crisis, ventas y despidos.
 * Uso: npx tsx tools/balance/business-report.ts [--years 10] [--seed 1] [--seeds 1] [--team haas] [--newteam solid] [--detail haas] [--bot]
 * --bot: un jefe prolijo dirige el equipo del jugador con las acciones de la API (obras cuando sobra caja, plantel, agenda comercial y directorio).
 */
import '../../src/core/mgmt/subsystems'; // primero: fija el orden de carga (people importa subsystems)
import type { GameState, LedgerCat, NewGameOptions } from '../../src/core/types';
import { advance } from '../../src/core/mgmt/advance';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { newGame } from '../../src/core/mgmt/newgame';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { businessApi, onAgenda, techBudget } from '../../src/core/mgmt/business';
import { spareTechM } from '../../src/core/mgmt/business/plan';
import { techApi } from '../../src/core/mgmt/tech';
import { heat } from '../../src/core/mgmt/business/sponsors';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const years = Number(arg('years', '10')), seed0 = Number(arg('seed', '1')), seeds = Number(arg('seeds', '1')), team = arg('team', 'haas'), nt = arg('newteam', ''), detail = arg('detail', ''), f = (n: number, w = 6, d = 0): string => (Math.abs(n) < 0.05 && d === 0 ? '0' : n.toFixed(d)).padStart(w);

export function options(seed: number): NewGameOptions {
  const settings = defaultSettings(); for (const a of Object.values(settings.delegate)) { a.mode = 'resolve'; delete a.maxM; delete a.notIf; }
  const base: NewGameOptions = { mode: 'career', seed, saveName: `n${seed}`, createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'business' }, team, settings };
  return nt ? { ...base, mode: 'newTeam', newTeam: { name: 'Pampa', fullName: 'Pampa Racing F1', shortCode: 'PAM', nat: 'AR', base: { city: 'Buenos Aires', country: 'Argentina', lat: -34.6, lon: -58.4 }, colors: { primary: '#1c4ba0', secondary: '#ffffff', accent: '#f2b632', text: '#ffffff' }, livery: 'l1', pu: 'honda', budget: nt as 'solid', drivers: null, specialty: 'operations' } } : base;
}
const IN: LedgerCat[] = ['prize', 'sponsor', 'owner', 'merch', 'engineSales', 'other_in'], OUT: LedgerCat[] = ['salDrivers', 'salStaff', 'salEngineers', 'development', 'manufacture', 'crash', 'pu', 'facilities', 'facilityBuild', 'logistics', 'hospitality', 'marketing', 'academy', 'scouting', 'politics', 'entryFee', 'interest', 'fines', 'other_out'];
/** Jefe prolijo: una hora de agenda comercial por semana y las obras o el plantel que la caja sostiene. Nada que el jugador no pueda hacer. */
const ROTA = ['sponsorHunt', 'sponsorEvent', 'boardMeeting', 'sponsorEvent', 'financeReview', 'sponsorHunt', 'sponsorEvent', 'ownerCall'] as const, WORKS = ['designOffice', 'windTunnel', 'factory', 'cfd', 'simulator', 'hq'] as const;
let turn = 0;
function bot(s: GameState): void {
  if (s.manager.unemployed || new Date(`${s.date}T00:00:00Z`).getUTCDay() !== 1) return; const t = s.teams[s.playerTeam]!, a = ROTA[turn++ % ROTA.length]!; onAgenda(s, { id: 'bot', activity: a, week: s.date, done: false }); s.flags[`world:ag.${a}`] = s.date; if (turn % 4) return;
  const b = techBudget(s, t.id), free = b.cashRoomM - b.planM; if (!WORKS.some(k => t.facilities[k].upgrading)) { const k = [...WORKS].sort((x, y) => t.facilities[x].level - t.facilities[y].level)[0]!, c = techApi.facilityInfo(s, k).next?.costM ?? 99; if (free > c * 1.1 && t.finance.cashM > c + 6) techApi.upgradeFacility(s, k); }
  const x = spareTechM(s, t.id) * 0.8, p = t.finance.budgetPlan; if (x > 2) businessApi.setBudget(s, { development: (p.development ?? 0) + x * 0.55, manufacture: (p.manufacture ?? 0) + x * 0.45 });
  if (free > 6 && b.capRoomM > b.planM + 8) techApi.hireEngineers(s, 4);
}
interface Tally { sacked: number; crisis: Set<string>; admin: Set<string>; sales: number; caps: string[]; warnings: number; ultimatums: number; fired: number }
function run(seed: number): { s: GameState; t: Tally } {
  const s = newGame(options(seed)), t: Tally = { sacked: 0, crisis: new Set(), admin: new Set(), sales: 0, caps: [], warnings: 0, ultimatums: 0, fired: 0 }; let guard = 0, date = ''; const boss = { ...s.biz!.bossSince }, owner = Object.fromEntries(s.teamOrder.map(x => [x, s.biz!.owners[x]!.name])); let warn = new Set<string>(), ult = new Set<string>();
  while (s.year < 2026 + years) {
    if (++guard > 200000) throw new Error(`trabado en ${s.date}`); const x = advance(s, 1); if (x.reason === 'weekend') simulateWeekend(s); if (s.date === date) continue; date = s.date; if (process.argv.includes('--bot')) bot(s); const b = s.biz!;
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
