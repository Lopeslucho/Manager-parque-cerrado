/** Portada diaria: noticias sobre todos los equipos, siempre a partir de hechos de la partida. Los textos salen de writeNews (src/content/news). */
import type { Vars } from '../../../content/types';
import type { Driver, DriverId, GameState, PartDesign, Rumor, SessionCarResult, SessionResult, Team, TeamId } from '../../types';
import { clamp, sum } from '../../util/math';
import { addDays, diffDays, mondayOf, weekday } from '../../util/dates';
import { dinero, tiempo } from '../../util/format';
import { chance, pick, rnd, shuffle, weighted } from '../../util/rng';
import { addNews, allTeams, driverStanding, isRaceDriver, lastDoneRound, newId, numFlag, player, raceDrivers, schedule, teamDrivers, teammate, teamStanding, unflag, upcomingRound } from '../common';
import { content } from './content';
import { daysSince, doneRounds, raceInWeek, roundsLeft, scorelessRun, sillySeason, teamPos, titleAlive } from './ctx';
import { fittedDesigns } from './effects';
import { bossName, driverVars, PART, placeOf, ROLE } from './vars';

const CAP = { race: 7, normal: 3 };
const todays = (s: GameState): number => { let n = 0; for (const x of s.news) { if (x.date !== s.date) break; n++; } return n; };
const raceDay = (s: GameState): boolean => s.season.rounds.some(r => r.dates[1] === s.date);

/** Emite una noticia. Si la portada de hoy está llena, pasa a mañana (salvo las importantes). */
export function emitNews(s: GameState, key: string, vars: Vars, about: (string | null | undefined)[], big = false, tries = 0): boolean {
  const w = content().writeNews; if (!w) return false;
  const who = about.filter((x): x is string => !!x), sig = `world:nk.${key}.${who[0] ?? ''}`;
  if (tries === 0 && daysSince(s, s.flags[sig]) < 4) return false;
  if (!big && todays(s) >= (raceDay(s) ? CAP.race : CAP.normal)) { if (tries < 2) schedule(s, 1, 'world:news', { key, vars, about: who, tries: tries + 1 }); return false; }
  const last = s.flags[`nv.${key}`], n = w(key, { anio: s.year, ...vars }, () => rnd(s), typeof last === 'number' ? last : undefined); if (!n) return false;
  s.flags[`nv.${key}`] = n.variant; s.flags[sig] = s.date;
  addNews(s, { outlet: n.outlet, headline: n.headline, body: n.body, tone: n.tone, about: who, ...(big || n.big ? { big: true } : {}), ...(n.reactions.length ? { reactions: n.reactions } : {}) });
  return true;
}
export const teamVars = (s: GameState, t: TeamId | null | undefined): Vars => (t && s.teams[t] ? { equipo: s.teams[t]!.name, jefe: bossName(s, t) } : {});
const gpVars = (s: GameState, circuit: string): Vars => { const r = s.season.rounds.find(x => x.circuit === circuit) ?? lastDoneRound(s); return { gp: r?.gpName ?? '', lugar: placeOf(circuit) }; };

// ───────────── Fines de semana ─────────────
type Cand = { key: string; vars: Vars; about: (string | null | undefined)[]; p: number; big?: boolean };
/** Emite las mejores candidatas del día; el resto se descarta: no todo es noticia. */
function publish(s: GameState, l: Cand[], max: number): void {
  const mine = new Set<string>([s.playerTeam, ...player(s).drivers.filter((x): x is string => !!x)]);
  l.map(c => ({ c, v: c.p + (c.about.some(a => a && mine.has(a)) ? 2 : 0) + rnd(s) * 1.5 })).sort((a, b) => b.v - a.v).slice(0, max).forEach(({ c }) => emitNews(s, c.key, c.vars, c.about, c.big));
}
/** Escuderías que ya ganaron alguna vez, aunque el historial de la partida no lo muestre. */
const HAS_WON = new Set(['mercedes', 'ferrari', 'mclaren', 'redbull', 'racingbulls', 'alpine', 'williams', 'astonmartin']);

