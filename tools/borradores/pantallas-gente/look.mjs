import { readFileSync } from 'node:fs';
const s = JSON.parse(readFileSync(process.argv[2])), t = s.teams[s.playerTeam];
for (const id of [...t.drivers, t.reserve]) { const d = s.drivers[id]; if (!d) continue; console.log(id, JSON.stringify({ c: d.contract, n: d.nextContract, m: d.morale, conf: d.confidence, f: d.form, fat: d.fatigue, rt: d.relTeam, rm: d.relMate, w: d.wants, tr: d.traits, log: d.moraleLog, sl: d.superLicence, tk: Object.keys(d.trackKnowledge ?? {}).length, seas: d.seasons, sc: d.scouted, ema: s.flags['people:ema:' + id], ev: s.flags['people:eval:' + id] })); }
console.log('academy', t.academy.map(x => { const d = s.drivers[x]; return [x, d.series, d.seriesTeam, d.superLicence, d.contract, d.morale]; }).map(x => JSON.stringify(x)).join('\n'));
console.log('staff', t.staff.map(x => { const p = s.staff[x]; return JSON.stringify([p.name, p.role, p.engineerOf, p.contract, p.morale, p.attrs, p.traits, p.fictional, p.next]); }).join('\n'));
console.log('pit', t.pit, t.houseRules, t.wall, t.teamOrders);
console.log('rumors', s.market.rumors.slice(0, 14).map(x => JSON.stringify(x)).join('\n'));
console.log('reports', s.market.reports.slice(0, 3), s.market.scouting);
console.log('log', s.market.transferLog.slice(0, 25).map(x => JSON.stringify(x)).join('\n'));
console.log('commit', s.commitments.slice(0, 5), 'dec', s.decisions.slice(0, 3));
console.log('juniors', s.juniors.f2.rounds.length, s.juniors.f2.standings.slice(0, 3), s.juniors.f2.teams.slice(0, 2), s.juniors.f3.standings.length);
console.log('peopleflags', Object.keys(s.flags).filter(k => k.startsWith('people:')).map(k => k.split(':').slice(0, 2).join(':')).reduce((a, k) => (a[k] = (a[k] ?? 0) + 1, a), {}));
