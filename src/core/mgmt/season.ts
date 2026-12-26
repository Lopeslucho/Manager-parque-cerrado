/** Calendarios, creación de temporadas y cambio de año. */
import type { CircuitId, DriverId, GameState, RawRound, RoundState, Season, StandingRow } from '../types';
import { CALENDARS, CIRCUIT_BY_ID } from '../data';
import { hashSeed, Rng } from '../util/rng';
import { addDays, dayOf, diffDays, monthOf, weekday } from '../util/dates';
import { clamp } from '../util/math';
import { addInbox, addNews, allTeams, driverName, flag, log, unflag } from './common';
import { baseSetup, newPuPool, openKnowledge } from './defaults';
import { buildRegs, puAllocation } from './regs';
import { recomputeStandings } from './standings';
import { runHook } from './subsystems';
import { raceDrivers, schedule } from './common';

// ───────────── Sedes ─────────────
type Region = 'oc' | 'asia' | 'me' | 'eu' | 'am' | 'af';
interface Venue { until: number; region: Region; pull: number; name?: string }
/** Fin de contrato conocido (o razonable), región logística y atractivo comercial/histórico 0-100. */
const VENUES: Record<CircuitId, Venue> = {
  'albert-park': { until: 2037, region: 'oc', pull: 88 }, shanghai: { until: 2030, region: 'asia', pull: 80 }, suzuka: { until: 2029, region: 'asia', pull: 95 },
  bahrain: { until: 2036, region: 'me', pull: 82 }, jeddah: { until: 2030, region: 'me', pull: 80 }, miami: { until: 2041, region: 'am', pull: 85 },
  montreal: { until: 2035, region: 'am', pull: 86 }, monaco: { until: 2035, region: 'eu', pull: 97 }, barcelona: { until: 2032, region: 'eu', pull: 66 },
  'red-bull-ring': { until: 2041, region: 'eu', pull: 82 }, silverstone: { until: 2034, region: 'eu', pull: 97 }, spa: { until: 2031, region: 'eu', pull: 88 },
  hungaroring: { until: 2032, region: 'eu', pull: 76 }, zandvoort: { until: 2026, region: 'eu', pull: 60 }, monza: { until: 2031, region: 'eu', pull: 96 },
  madring: { until: 2035, region: 'eu', pull: 78 }, baku: { until: 2030, region: 'me', pull: 70 }, singapore: { until: 2028, region: 'asia', pull: 88 },
  cota: { until: 2034, region: 'am', pull: 87 }, mexico: { until: 2028, region: 'am', pull: 86 }, interlagos: { until: 2030, region: 'am', pull: 94 },
  'las-vegas': { until: 2032, region: 'am', pull: 84 }, lusail: { until: 2032, region: 'me', pull: 74 }, 'yas-marina': { until: 2030, region: 'me', pull: 85 },
  portimao: { until: 2028, region: 'eu', pull: 58 }, istanbul: { until: 2031, region: 'eu', pull: 68, name: 'Gran Premio de Turquía' }, imola: { until: 2025, region: 'eu', pull: 56, name: 'Gran Premio de Emilia-Romaña' },
  'paul-ricard': { until: 0, region: 'eu', pull: 40, name: 'Gran Premio de Francia' }, hockenheim: { until: 0, region: 'eu', pull: 50, name: 'Gran Premio de Alemania' }, nurburgring: { until: 0, region: 'eu', pull: 48, name: 'Gran Premio de Alemania' },
  sepang: { until: 0, region: 'asia', pull: 52, name: 'Gran Premio de Malasia' }, 'buenos-aires': { until: 0, region: 'am', pull: 62, name: 'Gran Premio de Argentina' }, kyalami: { until: 0, region: 'af', pull: 72, name: 'Gran Premio de Sudáfrica' },
  estoril: { until: 0, region: 'eu', pull: 30, name: 'Gran Premio de Portugal' }, mugello: { until: 0, region: 'eu', pull: 44, name: 'Gran Premio de la Toscana' }, 'magny-cours': { until: 0, region: 'eu', pull: 18, name: 'Gran Premio de Francia' },
  indianapolis: { until: 0, region: 'am', pull: 32, name: 'Gran Premio de Indianápolis' },
};
/** Alternancia pactada: desde 2027 corre Spa en los años impares y Barcelona en los pares. */
const ALTERNATE: { even: CircuitId; odd: CircuitId } = { even: 'barcelona', odd: 'spa' };
const venueUntil = (s: GameState, id: CircuitId): number => { const f = s.flags[`core:venueUntil:${id}`]; return typeof f === 'number' ? f : VENUES[id]?.until ?? 0; };
const listOf = (v: unknown): CircuitId[] => (typeof v === 'string' && v ? v.split(',').map(x => x.trim()).filter(x => CIRCUIT_BY_ID[x]) : []);

