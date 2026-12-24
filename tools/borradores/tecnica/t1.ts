import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { defaultSettings } from '/home/user/manager-parque-cerrado/src/core/mgmt/defaults';
const s = newGame({ mode: 'career', seed: 7, saveName: 'x', createdOn: '2026-01-01', manager: { name: 'A', nat: 'AR', avatar: 'a', background: 'engineer' }, team: 'haas', settings: defaultSettings() } as any);
console.log(s.date, s.season.testing.days.map(d => d.date), s.season.rounds.length);
for (const id of s.teamOrder) { const t = s.teams[id]!; console.log(id, t.engineers, JSON.stringify(t.aiProfile), t.pu, t.finance.cashM, t.finance.capSpentM, t.projects.length, t.atr.pct); }