export function raceNews(s: GameState, r: SessionResult): void {
  const c = r.classification, w = c.find(x => x.pos === 1); if (!w) return;
  const L: Cand[] = [], g = gpVars(s, r.circuit), races = numFlag(s, 'world:races') + 1; s.flags['world:races'] = races;
  const dv = (x: SessionCarResult): Vars => ({ ...g, ...driverVars(s, x.driverId), ...teamVars(s, x.teamId), pos: x.pos, parrilla: x.gridPos });
  const last = (x: SessionCarResult | undefined): string => (x ? s.drivers[x.driverId]?.last ?? '' : ''), n = c.length, W = s.drivers[w.driverId]!, T = s.teams[w.teamId]!;
  const p2 = c.find(x => x.pos === 2), p3 = c.find(x => x.pos === 3), margin = p2?.gap ?? 0, wv: Vars = { ...dv(w), segundo: last(p2), tercero: last(p3), margen: `${margin.toFixed(1).replace('.', ',')} s` };
  const sinceT = races - (typeof s.flags[`world:lw.${w.teamId}`] === 'number' ? numFlag(s, `world:lw.${w.teamId}`) : 0);
  const streak = s.flags['world:streakId'] === w.driverId ? numFlag(s, 'world:streak') + 1 : 1; s.flags['world:streakId'] = w.driverId; s.flags['world:streak'] = streak;
  const teamFirst = !HAS_WON.has(w.teamId) && !T.history.some(h => h.wins > 0) && (teamStanding(s, w.teamId)?.wins ?? 0) <= 1 && !s.flags[`world:lw.${w.teamId}`];
  s.flags[`world:lw.${w.teamId}`] = races;
  const laps = Math.max(1, w.laps), round = s.season.rounds.find(x => x.round === r.round);
  const winKey = teamFirst ? 'race.win.teamFirst' : W.career.wins === 1 ? 'race.win.first' : streak >= 3 ? 'race.win.streak' : sinceT >= 25 && s.flags[`world:lw0.${w.teamId}`] ? 'race.win.drought'
    : w.gridPos >= 8 ? 'race.win.fromBack' : r.weatherSummary.rainShare > 0.3 ? 'race.win.wet' : round?.nat === W.nat ? 'race.win.home' : w.ledLaps / laps > 0.88 && margin > 8 ? 'race.win.dominant' : margin < 1.5 ? 'race.win.close' : 'race.win';
  s.flags[`world:lw0.${w.teamId}`] = true;
  L.push({ key: winKey, vars: { ...wv, n: winKey.endsWith('streak') ? streak : sinceT }, about: [w.driverId, w.teamId], p: 20, big: true });
  if (p2 && p2.teamId === w.teamId) L.push({ key: 'race.oneTwo', vars: { ...dv(w), companero: last(p2) }, about: [w.teamId, w.driverId, p2.driverId], p: 6 });
  for (const x of c.filter(y => y.pos <= 3 && y.status === 'finished')) { if (s.drivers[x.driverId]!.career.podiums === 1) L.push({ key: 'race.podium.first', vars: dv(x), about: [x.driverId, x.teamId], p: 7 }); else if (x.pos > 1 && teamPos(s, x.teamId) >= 6) L.push({ key: 'race.podium.surprise', vars: dv(x), about: [x.driverId, x.teamId], p: 6 }); }
  for (const t of allTeams(s)) {
    const cars = c.filter(x => x.teamId === t.id), pts = sum(cars.map(x => x.points)), row = teamStanding(s, t.id), tv = { ...g, ...teamVars(s, t.id) }; if (!cars.length) continue;
    if (pts > 0 && row && row.points === pts && row.perRound.filter(v => v !== null).length > 2 && t.board.targetPos >= 7) L.push({ key: 'race.points.first', vars: { ...dv(cars.find(x => x.points > 0)!) }, about: [t.id], p: 5 });
    else if (cars.length === 2 && cars.every(x => x.points > 0) && teamPos(s, t.id) >= 6) L.push({ key: 'race.points.both', vars: { ...dv(cars[0]!), companero: last(cars[1]), puntos: pts }, about: [t.id], p: 3 });
    if (cars.length === 2 && cars.every(x => x.status !== 'finished')) L.push({ key: 'race.doubleDnf', vars: tv, about: [t.id], p: 5 });
    else if (pts === 0 && t.board.targetPos <= 4) L.push({ key: 'race.disaster', vars: tv, about: [t.id], p: 5 });
    const run = scorelessRun(s, t.id); if (run >= 5 && run % 3 === 2 && t.board.targetPos <= 9) L.push({ key: 'race.pointless', vars: { ...tv, n: run }, about: [t.id], p: 4 });
    const dry = races - numFlag(s, `world:lw.${t.id}`); if (t.board.targetPos <= 4 && w.teamId !== t.id && dry >= 12 && dry % 12 === 0) L.push({ key: 'race.winless', vars: { ...tv, n: dry }, about: [t.id], p: 4 });
  }
  for (const x of c) {
    if (x.status === 'finished' && x.gridPos - x.pos >= 10 && x.pos <= 10 && x !== w) L.push({ key: 'race.comeback', vars: dv(x), about: [x.driverId, x.teamId], p: 4 });
    if (x.status === 'dnf' && x.dnfKind === 'mechanical' && teamPos(s, x.teamId) <= 4) L.push({ key: 'race.mechanical', vars: { ...dv(x), causa: x.dnfCause ?? 'una falla mecánica' }, about: [x.driverId, x.teamId], p: 3 });
    if (x.status === 'dnf' && x.dnfKind === 'crash' && x.damageCost > 1.2) L.push({ key: 'crash.big', vars: dv(x), about: [x.driverId, x.teamId], p: 4 });
    if (x.penaltyS >= 5 && x.pos <= 12 && c.some(y => y !== x && y.pos < x.pos && y.gap < x.gap && y.gap > x.gap - x.penaltyS)) L.push({ key: 'race.penalty', vars: { ...dv(x), n: x.penaltyS }, about: [x.driverId, x.teamId], p: 3 });
    const slow = Math.max(0, ...x.pitTimes); if (slow > 7 && x.pos <= 12) L.push({ key: 'race.pitError', vars: { ...dv(x), tiempo: `${slow.toFixed(1).replace('.', ',')} s` }, about: [x.driverId, x.teamId], p: 3 });
  }
  const byIdx = (i: number | undefined): SessionCarResult | undefined => c.find(x => x.idx === i), seen = new Set<string>();
  for (const e of r.events) {
    const a = byIdx(e.car), b = byIdx(e.other); if (!a) continue;
    if (e.type === 'contact' && b && (a.status === 'dnf' || b.status === 'dnf')) {
      const k = [a.driverId, b.driverId].sort().join('|'); if (seen.has(k)) continue; seen.add(k);
      if (a.teamId === b.teamId) L.push({ key: 'crash.teammates', vars: { ...dv(a), companero: last(b) }, about: [a.teamId, a.driverId, b.driverId], p: 9, big: true });
      else L.push({ key: 'crash.rivals', vars: { ...dv(a), rivalPiloto: last(b), rival: s.teams[b.teamId]?.name ?? '' }, about: [a.driverId, b.driverId], p: 4 });
    }
    if (e.type === 'teamOrderRefused') L.push({ key: 'race.teamOrders.refused', vars: { ...dv(a), companero: s.drivers[teammate(s, a.driverId)?.id ?? '']?.last ?? '' }, about: [a.teamId, a.driverId], p: 6 });
  }
  const dnfs = c.filter(x => x.status === 'dnf').length;
  if (dnfs >= Math.max(6, n * 0.28)) L.push({ key: 'race.chaos', vars: { ...wv, n: dnfs }, about: [], p: 4 }); else if (r.red > 0) L.push({ key: 'race.redFlag', vars: g, about: [], p: 2 });
  else if (r.sc + r.vsc === 0 && sum(c.map(x => x.overtakes)) < 15) L.push({ key: 'race.dull', vars: wv, about: [], p: 1 });
  titleNews(s, g, L); publish(s, L, 6);
}

