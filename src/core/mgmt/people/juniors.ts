/** Temporadas completas de F2 y F3: clasificación, sprint con grilla invertida, principal, títulos, superlicencia, ascensos y camadas nuevas. */
import type { CircuitId, Driver, DriverId, GameState, JuniorSeries, TeamId } from '../../types';
import { ageAt } from '../../util/dates';
import { avg, clamp } from '../../util/math';
import { chance, normal, rnd, rndRange, shuffle } from '../../util/rng';
import { addInbox, allTeams, flag, log, numFlag, unflag } from '../common';
import { createDriver } from './gen';
import { JUNIOR, ageOf, contractIn, has, hasSeat, overall, slTable, type JuniorSeriesData } from './model';
import { logMove } from './seats';

export type SeriesKey = 'F2' | 'F3';
const DATA: Record<SeriesKey, JuniorSeriesData> = { F2: JUNIOR.f2, F3: JUNIOR.f3 };
export const seriesOf = (s: GameState, k: SeriesKey): JuniorSeries => (k === 'F2' ? s.juniors.f2 : s.juniors.f3);
const LV = (id: string): string => `people:jt:${id}`;
export const juniorTeamLevel = (s: GameState, id: string): number => numFlag(s, LV(id)) || 60;
export const juniorTeamName = (id: string): string => [...DATA.F2.teams, ...DATA.F3.teams].find(t => t.id === id)?.name ?? id;

// ───────────── Calendario ─────────────
/** Sedes habituales si el dato de la categoría no está: las que acompañan a la F1. */
const HOME: Record<SeriesKey, CircuitId[]> = { F2: ['albert-park', 'bahrain', 'jeddah', 'miami', 'montreal', 'monaco', 'barcelona', 'red-bull-ring', 'silverstone', 'spa', 'hungaroring', 'monza', 'madring', 'baku', 'lusail', 'yas-marina'], F3: ['albert-park', 'bahrain', 'monaco', 'barcelona', 'red-bull-ring', 'silverstone', 'spa', 'hungaroring', 'monza', 'madring'] };
function calendar(s: GameState, k: SeriesKey): JuniorSeries['rounds'] {
  const D = DATA[k]; if (s.year === 2026 && D.calendar2026.length) return D.calendar2026.map(r => ({ circuit: r.circuit, date: r.featureDate, done: false }));
  const want = new Set(D.calendar2026.length ? D.calendar2026.map(r => r.circuit) : HOME[k]), n = D.calendar2026.length || (k === 'F2' ? 14 : 10), f1 = s.season.rounds.filter(r => r.status !== 'cancelled'); let l = f1.filter(r => want.has(r.circuit));
  if (l.length < n) l = [...l, ...f1.filter(r => !want.has(r.circuit) && (HOME[k].includes(r.circuit) || !r.sprint)).slice(0, n - l.length)]; if (k === 'F2' && f1.length) { const last = f1[f1.length - 1]!; if (!l.includes(last)) l = [...l.slice(0, n - 1), last]; }
  return l.slice(0, Math.max(n, 6)).sort((a, b) => (a.dates[1] < b.dates[1] ? -1 : 1)).map(r => ({ circuit: r.circuit, date: r.dates[1], done: false }));
}
const blank = (s: GameState, k: SeriesKey): JuniorSeries => ({ rounds: calendar(s, k), standings: [], teams: DATA[k].teams.map(t => ({ id: t.id, points: 0, drivers: [] })) });
const enlist = (js: JuniorSeries): void => { const have = new Map(js.standings.map(x => [x.id, x])); for (const t of js.teams) for (const id of t.drivers) if (!have.has(id)) js.standings.push({ id, points: 0, wins: 0, podiums: 0 }); };

