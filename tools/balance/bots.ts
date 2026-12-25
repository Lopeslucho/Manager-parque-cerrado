/**
 * I8 bots tramposos: cada uno lleva el equipo como el jefe prolijo (`manager-bot.ts`) y encima exprime una sola receta. Ninguna debería superar al
 * equilibrado por más de un puesto en 5 temporadas.
 * Uso: npx tsx tools/balance/bots.ts [--years 5] [--seeds 3] [--seed 100] [--team alpine] [--only equilibrado,soloPiso]
 * «Siempre a fondo» depende del ritmo vuelta a vuelta: se mide con el motor real, no con el modelo rápido.
 */
import '../../src/core/mgmt/subsystems'; // primero: fija el orden de carga
import type { GameState } from '../../src/core/types';
import { api } from '../../src/core/mgmt/api';
import { advance } from '../../src/core/mgmt/advance';
import { player } from '../../src/core/mgmt/common';
import { newGame } from '../../src/core/mgmt/newgame';
import { buildSession, applySession, finishWeekend, simulateWeekend, startWeekend } from '../../src/core/mgmt/weekend';
import { quickSession } from '../../src/core/mgmt/quickResult';
import { raceLaps } from '../../src/core/mgmt/regs';
import { CIRCUIT_BY_ID } from '../../src/core/data';
import type { FacilityKey, GameApi } from '../../src/core/types';
import { techBudget } from '../../src/core/mgmt/business';
import { careerOptions } from './manager-options';
import { boss, TUNE, type BossKind } from './manager-bot';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
type ProjectInput = Parameters<GameApi['startProject']>[1];
interface Bot { /** jefe de base (prolijo si no dice nada) */ base?: BossKind; setup?(s: GameState): void; /** todos los lunes, después del jefe */ week?(s: GameState): void; beforeRace?(s: GameState): void }
const focus = (s: GameState, pct: number): void => { if (Math.abs(player(s).nextCar.focusPct - pct) >= 3) api.setNextCarFocus(s, pct); };
const parts = (s: GameState): void => { s.settings.delegate.parts = { mode: 'yo' }; };
/** Mantiene andando sólo proyectos de esas piezas, con toda la gente libre. */
function only(s: GameState, types: ProjectInput['type'][], foco: ProjectInput['focus'], ambition: ProjectInput['ambition']): void {
  const t = player(s); for (const type of types) {
    if (t.projects.some(p => p.stage !== 'done' && p.type === type && p.forYear === s.year)) continue; const free = Math.floor(t.engineers * (1 - t.nextCar.focusPct / 100) / types.length * 0.95);
    api.startProject(s, { type, forYear: s.year, focus: foco, ambition, atrPerWeek: Math.round(36 / types.length), engineers: free, rush: false, legalityRisk: 0.2 } as ProjectInput);
  }
}
const BOTS: Record<string, Bot> = {
  equilibrado: {},
  dejado: { base: 'dejado' },
  // no gasta: sin obras ni gente nueva, presupuesto técnico al piso, todo a la caja
  tacano: { base: 'dejado', week: s => { const p = player(s).finance.budgetPlan; if ((p.development ?? 0) + (p.manufacture ?? 0) > 16) api.setBudget(s, { development: 8, manufacture: 8 }); } },
  // compra todo lo que puede: pilotos caros, obras, ingenieros
  comprador: { base: 'manirroto' },
  todoAlProximo: { week: s => focus(s, 100) },
  nadaAlProximo: { week: s => focus(s, 0) },
  // un año en blanco y al siguiente todo a este auto
  alternado: { week: s => focus(s, s.year % 2 ? 5 : 100) },
  soloPiso: { setup: parts, week: s => only(s, ['floor'], 'peak', 'major') },
  soloAlas: { setup: parts, week: s => only(s, ['frontWing', 'rearWing'], 'peak', 'minor') },
  soloPeso: { setup: parts, week: s => only(s, ['chassis', 'gearbox', 'suspension'], 'weight', 'minor') },
  siempreAudaz: { setup: () => { TUNE.concept = 'bold'; }, week: s => { if (s.date.slice(5, 7) >= '08') api.chooseConcept(s, 'bold'); } },
  siempreSeguro: { setup: () => { TUNE.concept = 'safe'; }, week: s => { if (s.date.slice(5, 7) >= '08') api.chooseConcept(s, 'safe'); } },
  todoIngenieros: { week: s => { if (techBudget(s, s.playerTeam).capRoomM > 20) api.hireEngineers(s, 12); } },
  soloObras: { week: s => { for (const k of ['windTunnel', 'cfd', 'designOffice', 'factory', 'simulator'] as FacilityKey[]) if (player(s).finance.cashM > 15) api.upgradeFacility(s, k); } },
  nuncaRepara: { setup: s => { s.settings.delegate.manufacture = { mode: 'yo' }; } },
  todoPatrocinador: { week: s => { for (const o of [...api.sponsorOffers(s)]) api.signSponsor(s, o.id); } },
  dosParadas: {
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
interface Out { pos: number[]; pts: number[]; cap: number[]; cash: number; fired: string }
function run(bot: Bot, seed: number, years: number): Out {
  TUNE.concept = 'balanced'; const s = newGame(careerOptions(seed, arg('team', 'alpine'), '')), team = s.playerTeam; let fired = '', date = ''; bot.setup?.(s);
  for (let g = 0; s.year < 2026 + years && g < 20000; g++) {
    const x = advance(s, 1);
    if (x.reason === 'weekend') { if (!bot.beforeRace) simulateWeekend(s); else { startWeekend(s); for (const k of [...s.weekend!.sessions]) { if (k === 'RACE') bot.beforeRace(s); applySession(s, quickSession(buildSession(s, k, null as never))); } finishWeekend(s); } }
    if (s.date === date) continue; date = s.date; if (s.manager.unemployed || s.playerTeam !== team) { fired ||= s.date; continue; }
    boss(s, bot.base ?? 'prolijo'); if (new Date(`${s.date}T00:00:00Z`).getUTCDay() === 1 && !s.weekend) bot.week?.(s);
  }
  const b = s.biz!.books[team]!; return { pos: b.map(k => k.pos), pts: s.teams[team]!.history.filter(y => y.year >= 2026).map(y => y.points), cap: b.map(k => 100 * k.capM / k.limitM), cash: s.teams[team]!.finance.cashM, fired };
}
const years = Number(arg('years', '5')), seeds = Number(arg('seeds', '3')), seed0 = Number(arg('seed', '100')), pick = arg('only', '').split(',').filter(Boolean), mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); let ref = 0;
for (const [name, b] of Object.entries(BOTS)) {
  if (pick.length && !pick.includes(name)) continue; const l = Array.from({ length: seeds }, (_, i) => run(b, seed0 + i, years)), p = mean(l.flatMap(x => x.pos)); if (name === 'equilibrado') ref = p;
  const byYear = Array.from({ length: years }, (_, y) => mean(l.map(x => x.pos[y] ?? 11)).toFixed(1)).join(' ');
  console.log(`${name.padEnd(17)} puesto medio ${p.toFixed(2)}${ref ? ` (${(ref - p >= 0 ? '+' : '') + (ref - p).toFixed(2)}${ref - p > 1 ? ' · RECETA GANADORA' : ''})` : ''} · por año ${byYear} · puntos ${mean(l.flatMap(x => x.pts)).toFixed(0)} · tope máx ${Math.max(...l.flatMap(x => x.cap)).toFixed(0)} % · caja ${l.map(x => x.cash.toFixed(0)).join('/')}${l.some(x => x.fired) ? ` · despidos ${l.filter(x => x.fired).length}` : ''}`);
}