const known = new Map<CircuitId, RawRound>();
for (const y of Object.keys(CALENDARS).map(Number).sort()) for (const r of CALENDARS[y]!) known.set(r.circuit, r);
const templateRound = (id: CircuitId): Omit<RawRound, 'round' | 'dates' | 'sprint'> => {
  const k = known.get(id), c = CIRCUIT_BY_ID[id]!;
  if (k) return { circuit: id, gpName: k.gpName, country: k.country, nat: k.nat, compounds: k.compounds, raceStartLocal: k.raceStartLocal };
  const w = (c.tyreWear * 1.2 + c.tyreThermal) / 2;
  return { circuit: id, gpName: VENUES[id]?.name ?? `Gran Premio de ${c.country}`, country: c.country, nat: c.nat, compounds: w > 62 ? ['C1', 'C2', 'C3'] : w > 40 ? ['C2', 'C3', 'C4'] : ['C3', 'C4', 'C5'], raceStartLocal: c.night === 'night' ? '20:00' : c.nat === 'AR' ? '16:00' : '15:00' };
};

/** Calendario de un año: el real si se conoce; si no, generado a partir del anterior con contratos, rotaciones y sedes que vuelven. */
export function buildCalendar(s: GameState, year: number, prev: RawRound[]): RawRound[] {
  const regs = s.nextRegs.year === year ? s.nextRegs : s.regs, add = listOf(regs.extra.calendarAdd), drop = listOf(regs.extra.calendarDrop);
  const forced = (id: CircuitId, v: boolean): boolean => s.flags[`core:venue:${id}`] === v;
  for (const id of Object.keys(CIRCUIT_BY_ID)) { if (forced(id, true) && !add.includes(id)) add.push(id); if (forced(id, false) && !drop.includes(id)) drop.push(id); }
  const max = Number(regs.extra.maxRounds ?? 24), g = new Rng(hashSeed(s.seed, 'cal', year));
  const real = CALENDARS[year];
  let ids: CircuitId[] = (real ?? prev).map(r => r.circuit), slots = real ? real.map(r => r.dates) : nextSlots(prev);
  if (!real) {
    // alternancia Barcelona / Spa y contratos que terminan
    const out = year % 2 === 0 ? ALTERNATE.odd : ALTERNATE.even, inn = year % 2 === 0 ? ALTERNATE.even : ALTERNATE.odd;
    ids = ids.map(x => (x === out && !ids.includes(inn) && venueUntil(s, inn) >= year ? inn : x));
    for (const id of [...ids]) {
      if (venueUntil(s, id) >= year || id === out || id === inn) continue;
      const v = VENUES[id]; if (g.chance(clamp(((v?.pull ?? 50) - 30) / 60, 0.1, 0.97))) { s.flags[`core:venueUntil:${id}`] = year + g.int(2, 6); continue; }
      const cand = Object.keys(CIRCUIT_BY_ID).filter(x => !ids.includes(x) && !drop.includes(x) && x !== out && VENUES[x]);
      if (!cand.length) continue;
      const nw = g.weighted(cand, x => (VENUES[x]!.pull / 50) ** 3 * (VENUES[x]!.region === v?.region ? 2.2 : 1));
      ids = place(ids.filter(x => x !== id), nw); s.flags[`core:venueUntil:${nw}`] = year + g.int(2, 5);
    }
  }
  for (const id of drop) ids = ids.filter(x => x !== id);
  for (const id of add) if (!ids.includes(id)) { ids = place(ids, id); if (venueUntil(s, id) < year) s.flags[`core:venueUntil:${id}`] = year + g.int(2, 4); }
  while (ids.length > max) { const w = ids.filter(x => !add.includes(x)).sort((a, b) => (VENUES[a]?.pull ?? 0) - (VENUES[b]?.pull ?? 0))[0]!; ids = ids.filter(x => x !== w); }
  if (ids.length < slots.length) slots = thin(slots, ids.length);
  while (ids.length > slots.length) slots = [...slots, shift(slots[slots.length - 1]!, 7)];
  const sprints = pickSprints(ids, regs.sprints, g, real && real.length === ids.length ? real.filter(r => r.sprint).map(r => r.circuit) : null);
  return ids.map((id, i) => ({ round: i + 1, ...templateRound(id), dates: slots[i]!, sprint: sprints.has(id) }));
}
const shift = (d: [string, string], n: number): [string, string] => [addDays(d[0], n), addDays(d[1], n)];
/** Mismas semanas del año siguiente; si el arranque se adelanta demasiado, corre todo una semana. */
function nextSlots(prev: RawRound[]): [string, string][] {
  let sl = prev.map(r => shift(r.dates, 364)); if (dayOf(sl[0]![0]) < 4 && monthOf(sl[0]![0]) === 3) sl = sl.map(d => shift(d, 7));
  if (monthOf(sl[0]![0]) < 3) sl = sl.map(d => shift(d, 7));
  return sl;
}
/** Quita fechas sueltas sin tocar la primera ni la última (primero las que hacen triplete). */
function thin(sl: [string, string][], n: number): [string, string][] {
  const a = [...sl];
  while (a.length > n) { let best = 1, score = -1; for (let i = 1; i < a.length - 1; i++) { const x = 60 - diffDays(a[i - 1]![1], a[i + 1]![0]); if (x > score) { score = x; best = i; } } a.splice(best, 1); }
  return a;
}
/** Inserta una sede junto a las de su región para no romper la logística. */
function place(ids: CircuitId[], id: CircuitId): CircuitId[] {
  const near: Record<string, CircuitId[]> = { 'buenos-aires': ['interlagos', 'mexico'], sepang: ['singapore', 'baku'], kyalami: ['baku', 'monza'], indianapolis: ['cota', 'montreal'], imola: ['monaco', 'monza'], mugello: ['monza'], istanbul: ['baku', 'monza'], portimao: ['barcelona', 'monza'], estoril: ['barcelona', 'monza'] };
  const reg = VENUES[id]?.region, k = [...(near[id] ?? []), ...ids.filter(x => VENUES[x]?.region === reg)].find(x => ids.includes(x)), i = k ? ids.indexOf(k) : ids.length - 2;
  return [...ids.slice(0, i + 1), id, ...ids.slice(i + 1)];
}
function pickSprints(ids: CircuitId[], n: number, g: Rng, real: CircuitId[] | null): Set<CircuitId> {
  const set = new Set<CircuitId>(real ?? []); const list = [...set]; while (list.length > n) { set.delete(list.pop()!); }
  const pool = ids.filter(x => !set.has(x) && x !== 'monaco');
  while (set.size < n && pool.length) { const x = g.weighted(pool, c => (20 + (CIRCUIT_BY_ID[c]?.overtaking ?? 50)) ** 1.5); pool.splice(pool.indexOf(x), 1); set.add(x); }
  return set;
}

