import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
import { defaultModules } from '/home/user/manager-parque-cerrado/src/core/engine/modules.ts';
const mk = (player?: string) => raceConfig('monza', { seed: 3, weatherSeed: 3, dry: true, laps: 14, player } as any);
const sig = (s: Session) => JSON.stringify(s.result());
const a = new Session(mk()); a.runToEnd(); const b = new Session(mk()); b.runToEnd(); console.log('determinismo', sig(a) === sig(b));
const c = new Session(mk()); c.step(700); const sv = JSON.parse(JSON.stringify(c.save())); c.runToEnd(); const d = new Session(mk(), defaultModules, sv); const same0 = JSON.stringify(d.save()) === JSON.stringify(sv); d.runToEnd(); console.log('guardar/restaurar', sig(c) === sig(d), 'estado igual', same0, 'igual a corrida directa', sig(c) === sig(a));
const p = new Session(mk('ferrari')); const ph: string[] = []; let last = ''; for (let k = 0; k < 2600 && p.sim.phase !== 'running'; k++) { p.step(0.1); if (p.sim.phase !== last) { last = p.sim.phase; ph.push(`${last}@${p.time.toFixed(1)}`); } } console.log('fase pre', ph.join(' '), 'gomas', p.sim.cars.filter(x => x.entry.isPlayer).map(x => x.tyre.set + ' tramos ' + x.stints.length).join(' | '));