function maxLeft(s: GameState, team: boolean): number {
  const P = s.regs.points, S = s.regs.sprintPoints, a = (P[0] ?? 25) + (team ? P[1] ?? 18 : 0), b = (S[0] ?? 8) + (team ? S[1] ?? 7 : 0);
  return s.season.rounds.filter(r => r.status === 'future').reduce((x, r) => x + a + (r.sprint ? b : 0), 0);
}
function titleNews(s: GameState, g: Vars, L: Cand[]): void {
  const [a, b] = s.season.drivers, [ta, tb] = s.season.teams; if (!a || !b) return;
  const A = s.drivers[a.id]!, team = (id: DriverId): Team | undefined => allTeams(s).find(t => t.drivers.includes(id)), at = team(a.id), left = roundsLeft(s), gap = a.points - b.points;
  const v: Vars = { ...g, ...driverVars(s, a.id), ...teamVars(s, at?.id), rivalPiloto: s.drivers[b.id]?.last ?? '', rival: team(b.id)?.name ?? '', puntos: gap, n: left };
  if (!s.flags[`world:champD.${s.year}`] && (gap > maxLeft(s, false) || !left)) { s.flags[`world:champD.${s.year}`] = a.id; L.push({ key: A.career.titles <= 0 || (A.career.titles === 1 && !left) ? 'title.drivers.first' : 'title.drivers', vars: v, about: [a.id, at?.id], p: 30, big: true }); }
  else if (!s.flags[`world:champD.${s.year}`]) {
    const lead = s.flags['world:leader']; if (typeof lead === 'string' && lead !== a.id && doneRounds(s) > 3) L.push({ key: 'title.leadChange', vars: v, about: [a.id, b.id], p: 8 });
    const nx = upcomingRound(s); if (nx && left <= 6 && gap > maxLeft(s, false) - 25 - (nx.sprint ? 8 : 0)) L.push({ key: 'title.matchPoint', vars: { ...v, lugar: placeOf(nx.circuit) }, about: [a.id], p: 6 });
  }
  s.flags['world:leader'] = a.id;
  if (ta && tb && !s.flags[`world:champT.${s.year}`] && (ta.points - tb.points > maxLeft(s, true) || !left)) { s.flags[`world:champT.${s.year}`] = ta.id; L.push({ key: 'title.constructors', vars: { ...g, ...teamVars(s, ta.id) }, about: [ta.id], p: 28, big: true }); }
  for (const t of s.season.teams) { const before = numFlag(s, `world:tpos.${t.id}`); s.flags[`world:tpos.${t.id}`] = t.pos; if (before && doneRounds(s) > 4 && Math.abs(before - t.pos) >= 1 && Math.min(before, t.pos) <= 8) L.push({ key: before > t.pos ? 'standings.climb' : 'standings.fall', vars: { ...teamVars(s, t.id), pos: t.pos, antes: before }, about: [t.id], p: 1 + Math.abs(before - t.pos) }); }
}