/** Calendario ya anunciado del año próximo, o null si todavía no salió. */
export function announcedCalendar(s: GameState): RawRound[] | null { const f = s.flags['core:nextCal']; return typeof f === 'string' ? (JSON.parse(f) as RawRound[]) : null; }
export function announceCalendar(s: GameState): void {
  const y = s.year + 1, cal = buildCalendar(s, y, s.season.rounds); flag(s, 'core:nextCal', JSON.stringify(cal));
  const now = new Set(s.season.rounds.map(r => r.circuit)), next = new Set(cal.map(r => r.circuit)), inn = cal.filter(r => !now.has(r.circuit)), out = s.season.rounds.filter(r => !next.has(r.circuit));
  const names = (l: { gpName: string }[]): string => l.map(r => r.gpName).join(', ');
  const body = `La FIA y la F1 confirmaron el calendario ${y}: ${cal.length} fechas y ${cal.filter(r => r.sprint).length} sprints. Arranca con el ${cal[0]!.gpName} y cierra con el ${cal[cal.length - 1]!.gpName}.${inn.length ? ` Se suma: ${names(inn)}.` : ''}${out.length ? ` Sale: ${names(out)}.` : ''}`;
  addInbox(s, { kind: 'info', from: 'Secretaría del Campeonato', fromRole: 'FIA', subject: `Calendario ${y}`, body, link: { screen: 'calendario' } });
  if (inn.length || out.length) addNews(s, { outlet: 'Paddock Express', headline: inn.length ? `${inn[0]!.gpName} entra al calendario ${y}` : `${out[0]!.gpName} se queda afuera en ${y}`, body, tone: inn.length ? 1 : -1, about: [...inn, ...out].map(r => r.circuit), big: true });
  log(s, 'cal', body);
}

