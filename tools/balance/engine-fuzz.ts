/**
 * Fines de semana enteros con el motor de verdad y un jugador que toca cualquier cosa: órdenes, planes, paradas y respuestas al azar, con guardado y vuelta a abrir en el medio.
 * Busca excepciones, NaN, rechazos sin motivo, sesiones que no terminan y resultados que la gestión no acepta.
 * Uso: npx tsx tools/balance/engine-fuzz.ts [--team haas|nuevo] [--seed 1] [--rounds 4] [--skip 0]
 */
import '../../src/core/mgmt/subsystems';
import type { GameState, SessionCommand, SimEvent } from '../../src/core/types';
import { createSession, restoreSession, type Session } from '../../src/core/engine';
import { api } from '../../src/core/mgmt/api';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { Rng } from '../../src/core/util/rng';
import { geom } from './common';
import { careerOptions } from './manager-options';
import { findNaN } from './season-report';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const team = arg('team', 'haas'), seed = Number(arg('seed', '1')), rounds = Number(arg('rounds', '4')), skip = Number(arg('skip', '0'));
const problems = new Map<string, { n: number; first: string }>(); let where = '';
const bug = (k: string, d = ''): void => { const p = problems.get(k); if (p) p.n++; else problems.set(k, { n: 1, first: `${where} ${d}`.slice(0, 500) }); };
const rejects = new Map<string, number>();