export function qualiNews(s: GameState, r: SessionResult): void {
  const c = r.classification, p = c.find(x => x.pos === 1); if (!p) return; const L: Cand[] = [], g = gpVars(s, r.circuit);
  const dv = (x: SessionCarResult): Vars => ({ ...g, ...driverVars(s, x.driverId), ...teamVars(s, x.teamId), pos: x.pos, tiempo: tiempo(x.bestLap) });
  const D = s.drivers[p.driverId]!, two = c.find(x => x.pos === 2);
  L.push({ key: D.career.poles === 1 ? 'quali.pole.first' : teamPos(s, p.teamId) >= 6 ? 'quali.pole.surprise' : r.weatherSummary.rainShare > 0.3 ? 'quali.wet' : 'quali.pole', vars: { ...dv(p), segundo: two ? s.drivers[two.driverId]!.last : '' }, about: [p.driverId, p.teamId], p: 10, big: true });
  for (const x of c) if (x.pos > 10 && teamPos(s, x.teamId) <= 3 && s.drivers[x.driverId]!.attrs.pace >= 82) L.push({ key: 'quali.shock', vars: dv(x), about: [x.driverId, x.teamId], p: 5 });
  for (const t of allTeams(s)) {
    const two2 = c.filter(x => x.teamId === t.id).sort((a, b) => a.pos - b.pos); if (two2.length < 2) continue;
    if (two2[0]!.pos > 16 && t.board.targetPos <= 8) L.push({ key: 'quali.bothOut', vars: { ...g, ...teamVars(s, t.id) }, about: [t.id], p: 3 });
    const d = two2[1]!.bestLap - two2[0]!.bestLap; if (d > 0.45 && d < 3 && two2[0]!.pos <= 10) L.push({ key: 'quali.mateGap', vars: { ...dv(two2[0]!), companero: s.drivers[two2[1]!.driverId]!.last, tiempo: `${d.toFixed(3).replace('.', ',')} s` }, about: [t.id], p: 2 });
  }
  publish(s, L, 3);
}
export function sprintNews(s: GameState, r: SessionResult): void {
  const w = r.classification.find(x => x.pos === 1); if (w) emitNews(s, 'sprint.win', { ...gpVars(s, r.circuit), ...driverVars(s, w.driverId), ...teamVars(s, w.teamId) }, [w.driverId, w.teamId]);
}
export function practiceNews(s: GameState, r: SessionResult): void {
  const w = r.classification.find(x => x.pos === 1), rookie = r.classification.find(x => !isRaceDriver(s, x.driverId)), g = gpVars(s, r.circuit);
  if (rookie && chance(s, 0.6)) emitNews(s, 'practice.rookie', { ...g, ...driverVars(s, rookie.driverId), ...teamVars(s, rookie.teamId) }, [rookie.driverId, rookie.teamId]);
  else if (w && r.kind === 'FP2' && chance(s, 0.6)) emitNews(s, 'practice.fast', { ...g, ...driverVars(s, w.driverId), ...teamVars(s, w.teamId) }, [w.driverId, w.teamId]);
}