// ───────────── Temporada ─────────────
const roundState = (s: GameState, year: number, r: RawRound): RoundState => ({ ...r, status: 'future', results: {}, weatherSeed: hashSeed(s.seed, 'w', year, r.circuit) });
/** Tests públicos. En 2026, dos tandas de tres días entre el 7 de febrero y una semana antes de la primera fecha (B11.2.7); desde 2027, una sola de cuatro días a partir del 1 de febrero (B11.2 del reglamento 2027). */
function testDays(first: string, year: number): Season['testing'] {
  if (year >= 2027) { let a = addDays(first, -17); while (weekday(a) !== 3) a = addDays(a, 1); return { days: [0, 1, 2, 3].map(k => ({ date: addDays(a, k), done: false })) }; }
  let a = addDays(first, -23); while (weekday(a) !== 3) a = addDays(a, 1);           // miércoles a viernes
  const lim = `${first.slice(0, 4)}-02-07`; while (a < lim) a = addDays(a, 7);
  return { days: [0, 1, 2, 7, 8, 9].map(k => ({ date: addDays(a, k), done: false })) };
}
export function createSeason(s: GameState, year: number, cal: RawRound[]): Season {
  return { year, rounds: cal.map(r => roundState(s, year, r)), drivers: [], teams: [], current: 0, phase: 'preseason', testing: testDays(cal[0]!.dates[0], year), puAllocation: puAllocation(s.regs) };
}
/** Agenda fija del año: presentaciones, receso, calendario siguiente, cierre de fábrica. */
export function scheduleSeason(s: GameState): void {
  const y = s.year, g = new Rng(hashSeed(s.seed, 'launch', y)), first = s.season.testing.days[0]!.date;
  for (const t of s.teamOrder) schedule(s, addDays(first, -g.int(2, 20)) < s.date ? addDays(s.date, 6) : addDays(first, -g.int(2, 20)), 'core:launch', { team: t });
  const [a, b] = summerBreak(s.season.rounds); if (a) { schedule(s, a, 'core:shutdownStart', { kind: 'summer', until: b }); schedule(s, addDays(b, 1), 'core:shutdownEnd', { kind: 'summer' }); }
  schedule(s, `${y}-09-15`, 'core:calendar'); schedule(s, `${y}-12-24`, 'core:shutdownStart', { kind: 'winter', until: `${y + 1}-01-01` });
}
/** Catorce días corridos dentro del mayor hueco de julio-agosto (13 si el hueco es de 17 días). */
export function summerBreak(rounds: { dates: [string, string] }[]): [string, string] | [null, null] {
  let best = 0, at = -1;
  for (let i = 1; i < rounds.length; i++) { const p = rounds[i - 1]!.dates[1], m = monthOf(p); if (m < 7 || m > 8) continue; const gap = diffDays(p, rounds[i]!.dates[0]); if (gap > best) { best = gap; at = i; } }
  if (at < 0 || best < 15) return [null, null];
  const len = best <= 17 ? 13 : 14, from = addDays(rounds[at - 1]!.dates[1], best >= 24 ? 8 : 1); return [from, addDays(from, len - 1)];
}