// ───────────── Inicio ─────────────
export function juniorsInit(s: GameState): void {
  for (const k of ['F2', 'F3'] as const) for (const t of DATA[k].teams) flag(s, LV(t.id), t.level || 60);
  s.juniors = { year: s.year, f2: blank(s, 'F2'), f3: blank(s, 'F3') };
  for (const k of ['F2', 'F3'] as const) {
    const js = seriesOf(s, k), D = DATA[k], by = new Map(js.teams.map(t => [t.id, t])); for (const e of D.entries) { const d = s.drivers[e.driver], t = by.get(e.team); if (d && t && t.drivers.length < D.carsPerTeam && !hasSeat(s, d.id)) { t.drivers.push(d.id); d.series = k; d.seriesTeam = t.id; } }
    const placed = new Set(js.teams.flatMap(t => t.drivers)); for (const d of Object.values(s.drivers)) if (d.series === k && !placed.has(d.id)) { const t = (d.seriesTeam ? by.get(d.seriesTeam) : undefined) ?? js.teams.find(x => x.drivers.length < D.carsPerTeam); if (t && t.drivers.length < D.carsPerTeam) { t.drivers.push(d.id); d.seriesTeam = t.id; } else d.series = 'OTHER'; }
    topUp(s, k); enlist(js); pointsBackground(s, k);
  }
}
/** Completa los asientos vacantes con pilotos ficticios de nivel acorde. */
function topUp(s: GameState, k: SeriesKey): void {
  const D = DATA[k], js = seriesOf(s, k); for (const t of js.teams) while (t.drivers.length < D.carsPerTeam) {
    const id = spare(s, k) ?? createDriver(s, k === 'F2' ? { series: 'F2', age: rndRange(s, 19, 22.5), overall: clamp(normal(s, 66, 3), 58, 73) } : { series: 'F3' }).id, d = s.drivers[id]!; t.drivers.push(id); d.series = k; d.seriesTeam = t.id;
  }
}
const spare = (s: GameState, k: SeriesKey): DriverId | null => Object.values(s.drivers).filter(d => d.series === 'FREE' && d.career.starts === 0 && !d.injury && ageOf(s, d) < (k === 'F2' ? 25 : 20) && overall(d) > (k === 'F2' ? 62 : 50) && !(k === 'F2' && isChampion(d, 'F2'))).sort((a, b) => overall(b) - overall(a))[0]?.id ?? null;
/** Los juveniles sin antecedentes cargados arrancan con puntos de superlicencia creíbles. */
function pointsBackground(s: GameState, k: SeriesKey): void { for (const t of seriesOf(s, k).teams) for (const id of t.drivers) { const d = s.drivers[id]!; if (!d.superLicence.length && d.fictional) d.superLicence.push({ year: s.year - 1, points: Math.round(clamp((overall(d) - (k === 'F2' ? 58 : 48)) * 0.9, 0, 18)) }); } }
const isChampion = (d: Driver, k: SeriesKey): boolean => d.seasons.some(x => x.series === k && x.pos === 1);

