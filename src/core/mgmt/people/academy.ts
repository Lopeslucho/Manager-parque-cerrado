/** Academia: fichar juveniles, pagarles la butaca en F2/F3, pruebas con autos viejos, primeras prácticas de novatos y las academias de la IA. */
import type { ActionResult, Driver, DriverId, GameState, SessionResult, Team, TeamId } from '../../types';
import { addDays, monthOf } from '../../util/dates';
import { dinero } from '../../util/format';
import { clamp } from '../../util/math';
import { chance, gauss, hashSeed, normal, pick, Rng, rndInt } from '../../util/rng';
import { addInbox, addLedger, aiQuality, allTeams, delegated, fail, flag, logDecision, moraleEvent, numFlag, ok, player, reportDelegated, unflag } from '../common';
import { JUNIOR, ageOf, contractIn, has, hasSeat, isRaceRole, overall, priceIndex, superLicenceOk } from './model';
import { bumpPromise, openFor, voidPromises } from './commitments';
import { createReal } from './gen';
import { juniorTeamLevel, juniorTeamName, placeKey, seriesOf, type SeriesKey } from './juniors';
import { fullName, logMove, setSeat } from './seats';
import { knowledgeOf, seenOverall, visibleAttrs } from './scouting';
import { staffEffect } from './staff';

/** Lugares que puede atender bien una academia según sus instalaciones. */
export const academySlots = (t: Team): number => clamp(2 + Math.round(t.facilities.academy.level * 0.7), 2, 10);
const inJuniors = (d: Driver): d is Driver & { series: SeriesKey } => d.series === 'F2' || d.series === 'F3';

// ───────────── Novatos en FP1 ─────────────
/** Licencia sólo para prácticas: 18 años y seis carreras de F2 o 25 puntos de superlicencia. Novato = hasta dos Grandes Premios largados. */
export function rookieEligible(s: GameState, id: DriverId): { ok: boolean; reason?: string } {
  const d = s.drivers[id]; if (!d) return { ok: false, reason: 'No encuentro a ese piloto' }; if (d.series === 'RETIRED') return { ok: false, reason: `${d.last} ya se retiró` };
  if (d.career.starts > 2) return { ok: false, reason: `${d.last} ya largó más de dos Grandes Premios: no cuenta como novato` }; if (d.injury) return { ok: false, reason: `${d.last} tiene una lesión` };
  const held = d.contract?.team ?? d.academy; if (held && held !== s.playerTeam && !s.teams[held]?.isPlayer && s.teams[held] && d.contract?.role !== 'reserve' && !d.academy) return { ok: false, reason: `${d.last} tiene contrato con ${s.teams[held]!.name}` };
  if (superLicenceOk(d, s.year, s.date).ok) return { ok: true }; if (ageOf(s, d) < 18) return { ok: false, reason: `${d.last} todavía no cumplió 18 años` };
  const pts = d.superLicence.filter(x => x.year >= s.year - 3).reduce((a, x) => a + x.points, 0), races = d.seasons.some(x => x.series === 'F2') || (d.series === 'F2' && seriesOf(s, 'F2').rounds.filter(r => r.done).length >= 3); // dos carreras por fecha
  return pts >= 25 || races ? { ok: true } : { ok: false, reason: `${d.last} no llega a la licencia de prácticas: necesita seis carreras de F2 o 25 puntos` };
}
/** Primeras prácticas con novato que le faltan al equipo en el año, sumando los dos autos. */
export const rookieFP1Pending = (s: GameState, team: TeamId): number => { const per = Math.ceil(s.regs.mandatoryRookieFP1 / 2); return ([0, 1] as const).reduce<number>((a, c) => a + Math.max(0, per - numFlag(s, `core:rk:${team}:${c}`)), 0); };
/** Lo que deja una FP1: kilometraje, un punto de superlicencia, conocimiento del equipo y una promesa cumplida. */
export function academySession(s: GameState, r: SessionResult): void {
  if (r.kind !== 'FP1') return;
  for (const c of r.classification) {
    const d = s.drivers[c.driverId]; if (!d || hasSeat(s, d.id) || c.laps < 8) continue; const t = s.teams[c.teamId]!; flag(s, `people:tpc:${d.id}`, numFlag(s, `people:tpc:${d.id}`) + 1);
    if (c.laps >= 18) { const k = `people:fp1pt:${d.id}`, n = numFlag(s, k); if (n < JUNIOR.superLicence.fp1PointsMax) { flag(s, k, n + 1); const y = d.superLicence.find(x => x.year === s.year && x.points < 10); if (y) y.points++; else d.superLicence.push({ year: s.year, points: 1 }); } }
    d.confidence = clamp(d.confidence + (c.dnfKind === 'crash' ? -8 : 2.5), 0, 100); if (t.isPlayer) d.scouted = clamp(d.scouted + 0.08, 0, 1); bumpPromise(s, d.id, 'fp1'); moraleEvent(s, d.id, 5, 'mor.publicPraise');
  }
}

