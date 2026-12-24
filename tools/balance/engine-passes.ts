/** Origen de los pases que NO vienen de una maniobra de ataque (Baku): sirve para cazar autos que se alternan a la par. */
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';
const s = new Session(raceConfig('baku', { seed: 1, dry: true, weatherSeed: 1 } as any)); const S = s.sim; const H: any[][] = []; const lastAtk = new Map<string, number>(); const cat: Record<string, number> = {}; let n = 0;
const oe = S.emit.bind(S); S.emit = ((t: any, o: any) => { if (t === 'overtake' && S.lap > 3) { const b = o.car, a = o.other; const la = Math.max(lastAtk.get(b + '>' + a) ?? -99, -99), lb = lastAtk.get(a + '>' + b) ?? -99; if (S.t - la > 6) { const A = S.cars[a]!, B = S.cars[b]!; const back = H[Math.max(0, H.length - 30)]!; const g3 = back[a].dist - back[b].dist;
  const k = A.slow || A.failing ? 'lento' : S.t - lb < 6 ? 'el pasado venía de atacar al otro' : g3 > 25 ? 'cerró >25 m en 3 s' : g3 < 5.5 ? 'ya iban a la par 3 s antes' : 'cerca'; cat[k] = (cat[k] ?? 0) + 1; if (n++ % 9 === 0) console.log(S.t.toFixed(0), b, a, k, 'gap-3s', g3.toFixed(1), 'v', B.v.toFixed(0), A.v.toFixed(0), 'dd', Math.abs(A.d - B.d).toFixed(1), 'atkA', A.atk, 'defA', A.defBy, 'atkB', B.atk, 's', A.s.toFixed(0)); } } return oe(t, o); }) as any;
while (!S.done && S.t < 9000) { S.step(); H.push(S.cars.map(c => ({ dist: c.dist }))); if (H.length > 40) H.shift(); for (const c of S.cars) if (c.atk >= 0) lastAtk.set(c.idx + '>' + c.atk, S.t); }
console.log(JSON.stringify(cat));