// ───────────── Mercado y rumores ─────────────
const LOG_KEY: Record<string, string> = { sign: 'market.signing', renew: 'market.renewal', release: 'market.sacked', retire: 'market.retirement', comeback: 'market.comeback', promote: 'market.rookie', academy: 'junior.signing', swap: 'market.swap', staffSign: 'staff.signing', staffLeave: 'staff.poached', staffRelease: 'staff.sacked' };
function marketNews(s: GameState): void {
  // lo nuevo está adelante y el registro se recorta: se marca hasta dónde se leyó, no cuántos había
  const log = s.market.transferLog, tag = (e: (typeof log)[number]): string => `${e.date}|${e.who}|${e.kind}`, seen = s.flags['world:tlogTop'], at = typeof seen === 'string' ? log.findIndex(e => tag(e) === seen) : -1;
  const fresh = at >= 0 ? log.slice(0, at) : log.filter(e => e.date >= addDays(s.date, -1)); if (log[0]) s.flags['world:tlogTop'] = tag(log[0]); unflag(s, 'world:tlog');
  for (const e of fresh.reverse()) {
    let key = LOG_KEY[e.kind]; if (!key) continue; const d = s.drivers[e.who], p = s.staff[e.who], team = e.to ?? e.from, base: Vars = { ...teamVars(s, team) };
    if (d) {
      if (d.series !== 'F1' && !isRaceDriver(s, d.id) && e.kind !== 'academy' && !d.contract?.role.match(/first|second|equal/) && !chance(s, 0.25)) continue;
      const star = e.kind === 'sign' && !!e.from && e.from !== e.to && d.attrs.pace >= 86; if (star) key = 'market.signing.star';
      const out = e.kind === 'swap' && team ? log.find(x => x !== e && x.date === e.date && x.from === team)?.who : undefined;
      emitNews(s, key, { ...base, ...driverVars(s, d.id), anio: (d.nextContract ?? d.contract)?.from ?? s.year + 1, n: d.career.starts, serie: d.series, rival: e.from ? s.teams[e.from]?.name ?? '' : '', saliente: out ? s.drivers[out]?.last ?? '' : '' }, [d.id, e.to, e.from], star || e.kind === 'retire');
    } else if (p) { const big = p.role === 'technicalDirector' || p.role === 'headAero'; if (big || chance(s, 0.25)) emitNews(s, key, { ...base, staff: p.name, rol: ROLE[p.role], equipo: s.teams[(e.kind === 'staffLeave' ? e.from : team) ?? '']?.name ?? '', rival: s.teams[(e.kind === 'staffLeave' ? e.to : e.from) ?? '']?.name ?? '' }, [e.to, e.from], big && [e.to, e.from].includes(s.playerTeam)); }
  }
}
export function addRumor(s: GameState, key: string, vars: Vars, truth: number, about: string[]): void {
  const r: Rumor = { id: newId(s, 'r'), date: s.date, key, vars, truth: clamp(truth, 0, 1), about }; s.market.rumors.unshift(r); if (s.market.rumors.length > 60) s.market.rumors.length = 60;
  s.flags['world:rumorSeen'] = r.id; emitNews(s, key, vars, about);
}
/** Rumores con base real y otros inventados: el jugador no sabe cuál es cuál. */
export function weeklyRumors(s: GameState): void {
  const n = (sillySeason(s) ? 1 : 0) + (chance(s, 0.55) ? 1 : 0), T: { w: number; go: () => void }[] = [], ds = raceDrivers(s), team = (d: Driver): Team | undefined => allTeams(s).find(t => t.drivers.includes(d.id));
  for (const g of s.market.negotiations.filter(x => x.status === 'open' && x.kind === 'driver')) { const d = s.drivers[g.target], t = d && team(d); if (d && t && t.id !== g.team) T.push({ w: g.team === s.playerTeam ? 0.6 + s.climate.leaks / 30 : 2, go: () => addRumor(s, 'rumor.driverTwoTeams', { ...driverVars(s, d.id), equipo: s.teams[g.team]!.name, rival: t.name }, 0.85, [d.id, g.team, t.id]) }); }
  for (const d of ds) { const t = team(d), mate = teammate(s, d.id); if (!t) continue;
    const mine = driverStanding(s, d.id)?.points ?? 0, his = mate ? driverStanding(s, mate.id)?.points ?? 0 : 0;
    if (d.contract && d.contract.until <= s.year && !d.nextContract && doneRounds(s) >= 4 && his > mine * 2 + 8) T.push({ w: 1.6, go: () => addRumor(s, 'rumor.seat', { ...driverVars(s, d.id), ...teamVars(s, t.id) }, 0.65, [d.id, t.id]) });
    if (d.nextContract && d.nextContract.team !== t.id && !s.market.transferLog.some(e => e.who === d.id && e.to === d.nextContract!.team)) T.push({ w: 2.2, go: () => addRumor(s, 'rumor.driverOut', { ...driverVars(s, d.id), ...teamVars(s, t.id) }, 1, [d.id, t.id]) });
    if (d.relMate < -35 && mate && t.drivers[0] === d.id) T.push({ w: 1.2, go: () => addRumor(s, 'rumor.tension', { ...driverVars(s, d.id), companero: mate.last, ...teamVars(s, t.id) }, 0.8, [d.id, mate.id, t.id]) });
  }
  for (const t of allTeams(s)) {
    if (t.board.confidence < 32 && doneRounds(s) >= 3) T.push({ w: 1.3, go: () => addRumor(s, t.isPlayer ? 'boss.pressure' : 'rumor.boss', teamVars(s, t.id), 0.7, [t.id]) });
    if (s.flags[`biz.sale.${t.id}`]) T.push({ w: 1.5, go: () => addRumor(s, 'rumor.sale', teamVars(s, t.id), 0.9, [t.id]) });
    if (t.nextPu && t.nextPu.pu !== t.pu.pu) T.push({ w: 1.2, go: () => addRumor(s, 'rumor.pu', { ...teamVars(s, t.id), motorista: s.puMakers[t.nextPu!.pu]?.maker ?? '' }, 0.95, [t.id]) });
  }
  const mine = player(s).projects.filter(p => p.stage !== 'done'); if (mine.length && chance(s, s.climate.leaks / 160)) { const p = pick(s, mine); T.push({ w: 3, go: () => { addRumor(s, 'rumor.tech', { ...teamVars(s, s.playerTeam), pieza: PART[p.type] }, 1, [s.playerTeam]); s.flags['world:n.leaked'] = numFlag(s, 'world:n.leaked') + 1; } }); }
  // versiones flojas: el dato de base es cierto (contrato que vence, butaca libre, pieza dudosa); la conclusión, no
  const loose = ds.filter(d => d.contract && d.contract.until <= s.year && !d.nextContract), open = allTeams(s).filter(t => teamDrivers(s, t).some(d => d.contract && d.contract.until <= s.year && !d.nextContract));
  if (loose.length && open.length) T.push({ w: 2.2, go: () => { const d = pick(s, loose), l = open.filter(t => !t.drivers.includes(d.id)); if (!l.length) return; const t = pick(s, l); addRumor(s, 'rumor.driverIn', { ...driverVars(s, d.id), ...teamVars(s, t.id) }, 0.12, [d.id, t.id]); } });
  const edge = allTeams(s).flatMap(t => fittedDesigns(t).slice(0, 1).map(d => ({ t, d }))).filter(x => x.d.legality < 72); if (edge.length) T.push({ w: 0.9, go: () => { const x = pick(s, edge); addRumor(s, 'rumor.tech', { ...teamVars(s, x.t.id), pieza: PART[x.d.type] }, clamp((75 - x.d.legality) / 45, 0.1, 0.8), [x.t.id]); } });
  const old = s.market.rumors.find(r => r.truth < 0.2 && r.key === 'rumor.driverIn' && diffDays(r.date, s.date) >= 6 && diffDays(r.date, s.date) <= 20 && !s.flags[`world:denied.${r.id}`]);
  if (old && chance(s, 0.35)) { s.flags[`world:denied.${old.id}`] = true; T.push({ w: 2, go: () => emitNews(s, 'rumor.denied', { ...old.vars }, old.about) }); }
  for (let i = 0; i < n && T.length; i++) { const x = weighted(s, T, y => y.w); T.splice(T.indexOf(x), 1); x.go(); }
}
/** Rumores que dejan otros subsistemas en s.market.rumors con clave de noticia. */
function foreignRumors(s: GameState): void {
  const l = s.market.rumors, seen = s.flags['world:rumorSeen'], fresh: Rumor[] = []; for (const r of l) { if (r.id === seen || diffDays(r.date, s.date) > 7) break; fresh.push(r); }
  if (l[0]) s.flags['world:rumorSeen'] = l[0].id;
  for (const r of fresh.slice(0, 2)) if (!emitNews(s, r.key.replace(/^rum\./, 'rumor.'), r.vars, r.about)) continue;
}

