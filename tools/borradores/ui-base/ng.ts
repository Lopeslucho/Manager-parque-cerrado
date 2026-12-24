import { api } from '@core/mgmt/api';
import { defaultSettings } from '@core/mgmt/defaults';
const t0 = Date.now();
const s = api.newGame({ mode: 'career', seed: 7, saveName: 'x', createdOn: '2026-01-05', manager: { name: 'A', nat: 'AR', avatar: '1', background: 'engineer' }, team: 'alpine', settings: defaultSettings() });
console.log('ok', s.date, Object.keys(s.drivers).length, JSON.stringify(s).length, Date.now() - t0);
for (let i = 0; i < 40; i++) { const r = api.advance(s, 30); console.log(s.date, r.reason, r.ref, s.inbox.filter((x) => x.choices?.length && !x.chosen).length, s.news.length); if (r.reason === 'weekend') break; for (const m of s.inbox) if (m.choices?.length && !m.chosen) { const q = api.chooseInbox(s, m.id, m.choices[0]!.id); if (!q.ok) console.log(m.subject, q); } if (s.press) api.skipPress(s); }
console.log(JSON.stringify(api.horizon(s), null, 0).slice(0, 1800)); console.log(api.ranking(s).map((r) => [r.team, r.paceGapS, r.overall].join(' ')).join('\n'), api.ranking(s)[0]!.areas);
