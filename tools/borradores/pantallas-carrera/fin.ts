import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { createSession } from '/home/user/manager-parque-cerrado/src/core/engine/index.ts';
// compara el orden del último cuadro con el del resultado y las vueltas contra la distancia
for (const id of (process.argv[2] ?? 'bahrain').split(',')) for (const seed of (process.argv[3] ?? '1,2').split(',').map(Number)) {
  const cfg = raceConfig(id, { seed, player: 'alpine' } as any), s = createSession(cfg), t0 = performance.now(), cnt: Record<string, number> = {}; const L = cfg.geom.lengthM; s.step(1); const f0 = s.frame().cars.map((c) => c.fuelDelta.toFixed(1));
  while (!s.finished && performance.now() - t0 < 50000) { s.step(5); for (const e of s.drainEvents()) cnt[e.type] = (cnt[e.type] ?? 0) + 1; }
  const r = s.result(), f = s.frame(), mal = r.classification.filter((c) => c.status === 'finished' && Math.abs(f.cars[c.idx]!.pos - c.pos) > 1).map((c) => `${cfg.entries[c.idx]!.code} res${c.pos}/cuadro${f.cars[c.idx]!.pos} v${c.laps} dist/L ${(f.cars[c.idx]!.dist / L).toFixed(2)} tiempos ${c.lapTimes.length}`);
  console.log(id, seed, ((performance.now() - t0) / 1000).toFixed(0) + 's', 'vueltas', cfg.laps, 'sc', cnt.scStart ?? 0, 'nafta al largar', f0[0], 'adelantos', cnt.overtake, 'contactos', cnt.contact, mal.length ? '\n  ' + mal.join('\n  ') : 'orden igual');
}
