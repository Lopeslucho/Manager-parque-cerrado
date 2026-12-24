/** Eventos, sanciones y pases por vuelta de una carrera. Uso: npx tsx tools/balance/engine-events.ts [circuito] [semilla] */
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';
const id = process.argv[2] ?? 'monza'; const seed = +(process.argv[3] ?? 1);
const s = new Session(raceConfig(id, { seed, dry: true, weatherSeed: seed } as any)); s.runToEnd(); const r = s.result(); const S = s.sim;
const cnt: Record<string, number> = {}; for (const e of r.events) { const k = e.type + (e.type === 'penalty' || e.type === 'investigation' || e.type === 'noAction' || e.type === 'retire' ? ':' + JSON.stringify(e.data?.reason ?? e.data?.cause ?? e.data) : ''); cnt[k] = (cnt[k] ?? 0) + 1; }
console.log(id, S.t.toFixed(0), JSON.stringify(cnt, null, 0));
const ov = r.events.filter(e => e.type === 'overtake'); const byLap: number[] = []; for (const e of ov) byLap[e.lap] = (byLap[e.lap] ?? 0) + 1; console.log('por vuelta', Array.from(byLap, x => x ?? 0).join(' '));
const pr: Record<string, number> = {}; for (const e of ov) { const k = [e.car, e.other].sort().join('-'); pr[k] = (pr[k] ?? 0) + 1; } console.log('pares', Object.entries(pr).sort((a, b) => b[1] - a[1]).slice(0, 14).map(x => x.join(':')).join(' '), 'npares', Object.keys(pr).length);
console.log('ej', ov.slice(40, 46).map(e => `${e.t.toFixed(0)} L${e.lap} ${e.car}>${e.other}`).join(' | '));