// ───────────── Fin de semana ─────────────
export function juniorsDay(s: GameState): void { for (const k of ['F2', 'F3'] as const) for (const r of seriesOf(s, k)?.rounds ?? []) if (!r.done && r.date <= s.date) runRound(s, k, r); }
function runRound(s: GameState, k: SeriesKey, r: JuniorSeries['rounds'][number]): void {
  const D = DATA[k], js = seriesOf(s, k); topUp(s, k); enlist(js);
  const cars = js.teams.flatMap(t => t.drivers.map(id => ({ d: s.drivers[id]!, t }))).filter(x => !x.d.injury), P = D.points;
  const one = (x: typeof cars[number], q: number): number => { const a = x.d.attrs; return a.pace * q + a.racePace * (0.75 - q) + a.consistency * 0.12 + a.composure * 0.08 + a.tyreMgmt * 0.05 + (juniorTeamLevel(s, x.t.id) - 60) * 0.075 + (x.d.form - 50) * 0.03 + (has(x.d, 'qualyBeast') && q > 0.5 ? 1 : 0) + (has(x.d, 'streetFighter') && ['monaco', 'baku', 'jeddah'].includes(r.circuit) ? 1.5 : 0); };
  const quali = cars.map(x => ({ x, v: one(x, 0.62) + normal(s, 0, 2.1) })).sort((a, b) => b.v - a.v).map(e => e.x);
  const race = (grid: typeof cars, weight: number): { order: typeof cars; out: number } => {
    const n = grid.length, res = grid.map((x, i) => ({ x, v: one(x, 0.25) + x.d.attrs.overtaking * 0.03 + (n - i) * weight + normal(s, 0, 2.4), dnf: chance(s, 0.055 + (100 - x.d.attrs.consistency) * 0.0009 + (has(x.d, 'crasher') ? 0.05 : 0)) }));
    const fin = res.filter(e => !e.dnf).sort((a, b) => b.v - a.v), out = res.filter(e => e.dnf); for (const e of out) e.x.d.form = clamp(e.x.d.form - 3, 0, 100); return { order: [...fin, ...out].map(e => e.x), out: out.length };
  };
  const inv = Math.min(D.reverseGrid.positions, quali.length), sprintGrid = [...quali.slice(0, inv).reverse(), ...quali.slice(inv)], sp = race(sprintGrid, 0.33), fe = race(quali, 0.26);
  const give = (x: typeof cars[number], p: number): void => { if (!p) return; const row = js.standings.find(z => z.id === x.d.id)!; row.points += p; x.t.points += p; };
  for (const [res, table] of [[sp, P.sprint], [fe, P.feature]] as const) { const cls = res.order.length - res.out; res.order.slice(0, cls).forEach((x, i) => { give(x, table[i] ?? 0); const row = js.standings.find(z => z.id === x.d.id)!; if (i === 0) row.wins++; if (i < 3) row.podiums++; const exp = quali.indexOf(x); x.d.form = clamp(x.d.form + clamp((exp - i) * 0.5 + (i < 3 ? 2.5 : i < 8 ? 0.5 : -0.4), -4, 6), 0, 100); x.d.confidence = clamp(x.d.confidence + (i < 3 ? 1.5 : -0.1), 0, 100); }); const fl = res.order.slice(0, Math.min(P.fastestLapMaxPos, cls)); if (fl.length) give(fl[Math.floor(rnd(s) * rnd(s) * fl.length)]!, P.fastestLap); }
  give(quali[0]!, P.pole); flag(s, `people:jp:${quali[0]!.d.id}`, numFlag(s, `people:jp:${quali[0]!.d.id}`) + 1);
  r.done = true; r.results = { sprint: sp.order.map(x => x.d.id), feature: fe.order.map(x => x.d.id), pole: quali[0]!.d.id };
  js.standings.sort((a, b) => b.points - a.points || b.wins - a.wins || b.podiums - a.podiums); js.teams.sort((a, b) => b.points - a.points);
  for (const x of cars) x.d.scouted = clamp(x.d.scouted + 0.004, 0, 0.6);
  academyMail(s, k, r, quali.map(x => x.d));
}
/** Un único parte por fecha con lo que hicieron los juveniles del jugador. */
function academyMail(s: GameState, k: SeriesKey, r: JuniorSeries['rounds'][number], quali: Driver[]): void {
  if (s.manager.unemployed) return; const mine = quali.filter(d => d.academy === s.playerTeam); if (!mine.length || !r.results) return; const js = seriesOf(s, k);
  const at = (l: DriverId[], id: DriverId): number => l.indexOf(id) + 1, lines = mine.map(d => `· ${d.first} ${d.last}: largó ${quali.indexOf(d) + 1}.º la principal y terminó ${at(r.results!.feature, d.id)}.º; en la sprint, ${at(r.results!.sprint, d.id)}.º. Va ${js.standings.findIndex(x => x.id === d.id) + 1}.º en el campeonato.`);
  addInbox(s, { kind: 'academy', from: 'Dirección de la academia', fromRole: 'Academia', subject: `${k}: cómo les fue a los nuestros`, body: lines.join('\n'), link: { screen: 'academy' } });
}

