import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { createSession } from '/home/user/manager-parque-cerrado/src/core/engine/index.ts';
for (const id of (process.argv[2] ?? 'bahrain').split(',')) for (const seed of (process.argv[3] ?? '1').split(',').map(Number)) {
  const cfg = raceConfig(id, { seed, player: 'alpine' } as any), s = createSession(cfg), L = cfg.geom.lengthM, mio = cfg.entries.findIndex((e: any) => e.isPlayer), h: number[] = [], out: string[] = []; let red = 0, sc = 0; const lapev: number[] = [];
  while (!s.finished) { s.step(5); const f = s.frame(), c = f.cars[mio]!; if (f.flag === 'red') red++; if (f.sc.active) sc++;
    for (const e of s.drainEvents()) if (e.type === 'lapDone' && e.car === mio) { h.push(c.fuelDelta); lapev.push(e.lap); const q = h.slice(-9), d = q.slice(1).map((x, k) => x - q[k]!).sort((a, b) => a - b), r = d[d.length >> 1] ?? 0, faltan = cfg.laps! - c.dist / L; if (h.length > 5 && h.length % 6 === 0) out.push(`v${e.lap} motor ${c.fuelDelta.toFixed(1)} proy ${(c.fuelDelta + r * faltan).toFixed(1)} kg ${c.fuelKg.toFixed(1)}`); } }
  const c = s.frame().cars[mio]!; console.log(id, seed, 'laps', cfg.laps, 'roja', red, 'sc', sc, 'final kg', c.fuelKg.toFixed(2), 'margen real', c.fuelDelta.toFixed(2), c.status, '\n  ', out.join('\n   '), '\n  lapev', lapev.slice(0, 25).join(' '));
}
