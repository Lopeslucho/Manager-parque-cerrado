import { advance } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance';
import { becomeUnemployed } from '/home/user/manager-parque-cerrado/src/core/mgmt/career';
import { allTeams } from '/home/user/manager-parque-cerrado/src/core/mgmt/common';
import { defaultSettings } from '/home/user/manager-parque-cerrado/src/core/mgmt/defaults';
import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend';
import { evalOf } from '/home/user/manager-parque-cerrado/src/core/mgmt/people/drivers';
const s = newGame({ mode: 'career', seed: 3, saveName: 'x', createdOn: '2026-01-05', manager: { name: 'P', nat: 'AR', avatar: 'a', background: 'engineer' }, team: 'williams', settings: defaultSettings() }); becomeUnemployed(s, 't');
let last = -1; while (s.year < 2029) { const x = advance(s, 1); if (x.reason === 'weekend') simulateWeekend(s); const n = s.season.current; if (n !== last && (n === 8 || n === 16)) { last = n; console.log(s.date, allTeams(s).flatMap(t => t.drivers).map(d => ({ d, e: evalOf(s, d!) })).sort((a, b) => a.e - b.e).slice(0, 7).map(x => `${s.drivers[x.d!]!.last} ${x.e.toFixed(0)}`).join(' · '), '| res', allTeams(s).map(t => (t.reserve ? s.drivers[t.reserve]!.last : '-') + '+' + t.academy.length).join(' ')); } }