// ───────────── Fichar y soltar ─────────────
/** Interés de un juvenil en una academia: instalaciones, chances reales de subir y cuántos hay delante. */
export function academyInterest(s: GameState, d: Driver, t: Team): number {
  const blocked = t.drivers.filter(x => x && (contractIn(s.drivers[x]!, s.year + 2)?.team === t.id)).length, crowd = t.academy.length / academySlots(t);
  return clamp(34 + t.reputation * 0.32 + t.facilities.academy.level * 2.2 + t.aiProfile.youth * 8 + d.relTeam * (d.academy === t.id ? 0.2 : 0.05) - blocked * 6 - Math.max(0, crowd - 0.7) * 30 - (d.academy && d.academy !== t.id ? 100 : 0) + (t.isPlayer ? staffEffect(s, t.id, 'academyDirector') * 0.12 - 6 : 0), 0, 100);
}
/** Prima de firma y beca anual que pide la familia. */
export function academyCost(s: GameState, d: Driver): number { const v = visibleAttrs(s, d.id).potential, p = (v[0] + v[1]) / 2; return Math.round(clamp(0.05 + Math.pow(Math.max(0, p - 74) / 20, 2) * 1.6 + (d.series === 'F2' ? 0.15 : 0), 0.05, 2.5) * priceIndex(s.year) * 100) / 100; }
export function signAcademy(s: GameState, id: DriverId): ActionResult {
  const d = s.drivers[id], t = player(s); if (s.manager.unemployed) return fail('Hoy no dirigís ningún equipo'); if (!d) return fail('No encuentro a ese piloto'); if (d.academy === t.id) return fail(`${d.last} ya está en tu academia`);
  if (d.academy) return fail(`${d.last} pertenece a la academia de ${s.teams[d.academy]?.name ?? 'otro equipo'}`); if (ageOf(s, d) > 22 || d.career.starts > 0) return fail('La academia es para pilotos de hasta 22 años que no corrieron en F1'); if (d.contract || d.nextContract) return fail(`${d.last} tiene contrato con ${s.teams[(d.contract ?? d.nextContract)!.team]!.name}`);
  if (t.academy.length >= academySlots(t)) return fail(`La academia está completa: con las instalaciones de hoy entran ${academySlots(t)}. Ampliala o soltá a alguien`);
  const c = s.flags[`people:cool:${id}`]; if (typeof c === 'string' && c > s.date) return fail(`La familia de ${d.last} ya te dijo que no. Probá en unas semanas`);
  const cost = academyCost(s, d); if (cost > Math.max(0, t.finance.cashM)) return fail(`La prima es de ${dinero(cost)} y no hay caja`);
  if (academyInterest(s, d, t) < 34 + Math.max(0, seenOverall(s, d) - 62) * 0.6) { flag(s, `people:cool:${id}`, addDays(s.date, 45)); return fail(`${d.last} prefiere esperar: no ve un camino claro hacia la F1 en este equipo`); }
  joinAcademy(s, t, d, cost); const v = visibleAttrs(s, id).potential;
  logDecision(s, { kind: 'signing', summaryKey: 'dec.academy', vars: { piloto: fullName(d), monto: dinero(cost) }, expected: { metric: `people:potential:${id}`, value: Math.round((v[0] + v[1]) / 2), lo: v[0], hi: v[1] }, reviewOn: addDays(s.date, 540) }); return ok();
}
export function joinAcademy(s: GameState, t: Team, d: Driver, cost: number): void {
  if (!t.academy.includes(d.id)) t.academy.push(d.id); d.academy = t.id; d.contract = { team: t.id, from: s.year, until: s.year + 2, salaryM: Math.round(clamp(cost * 0.25, 0.05, 0.4) * 100) / 100, role: 'academy', signedOn: s.date };
  d.relTeam = Math.max(d.relTeam, 25); if (cost) addLedger(s, t.id, 'academy', -cost, { noteKey: 'led.academySign', vars: { piloto: fullName(d) } }); moraleEvent(s, d.id, 8, 'mor.contractSigned'); logMove(s, d.id, 'academy', { to: t.id });
}
export function releaseAcademy(s: GameState, id: DriverId): ActionResult {
  const d = s.drivers[id], t = player(s); if (!d || d.academy !== t.id) return fail('Ese piloto no está en tu academia'); if (hasSeat(s, id) || t.reserve === id) return fail(`${d.last} hoy cumple otra función en el equipo: resolvé primero ese contrato`);
  const cost = Math.round((d.contract?.salaryM ?? 0.1) * 50) / 100; leaveAcademy(s, t, d); if (cost) addLedger(s, t.id, 'academy', -cost, { noteKey: 'led.release', vars: { piloto: fullName(d) } }); moraleEvent(s, id, -14, 'mor.contractRejected');
  const others = t.academy.map(x => s.drivers[x]!).filter(Boolean); for (const o of others) moraleEvent(s, o.id, -1.5, 'mor.staffLeft', { companero: d.last }); return ok();
}
function leaveAcademy(s: GameState, t: Team, d: Driver): void { t.academy = t.academy.filter(x => x !== d.id); if (d.academy === t.id) delete d.academy; if (d.contract?.team === t.id && d.contract.role === 'academy') delete d.contract; voidPromises(s, d.id); d.relTeam = clamp(d.relTeam - 35, -100, 100); flag(s, `people:grudge:${d.id}:${t.id}`, 14); unflag(s, placeKey(d.id)); logMove(s, d.id, 'release', { from: t.id }); }