// ───────────── Técnica y agenda diaria ─────────────
const freshDesigns = (s: GameState, t: Team, round: number): PartDesign[] => t.designs.filter(d => d.introducedRound === round && d.year === s.year && round > 1);
function upgradeNews(s: GameState, round: number, after: boolean): void {
  const l = shuffle(s, allTeams(s).flatMap(t => freshDesigns(s, t, round).map(d => ({ t, d })))).sort((a, b) => Number(b.t.isPlayer) - Number(a.t.isPlayer)).slice(0, after ? 2 : 3), r = s.season.rounds.find(x => x.round === round); if (!r) return;
  for (const { t, d } of l) emitNews(s, !after ? 'tech.upgrade.announce' : d.correlated ? 'tech.upgrade.works' : 'tech.upgrade.fails', { ...teamVars(s, t.id), pieza: PART[d.type], lugar: placeOf(r.circuit) }, [t.id]);
}
function features(s: GameState): void {
  const wd = weekday(s.date), rw = raceInWeek(s, mondayOf(s.date)), done = doneRounds(s), lead = s.season.drivers[0], left = roundsLeft(s);
  if (wd === 3 && rw && rw.status === 'future') {
    const home = raceDrivers(s).find(d => d.nat === rw.nat), pool: { k: string; w: number }[] = [{ k: 'circ.preview', w: 2 }, { k: 'circ.sprint', w: rw.sprint ? 3 : 0 }, { k: 'circ.final', w: left === 1 ? 20 : 0 }, { k: 'circ.home', w: home ? 2.5 : 0 }, { k: 'circ.new', w: ['madring', 'buenos-aires'].includes(rw.circuit) ? 5 : 0 }, { k: 'circ.street', w: ['monaco', 'baku', 'singapore', 'jeddah', 'las-vegas', 'miami'].includes(rw.circuit) ? 2 : 0 }, { k: 'circ.power', w: ['monza', 'spa', 'baku', 'las-vegas'].includes(rw.circuit) ? 2 : 0 }, { k: 'circ.downforce', w: ['monaco', 'hungaroring', 'singapore'].includes(rw.circuit) ? 2 : 0 }, { k: 'circ.tyres', w: ['bahrain', 'barcelona', 'suzuka', 'lusail', 'silverstone'].includes(rw.circuit) ? 2 : 0 }];
    const k = weighted(s, pool, x => x.w).k; emitNews(s, k, { gp: rw.gpName, lugar: placeOf(rw.circuit), ...(k === 'circ.home' ? { ...driverVars(s, home!.id), ...teamVars(s, allTeams(s).find(t => t.drivers.includes(home!.id))?.id) } : {}) }, k === 'circ.home' ? [home!.id] : []);
  }
  if (wd === 4 && rw && rw.status !== 'done') upgradeNews(s, rw.round, false);
  if (wd === 2 && lastDoneRound(s) && daysSince(s, lastDoneRound(s)!.dates[1]) <= 3) upgradeNews(s, lastDoneRound(s)!.round, true);
  if (wd === 2 && lead && done >= 6 && left > 0 && left <= 9 && chance(s, 0.5) && titleAlive(s)) {
    const b = s.season.drivers[1]!, at = allTeams(s).find(t => t.drivers.includes(lead.id)), bt = allTeams(s).find(t => t.drivers.includes(b.id));
    emitNews(s, 'title.fight', { ...driverVars(s, lead.id), rivalPiloto: s.drivers[b.id]?.last ?? '', ...teamVars(s, at?.id), rival: bt?.name ?? '', puntos: lead.points - b.points, n: left }, [lead.id, b.id]);
  }
  if ((wd === 1 || wd === 5) && !rw && chance(s, 0.45)) {
    const ds = raceDrivers(s), k = weighted(s, [{ k: 'tech.analysis', w: 2 }, { k: 'fans.poll', w: 1.2 }, { k: 'stat', w: done >= 3 ? 2 : 0 }, { k: 'tech.nextYear', w: s.year && done >= 12 ? 1.2 : 0 }], x => x.w).k, d = weighted(s, ds, x => x.marketability), t = allTeams(s).find(x => x.drivers.includes(d.id))!;
    if (k === 'tech.analysis') { const l = allTeams(s).flatMap(x => x.designs.filter(q => q.year === s.year && (q.introducedRound ?? 0) > Math.max(1, done - 3)).map(q => ({ x, q }))); if (l.length) { const { x, q } = pick(s, l); emitNews(s, k, { ...teamVars(s, x.id), pieza: PART[q.type] }, [x.id]); } }
    else if (k === 'fans.poll') emitNews(s, k, { ...driverVars(s, d.id), ...teamVars(s, t.id), n: Math.round(clamp(12 + d.marketability * 0.25 + rnd(s) * 14, 8, 48)) }, [d.id]);
    else if (k === 'tech.nextYear') { const x = allTeams(s).slice().sort((a, b) => b.nextCar.focusPct - a.nextCar.focusPct)[0]!; if (x.nextCar.focusPct >= 60) emitNews(s, k, { ...teamVars(s, x.id), anio: s.year + 1 }, [x.id]); }
    else { const row = pick(s, s.season.drivers.slice(0, 14)), rt = allTeams(s).find(x => x.drivers.includes(row.id)); if (rt && s.drivers[row.id]) emitNews(s, 'rec.stat', { ...driverVars(s, row.id), ...teamVars(s, rt.id), tema: row.wins > 1 ? `${row.wins} victorias en ${done} fechas` : row.podiums > 1 ? `${row.podiums} podios en ${done} fechas` : `${row.points} puntos en ${done} fechas` }, [row.id]); }
  }
}
/** Otros hechos: patrocinadores, relaciones, equipos en rojo. Compara contra lo último visto. */
function watchers(s: GameState): void {
  for (const t of allTeams(s)) {
    const k = `world:deals.${t.id}`, ids = t.finance.deals.filter(d => d.tier === 'title' || d.tier === 'major').map(d => d.sponsorId), old = String(s.flags[k] ?? ''), now = ids.join(',');
    if (old !== now) { if (old || s.flags[`${k}.i`]) { const main = t.finance.deals.find(d => d.tier === 'title')?.sponsorId, add = ids.find(x => x !== main && !old.split(',').includes(x)), /* el principal ya lo anuncia negocio */ gone = old.split(',').find(x => x && !ids.includes(x)), nm = (x: string): string => String(s.flags[`biz.sponsorName.${x}`] ?? x); if (add && (t.isPlayer || chance(s, 0.4))) emitNews(s, 'fin.sponsor.new', { ...teamVars(s, t.id), patrocinador: nm(add) }, [t.id]); else if (gone && (t.isPlayer || chance(s, 0.4))) emitNews(s, 'fin.sponsor.left', { ...teamVars(s, t.id), patrocinador: nm(gone) }, [t.id]); } s.flags[k] = now; s.flags[`${k}.i`] = true; }
    if (t.finance.cashM < -5 && daysSince(s, s.flags[`world:broke.${t.id}`]) > 120) { s.flags[`world:broke.${t.id}`] = s.date; emitNews(s, 'fin.trouble', { ...teamVars(s, t.id), monto: dinero(-t.finance.cashM) }, [t.id]); }
  }
}
export function dailyNews(s: GameState): void { marketNews(s); foreignRumors(s); features(s); if (weekday(s.date) === 4) watchers(s); }
export function seasonNews(s: GameState, start: boolean): void {
  if (start) { emitNews(s, 'season.regs', { anio: s.year }, []); return; }
  const a = s.archive.at(-1); if (!a) return; for (const row of [a.teams[0], a.teams.find(t => t.id === s.playerTeam)]) if (row) emitNews(s, 'season.review', { ...teamVars(s, row.id), pos: row.pos, puntos: row.points, anio: a.year }, [row.id]);
}