// ───────────── Cierre del año ─────────────
/** Títulos, puntos de superlicencia y registro de la temporada de cada piloto. */
export function juniorsSeasonEnd(s: GameState): void {
  for (const k of ['F2', 'F3'] as const) {
    const js = seriesOf(s, k); for (const r of js.rounds) if (!r.done) runRound(s, k, r); const T = slTable(k);
    js.standings.forEach((row, i) => {
      const d = s.drivers[row.id]; if (!d || d.seasons.some(x => x.year === s.year && x.series === k)) return; const pts = (T[i] ?? 0) + (chance(s, 0.3) ? 2 : 0); if (pts) d.superLicence.push({ year: s.year, points: pts });
      d.seasons.push({ year: s.year, series: k, team: d.seriesTeam ?? '', pos: i + 1, points: row.points, wins: row.wins, podiums: row.podiums, poles: numFlag(s, `people:jp:${d.id}`) }); unflag(s, `people:jp:${d.id}`);
    });
    const ch = js.standings[0]; if (ch) { flag(s, `people:champ:${k}:${s.year}`, ch.id); const d = s.drivers[ch.id]; if (d) { d.marketability = clamp(d.marketability + 7, 0, 100); d.morale = clamp(d.morale + 10, 0, 100); log(s, 'people', `campeón ${k} ${d.id} ${Math.round(overall(d))}/${Math.round(d.potential)}`); } }
  }
  otherSeries(s);
}
/** IndyCar, Super Formula, WEC y compañía: reparten puntos de superlicencia entre los que corren ahí. */
function otherSeries(s: GameState): void {
  const l = Object.values(s.drivers).filter(d => d.series === 'OTHER' && ageOf(s, d) >= 20).map(d => ({ d, v: overall(d) + normal(s, 0, 4) })).sort((a, b) => b.v - a.v), tables = ['IndyCar', 'Super Formula', 'WEC'].map(k => JUNIOR.superLicence.table[k] ?? [30, 24, 20, 16, 12, 10, 8, 6, 4, 2]);
  l.slice(0, 30).forEach((x, i) => { const p = tables[i % 3]![Math.floor(i / 3)] ?? 0; if (p) x.d.superLicence.push({ year: s.year, points: p }); }); for (const id in s.drivers) { const d = s.drivers[id]!; if (d.superLicence.length > 8) d.superLicence = d.superLicence.slice(-8); }
}

