// node gen.mjs equipo hasta salida semilla
import { writeFileSync } from 'node:fs'; import { open, ready, DIR } from './lib.mjs';
const [,, team = 'alpine', until = '2026-07-20', out = 'x', seed = '11'] = process.argv; const { b, p, errs } = await open();
await ready(p);
const r = await p.evaluate(async ({ team, until, seed }) => {
  const [{ api }, { simulateWeekend }, { defaultSettings }] = await Promise.all([import('/src/core/mgmt/api.ts'), import('/src/core/mgmt/weekend.ts'), import('/src/core/mgmt/defaults.ts')]);
  const s = api.newGame({ mode: 'career', seed: Number(seed), saveName: 'Prueba', createdOn: '2026-01-05', manager: { name: 'Alex Moreno', nat: 'AR', avatar: '1', background: 'engineer' }, team, settings: { ...defaultSettings(), rookieHelp: false } });
  const T = (f) => { try { return f(); } catch (e) { return { ok: false, reason: String(e) }; } }, why = {}; let g = 0, k = 0;
  while (s.date < until && g++ < 4000) {
    const near = (Date.parse(until) - Date.parse(s.date)) / 864e5 < 5, x = api.advance(s, Math.max(1, Math.min(7, (Date.parse(until) - Date.parse(s.date)) / 864e5))); why[x.reason] = (why[x.reason] ?? 0) + 1;
    if (x.reason === 'fired') { why.fired = s.date; break; }
    if (x.reason === 'weekend') { if (s.date >= until) break; simulateWeekend(s); if (g % 25 === 0) await new Promise((r) => setTimeout(r)); }
    if (near) continue;
    for (const m of s.inbox) if (m.choices?.length && !m.chosen) T(() => api.chooseInbox(s, m.id, m.choices[0].id));
    if (s.press && !s.press.done) { for (const q of s.press.questions) T(() => api.answerPress(s, q.id, q.options[k++ % q.options.length].id)); T(() => api.skipPress(s)); }
    for (const o of [...api.sponsorOffers(s)]) T(() => api.signSponsor(s, o.id));
    for (const o of api.agendaOptions(s)) if (o.available && (k++ % 4 === 0)) T(() => api.planAgenda(s, o.activity, o.targets?.[k % o.targets.length]?.id));
    if (s.projects === undefined && s.teams[s.playerTeam].projects.filter((q) => q.stage !== 'done').length < 2) T(() => api.startProject(s, { type: ['floor', 'frontWing', 'sidepods', 'rearWing'][k++ % 4], forYear: s.year, focus: 'balanced', ambition: k % 3 ? 'minor' : 'major', atrPerWeek: 12, engineers: 40, rush: false, legalityRisk: 0.1 }));
    for (const pr of s.politics.proposals) if (pr.status === 'open' && !pr.playerVote) T(() => api.vote(s, pr.id, k++ % 2 ? 'yes' : 'no'));
  }
  return { j: JSON.stringify(s), i: [s.date, s.playerTeam, why, 'correo', s.inbox.length, 'noticias', s.news.length, 'prop', s.politics.proposals.length, 'dec', s.decisions.length, 'com', s.commitments.length, 'mom', s.moments.length, 'log', s.achievements.length, 'ofertas', s.teams[s.playerTeam].finance.offers.length, 'arch', s.archive.length] };
}, { team, until, seed });
writeFileSync(`${DIR}/fx/${out}.json`, r.j); console.log(out, r.j.length, JSON.stringify(r.i)); console.log(errs.slice(0, 5).join('\n')); await b.close();
