import '/home/user/manager-parque-cerrado/src/core/mgmt/subsystems';
import { api } from '/home/user/manager-parque-cerrado/src/core/mgmt/api';
import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend';
import { answerAll, game } from '/home/user/manager-parque-cerrado/tests/mgmt/world-fixture';
for (const seed of [3,4]) { const s = game(seed, 'ferrari'), out: string[] = [];
 while (s.season.rounds.some(r => r.status !== 'done' && r.status !== 'cancelled')) { answerAll(s); const r = api.nextRound(s); if (!r) break; if (s.date < r.dates[0]) { api.advanceDay(s); continue; }
 const race = new Set(s.teamOrder.flatMap(t => s.teams[t]!.cars.map(c => c.driverId))); simulateWeekend(s); const fp = s.season.rounds.find(x => x.round === r.round)!.results.FP1!; out.push(`${r.circuit}${r.sprint?'*':''}:${fp.classification.filter(c => !race.has(c.driverId)).map(c=>c.driverId.slice(0,9)+'@'+c.teamId.slice(0,3)).join(',')}`); }
 console.log(out.join('\n'), Object.entries(s.flags).filter(([k])=>k.startsWith('core:rk:')).map(([k,v])=>k.slice(8)+'='+v).join(' ')); }
