/**
 * ¿Es honesto el pronóstico del muro? Corre carreras enteras y compara lo que anunciaba con lo que pasó.
 * Uso: engine-forecast.ts [semillas: 1-1] [circuitos] · la meta: ganarle a «nadie se mueve» en todos los tramos, que el rango acierte ~80 % y que la chance de undercut sea la que dice.
 */
import { circuitIds } from './common';
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';

export interface Cut { n: number; expected: number; same: number; inside: number; width: number }
export interface Forecast { races: number; cuts: Cut[]; all: Cut; /** por tramo de chance anunciada */ undercut: { from: number; n: number; said: number; won: number }[] }
export const CUTS = [0.15, 0.35, 0.55, 0.75, 0.9];

/** `cars` limita cuántos autos se consultan por corte */
export function measure(list: [id: string, seed: number][], cars = 22, player?: string): Forecast {
  const z = (): Cut => ({ n: 0, expected: 0, same: 0, inside: 0, width: 0 }), cuts = CUTS.map(z), all = z(), uc = [0, 0.2, 0.4, 0.6, 0.8].map((from) => ({ from, n: 0, said: 0, won: 0 }));
  for (const [id, seed] of list) {
    const cfg = raceConfig(id, { seed, weatherSeed: seed, dry: true, ...(player ? { player } : {}) }), s = new Session(cfg), S = s.sim, asked: [number, number, number, number, [number, number]][] = [], tries: { c: number; a: number; lap: number; chance: number }[] = [], pits: number[][] = S.cars.map(() => []); let k = 0;
    for (const c of S.cars) c.auto = true; S.skipPre(); const pending = new Set<number>();
    while (!S.done && S.tick < 200000) {
      S.step(); if (S.tick % 10) continue; const green = S.phase === 'running' && S.control.flag === 'green';
      for (const c of S.cars) {
        if (c.pitS >= 0) { const p = pits[c.idx]!; if (!p.length || c.lap - p[p.length - 1]! > 1) p.push(c.lap); pending.delete(c.idx); }
        else if (c.pitRequest && !pending.has(c.idx)) { pending.add(c.idx); const u = green ? s.insight(c.idx).undercut : null; if (u) tries.push({ c: c.idx, a: u.target, lap: c.lap, chance: u.chance }); }
      }
      if (green && k < CUTS.length && S.lap >= Math.max(3, CUTS[k]! * S.totalLaps)) {
        for (let j = 0; j < cars; j++) { const c = S.cars[(j * 7 + seed) % 22]!; if (c.retired || c.pitS >= 0) continue; asked.push([k, c.idx, s.insight(c.idx).expectedFinish, c.pos, s.whatIf(c.idx, { type: 'pace', mode: c.paceMode }).pos]); } k++;
      }
    }
    const end = new Map(s.result().classification.map((c) => [c.idx, c]));
    for (const [q, i, ef, pos, r] of asked) { const e = end.get(i)!; if (e.status !== 'finished') continue; for (const a of [cuts[q]!, all]) { a.n++; a.expected += Math.abs(ef - e.pos); a.same += Math.abs(pos - e.pos); a.inside += +(e.pos >= r[0] && e.pos <= r[1]); a.width += r[1] - r[0]; } }
    for (const t of tries) { const nx = pits[t.a]!.find((l) => l > t.lap && l <= t.lap + 3); if (!nx) continue; const A = S.cars[t.a]!, C = S.cars[t.c]!, l = nx + 1; if (A.positions.length <= l || C.positions.length <= l || pits[t.c]!.some((x) => x > t.lap + 1 && x <= l)) continue; const b = uc.filter((x) => t.chance >= x.from).pop()!; b.n++; b.said += t.chance; b.won += +(C.positions[l]! < A.positions[l]!); }
  }
  for (const a of [...cuts, all]) { const n = Math.max(1, a.n); a.expected /= n; a.same /= n; a.inside /= n; a.width /= n; } for (const b of uc) { const n = Math.max(1, b.n); b.said /= n; b.won /= n; }
  return { races: list.length, cuts, all, undercut: uc };
}

if (process.argv[1]?.includes('engine-forecast')) {
  const [a, b] = (process.argv[2] ?? '1-1').split('-').map(Number) as [number, number], ids = process.argv[3] ? process.argv[3].split(',') : circuitIds(), list: [string, number][] = []; for (let s = a; s <= (b ?? a); s++) for (const id of ids) list.push([id, s]);
  const r = measure(list), row = (n: string, c: Cut): void => console.log(`${n.padEnd(6)} n ${String(c.n).padStart(4)} · error: muro ${c.expected.toFixed(2)}, nadie se mueve ${c.same.toFixed(2)} · rango acierta ${(100 * c.inside).toFixed(0)} % con ${c.width.toFixed(1)} puestos de ancho`);
  console.log(`${r.races} carreras`); r.cuts.forEach((c, i) => row(`${Math.round(CUTS[i]! * 100)} %`, c)); row('todo', r.all); for (const u of r.undercut) console.log(`undercut con chance ${u.from}+: dice ${(100 * u.said).toFixed(0)} %, sale ${(100 * u.won).toFixed(0)} % (n ${u.n})`);
}
