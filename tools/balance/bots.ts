/**
 * I8 bots tramposos: cada uno exprime una sola receta. Ninguno debería superar al equilibrado por más de un puesto en 5 temporadas.
 * Uso: npx tsx tools/balance/bots.ts [--years 5] [--seeds 2] [--team alpine] [--only equilibrado,soloPiso]
 * «Siempre a fondo» depende del ritmo vuelta a vuelta: se mide con el motor real, no con el modelo rápido.
 */
import type { GameState } from '../../src/core/types';
import { api, simulateWeekend } from '../../src/core/mgmt/api';
import { advance } from '../../src/core/mgmt/advance';
import { player } from '../../src/core/mgmt/common';
import { yearOf } from '../../src/core/util/dates';
import { buildSession, applySession, finishWeekend, startWeekend } from '../../src/core/mgmt/weekend';
import { quickSession } from '../../src/core/mgmt/quickResult';
import { raceLaps } from '../../src/core/mgmt/regs';
import { CIRCUIT_BY_ID } from '../../src/core/data';
import { options } from './season-report';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
interface Bot { setup?(s: GameState): void; week?(s: GameState): void; beforeRace?(s: GameState): void }
const focus = (s: GameState, pct: number): void => { if (Math.abs(player(s).nextCar.focusPct - pct) >= 3) api.setNextCarFocus(s, pct); };
const byMonth = (s: GameState): number => { const m = Number(s.date.slice(5, 7)); return m < 5 ? 12 : m < 8 ? 30 : m < 10 ? 55 : 75; };
const BOTS: Record<string, Bot> = {
  equilibrado: { week: s => focus(s, byMonth(s)) },
  todoAlProximo: { week: s => focus(s, 100) },
  nadaAlProximo: { week: s => focus(s, 0) },
  soloPiso: {
    setup: s => { s.settings.delegate.parts = { mode: 'yo' }; },
    week: s => { focus(s, byMonth(s)); const t = player(s); if (t.projects.some(p => p.stage !== 'done' && p.forYear === s.year)) return; api.startProject(s, { type: 'floor', forYear: s.year, focus: 'peak', ambition: 'major', atrPerWeek: 40, engineers: Math.round(t.engineers * 0.6), rush: false, legalityRisk: 0.3 }); api.autoFit(s); },
  },
  nuncaRepara: { setup: s => { s.settings.delegate.manufacture = { mode: 'yo' }; }, week: s => focus(s, byMonth(s)) },
  todoPatrocinador: { week: s => { focus(s, byMonth(s)); for (const o of [...api.sponsorOffers(s)]) api.signSponsor(s, o.id); } },
  dosParadas: {
    week: s => focus(s, byMonth(s)),
    beforeRace: s => {
      const r = s.season.rounds.find(x => x.round === s.weekend!.round)!, N = raceLaps(s.regs, CIRCUIT_BY_ID[r.circuit]!);
      for (const c of [0, 1] as const) {
        const free = player(s).cars[c].tyreSets.filter(t => !t.returned).sort((a, b) => a.wear - b.wear), take = (k: string): string | undefined => { const i = free.findIndex(t => t.kind === k); return i < 0 ? undefined : free.splice(i, 1)[0]!.id; };
        const a = take('M'), h = take('H'), b = take('M') ?? take('S') ?? take('H'); if (!a || !h || !b) continue; const kind = (id: string): 'M' | 'H' | 'S' => id[0] as 'M';
        api.chooseStrategy(s, c, { id: 'bot', label: 'dos paradas', stints: [{ set: a, kind: kind(a), endLap: Math.round(N * 0.3) }, { set: h, kind: 'H', endLap: Math.round(N * 0.68) }, { set: b, kind: kind(b), endLap: N }] } as never);
      }
    },
  },
};
function run(bot: Bot, seed: number, years: number): { pos: number[]; pts: number[]; cash: number; fired: string } {
  const s = api.newGame(options(seed, arg('team', 'alpine'))), team = s.playerTeam; let fired = '', week = ''; bot.setup?.(s);
  for (let g = 0; s.year < 2026 + years && g < 9000; g++) {
    const x = advance(s, 7); if (s.manager.unemployed && !fired) { fired = s.date; break; } if (week !== s.date) { week = s.date; bot.week?.(s); }
    if (x.reason === 'weekend') { if (!bot.beforeRace) { simulateWeekend(s); continue; } startWeekend(s); for (const k of [...s.weekend!.sessions]) { if (k === 'RACE') bot.beforeRace(s); applySession(s, quickSession(buildSession(s, k, null as never))); } finishWeekend(s); }
  }
  const h = s.teams[team]!.history.filter(y => y.year >= 2026 && y.year < yearOf(s.date) + 1); return { pos: h.map(y => y.pos), pts: h.map(y => y.points), cash: s.teams[team]!.finance.cashM, fired };
}
const years = Number(arg('years', '5')), seeds = Number(arg('seeds', '2')), only = arg('only', '').split(',').filter(Boolean), mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); let ref = 0;
for (const [name, b] of Object.entries(BOTS)) {
  if (only.length && !only.includes(name)) continue; const l = Array.from({ length: seeds }, (_, i) => run(b, 100 + i, years)), p = mean(l.flatMap(x => x.pos)); if (name === 'equilibrado') ref = p;
  console.log(`${name.padEnd(17)} puesto medio ${p.toFixed(2)}${ref ? ` (${(ref - p >= 0 ? '+' : '') + (ref - p).toFixed(2)} contra el equilibrado${ref - p > 1 ? ' · RECETA GANADORA' : ''})` : ''} · puntos ${mean(l.flatMap(x => x.pts)).toFixed(0)} · caja ${mean(l.map(x => x.cash)).toFixed(0)} · ${l.map(x => x.pos.join('-') + (x.fired ? ` despedido ${x.fired}` : '')).join(' | ')}`);
}