/** Noche de la última carrera: archivo del año e historial de equipos y pilotos. */
export function archiveSeason(s: GameState): void {
  if (s.archive.some(a => a.year === s.year)) return;
  recomputeStandings(s);
  const poles = new Map<string, number>(); for (const r of s.season.drivers) poles.set(r.id, r.poles);
  // una fila por fecha corrida, en el mismo orden que `rounds`: las canceladas no quedan en el archivo
  const ran = (l: StandingRow[]): StandingRow[] => { const keep = <V>(v: V[]): V[] => v.filter((_, i) => s.season.rounds[i]?.results.RACE); return l.map(x => ({ ...structuredClone(x), perRound: keep(x.perRound), ...(x.posRound ? { posRound: keep(x.posRound) } : {}) })); };
  s.archive.push({
    year: s.year, drivers: ran(s.season.drivers), teams: ran(s.season.teams),
    rounds: s.season.rounds.filter(r => r.results.RACE).map(r => { const c = r.results.RACE!.classification; return { circuit: r.circuit, gpName: r.gpName, date: r.dates[1], winner: c[0]!.driverId, pole: r.results.Q?.classification[0]?.driverId ?? r.grid?.[0] ?? c[0]!.driverId, fastest: r.results.RACE!.fastest?.driverId ?? c[0]!.driverId, podium: c.slice(0, 3).map(x => x.driverId), ...(r.results.SPRINT ? { sprintWinner: r.results.SPRINT.classification[0]!.driverId } : {}) }; }),
    awards: awards(s),
  });
  const wd = s.season.drivers[0], wc = s.season.teams[0];
  if (wd) { s.drivers[wd.id]!.career.titles++; const t = lastTeamOf(s, wd.id); if (t) s.teams[t]!.titles.drivers++; }
  if (wc) s.teams[wc.id]!.titles.constructors++;
  for (const r of s.season.drivers) { const d = s.drivers[r.id]; if (!d) continue; d.seasons.push({ year: s.year, series: 'F1', team: lastTeamOf(s, r.id) ?? '', pos: r.pos, points: r.points, wins: r.wins, podiums: r.podiums, poles: r.poles }); }
  for (const r of s.season.teams) { const t = s.teams[r.id]!; t.history.push({ year: s.year, pos: r.pos, points: r.points, wins: r.wins, podiums: r.podiums, poles: r.poles, drivers: t.drivers.filter((d): d is DriverId => !!d) }); }
  const mine = s.season.teams.find(r => r.id === s.playerTeam); if (mine && !s.manager.unemployed) s.manager.career.push({ year: s.year, team: s.playerTeam, pos: mine.pos, wins: mine.wins, podiums: mine.podiums });
}
const lastTeamOf = (s: GameState, id: DriverId): string | null => {
  for (const r of [...s.season.rounds].reverse()) { const c = r.results.RACE?.classification.find(x => x.driverId === id); if (c) return c.teamId; }
  return allTeams(s).find(t => t.drivers.includes(id))?.id ?? null;
};
function awards(s: GameState): Record<string, string> {
  const out: Record<string, string> = {}, D = s.season.drivers, best = <T>(a: T[], f: (x: T) => number): T | undefined => a.reduce<T | undefined>((m, x) => (m === undefined || f(x) > f(m) ? x : m), undefined);
  if (D[0]) out.champion = D[0].id; if (s.season.teams[0]) out.constructors = s.season.teams[0].id;
  const rookies = D.filter(r => { const d = s.drivers[r.id]; return d && d.career.starts <= s.season.rounds.length && r.perRound.filter(x => x !== null).length > 5; }); const rk = best(rookies, r => r.points - r.pos * 0.01); if (rk) out.rookie = rk.id;
  const pole = best(D, r => r.poles); if (pole && pole.poles) out.poleTrophy = pole.id;
  const fl = new Map<string, number>(), ov = new Map<string, number>(), rate = new Map<string, number[]>(), pit = new Map<string, number>();
  for (const r of s.season.rounds) { const x = r.results.RACE; if (!x) continue; if (x.fastest) fl.set(x.fastest.driverId, (fl.get(x.fastest.driverId) ?? 0) + 1); for (const c of x.classification) { ov.set(c.driverId, (ov.get(c.driverId) ?? 0) + c.overtakes); rate.set(c.driverId, [...(rate.get(c.driverId) ?? []), c.rating]); for (const p of c.pitTimes) if (p > 0 && p < (pit.get(c.teamId) ?? 99)) pit.set(c.teamId, p); } }
  const top = (m: Map<string, number>, k: string, sign = 1): void => { const e = best([...m.entries()], x => x[1] * sign); if (e) out[k] = e[0]; };
  top(fl, 'fastestLaps'); top(ov, 'overtakes'); top(pit, 'fastestPit', -1);
  const rt = best([...rate.entries()].filter(e => e[1].length >= s.season.rounds.length / 2), e => e[1].reduce((a, b) => a + b, 0) / e[1].length); if (rt) out.bestRating = rt[0];
  return out;
}