// ───────────── Butacas en F2 y F3 ─────────────
/** Precio de la temporada en un equipo: los que pelean arriba cobran más. */
export function seatPrice(s: GameState, k: SeriesKey, team: string): number { const [lo, hi] = k === 'F2' ? JUNIOR.costs.f2RangeM : JUNIOR.costs.f3RangeM, u = clamp((juniorTeamLevel(s, team) - 45) / 40, 0, 1); return Math.round((lo + (hi - lo) * u) * priceIndex(s.year) * 100) / 100; }
/** Compra una butaca. Hasta la mitad de la temporada es para este año, prorrateada; después, para el próximo. */
export function placeJunior(s: GameState, id: DriverId, k: SeriesKey, team: string): ActionResult {
  const d = s.drivers[id], t = player(s), js = seriesOf(s, k), jt = js.teams.find(x => x.id === team), D = k === 'F2' ? JUNIOR.f2 : JUNIOR.f3; if (!d || d.academy !== t.id) return fail('Ese piloto no está en tu academia'); if (!jt) return fail('Ese equipo no corre en esa categoría');
  if (hasSeat(s, id)) return fail(`${d.last} ya corre en F1`); if (ageOf(s, d) < 16 || (k === 'F2' && ageOf(s, d) < 17)) return fail(`${d.last} todavía no tiene edad para esa categoría`); if (d.seasons.some(x => x.series === k && x.pos === 1)) return fail(`${d.last} ya ganó la ${k}: el reglamento no lo deja volver`);
  const price = seatPrice(s, k, team), done = js.rounds.filter(r => r.done).length, left = js.rounds.length - done, lvl = juniorTeamLevel(s, team);
  if (lvl > 78 && seenOverall(s, d) < (k === 'F2' ? 64 : 52)) return fail(`${juniorTeamName(team)} elige a quién sube y cree que todavía le falta. Probá con un equipo de mitad de tabla`);
  if (done <= js.rounds.length / 2 && left > 2) {
    if (d.series === k && d.seriesTeam === team) return fail(`${d.last} ya corre ahí`); const cost = Math.round(price * (left / js.rounds.length) * 1.1 * 100) / 100; if (cost > Math.max(0, t.finance.cashM)) return fail(`La butaca cuesta ${dinero(cost)} y no hay caja`);
    if (jt.drivers.length >= D.carsPerTeam) {
      const weak = jt.drivers.map(x => s.drivers[x]!).filter(x => !x.academy).sort((a, b) => overall(a) - overall(b))[0]; if (!weak) return fail(`En ${juniorTeamName(team)} todos los lugares están tomados por otras academias`);
      jt.drivers = jt.drivers.filter(x => x !== weak.id); weak.series = 'FREE'; delete weak.seriesTeam;
    }
    for (const q of [s.juniors.f2, s.juniors.f3]) for (const x of q.teams) x.drivers = x.drivers.filter(y => y !== id); jt.drivers.push(id); d.series = k; d.seriesTeam = team; if (!js.standings.some(x => x.id === id)) js.standings.push({ id, points: 0, wins: 0, podiums: 0 });
    addLedger(s, t.id, 'academy', -cost, { noteKey: 'led.juniorSeat', vars: { piloto: fullName(d), equipo: juniorTeamName(team) } }); moraleEvent(s, id, 6, 'mor.contractSigned'); return ok(undefined, 'people.placedNow');
  }
  const want = Object.keys(s.flags).filter(x => x.startsWith('people:place:') && s.flags[x] === `${k}:${team}` && x !== placeKey(id)).length; if (want >= D.carsPerTeam) return fail(`Ya reservaste todos los lugares de ${juniorTeamName(team)}`);
  flag(s, placeKey(id), `${k}:${team}`); return ok(undefined, 'people.placedNext');
}
/** 1 de enero, con las grillas armadas: cada academia paga las butacas de los suyos. Al jugador sólo se le cobra lo que reservó. */
export function academySeatFees(s: GameState, asked: Map<DriverId, string>): void {
  for (const t of allTeams(s)) for (const id of t.academy) {
    const d = s.drivers[id]; if (!d || !inJuniors(d) || !d.seriesTeam) continue; const full = seatPrice(s, d.series, d.seriesTeam), own = Math.min(full * 0.8, numFlag(s, `people:backing:${id}`) * 0.3), got = asked.get(id) === `${d.series}:${d.seriesTeam}`;
    const pay = Math.round((t.isPlayer ? (got ? full - own : full * 0.35) : full * 0.6) * 100) / 100; addLedger(s, t.id, 'academy', -pay, { noteKey: 'led.juniorSeat', vars: { piloto: fullName(d), equipo: juniorTeamName(d.seriesTeam) } });
  }
}

