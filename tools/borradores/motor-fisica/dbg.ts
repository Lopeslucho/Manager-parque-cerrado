import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
const id = process.argv[2] ?? 'monza'; const seed = +(process.argv[3] ?? 1); const T1 = +(process.argv[4] ?? 300); const every = +(process.argv[5] ?? 20); const from = +(process.argv[6] ?? 0); const only = process.argv[7]?.split(',').map(Number);
const s = new Session(raceConfig(id, { seed, dry: true, weatherSeed: seed } as any)); const S = s.sim; let ne = 0;
while (S.t < T1 && !S.done) { S.step(); 
  while (ne < S.events.length) { const e = S.events[ne++]!; if (e.type !== 'lapDone' && S.t >= from) console.log('   ev', e.t.toFixed(1), e.type, e.car ?? '', e.other ?? '', JSON.stringify(e.data ?? {})); }
  if (S.t >= from && S.tick % Math.round(every * 10) === 0) { console.log('t', S.t.toFixed(1), S.phase, 'lap', S.lap, S.control.flag, 'sc', S.control.sc.active, S.control.redFlag?.state ?? ''); console.log(S.order.filter(i => !only || only.includes(i)).map((i) => { const c = S.cars[i]!; return `${i}:z${c.zone} ${c.dist.toFixed(0)} d${c.d.toFixed(1)} v${c.v.toFixed(0)} e${c.errKind} a${c.atk} cap${c.cap.toFixed(2)} f${c.fuelKg.toFixed(0)}`; }).join(' | ')); } }