/** 1 de enero: temporada, reglamento, cupos y autos del año nuevo. Después corre onSeasonStart en todos los subsistemas. */
export function startNewYear(s: GameState): void {
  const y = s.year + 1, cal = announcedCalendar(s) ?? buildCalendar(s, y, s.season.rounds);
  s.year = y; s.regs = s.nextRegs.year === y ? s.nextRegs : buildRegs(s, y, s.regs); s.nextRegs = buildRegs(s, y + 1, s.regs);
  unflag(s, 'core:nextCal'); for (const k of Object.keys(s.flags)) if (k.startsWith('core:gridDrop:') || k.startsWith('core:rk:') || k.startsWith('core:rkMail:') || k.startsWith('core:testLaps:') || k.startsWith('core:venue:') || k.startsWith('core:launched:')) delete s.flags[k];
  for (const k of Object.keys(s.flags)) if (k.startsWith('core:keepVenue:')) flag(s, `core:venue:${k.slice(15)}`, true); // sedes fijas del desafío
  s.season = createSeason(s, y, cal); s.weekend = null;
  for (const m of Object.values(s.puMakers)) if (!m.active && m.entryYear <= y) {
    m.active = true; const w = m.worksTeam ? s.teams[m.worksTeam] : undefined; // p. ej. GM en 2030: su equipo de fábrica estrena motor propio
    if (w && !w.nextPu && w.pu.pu !== m.id) { w.nextPu = { pu: m.id, until: y + 5, costM: 0, works: true }; if (w.isPlayer) addInbox(s, { kind: 'info', from: m.maker, fromRole: 'Unidad de potencia', subject: `Llega la unidad de potencia ${m.name}`, body: `Desde ${y} el equipo corre con motor propio. El primer año tenés un elemento extra de cada tipo antes de la primera sanción.` }); }
  }
  for (const t of allTeams(s)) {
    if (t.nextPu) { t.pu = t.nextPu; delete t.nextPu; }
    t.finance.capSpentM = 0; t.finance.capLimitM = s.regs.costCapM;
    t.chassis = nextChassis(t.chassis, y);
    for (const c of t.cars) Object.assign(c, { ...newPuPool(), gearboxWear: 0, gridPenalty: 0, pitLaneStart: false, tyreSets: [], setup: baseSetup(), setupKnowledge: openKnowledge() });
  }
  s.debriefs = {}; s.events = s.events.filter(e => e.date >= s.date);
  runHook(s, 'onSeasonStart');
  fillSeats(s);
  scheduleSeason(s); recomputeStandings(s);
}
const nextChassis = (c: string, y: number): string => (/\d+/.test(c) ? c.replace(/(\d+)(?!.*\d)/, m => (m.length === 2 && Math.abs(Number(m) - ((y - 1) % 100)) <= 1 ? String(y % 100).padStart(2, '0') : m.length === 4 ? String(y) : String(Number(m) + 1))) : `${c} ${y}`);
/** Red de seguridad: ningún auto arranca el año sin piloto aunque el mercado haya fallado. */
export function fillSeats(s: GameState): void {
  for (const t of allTeams(s)) for (const c of [0, 1] as const) {
    if (!t.drivers[c]) {
      const used = new Set(s.teamOrder.flatMap(x => s.teams[x]!.drivers)), free = Object.values(s.drivers).filter(d => !used.has(d.id) && d.series !== 'RETIRED' && !d.injury);
      const d = free.sort((a, b) => b.attrs.racePace - a.attrs.racePace)[0]; if (!d) continue;
      t.drivers[c] = d.id; d.series = 'F1'; d.contract = { team: t.id, from: s.year, until: s.year, salaryM: 1, role: 'equal', signedOn: s.date }; log(s, 'mercado', `${driverName(s, d.id)} tapa un asiento vacío en ${t.id}`);
    }
    const id = t.drivers[c]!, slot = t.cars[c]; if (!slot.driverId || (slot.driverId !== id && !s.drivers[id]!.injury && !s.drivers[id]!.banned)) slot.driverId = id;
    const n = s.drivers[slot.driverId]?.number; if (n) slot.number = n; else { slot.number = freeNumber(s, slot.number); s.drivers[slot.driverId]!.number = slot.number; }
  }
}
export function freeNumber(s: GameState, want: number): number {
  const used = new Set(raceDrivers(s).map(d => d.number).filter(Boolean)); if (want > 1 && want !== 17 && !used.has(want)) return want;
  for (let n = 2; n < 100; n++) if (n !== 17 && !used.has(n)) return n; return 98;
}
