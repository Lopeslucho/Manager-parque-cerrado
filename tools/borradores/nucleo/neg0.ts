import '/home/user/manager-parque-cerrado/src/core/mgmt/subsystems';
import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { passDay } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance';
import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend';
import { defaultSettings } from '/home/user/manager-parque-cerrado/src/core/mgmt/defaults';
const f = (o: any, p: string, out: string[]): void => { if (Object.is(o, -0)) out.push(p + ' -0'); else if (o === undefined) out.push(p + ' undef'); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) f(v, `${p}.${k}`, out); };
const seen = new Set<string>();
for (const seed of (process.argv[2] ?? '21,22,23').split(',').map(Number)) { const s: any = newGame({ mode: 'career', seed, saveName: 'p', createdOn: '2026-01-01', manager: { name: 'Prueba', nat: 'AR', avatar: 'a', background: 'engineer' }, team: 'haas', settings: defaultSettings() } as any);
 while (s.date < '2027-03-05') { const r = s.season.rounds.find((x: any) => x.status === 'future'); if (r && s.date >= r.dates[0]) simulateWeekend(s); else passDay(s); const o: string[] = []; f(s, 's', o); for (const x of o) { const k = x.replace(/\d+/g, '#'); if (!seen.has(k)) { seen.add(k); console.log(seed, s.date, x); } } } }
