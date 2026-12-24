/** I6 horizonte: lo que madura en 7 días, en 3 carreras y en el año. */
import type { GameState, HorizonItem } from '../types';
import { addDays, diffDays } from '../util/dates';
import { driverName, isPending, isShutdown, player, teamDrivers } from './common';
import { rookiePending } from './weekend';

type Draft = Omit<HorizonItem, 'when'> & { when?: HorizonItem['when'] };
export function horizon(s: GameState): HorizonItem[] {
  const t = player(s), out: HorizonItem[] = [], ahead = s.season.rounds.filter(r => r.status === 'future' || r.status === 'live'), third = ahead[Math.min(2, ahead.length - 1)]?.dates[1] ?? addDays(s.date, 45), week = addDays(s.date, 7);
  const add = (d: Draft): void => { if (d.date && d.date < s.date) return; const when = d.when ?? (d.date ? (d.date <= week ? 'week' : d.date <= third ? 'races' : 'year') : 'year'); out.push({ ...d, when }); };
  for (const r of ahead.slice(0, 3)) add({ date: r.dates[0], round: r.round, key: r.sprint ? 'hz.sprint' : 'hz.race', vars: { gp: r.gpName, n: r.round }, link: { screen: 'finde', id: String(r.round) }, weight: r === ahead[0] ? 10 : 6 });
  if (s.season.phase === 'preseason' || s.season.phase === 'testing') { const d = s.season.testing.days.find(x => !x.done); if (d) add({ date: d.date, key: 'hz.testing', vars: {}, link: { screen: 'auto' }, weight: 9 }); }
  // fábrica
  for (const p of t.projects) if (p.stage !== 'done') add({ date: p.eta, key: 'hz.part', vars: { pieza: p.type, anio: p.forYear }, link: { screen: 'desarrollo', id: p.id }, weight: p.forYear === s.year ? 9 : 5 });
  for (const u of t.units) if (u.readyOn) { const d = t.designs.find(x => x.id === u.designId); add({ date: u.readyOn, key: 'hz.unit', vars: { pieza: d?.type ?? '' }, link: { screen: 'auto', id: u.id }, weight: 7 }); }
  for (const [k, f] of Object.entries(t.facilities)) if (f.upgrading) add({ date: f.upgrading.doneOn, key: 'hz.facility', vars: { obra: k, n: f.upgrading.to }, link: { screen: 'fabrica', id: k }, weight: 6 });
  // contratos: los que terminan este año pesan más cerca del verano
  for (const d of teamDrivers(s, t)) if (d.contract && d.contract.until <= s.year && !d.nextContract) add({ date: `${s.year}-12-31`, key: 'hz.driverContract', vars: { piloto: driverName(s, d.id), piloto_g: d.gender ?? 'm' }, link: { screen: 'pilotos', id: d.id }, weight: 8 });
  for (const id of t.staff) { const x = s.staff[id]; if (x?.contract && x.contract.until <= s.year) add({ date: `${s.year}-12-31`, key: 'hz.staffContract', vars: { nombre: x.name }, link: { screen: 'personal', id }, weight: 4 }); }
  if (t.pu.until <= s.year && !t.nextPu) add({ date: `${s.year}-12-31`, key: 'hz.pu', vars: { motor: s.puMakers[t.pu.pu]?.name ?? '' }, link: { screen: 'motor' }, weight: 8 });
  for (const d of t.finance.deals) if (d.until <= s.year) add({ date: `${s.year}-12-31`, key: 'hz.sponsor', vars: { marca: d.sponsorId, monto: d.annualM }, link: { screen: 'patrocinadores', id: d.id }, weight: d.tier === 'title' ? 7 : 3 });
  for (const o of t.finance.offers) add({ date: o.expires, key: 'hz.sponsorOffer', vars: { marca: o.sponsorId, monto: o.annualM }, link: { screen: 'patrocinadores', id: o.id }, weight: 6 });
  for (const n of s.market.negotiations) if (n.team === t.id && n.status === 'open' && n.replyOn) add({ date: n.replyOn, key: 'hz.reply', vars: { nombre: s.drivers[n.target] ? driverName(s, n.target) : s.staff[n.target]?.name ?? '' }, link: { screen: 'mercado', id: n.id }, weight: 8 });
  // política, compromisos, cuaderno, desafío
  for (const p of s.politics.proposals) if (p.status === 'open') add({ date: p.votesOn, key: 'hz.vote', vars: { titulo: p.title }, link: { screen: 'politica', id: p.id }, weight: 6 });
  for (const i of s.politics.investigations) if (i.status === 'open' && (i.accused === t.id || i.by === t.id)) add({ date: i.resolvesOn, key: 'hz.ruling', vars: { equipo: s.teams[i.accused]?.name ?? '' }, link: { screen: 'politica', id: i.id }, weight: 8 });
  for (const c of s.commitments) if (c.status === 'open') add({ date: c.due, key: 'hz.commitment', vars: { ...c.vars, avance: c.progress, meta: c.target }, link: { screen: 'cuaderno', id: c.id }, weight: 7 });
  for (const d of s.decisions) if (!d.reviewed) add({ date: d.reviewOn, key: 'hz.review', vars: { ...d.vars }, link: { screen: 'cuaderno', id: d.id }, weight: 4 });
  for (const m of s.inbox) if (isPending(m) && m.expires) add({ date: m.expires, key: 'hz.answer', vars: { asunto: m.subject }, link: { screen: 'correo', id: m.id }, weight: 9 });
  if (s.scenario?.status === 'active' && s.scenario.deadline) add({ date: s.scenario.deadline, key: 'hz.scenario', vars: {}, link: { screen: 'escritorio' }, weight: 7 });
  // calendario fijo
  for (const e of s.events) { if (e.type === 'core:shutdownStart') add({ date: e.date, key: e.data?.kind === 'winter' ? 'hz.winterShutdown' : 'hz.summerShutdown', vars: { n: diffDays(e.date, String(e.data?.until ?? e.date)) + 1 }, weight: 5 }); if (e.type === 'core:launch' && e.data?.team === t.id) add({ date: e.date, key: 'hz.launch', vars: { auto: t.chassis }, weight: 8 }); if (e.type === 'core:calendar') add({ date: e.date, key: 'hz.calendar', vars: { anio: s.year + 1 }, weight: 3 }); }
  const rk = rookiePending(s, t.id, 0) + rookiePending(s, t.id, 1); if (rk && ahead.length && !s.manager.unemployed) add({ when: ahead.length <= rk + 3 ? 'races' : 'year', key: 'hz.rookieFP1', vars: { n: rk, fechas: ahead.length }, link: { screen: 'finde' }, weight: ahead.length <= rk + 3 ? 8 : 3 });
  if (isShutdown(s)) for (const x of out) if (x.key === 'hz.part') x.weight -= 2;
  const rank = { week: 0, races: 1, year: 2 }; return out.sort((a, b) => rank[a.when] - rank[b.when] || b.weight - a.weight || (a.date ?? '9').localeCompare(b.date ?? '9'));
}
