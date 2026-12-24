// ¿qué predice mejor el puesto final? expectedFinish, quedarse donde está, o el rango de whatIf (medido con carreras que el cálculo no ve)
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { createSession } from '/home/user/manager-parque-cerrado/src/core/engine/index.ts';
const cortes = [0.15, 0.35, 0.55, 0.75], ac = cortes.map(() => ({ n: 0, ef: 0, igual: 0, lik: 0, dentro: 0, ancho: 0, ms: 0 }));
for (const id of process.argv[2]!.split(',')) for (const seed of process.argv[3]!.split(',').map(Number)) {
  const cfg = raceConfig(id, { seed, player: 'alpine' } as any), s = createSession(cfg), q: any[] = []; let k = 0;
  while (!s.finished) { s.step(5); s.drainEvents(); const f = s.frame(); if (k < cortes.length && f.phase === 'running' && f.lap >= cortes[k]! * cfg.laps!) {
    for (const i of [1, 5, 9, 13, 17, 20]) { const c = f.cars[i]!; if (c.status !== 'track') continue; const ins = s.insight(i), t0 = performance.now(), w = s.whatIf(i, { type: 'pace', mode: c.paceMode }); q.push([k, i, ins.expectedFinish, c.pos, w.pos, w.likely, performance.now() - t0]); } k++; } }
  const fin = Object.fromEntries(s.result().classification.map((c) => [c.idx, c]));
  for (const [z, i, ef, pos, r, lik, ms] of q) { const c = fin[i]!; if (c.status !== 'finished') continue; const a = ac[z]!; a.n++; a.ef += Math.abs(ef - c.pos); a.igual += Math.abs(pos - c.pos); a.lik += Math.abs(lik - c.pos); a.dentro += +(c.pos >= r[0] && c.pos <= r[1]); a.ancho += r[1] - r[0]; a.ms += ms; }
}
ac.forEach((a, z) => console.log(`${cortes[z]! * 100} % n=${a.n} · expectedFinish ${(a.ef / a.n).toFixed(2)} · igual ${(a.igual / a.n).toFixed(2)} · likely ${(a.lik / a.n).toFixed(2)} · rango acierta ${(100 * a.dentro / a.n).toFixed(0)} % con ancho ${(a.ancho / a.n).toFixed(1)} · ${(a.ms / a.n).toFixed(0)} ms`));
