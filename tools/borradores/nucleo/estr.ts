import '/home/user/manager-parque-cerrado/src/core/mgmt/subsystems';
import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { passDay } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance';
import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend';
import { defaultSettings } from '/home/user/manager-parque-cerrado/src/core/mgmt/defaults';
import { teamPace } from '/home/user/manager-parque-cerrado/src/core/mgmt/tech';
import { quality } from '/home/user/manager-parque-cerrado/src/core/mgmt/tech/develop';
import { facLevel } from '/home/user/manager-parque-cerrado/src/core/mgmt/tech/facilities';
const seed = +(process.argv[2] ?? 31), Y = +(process.argv[3] ?? 6);
const s: any = newGame({ mode: 'career', seed, saveName: 'p', createdOn: '2026-01-01', manager: { name: 'Prueba', nat: 'AR', avatar: 'a', background: 'engineer' }, team: 'haas', settings: defaultSettings() } as any);
const p0: any = {}; const mark = (): void => { for (const t of s.teamOrder) p0[t] = teamPace(s, t); }; mark(); let y = s.year;
const row = (): void => { const b = Math.max(...s.teamOrder.map((t: string) => teamPace(s, t))), o = [...s.teamOrder].sort((a: string, c: string) => teamPace(s, c) - teamPace(s, a)); const b0 = Math.max(...Object.values(p0) as number[]);
  console.log(s.date); for (const t of o) { const T = s.teams[t]; console.log(`  ${t.padEnd(12)} arranque ${(p0[t] - b0).toFixed(2)} fin ${(teamPace(s, t) - b).toFixed(2)} desarrollo ${(teamPace(s, t) - p0[t]).toFixed(2)} q ${quality(s, T, 'floor').toFixed(2)}/${quality(s, T, 'suspension').toFixed(2)} túnel ${facLevel(T, 'windTunnel').toFixed(1)} cfd ${facLevel(T, 'cfd').toFixed(1)} tope ${(100 * T.finance.capSpentM / T.finance.capLimitM).toFixed(0)} % concepto ${T.nextCar.concept?.id} flop ${T.tech.concept} sorpresa ${T.tech.launch?.lapS ?? '-'}`); } };
while (s.year < 2026 + Y) { const r = s.season.rounds.find((x: any) => x.status === 'future'); if (r && s.date >= r.dates[0]) simulateWeekend(s); else passDay(s); if (s.date.slice(5) === '12-20') row(); if (s.year !== y) { y = s.year; mark(); } }