function randomCommand(x: Session, g: Rng, mine: number[]): SessionCommand {
  const car = mine[g.int(0, mine.length - 1)]!, e = x.config.entries.find(q => q.idx === car)!, set = e.tyreSets[g.int(0, e.tyreSets.length - 1)]?.id ?? 'S1', race = x.config.kind === 'RACE' || x.config.kind === 'SPRINT', pick = <T>(l: readonly T[]): T => l[g.int(0, l.length - 1)]!;
  if (!race) return pick<() => SessionCommand>([() => ({ type: 'run', car, program: pick(['setup', 'longRun', 'qualiSim', 'tyreTest', 'aeroTest', 'startPractice', 'installation'] as const), set, laps: g.int(1, 14), push: g.chance(0.5) }), () => ({ type: 'boxNow', car }), () => ({ type: 'setup', car, setup: { frontWing: g.int(0, 100), rideHeight: g.int(0, 100) } as never })])();
  const plans = g.chance(0.2) ? x.strategies(car) : [];
  if (plans.length) return { type: 'plan', car, plan: pick(plans) };
  return pick<() => SessionCommand>([() => ({ type: 'pit', car, set, repairWing: g.chance(0.5) }), () => ({ type: 'cancelPit', car }), () => ({ type: 'cancelPit', car }), () => ({ type: 'pace', car, mode: g.int(1, 5) as never }), () => ({ type: 'ers', car, mode: pick(['recharge', 'balanced', 'push', 'attack', 'defend'] as const) }), () => ({ type: 'fight', car, mode: pick(['safe', 'normal', 'aggressive'] as const) }),
    () => ({ type: 'liftCoast', car, level: g.int(0, 3) as never }), () => ({ type: 'autoOvertake', car, on: g.chance(0.5) }), () => ({ type: 'teamOrder', order: pick(['free', 'hold', 'swap'] as const) }), () => ({ type: 'autoStrategy', car, on: g.chance(0.5) }), () => ({ type: 'oppose', car, rival: g.int(0, 21) }), () => ({ type: 'dummyCall', car }), () => (g.chance(0.02) ? { type: 'retire', car } : { type: 'cancelPit', car })])();
}
function runSession(s: GameState, kind: never, g: Rng): void {
  const r = s.season.rounds.find(q => q.round === s.weekend!.round)!, gm = geom(r.circuit)!; let x = createSession(api.buildSession(s, kind, gm)) as Session; const mine = x.config.entries.filter(e => e.isPlayer).map(e => e.idx); let t = 0, saved = false; const asked: SimEvent[] = [];
  while (!x.finished) {
    if (++t > 30000) { bug('sesión que no termina', `${String(kind)} t=${x.time}`); break; } x.step(1);
    for (const e of x.drainEvents()) { findNaN(e, 'evento').forEach(p => bug(`NaN en ${p} (${e.type})`)); if (e.decision) { asked.push(e); if (g.chance(0.7)) { const o = e.decision.options[g.int(0, e.decision.options.length - 1)]!, a = x.decide(e.decision.id, o.id); if (!a.ok && !a.reason) bug('decisión rechazada sin motivo', e.type); if (!a.ok) rejects.set(`decide: ${a.reason}`, (rejects.get(`decide: ${a.reason}`) ?? 0) + 1); } } }
    if (g.chance(0.012)) { const c = randomCommand(x, g, mine), a = x.command(c); if (!a.ok && !a.reason) bug(`orden rechazada sin motivo: ${c.type}`, JSON.stringify(c)); if (!a.ok) rejects.set(`${c.type}: ${a.reason}`, (rejects.get(`${c.type}: ${a.reason}`) ?? 0) + 1); }
    if (t % 97 === 0) { findNaN(x.frame(), 'cuadro').forEach(p => bug(`NaN en ${p.replace(/\d+/g, '#')}`, String(kind))); for (const c of mine) { findNaN(x.insight(c), 'insight').forEach(p => bug(`NaN en ${p.replace(/\d+/g, '#')}`, String(kind))); } }
    if (!saved && x.time > 1200) { saved = true; const st = JSON.parse(JSON.stringify(x.save())); const y = restoreSession(x.config, st) as Session, p = (q: Session): string => q.frame().cars.map(c => `${c.idx}:${Math.round(c.s)}`).join(); if (p(y) !== p(x)) bug('al abrir la sesión guardada los autos cambian de lugar', String(kind)); x = y; }
  }
  const res = x.result(); findNaN(res, 'resultado').forEach(p => bug(`NaN en ${p.replace(/\d+/g, '#')}`, String(kind))); api.applySession(s, res);
  if (String(kind).startsWith('FP') || String(kind).endsWith('Q')) { const l = res.classification, best = l[0]?.bestLap ?? 0; console.log(`   ${String(kind)}: ${l.length} autos, vueltas ${Math.min(...l.map(c => c.laps))}-${(l.reduce((a, c) => a + c.laps, 0) / l.length).toFixed(0)}-${Math.max(...l.map(c => c.laps))}, mejor ${best.toFixed(2)} (pole de referencia ${x.config.circuit.refPole}), P10 +${((l[9]?.bestLap ?? 0) - best).toFixed(2)}, último +${((l.filter(c => c.bestLap > 0).pop()?.bestLap ?? 0) - best).toFixed(2)}`); }
  if (kind === 'RACE') console.log(`${where} ${r.circuit}: ${res.classification.filter(c => mine.includes(c.idx)).map(c => `${c.driverId} ${c.pos}.º ${c.status} ${c.stops} paradas`).join(' · ')} · preguntas ${asked.length} · SC ${res.sc} VSC ${res.vsc} roja ${res.red}`);
}
const s = api.newGame(careerOptions(seed, team === 'nuevo' ? 'haas' : team, team === 'nuevo' ? 'solid' : '')), g = new Rng(seed * 31 + 5); let n = 0, k = 0;
try {
  while (n < rounds && s.year === 2026) {
    const st = api.advanceDay(s); if (st?.reason !== 'weekend') continue; if (k++ < skip) { simulateWeekend(s); continue; } n++; where = `[${team} s${seed} fecha ${api.nextRound(s)?.round}]`;
    api.startWeekend(s); for (const q of [...s.weekend!.sessions]) { where = where.replace(/ (FP\d|S?Q|SPRINT|RACE)?\]$|\]$/, ` ${q}]`); runSession(s, q as never, g); } api.finalizeResult(s); api.finishWeekend(s); findNaN(s).forEach(p => bug(`NaN en ${p}`));
  }
} catch (e) { bug(`EXCEPCIÓN ${(e as Error).message}`, String((e as Error).stack).split('\n').slice(1, 5).join(' ')); }
console.log(`${problems.size} problemas`); for (const [q, v] of problems) console.log(`${v.n} × ${q}\n     ${v.first}`);
console.log([...rejects].sort((p, q) => q[1] - p[1]).slice(0, 30).map(([q, v]) => `${v} ${q}`).join('\n'));
