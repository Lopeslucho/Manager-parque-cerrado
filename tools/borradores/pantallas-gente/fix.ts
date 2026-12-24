import { writeFileSync } from 'node:fs';
import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { advance } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance';
import { defaultSettings } from '/home/user/manager-parque-cerrado/src/core/mgmt/defaults';
import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend';
const [,, team = 'alpine', until = '2026-07-20', out = 'x', seed = '11'] = process.argv;
const st = defaultSettings();
const s = newGame({ mode: 'career', seed: Number(seed), saveName: 'Fixture', createdOn: '2026-01-05', manager: { name: 'Alex Moreno', nat: 'AR', avatar: '1', background: 'engineer' }, team, settings: st });
let g = 0; const why: Record<string, number> = {};
while (s.date < until && g++ < 3000) { const left = Math.max(1, Math.round((Date.parse(until) - Date.parse(s.date)) / 864e5)); const x = advance(s, Math.min(left, 7)); why[x.reason] = (why[x.reason] ?? 0) + 1; if (x.reason === 'fired') { console.log('despedido', s.date); break; } if (x.reason === 'weekend') { if (s.date >= until) break; simulateWeekend(s); } }
writeFileSync(`${process.env.OUT ?? '.'}/${out}.json`, JSON.stringify(s));
console.log(out, s.date, s.playerTeam, why, 'rumores', s.market.rumors.length, 'negs', s.market.negotiations.length, 'inbox', s.inbox.length);
