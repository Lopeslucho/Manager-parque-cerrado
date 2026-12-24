import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
import { defaultModules } from '/home/user/manager-parque-cerrado/src/core/engine/modules.ts';
import { createBrain } from '/home/user/manager-parque-cerrado/src/core/engine/strategy.ts';
const id = process.argv[2] ?? 'monza', seed = +(process.argv[3] ?? 1);
const cfg = raceConfig(id, { seed, player: 'alpine' } as any);
const s = new Session(cfg, { ...defaultModules, brain: createBrain } as any);
const t0 = performance.now(); let dec = 0; const cnt: Record<string, number> = {}; const msgs: string[] = [];
while (!s.finished && s.time < 12000) { s.step(1); for (const e of s.drainEvents()) { cnt[e.type] = (cnt[e.type] ?? 0) + 1; if (e.decision) { dec++; const d = e.decision; console.log('DEC', e.lap, e.t.toFixed(0), e.car, d.textKey, JSON.stringify(e.data), 'exp', (d.expiresAt - e.t).toFixed(0), 'rec', d.recommended, d.confidence?.toFixed(2), JSON.stringify(d.options.map(o => [o.id, o.labelKey, o.vars, o.expectedPos, o.risk?.toFixed(2)]))); s.decide(d.id, d.recommended!); } else if (e.type === 'message') msgs.push(`${e.lap} ${e.car ?? ''} ${JSON.stringify(e.data)}`); } }
console.log('ms', (performance.now() - t0).toFixed(0), 'T', s.time, 'fin', s.finished, 'dec', dec, JSON.stringify(cnt)); console.log(msgs.slice(0, 40).join('\n'));
if (s.finished) { const r = s.result(); for (const c of r.classification) console.log(c.pos, c.driverId, c.status, c.laps, c.time.toFixed(1), c.stops, c.stints.map(x => x.kind + x.from + '-' + x.to).join(' '), c.dnfCause ?? ''); }
else { const f = s.frame(); console.log(f.phase, f.lap, f.t, f.cars.slice(0, 4)); }