// ───────────── Pruebas con autos viejos y simulador ─────────────
const TPC_DAYS = 20; // tope anual del reglamento deportivo por equipo
/** Un día de pista con un auto de hace dos años: 0,25 M y unos 400 km que se notan. */
export function tpcTest(s: GameState, id: DriverId, team: TeamId = s.playerTeam): ActionResult {
  const t = s.teams[team]!, d = s.drivers[id], k = `people:tpcDays:${team}`, n = numFlag(s, k); if (!d || (d.contract?.team !== team && d.academy !== team)) return fail('Ese piloto no es de tu equipo'); if (d.injury) return fail(`${d.last} tiene una lesión`); if (s.weekend && s.weekend.stage !== 'done') return fail('No se puede probar en semana de carrera');
  if (n >= TPC_DAYS) return fail(`Ya usaste los ${TPC_DAYS} días de prueba con autos anteriores de este año`); if (numFlag(s, `people:tpc:${id}`) >= 4) return fail(`${d.last} ya sumó bastantes kilómetros este mes`); const cost = Math.round(0.25 * priceIndex(s.year) * 100) / 100; if (cost > Math.max(0, t.finance.cashM)) return fail(`El día de pista cuesta ${dinero(cost)} y no hay caja`);
  flag(s, k, n + 1); flag(s, `people:tpc:${id}`, numFlag(s, `people:tpc:${id}`) + 1); addLedger(s, team, 'academy', -cost, { inCap: false, noteKey: 'led.tpc', vars: { piloto: fullName(d) } }); d.confidence = clamp(d.confidence + 1.5, 0, 100); d.attrs.adaptability = clamp(d.attrs.adaptability + 0.15, 0, 99); if (t.isPlayer) d.scouted = clamp(d.scouted + 0.07, 0, 1); return ok();
}
/** Visita del jefe a la academia (agenda). */
export function academyVisit(s: GameState, id?: DriverId): { driver?: DriverId } {
  const t = player(s), l = t.academy.map(x => s.drivers[x]).filter((d): d is Driver => !!d); for (const d of l) { moraleEvent(s, d.id, d.id === id ? 7 : 2, 'mor.publicPraise'); d.relTeam = clamp(d.relTeam + (d.id === id ? 8 : 2), -100, 100); d.scouted = clamp(d.scouted + (d.id === id ? 0.12 : 0.03), 0, 1); } return id ? { driver: id } : {};
}
/** Sesión de simulador: a un juvenil le suma oficio; a un titular, lectura del auto y algo de confianza. */
export function simSession(s: GameState, id?: DriverId): { driver?: DriverId } {
  const t = player(s), d = s.drivers[id ?? t.drivers[0] ?? '']; if (!d) return {}; const q = 0.5 + t.facilities.simulator.level * 0.08; d.confidence = clamp(d.confidence + 1.5 * q, 0, 100); d.fatigue = clamp(d.fatigue + 2, 0, 100); if (!hasSeat(s, d.id)) flag(s, `people:tpc:${d.id}`, numFlag(s, `people:tpc:${d.id}`) + 0.5 * q); return { driver: d.id };
}

