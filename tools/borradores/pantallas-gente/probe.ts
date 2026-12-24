import { api } from '/home/user/manager-parque-cerrado/src/core/mgmt/api';
import { defaultSettings } from '/home/user/manager-parque-cerrado/src/core/mgmt/defaults';
const team = process.argv[2] ?? 'alpine', until = process.argv[3] ?? '2026-02-10';
const s = api.newGame({ mode: 'career', seed: 11, saveName: 'x', createdOn: '2026-01-05', manager: { name: 'Alex Moreno', nat: 'AR', avatar: '1', background: 'engineer' }, team, settings: defaultSettings() });
console.log(s.date, s.season.phase, Object.keys(s.drivers).length, Object.keys(s.staff).length, s.market.rumors.length);
let n = 0; const t0 = Date.now();
while (s.date < until && n++ < 400) { const st = api.advance(s, 7); if (n < 30) console.log(s.date, st.reason, st.ref ?? ''); if (st.reason === 'weekend') { console.log('weekend', s.weekend?.stage); break; } }
console.log(Date.now() - t0, 'ms', s.date, s.inbox.length);