// ───────────── Ascensos y camada nueva ─────────────
const years = (d: Driver, k: SeriesKey): number => d.seasons.filter(x => x.series === k).length;
const lastPos = (s: GameState, d: Driver, k: SeriesKey): number => d.seasons.find(x => x.year === s.year - 1 && x.series === k)?.pos ?? 99;
/** Valor que ve un equipo de F2/F3: nivel, proyección, resultados y respaldo económico. */
const juniorValue = (s: GameState, d: Driver): number => overall(d) + (d.potential - overall(d)) * 0.12 + (d.academy ? 2.2 : 0) + numFlag(s, `people:backing:${d.id}`) * 0.12 + normal(s, 0, 1.6);
export const placeKey = (id: DriverId): string => `people:place:${id}`;
/** 1 de enero: arma las grillas nuevas. F2 recibe a los mejores de F3; F3 recibe la camada ficticia del año. */
export function juniorsSeasonStart(s: GameState): void {
  const prev = s.juniors; calibrateTalent(s); for (const k of ['F2', 'F3'] as const) for (const t of DATA[k].teams) flag(s, LV(t.id), clamp(juniorTeamLevel(s, t.id) + (t.level - juniorTeamLevel(s, t.id)) * 0.15 + normal(s, 0, 2.6), 35, 92));
  const f2Now = prev.f2.teams.flatMap(t => t.drivers), f3Now = prev.f3.teams.flatMap(t => t.drivers); s.juniors = { year: s.year, f2: blank(s, 'F2'), f3: blank(s, 'F3') };
  const okNow = (id: DriverId): Driver | null => { const d = s.drivers[id]; return d && !hasSeat(s, id) && (d.series === 'F2' || d.series === 'F3') ? d : null; };
  // F2: quién sigue
  const stay = f2Now.map(okNow).filter((d): d is Driver => !!d).filter(d => { const p = lastPos(s, d, 'F2'), a = ageOf(s, d), y = years(d, 'F2'), forced = !!s.flags[placeKey(d.id)]; if (isChampion(d, 'F2')) return false; return forced || (y < 3 && a < 25 && (d.academy ? true : p <= 12 ? chance(s, 0.75) : chance(s, y >= 2 ? 0.2 : 0.55))); });
  const up = f3Now.map(okNow).filter((d): d is Driver => !!d && ageOf(s, d) >= 17).map(d => ({ d, v: juniorValue(s, d) - Math.min(lastPos(s, d, 'F3'), 20) * 0.45 + (isChampion(d, 'F3') ? 12 : 0) })).sort((a, b) => b.v - a.v).map(x => x.d);
  const wantF2 = [...stay.slice(0, 14), ...up.filter(d => s.flags[placeKey(d.id)] !== undefined && String(s.flags[placeKey(d.id)]).startsWith('F2'))], inF2 = new Set(wantF2.map(d => d.id)); for (const d of up) { if (inF2.size >= 22) break; if (!inF2.has(d.id) && !String(s.flags[placeKey(d.id)] ?? '').startsWith('F3') && lastPos(s, d, 'F3') <= 18) { inF2.add(d.id); wantF2.push(d); logMove(s, d.id, 'promote', {}); } }
  seatAll(s, 'F2', wantF2);
  // F3: los que quedan y la camada nueva
  const keep = f3Now.map(okNow).filter((d): d is Driver => !!d && !inF2.has(d.id) && !isChampion(d, 'F3') && (!!d.academy || !!s.flags[placeKey(d.id)] || (years(d, 'F3') < 2 && ageOf(s, d) < 21 && chance(s, lastPos(s, d, 'F3') <= 20 ? 0.75 : 0.45)))).slice(0, 17); seatAll(s, 'F3', keep);
  const js = s.juniors.f3, need = js.teams.reduce((a, t) => a + DATA.F3.carsPerTeam - t.drivers.length, 0), climbing = feeders(s, Math.round(need * 0.7)), fresh = [...climbing, ...cohort(s, need - climbing.length)]; seatAll(s, 'F3', [...keep, ...fresh]);
  for (const k of ['F2', 'F3'] as const) { topUp(s, k); enlist(seriesOf(s, k)); }
  const racing = new Set([...s.juniors.f2.teams, ...s.juniors.f3.teams].flatMap(t => t.drivers)); for (const id of [...f2Now, ...f3Now]) { const d = s.drivers[id]; if (d && !racing.has(id) && (d.series === 'F2' || d.series === 'F3')) { d.series = overall(d) > 66 || isChampion(d, 'F2') ? 'OTHER' : 'FREE'; delete d.seriesTeam; } }
  for (const k of Object.keys(s.flags)) if (k.startsWith('people:place:')) unflag(s, k); prune(s);
}
/** Reparte pilotos en los equipos: primero los lugares pedidos, después los mejores equipos eligen antes. */
function seatAll(s: GameState, k: SeriesKey, l: Driver[]): void {
  const js = seriesOf(s, k), n = DATA[k].carsPerTeam, order = [...js.teams].sort((a, b) => juniorTeamLevel(s, b.id) - juniorTeamLevel(s, a.id)); for (const t of js.teams) t.drivers = [];
  const put = (d: Driver, t: JuniorSeries['teams'][number]): void => { t.drivers.push(d.id); d.series = k; d.seriesTeam = t.id; }, rest: Driver[] = [];
  for (const d of l) { const w = s.flags[placeKey(d.id)], t = typeof w === 'string' && w.startsWith(k) ? js.teams.find(x => x.id === w.slice(3)) : undefined; if (t && t.drivers.length < n) put(d, t); else rest.push(d); }
  for (const d of rest.map(d => ({ d, v: juniorValue(s, d) })).sort((a, b) => b.v - a.v).map(x => x.d)) { const open = order.filter(t => t.drivers.length < n); if (!open.length) break; const t = open[Math.min(open.length - 1, Math.floor(Math.abs(normal(s, 0, 1.6))))]!; put(d, t); }
}
/** Si el nivel de la F1 se aleja del de 2026, la camada nueva lo corrige de a poco. */
function calibrateTalent(s: GameState): void {
  const top = allTeams(s).flatMap(t => t.drivers).filter((x): x is DriverId => !!x).map(x => overall(s.drivers[x]!)), now = avg(top); let ref = numFlag(s, 'people:refLevel'); if (!ref) { ref = now; flag(s, 'people:refLevel', ref); }
  flag(s, 'people:talentShift', Math.round(clamp((ref - now) * 1.5, -5, 4) * 100) / 100);
}
/** Los juveniles reales de categorías regionales que ya están listos para la F3. */
function feeders(s: GameState, n: number): Driver[] {
  return Object.values(s.drivers).filter(d => d.series === 'OTHER' && !d.fictional && !d.career.starts && !d.contract?.role.match(/first|second|equal|reserve/) && ageOf(s, d) >= 16 && ageOf(s, d) <= 19 && overall(d) < 66 && !d.injury && !d.seasons.some(x => x.series === 'F2')).map(d => ({ d, v: juniorValue(s, d) + (d.potential - 74) * 0.25 })).filter(x => x.v > 50).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.d);
}
function cohort(s: GameState, n: number): Driver[] {
  const out: Driver[] = []; for (let i = 0; i < n; i++) { const d = createDriver(s, { series: 'F3' }); if (chance(s, 0.12)) flag(s, `people:backing:${d.id}`, Math.round(rndRange(s, 3, 12))); out.push(d); }
  // siempre hay al menos un argentino en la escalera, y con condiciones para llegar
  const ladder = [...Object.values(s.drivers).filter(d => d.nat === 'AR' && (d.series === 'F2' || d.series === 'F3'))]; if (n > 0 && !ladder.length) { const old = out.pop()!; delete s.drivers[old.id]; unflag(s, `people:backing:${old.id}`); out.push(createDriver(s, { series: 'F3', nat: 'AR', potential: clamp(normal(s, 83, 4.5), 74, 95) })); }
  shuffle(s, out); const best = [...out].sort((a, b) => b.potential - a.potential)[0]; if (best) log(s, 'people', `camada ${s.year}: ${out.length}, mejor techo ${Math.round(best.potential)}`); return out;
}
/** Limpia ficticios que ya no cuentan para que la partida no engorde. */
function prune(s: GameState): void {
  const used = new Set<DriverId>([...allTeams(s).flatMap(t => [t.drivers[0], t.drivers[1], t.reserve, ...t.academy]), ...s.juniors.f2.teams.flatMap(t => t.drivers), ...s.juniors.f3.teams.flatMap(t => t.drivers)].filter((x): x is string => !!x)); for (const n of s.market.negotiations) used.add(n.target);
  for (const id in s.drivers) {
    const d = s.drivers[id]!; if (used.has(id) || d.contract || d.nextContract) continue; const age = ageOf(s, d), o = overall(d);
    if (d.career.starts > 0 || !d.fictional) { if (d.series === 'RETIRED') { d.moraleLog = []; d.trackKnowledge = {}; } else if (!d.fictional && d.career.starts === 0 && age > 34 && d.series !== 'OTHER') d.series = 'RETIRED'; continue; }
    if (d.series === 'RETIRED' || age > 32 || (age > 23 && o < 75) || (d.series === 'FREE' && age > 21 && o < 68)) { delete s.drivers[id]; for (const k of Object.keys(s.flags)) if (k.startsWith('people:') && k.includes(`:${id}`)) unflag(s, k); s.market.reports = s.market.reports.filter(r => r.driverId !== id); }
  }
}
export { ageAt, contractIn };
export type { TeamId };
