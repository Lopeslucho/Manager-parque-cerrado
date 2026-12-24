// undercut: margen anunciado al entrar A contra quién queda adelante cuando B, que iba adelante, para 1 a 3 vueltas después
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { createSession } from '/home/user/manager-parque-cerrado/src/core/engine/index.ts';
process.on("SIGTERM", () => process.exit(0)); const casos: { g: number; ok: boolean; id: string }[] = [];
for (const id of process.argv[2]!.split(',')) for (const seed of process.argv[3]!.split(',').map(Number)) {
  const s = createSession(raceConfig(id, { seed, player: 'alpine' } as any)), ab: { a: number; b: number; lap: number; g: number; sb: number; sa: number }[] = [], ult: any[] = [], st: string[] = [];
  while (!s.finished) { s.step(1); s.drainEvents(); const f = s.frame(); if (f.phase !== 'running') continue;
    for (const c of f.cars) { const antes = st[c.idx]; st[c.idx] = c.status; if (c.status === 'track' && f.flag === 'green' && Math.round(f.t) % 10 === c.idx % 10) ult[c.idx] = { t: f.t, u: s.insight(c.idx).undercut };
      if (c.status === 'pitEntry' && antes === 'track' && f.flag === 'green') { const u = ult[c.idx]; if (u?.u && f.t - u.t < 15 && f.cars[u.u.target]!.status === 'track') ab.push({ a: c.idx, b: u.u.target, lap: c.lap, g: u.u.gain, sa: c.stops, sb: f.cars[u.u.target]!.stops }); } }
    for (let k = ab.length - 1; k >= 0; k--) { const x = ab[k]!, A = f.cars[x.a]!, B = f.cars[x.b]!; if (f.flag !== 'green' || A.status === 'retired' || B.status === 'retired' || B.lap > x.lap + 4) { ab.splice(k, 1); continue; } if (B.stops > x.sb && A.stops > x.sa && B.status === 'track' && A.status === 'track') { casos.push({ g: x.g, ok: A.dist > B.dist, id }); ab.splice(k, 1); } } }
}
for (const [a, b] of [[-9, -2], [-2, -0.7], [-0.7, 0], [0, 0.7], [0.7, 2], [2, 9]] as const) { const l = casos.filter((c) => c.g >= a && c.g < b); if (l.length) console.log(`margen ${a} a ${b} s: n=${l.length}, gana el puesto ${Math.round(100 * l.filter((c) => c.ok).length / l.length)} %`); }