// ───────────── Academias de la IA y gestión delegada ─────────────
/** Lo que ve cada academia: con error propio, estable en el año. */
const guess = (s: GameState, t: Team, d: Driver): number => d.potential * 0.6 + overall(d) * 0.4 + gauss(new Rng(hashSeed(s.seed, t.id, d.id, 'ac', s.year))) * (4.2 - t.facilities.academy.level * 0.2 - 1.2 * aiQuality(s)) - Math.max(0, ageOf(s, d) - 18) * 0.7;
const prospects = (s: GameState): Driver[] => Object.values(s.drivers).filter(d => (inJuniors(d) || d.series === 'FREE') && !d.academy && !d.contract && !d.nextContract && !d.career.starts && ageOf(s, d) <= 21);
export function academiesMonth(s: GameState): void {
  const m = monthOf(s.date);
  for (const t of allTeams(s)) {
    const own = t.academy.map(x => s.drivers[x]).filter((d): d is Driver => !!d);
    if (t.isPlayer) { if (m === 10) reviewMail(s, t, own); if (delegated(s, 'scouting') && m === 11) autoPlace(s, t, own); continue; }
    for (const d of own) if (rnTest(s, t) && chance(s, 0.35)) tpcTest(s, d.id, t.id); const target = Math.round(academySlots(t) * (0.45 + t.aiProfile.youth * 0.5)); if (![1, 7, 8, 12].includes(m)) continue;
    for (const d of own) { const a = ageOf(s, d); if (!d.nextContract && (a >= 24 || (a >= 20 && guess(s, t, d) < 71 && chance(s, 0.5)))) leaveAcademy(s, t, d); }
    for (let n = t.academy.length; n < target && chance(s, 0.9); n++) { const c = prospects(s).map(d => ({ d, v: guess(s, t, d) + (academyInterest(s, d, t) - 60) * 0.05 + (d.nat === t.nat ? 1.2 : 0) + normal(s, 0, 0.6) })).filter(x => academyInterest(s, x.d, t) > 38).sort((a, b) => b.v - a.v)[0]; if (!c || c.v < 70) break; joinAcademy(s, t, c.d, academyCost(s, c.d)); }
  }
}
const rnTest = (s: GameState, t: Team): boolean => numFlag(s, `people:tpcDays:${t.id}`) < 10 && monthOf(s.date) > 2;
function reviewMail(s: GameState, t: Team, own: Driver[]): void {
  const l = own.filter(d => inJuniors(d) && !contractInRace(s, d)); if (!l.length || delegated(s, 'scouting')) return;
  addInbox(s, { kind: 'academy', from: 'Dirección de la academia', fromRole: 'Academia', subject: `Hay que decidir dónde corren en ${s.year + 1}`, link: { screen: 'academy' }, expires: `${s.year}-12-20`, defaultChoice: 'director', body: `Las butacas buenas de F2 y F3 se cierran antes de Navidad. Estos son los nuestros:\n\n${l.map(d => { const v = visibleAttrs(s, d.id), js = seriesOf(s, d.series as SeriesKey), pos = js.standings.findIndex(x => x.id === d.id) + 1; return `· ${fullName(d)}, ${ageOf(s, d)} años, ${pos}.º en ${d.series}. Techo estimado entre ${v.potential[0]} y ${v.potential[1]}.`; }).join('\n')}\n\nSi no reservás, cada uno va a correr donde consiga lugar.`, choices: [{ id: 'director', label: 'Que lo resuelva la dirección de la academia', hint: 'Reserva según nivel y presupuesto', action: 'people:academyPlan' }, { id: 'me', label: 'Lo elijo yo', hint: 'Desde la pantalla de la academia' }] });
}
const contractInRace = (s: GameState, d: Driver): boolean => { const c = contractIn(d, s.year + 1); return !!c && isRaceRole(c.role); };
/** Reserva las butacas del año próximo por criterio del director de la academia. */
export function autoPlace(s: GameState, t: Team = player(s), own: Driver[] = t.academy.map(x => s.drivers[x]).filter((d): d is Driver => !!d)): void {
  for (const d of own) {
    if (!inJuniors(d) || contractInRace(s, d) || s.flags[placeKey(d.id)]) continue; const js = seriesOf(s, d.series), pos = js.standings.findIndex(x => x.id === d.id) + 1, champ = pos === 1, k: SeriesKey = d.series === 'F2' ? 'F2' : (champ || pos <= 8) && ageOf(s, d) >= 17 ? 'F2' : 'F3'; if (d.series === 'F2' && champ) continue;
    const opts = seriesOf(s, k).teams.map(x => x.id).sort((a, b) => juniorTeamLevel(s, b) - juniorTeamLevel(s, a)), from = overall(d) > (k === 'F2' ? 70 : 58) ? 0 : 3; for (const team of opts.slice(from)) if (placeJunior(s, d.id, k, team).ok) { if (delegated(s, 'scouting')) reportDelegated(s, 'scouting', `${fullName(d)} va a correr en ${k} con ${juniorTeamName(team)} el año que viene.`); break; }
  }
}
/** Juveniles nacidos en 2010 que ya tienen academia en la realidad: llegan a los monoplazas en 2027 (fuente en research/juveniles.md). */
const BORN_2010: { first: string; last: string; nat: string; birth: string; potential: number; academy: TeamId }[] = [
  { first: 'Dries', last: 'Van Langendonck', nat: 'BE', birth: '2010-08-30', potential: 87, academy: 'mclaren' }, { first: 'Christian', last: 'Costoya', nat: 'ES', birth: '2010-06-24', potential: 85, academy: 'mclaren' },
  { first: 'Niccolò', last: 'Maccagnani', nat: 'IT', birth: '2010-08-28', potential: 84, academy: 'ferrari' }, { first: 'Kenzo', last: 'Craigie', nat: 'GB', birth: '2010-09-29', potential: 87, academy: 'mercedes' }, { first: 'Alp', last: 'Aksoy', nat: 'TR', birth: '2010-10-10', potential: 84, academy: 'ferrari' },
];
export function realArrivals(s: GameState): void {
  if (s.year !== 2027) return; for (const x of BORN_2010) { const d = createReal(s, x), t = s.teams[x.academy]; if (d && t) joinAcademy(s, t, d, 0); }
}
/** Fin de año: vencen contratos de academia y se renueva a quien sigue interesando. */
export function academySeasonStart(s: GameState): void {
  for (const k of Object.keys(s.flags)) if (k.startsWith('people:tpcDays:')) unflag(s, k);
  for (const t of allTeams(s)) for (const id of [...t.academy]) {
    const d = s.drivers[id]; if (!d || d.series === 'RETIRED') { t.academy = t.academy.filter(x => x !== id); continue; } if (hasSeat(s, id)) { t.academy = t.academy.filter(x => x !== id); continue; }
    if (d.contract && d.contract.team !== t.id) { t.academy = t.academy.filter(x => x !== id); if (d.contract.role !== 'loan') delete d.academy; continue; } if (d.contract && d.contract.until >= s.year) continue;
    if (t.isPlayer ? ageOf(s, d) < 24 : ageOf(s, d) < 23 && guess(s, t, d) > 73) d.contract = { team: t.id, from: s.year, until: s.year + rndInt(s, 0, 1), salaryM: Math.max(0.05, d.contract?.salaryM ?? 0.08), role: 'academy', signedOn: s.date }; else leaveAcademy(s, t, d);
  }
}
export function academyInit(s: GameState): void {
  for (const t of allTeams(s)) for (const id of [...t.academy]) {
    const d = s.drivers[id]; if (!d || hasSeat(s, id)) { t.academy = t.academy.filter(x => x !== id); continue; } d.academy = t.id; d.relTeam = Math.max(d.relTeam, 25); if (t.isPlayer) d.scouted = Math.max(d.scouted, 0.75);
    if (!d.contract) d.contract = { team: t.id, from: s.year, until: s.year + rndInt(s, 1, 2), salaryM: 0.08, role: 'academy', signedOn: s.date };
  }
  for (const t of allTeams(s)) if (!t.isPlayer) for (let n = t.academy.length, target = Math.round(academySlots(t) * 0.4); n < target; n++) { const c = pick(s, prospects(s).map(d => ({ d, v: guess(s, t, d) })).sort((a, b) => b.v - a.v).slice(0, 3)); if (!c) break; if (!c.d.fictional) continue; joinAcademy(s, t, c.d, 0); }
}
/** ¿Se le prometió la butaca a un juvenil que ya está listo? Lo recuerda una vez por año el director de la academia. */
export function readyMail(s: GameState): void {
  if (monthOf(s.date) !== 7 || s.manager.unemployed) return; const t = player(s), d = t.academy.map(x => s.drivers[x]).filter((x): x is Driver => !!x && !x.nextContract && superLicenceOk(x, s.year + 1).ok && !hasSeat(s, x.id)).sort((a, b) => seenOverall(s, b) - seenOverall(s, a))[0]; if (!d || numFlag(s, `people:ready:${d.id}`) === s.year) return;
  flag(s, `people:ready:${d.id}`, s.year); const v = visibleAttrs(s, d.id), word = openFor(s, d.id).some(c => c.metric === 'people:seat'), low = Math.min(...t.drivers.filter((x): x is string => !!x).map(x => overall(s.drivers[x]!)));
  addInbox(s, { kind: 'academy', from: 'Dirección de la academia', fromRole: 'Academia', subject: `${d.last} ya puede correr en F1`, link: { screen: 'academy', id: d.id }, body: `${fullName(d)} tiene superlicencia para ${s.year + 1}. Hoy lo vemos entre ${v.overall[0]} y ${v.overall[1]}, con un techo de ${v.potential[0]} a ${v.potential[1]}. ${v.overall[1] >= low - 1 ? 'Por nivel, está cerca de tus titulares.' : 'Le falta rodaje: un año de reserva o a préstamo en otro equipo le vendría bien.'}${word ? '\n\nOjo: le prometiste una butaca.' : ''}\n\nSi no le damos un lugar, otro equipo va a preguntar.` });
}
export { has, knowledgeOf, setSeat };
