/** Fin de semana de Gran Premio: etapas, armado de sesiones, neumáticos, parque cerrado, grilla y aplicación de resultados. */
import type {
  ActionResult, CarSetup, CarSlot, DriverId, GameState, PuElementState, RoundState, SessionConfig, SessionEntry, SessionKey, SessionResult, StrategyPlan, Team, TeamId, TrackGeom,
  TyreSetState, WeekendState,
} from '../types';
import { CIRCUIT_BY_ID, SESSION_TIMES, type SessionSlot } from '../data';
import { addDays, diffDays, monthOf } from '../util/dates';
import { clamp, clamp01 } from '../util/math';
import { hashSeed, Rng } from '../util/rng';
import { addInbox, addMoment, aiQuality, allTeams, delegated, driverName, explain, fail, flag, log, numFlag, ok, player, reportDelegated, requestStop, unflag, upcomingRound } from './common';
import { carRatings, climateMods, crewFor, engineerRating, frontWingSpares, puRatings, raceBoosts, rookieEligible, sessionDriver, lendCar, staffEffect, substituteFor } from './bridge';
import { PU_TYPES, SETUP_KEYS } from './defaults';
import { initialKnowledge, suggestSetup } from '../engine/setup';
import { debriefRound, expectedOrder } from './debrief';
import { applyBans, applyPuWear, applyStewards, buildGrid, gridDropOf, managePu, mountElement, PU_NAMES } from './penalties';
import { afterFlag, finalizeResult, nightWork } from './stewards';
import { quickSession } from './quickResult';
import { applyRecords } from './records';
import { archiveSeason } from './season';
import { raceLaps, rookiePerCar, sessionRules, sprintLaps } from './regs';
import { awardPoints, clinched, isClassified, recomputeStandings } from './standings';
import { runHook, subsystems } from './subsystems';

export const NORMAL: SessionKey[] = ['FP1', 'FP2', 'FP3', 'Q', 'RACE'];
export const SPRINT: SessionKey[] = ['FP1', 'SQ', 'SPRINT', 'Q', 'RACE'];
export const sessionsOf = (r: { sprint: boolean }): SessionKey[] => (r.sprint ? SPRINT : NORMAL);
export const roundRef = (s: GameState, round: number): string => `r${s.season.year}-${round}`;

/** Horario real de una sesión: día desde el viernes y minuto local. */
export function slotOf(s: GameState, r: RoundState, k: SessionKey): SessionSlot {
  const by = SESSION_TIMES.byCircuit, own = [by[String(s.year)], by['2027'], by['2026']].map(x => x?.[r.circuit]).find(l => l?.some(x => x.session === k));
  const l = own ?? (r.sprint ? SESSION_TIMES.sprint : SESSION_TIMES.normal), f = l.find(x => x.session === k);
  return f ?? { session: k, day: k === 'RACE' ? 2 : k === 'Q' || k === 'FP3' || k === 'SPRINT' ? 1 : 0, start: r.raceStartLocal, minutes: 60 };
}
export const sessionDate = (s: GameState, r: RoundState, k: SessionKey): string => { const d = k === 'RACE' ? r.dates[1] : addDays(r.dates[0], slotOf(s, r, k).day); return d > r.dates[1] ? r.dates[1] : d; };
const minutes = (h: string): number => { const [a = 15, b = 0] = h.split(':').map(Number); return a * 60 + b; };

// ───────────── Neumáticos ─────────────
/** Asignación por piloto (B6.2.4): 2-3-8 en formato normal, 2-4-6 con sprint; 5 intermedios (6) y 2 de lluvia (3 en Mónaco). */
export function allocateTyres(r: RoundState, extraSets = 0): TyreSetState[] {
  const [h, m, sft] = r.compounds, n = r.sprint ? { H: 2, M: 4, S: 6, I: 6 } : { H: 2, M: 3, S: 8, I: 5 }, out: TyreSetState[] = []; n.S = Math.max(4, n.S + extraSets);
  const add = (kind: TyreSetState['kind'], k: number, compound?: TyreSetState['compound']): void => { for (let i = 1; i <= k; i++) out.push({ id: `${kind}${i}`, kind, ...(compound ? { compound } : {}), ageLaps: 0, wear: 0, used: false }); };
  add('H', n.H, h); add('M', n.M, m); add('S', n.S, sft); add('I', n.I); add('W', r.circuit === 'monaco' ? 3 : 2);
  // obligatorios: un duro y un medio guardados para la carrera, un blando nuevo para la Q3 (formato normal)
  out.find(t => t.kind === 'H')!.reservedFor = 'RACE'; out.find(t => t.kind === 'M')!.reservedFor = 'RACE'; if (!r.sprint) out.find(t => t.kind === 'S')!.reservedFor = 'Q';
  return out;
}
/** Devoluciones entre sesiones: normal 2-2-2; sprint 1 tras FP1, 1 tras el sprint y 3 tras la clasificación (B6.3.8 y B6.3.9). */
export function returnTyres(sets: TyreSetState[], k: SessionKey, sprint: boolean, inQ3: boolean): void {
  const plan: Partial<Record<SessionKey, number>> = sprint ? { FP1: 1, SPRINT: 1, Q: 3 } : { FP1: 2, FP2: 2, FP3: 2 }, n = plan[k] ?? 0;
  const slick = (t: TyreSetState): boolean => t.kind !== 'I' && t.kind !== 'W' && !t.returned && !t.reservedFor;
  const worst = sets.filter(slick).sort((a, b) => b.wear - a.wear || b.ageLaps - a.ageLaps || (a.kind === 'S' ? -1 : 1)); for (const t of worst.slice(0, n)) t.returned = true;
  if (k === 'Q') { const q = sets.find(t => t.reservedFor === 'Q'); if (q) { if (inQ3) q.returned = true; delete q.reservedFor; } }
}

// ───────────── Etapas ─────────────
export function nextRound(s: GameState): RoundState | null { return upcomingRound(s); }

/** Arranca el fin de semana: neumáticos, motores, sustitutos, avisos de calor y lluvia, objetivos. */
export function startWeekend(s: GameState): ActionResult {
  if (s.weekend) return ok(); const r = upcomingRound(s); if (!r) return fail('No quedan fechas esta temporada.');
  if (s.date < addDays(r.dates[0], -1)) return fail(`Todavía faltan ${diffDays(s.date, r.dates[0])} días para el ${r.gpName}.`);
  r.status = 'live'; s.season.phase = 'season';
  for (const t of allTeams(s)) for (const c of [0, 1] as const) {
    ensureDriver(s, t, c); const slot = t.cars[c];
    slot.tyreSets = allocateTyres(r, Number(s.regs.extra.tyreSets ?? 13) - 13); slot.setupKnowledge = baseline(s, t, c, r); slot.setup = suggestSetup(slot.setupKnowledge);
    if (slot.gearboxWear > 0.82) slot.gearboxWear = 0;
    if (!t.isPlayer || delegated(s, 'pu')) reportPu(s, t, c, managePu(s, t, c));
  }
  const ses = sessionsOf(r), c = circuitNow(s, r.circuit), order = expectedOrder(s, r.circuit), mine = order.filter(x => x.team === s.playerTeam).map(x => x.pos), clim = c.climate.find(x => x.month === monthOf(r.dates[1])) ?? c.climate[0], g = new Rng(hashSeed(r.weatherSeed, 'haz'));
  // índice de calor previsto por encima de 31 °C (B1.5.10) y más de 40 % de lluvia (B1.5.11)
  const heat = clim ? clim.airMax + (clim.humidity - 50) * 0.09 + g.normal(0, 1.5) : 25, rainP = clim ? clamp01(clim.rainProb + g.normal(0, 0.1)) : 0;
  const w: WeekendState = {
    round: r.round, stage: 'briefing', nextSession: ses[0]!, sessions: ses, done: [], rubber: c.street ? 0.02 : 0.1, objective: objectiveFor(s, Math.min(...mine, s.teamOrder.length * 2)), parcFerme: false, scrutineering: [],
    strategies: [null, null], chosen: [null, null], practiceGain: { setup: [0, 0], tyres: [0, 0], aero: 0 }, paddockEvents: [], slots: [], heatHazard: heat > 31, rainHazard: rainP > 0.4,
  };
  s.weekend = w; planRookies(s, r); return ok();
}
/** Base con la que llega el auto: simulador, ingeniero, memoria del piloto en la pista y kilómetros de pretemporada (pesan en las primeras fechas). */
function baseline(s: GameState, t: Team, c: 0 | 1, r: RoundState): CarSlot['setupKnowledge'] {
  const slot = t.cars[c], d = slot.driverId ? s.drivers[slot.driverId] : undefined, laps = numFlag(s, `core:testLaps:${t.id}`), early = Math.max(0, 1 - (r.round - 1) / 7);
  const prep = clamp01(t.facilities.simulator.level * 0.045 + engineerRating(s, t.id, c) * 0.0028 + (d?.trackKnowledge[r.circuit] ?? 0) * 0.15 + (Math.min(1, laps / 420) - 0.6) * 0.3 * early);
  const e = { driverId: d?.id ?? '', teamId: t.id, car: carRatings(s, t.id, c), traits: d?.traits ?? [], aggression: d?.aggression ?? 50 }, mem = slot.setupMemory[r.circuit];
  return initialKnowledge(CIRCUIT_BY_ID[r.circuit]!, s.year, e, prep, hashSeed(s.seed, s.year, r.round, t.id, c), 23, mem);
}
function objectiveFor(s: GameState, exp: number): WeekendState['objective'] {
  const t = player(s), hard = s.settings.difficulty === 'exigente' || s.settings.difficulty === 'leyenda' ? 1 : 0;
  if (exp <= 2 && t.board.targetPos <= 3) return { key: 'win', target: 1 }; if (exp <= 5) return { key: 'podium', target: 3 };
  const p = clamp(exp - hard, 1, 22); return p <= 10 ? { key: 'points', target: p } : { key: 'finishTop', target: p };
}
/** Antes de cada sesión: si el que figura no puede correr, el sustituto usa el auto. La butaca sigue siendo del titular, que vuelve cuando se cura. */
function ensureDriver(s: GameState, t: Team, c: 0 | 1): void {
  const id = t.cars[c].driverId ?? t.drivers[c], d = id ? s.drivers[id] : undefined;
  if (d && !d.injury && !d.banned) { if (!t.cars[c].driverId) t.cars[c].driverId = d.id; return; }
  const sub = substituteFor(s, t.id, c); if (!sub) { if (d) t.cars[c].driverId = d.id; return; }
  lendCar(s, t.id, c, sub); if (t.cars[c].driverId !== sub) t.cars[c].driverId = sub; log(s, 'asientos', `${sub} reemplaza a ${id ?? 'nadie'} en ${t.id}`);
}
function reportPu(s: GameState, t: Team, c: 0 | 1, ch: ReturnType<typeof managePu>): void {
  if (!t.isPlayer) return; const pen = ch.reduce((a, x) => a + x.penalty, 0), l = ch.filter(x => x.fresh).map(x => PU_NAMES[x.type]); if (!l.length) return; const who = driverName(s, t.cars[c].driverId);
  if (!pen) { reportDelegated(s, 'pu', `Montamos ${l.join(', ')} en el auto de ${who}, dentro del cupo.`); return; }
  addInbox(s, { kind: 'report', from: 'Jefe de motores', fromRole: 'Unidad de potencia', urgent: true, subject: `Sanción para ${who}: ${pen > 15 ? 'larga desde el fondo' : `${pen} puestos`}`, body: `Montamos ${l.join(', ')} en el auto de ${who}. Pasamos el cupo anual: ${pen > 15 ? 'suma más de 15 puestos y larga detrás de todos los clasificados.' : `son ${pen} puestos en la grilla del domingo.`} Preferimos pagarla acá antes que romper en una pista donde no se pasa.`, link: { screen: 'motor' } });
}

// ───────────── Novatos en la primera práctica ─────────────
const rookieKey = (t: TeamId, c: 0 | 1): string => `core:rk:${t}:${c}`, SOLD = (t: TeamId): string => `biz.fp1Sold.${t}`;
/** Primeras prácticas con novato que le faltan a cada auto en el año. */
export const rookiePending = (s: GameState, t: TeamId, c: 0 | 1): number => Math.max(0, rookiePerCar(s.regs) - numFlag(s, rookieKey(t, c)));
function rookieFor(s: GameState, t: Team): DriverId | null {
  const cand = [t.reserve, ...t.academy, ...['F2', 'FREE'].flatMap(k => Object.values(s.drivers).filter(d => d.series === k).sort((a, b) => b.superLicence.reduce((n, x) => n + x.points, 0) - a.superLicence.reduce((n, x) => n + x.points, 0)).map(d => d.id))].filter((x): x is DriverId => !!x);
  // ni los que corren, ni los que ya eligió otro equipo esta fecha, ni los juveniles de otra academia
  const busy = new Set<unknown>([...s.teamOrder.flatMap(x => s.teams[x]!.cars.map(c => c.driverId)), ...Object.keys(s.flags).filter(k => k.startsWith('core:fp1:')).map(k => s.flags[k])]);
  return cand.find(x => { const d = s.drivers[x]; return !!d && !busy.has(x) && !d.injury && (!d.academy || d.academy === t.id || !s.teams[d.academy]) && (!d.contract || d.contract.team === t.id || !s.teams[d.contract.team]) && rookieEligible(s, x).ok; }) ?? null;
}
/** Chance de que un equipo use esta fecha: ninguna en las dos primeras ni en pistas urbanas, casi todos en México y en la última (2025 y 2026, The Race y RacingNews365). */
const rookieRound = (s: GameState, r: RoundState): boolean => !r.sprint && !CIRCUIT_BY_ID[r.circuit]?.street && s.season.rounds.indexOf(r) > 1;
const rookieChance = (s: GameState, r: RoundState): number => (!rookieRound(s, r) ? 0 : r.circuit === 'mexico' || r === s.season.rounds[s.season.rounds.length - 1] ? 85 : 24);
function planRookies(s: GameState, r: RoundState): void {
  for (const k of Object.keys(s.flags)) if (k.startsWith('core:fp1:')) delete s.flags[k];
  const left = s.season.rounds.length - s.season.current, mine = player(s), need = [rookiePending(s, mine.id, 0), rookiePending(s, mine.id, 1)] as const, tot = need[0] + need[1];
  // un aviso cuando empieza a apretar y otro cuando ya no hay margen
  const step = !tot ? 0 : left <= tot ? 2 : left <= tot + 3 ? 1 : 0;
  if (step && !s.manager.unemployed && numFlag(s, `core:rkMail:${s.year}`) < step) {
    flag(s, `core:rkMail:${s.year}`, step); const where = need.map((n, i) => (n ? `${n} en el auto ${i + 1}` : '')).filter(Boolean).join(' y ');
    addInbox(s, { kind: 'fia', from: 'Director deportivo', fromRole: 'Equipo', urgent: step === 2, subject: tot === 1 ? 'Falta una práctica de novato' : `Faltan ${tot} prácticas de novato`, body: `El reglamento pide ${rookiePerCar(s.regs)} primeras prácticas con un novato en cada auto. Nos faltan ${where} y quedan ${left} fechas. Elegí quién sube desde la pantalla del fin de semana.${step === 2 ? ' Si no elegís, pongo yo a uno para que no nos multen.' : ''}`, link: { screen: 'finde' } });
  }
  // prácticas vendidas (salida de crisis de negocio): el que pagó corre, un auto por fecha y alternando; con sprint sólo si no queda otra
  for (const t of allTeams(s)) { const due = numFlag(s, SOLD(t.id)), d = due > 0 && !(r.sprint && left > due) ? rookieFor(s, t) : null; if (d) flag(s, `core:fp1:${t.id}:${rookiePending(s, t.id, 0) !== rookiePending(s, t.id, 1) ? (rookiePending(s, t.id, 0) > rookiePending(s, t.id, 1) ? 0 : 1) : due % 2}`, d); }
  const ahead = s.season.rounds.filter(x => x.status !== 'done' && x.status !== 'cancelled'), good = ahead.filter(x => rookieRound(s, x)).length, odds = rookieChance(s, r);
  for (const t of allTeams(s)) {
    if ([0, 1].some(o => s.flags[`core:fp1:${t.id}:${o}`] !== undefined)) continue; const p = [rookiePending(s, t.id, 0), rookiePending(s, t.id, 1)] as const, owed = p[0] + p[1]; if (!owed) continue;
    // la IA las reparte en pistas permanentes sin sprint y no se queda corta; al jugador se le elige sólo cuando ya no hay margen
    const want = t.isPlayer && !s.manager.unemployed ? left <= owed : odds ? good <= owed || (hashSeed(s.seed, s.year, t.id, r.round) >>> 0) % 100 < odds : ahead.length <= owed || good === 0;
    const d = want ? rookieFor(s, t) : null; if (d) flag(s, `core:fp1:${t.id}:${p[0] >= p[1] ? 0 : 1}`, d);
  }
}
export function setRookieFP1(s: GameState, id: DriverId | null, car: 0 | 1): ActionResult {
  const w = s.weekend, t = player(s); if (!w) return fail('Elegí al novato cuando empiece el fin de semana.'); if (w.done.includes('FP1')) return fail('La primera práctica ya se corrió.');
  const sold = numFlag(s, SOLD(t.id)) > 0 ? [0, 1].map(k => s.flags[`core:fp1:${t.id}:${k}`]).find(x => typeof x === 'string') : undefined; if (sold && sold !== id) return fail(`Esta práctica está vendida: corre ${driverName(s, String(sold))}. Te quedan ${numFlag(s, SOLD(t.id))} por cumplir.`);
  if (!id) { delete w.rookieFP1; unflag(s, `core:fp1:${t.id}:0`); unflag(s, `core:fp1:${t.id}:1`); return ok(); }
  const e = rookieEligible(s, id); if (!e.ok) return fail(e.reason ?? 'Ese piloto no puede correr como novato.');
  if (s.teamOrder.some(x => s.teams[x]!.cars.some(c => c.driverId === id))) return fail('Ese piloto ya tiene un auto.');
  unflag(s, `core:fp1:${t.id}:${car === 0 ? 1 : 0}`); flag(s, `core:fp1:${t.id}:${car}`, id); w.rookieFP1 = id; return ok();
}

// ───────────── Armado de la sesión ─────────────
/** Datos del circuito para esta partida. El desafío del diluvio sube la probabilidad de lluvia de todas las fechas. */
export function circuitNow(s: GameState, id: string): (typeof CIRCUIT_BY_ID)[string] & object {
  const c = CIRCUIT_BY_ID[id]!; return s.flags['core:rainSeason'] ? { ...c, climate: c.climate.map(m => ({ ...m, rainProb: Math.max(m.rainProb, 0.92) })) } : c;
}
/** `round`: para rehacer una fecha ya corrida (autopsia). */
export function buildSession(s: GameState, kind: SessionKey, geom: TrackGeom, round?: number): SessionConfig {
  const w = round === undefined || s.weekend?.round === round ? s.weekend : null, r = s.season.rounds.find(x => x.round === (round ?? w?.round)) ?? upcomingRound(s); if (!r) throw new Error('No hay fecha en curso');
  const c = circuitNow(s, r.circuit), isRace = kind === 'RACE' || kind === 'SPRINT', boosts = raceBoosts(s), entries: SessionEntry[] = [];
  const mk = w ? makeGrid : gridFor, grid = kind === 'RACE' ? r.grid ?? mk(s, r, 'RACE') : kind === 'SPRINT' ? r.sprintGrid ?? mk(s, r, 'SPRINT') : [];
  s.teamOrder.forEach((id, ti) => {
    const t = s.teams[id]!, mods = climateMods(s, id), strat = staffEffect(s, id, 'headStrategy'), crew = crewFor(s, id), mine = t.isPlayer;
    for (const car of [0, 1] as const) {
      const slot = t.cars[car], rk = kind === 'FP1' ? s.flags[`core:fp1:${id}:${car}`] : undefined, drv = typeof rk === 'string' && s.drivers[rk] ? rk : slot.driverId; if (!drv) continue;
      const d = s.drivers[drv]!, sd = sessionDriver(s, drv, kind), cr = carRatings(s, id, car), plan = kind === 'RACE' ? w?.chosen[car] ?? undefined : undefined, gp = grid.indexOf(drv) + 1, pit = !!slot.pitLaneStart && kind === 'RACE';
      entries.push({
        idx: ti * 2 + car, driverId: drv, teamId: id, number: d.number ?? slot.number, code: d.code, name: `${d.first} ${d.last}`, isPlayer: mine,
        attrs: sd.attrs, aggression: sd.aggression, morale: sd.morale, confidence: sd.confidence, traits: [...d.traits], trackKnowledge: clamp01(d.trackKnowledge[r.circuit] ?? 0),
        penaltyPoints: d.penaltyPoints.reduce((a, p) => a + p.points, 0), car: { ...cr, reliability: clamp(cr.reliability * mods.reliability, 5, 99) },
        pu: { ...puRatings(s, id, car), id: t.pu.pu, elements: PU_TYPES.map(x => slot.puPool[slot.puActive[x] ?? -1]).filter((e): e is PuElementState => !!e).map(e => ({ ...e })), mode: isRace ? 3 : kind === 'Q' || kind === 'SQ' ? 4 : 2 },
        gearboxWear: slot.gearboxWear, setup: { ...slot.setup }, setupKnowledge: structuredClone(slot.setupKnowledge), tyreSets: slot.tyreSets.filter(x => !x.returned).map(x => ({ ...x })),
        crew: { stopMean: crew.stopMean / clamp(mods.pit, 0.9, 1.1), stopSigma: crew.stopSigma, errorProb: crew.errorProb },
        engineer: clamp(engineerRating(s, id, car) + (mine ? boosts.setup * 0.8 : 0), 1, 99), strategist: clamp(strat + (mine ? boosts.strategy * 0.8 : 0), 1, 99),
        ...(plan ? { plan, startSet: plan.stints[0]!.set } : {}), ...(isRace && gp > 0 && !pit ? { gridPos: gp } : {}), ...(pit ? { pitLaneStart: true } : {}), frontWingSpares: frontWingSpares(s, id),
      });
    }
  });
  if (isRace) { // sin huecos por largadas desde boxes
    const on = entries.filter(e => e.gridPos).sort((a, b) => a.gridPos! - b.gridPos!); on.forEach((e, i) => { e.gridPos = i + 1; }); let k = on.length; for (const e of entries) if (!e.gridPos && !e.pitLaneStart) e.gridPos = ++k;
  }
  const trust = player(s).wall?.authority ?? 60;
  return {
    kind, year: s.year, round: r.round, circuit: c, geom, entries, seed: hashSeed(s.seed, s.year, r.round, kind), ...(kind === 'RACE' ? { laps: raceLaps(s.regs, c) } : kind === 'SPRINT' ? { laps: sprintLaps(c) } : {}),
    ...(kind.startsWith('FP') ? { durationS: 3600 } : {}), compounds: r.compounds, rubber: w?.rubber ?? 0.1, weatherSeed: r.weatherSeed, month: monthOf(r.dates[1]), startLocalMin: minutes(kind === 'RACE' ? r.raceStartLocal || slotOf(s, r, kind).start : slotOf(s, r, kind).start),
    rules: sessionRules(s, kind, c, entries.length), difficulty: aiQuality(s), playerTeamId: s.playerTeam, assistPlayer: delegated(s, 'strategy'), wallDistrust: clamp01((45 - trust) / 45), ...(w?.heatHazard ? { heatHazard: true } : {}),
    houseRules: Object.fromEntries(allTeams(s).filter(t => t.houseRules).map(t => [t.id, { pitPriority: t.houseRules!.pitPriority, swapBackAfterBadStop: t.houseRules!.swapBackAfterBadStop, racing: t.houseRules!.racing }])),
  };
}

/** Grilla de carrera (Q + sanciones) o de sprint (SQ). La guarda en la fecha. */
export function makeGrid(s: GameState, r: RoundState, kind: 'RACE' | 'SPRINT'): DriverId[] { const g = gridFor(s, r, kind); if (kind === 'SPRINT') r.sprintGrid = g; else r.grid = g; return g; }
/** Lo mismo sin guardar nada (simulacro, previsiones). */
export function gridFor(s: GameState, r: RoundState, kind: 'RACE' | 'SPRINT'): DriverId[] {
  const q = kind === 'RACE' ? r.results.Q : r.results.SQ, cur = allTeams(s).flatMap(t => t.cars.map(c => c.driverId)).filter((d): d is DriverId => !!d);
  // sin clasificación: orden del campeonato (B2.5.4a)
  const base = q ? q.classification.map(c => c.driverId) : s.season.drivers.map(d => d.id), order = [...base.filter(d => cur.includes(d)), ...cur.filter(d => !base.includes(d))];
  return kind === 'SPRINT' ? order : buildGrid(order, d => gridDropOf(s, d));
}

// ───────────── Aplicación de resultados ─────────────
export function applySession(s: GameState, r: SessionResult): void {
  const w = s.weekend, rd = s.season.rounds.find(x => x.round === r.round); if (!w || !rd || r.round !== w.round) throw new Error('El resultado no corresponde al fin de semana en curso');
  if (w.done.includes(r.kind)) return; const c = CIRCUIT_BY_ID[rd.circuit]!;
  passTo(s, sessionDate(s, rd, r.kind)); w.stage = 'live';
  awardPoints(s, r, r.kind === 'RACE' ? raceLaps(s.regs, c) : r.kind === 'SPRINT' ? sprintLaps(c) : 0); rd.results[r.kind] = r;
  applyPuWear(s, r); applyCars(s, rd, r); applyCareer(s, rd, r); applyStewards(s, r); recomputeStandings(s); applyRecords(s, rd, r);
  w.done.push(r.kind); w.lastResult = r.kind; w.rubber = clamp01(Math.max(w.rubber, r.rubberEnd) - (r.weatherSummary.rainShare > 0.3 ? 0.25 : 0));
  const nx = w.sessions[w.sessions.indexOf(r.kind) + 1]; if (nx) w.nextSession = nx;
  // de un día para otro el viento y el polvo se llevan parte de la goma; el domingo la reponen las carreras de soporte
  if (nx && sessionDate(s, rd, nx) !== sessionDate(s, rd, r.kind)) w.rubber *= nx === 'RACE' ? 0.95 : 0.72;
  // parque cerrado: desde la clasificación hasta la carrera; con sprint, también entre SQ y sprint, y se abre en el medio
  w.parcFerme = r.kind === 'Q' || r.kind === 'SQ';
  nightWork(s, rd, r); if (r.kind === 'Q') makeGrid(s, rd, 'RACE'); if (r.kind === 'SQ') makeGrid(s, rd, 'SPRINT');
  if (r.kind === 'FP1') for (const t of allTeams(s)) if (numFlag(s, SOLD(t.id)) > 0 && [0, 1].some(k => s.flags[`core:fp1:${t.id}:${k}`] !== undefined)) { const n = numFlag(s, SOLD(t.id)) - 1; if (n) flag(s, SOLD(t.id), n); else unflag(s, SOLD(t.id)); }
  if (r.kind === 'FP1') for (const t of allTeams(s)) for (const k of [0, 1] as const) if (s.flags[`core:fp1:${t.id}:${k}`] !== undefined) { flag(s, rookieKey(t.id, k), numFlag(s, rookieKey(t.id, k)) + 1); unflag(s, `core:fp1:${t.id}:${k}`); }
    else { const d = s.drivers[t.cars[k].driverId ?? '']; if (d && d.career.starts <= 2) flag(s, rookieKey(t.id, k), numFlag(s, rookieKey(t.id, k)) + 1); } // un titular novato cumple con la regla
  if (r.kind === 'RACE') { explain(s, roundRef(s, rd.round), debriefRound(s, rd)); for (const k of [0, 1] as const) explain(s, `${roundRef(s, rd.round)}:${k}`, debriefRound(s, rd, k)); afterFlag(s, rd, r); }
  for (const [, x] of subsystems()) x.onSessionDone?.(s, r);
  w.stage = nx ? 'garage' : 'debrief';
}
/** Adelanta el calendario dentro del fin de semana corriendo los ganchos diarios. advance.ts lo reemplaza por el paso de día completo. */
let dayPasser: (s: GameState) => void = s => { s.date = addDays(s.date, 1); };
export const setDayPasser = (f: (s: GameState) => void): void => { dayPasser = f; };
function passTo(s: GameState, d: string): void { while (s.date < d) dayPasser(s); }

function applyCars(s: GameState, rd: RoundState, r: SessionResult): void {
  const w = s.weekend!, prac = r.kind.startsWith('FP');
  for (const c of r.classification) {
    const t = s.teams[c.teamId]; if (!t) continue; const car = (c.idx % 2) as 0 | 1, slot: CarSlot = t.cars[car];
    if (c.tyreSets?.length) { const by = new Map(c.tyreSets.map(x => [x.id, x])); slot.tyreSets = slot.tyreSets.map(x => { const n = by.get(x.id); return n ? { ...x, ageLaps: n.ageLaps, wear: clamp01(n.wear), used: x.used || n.used } : x; }); }
    returnTyres(slot.tyreSets, r.kind, rd.sprint, r.kind === 'Q' && c.pos <= 10);
    if (c.setupKnowledge && SETUP_KEYS.every(k => c.setupKnowledge[k] && Number.isFinite(c.setupKnowledge[k].lo) && Number.isFinite(c.setupKnowledge[k].hi))) slot.setupKnowledge = c.setupKnowledge;
    // la IA (y el jugador si lo delega) adopta lo aprendido mientras no haya parque cerrado
    if (prac && (!t.isPlayer || delegated(s, 'setup'))) slot.setup = suggestSetup(slot.setupKnowledge);
    if (prac && t.isPlayer && c.practice) { const p = w.practiceGain; p.setup[car] = clamp(p.setup[car] + c.practice.setup, 0, 100); p.tyres[car] = clamp(p.tyres[car] + c.practice.tyres, 0, 100); p.aero = clamp(p.aero + c.practice.aero / 2, 0, 100); }
    if (r.kind === 'RACE') slot.setupMemory[rd.circuit] = { ...slot.setup };
  }
}
const seriesCount = (r: SessionResult['kind']): number => (r === 'RACE' ? 0.22 : r === 'SPRINT' ? 0.1 : r.startsWith('FP') ? 0.12 : 0.06);
function applyCareer(s: GameState, rd: RoundState, r: SessionResult): void {
  for (const c of r.classification) {
    const d = s.drivers[c.driverId]; if (!d) continue; const k = d.trackKnowledge[rd.circuit] ?? 0; if (c.laps > 0) d.trackKnowledge[rd.circuit] = Math.round(clamp01(k + (1 - k) * seriesCount(r.kind) * Math.min(1, c.laps / 20 + 0.3)) * 1000) / 1000;
    if (r.kind === 'SPRINT') d.career.points += c.points;
    if (r.kind === 'Q' && c.pos === 1) d.career.poles++;
    if (r.kind !== 'RACE') continue;
    if (c.status !== 'dns') d.career.starts++; d.career.points += c.points; if (r.fastest?.driverId === d.id) d.career.fastestLaps++;
    if (isClassified(r, c)) { if (c.pos === 1) d.career.wins++; if (c.pos <= 3) d.career.podiums++; if (!d.career.bestFinish || c.pos < d.career.bestFinish) d.career.bestFinish = c.pos; }
  }
}
function checkTitles(s: GameState, rd: RoundState): void {
  for (const k of ['drivers', 'teams'] as const) {
    if (s.flags[`core:champ:${k}`] === s.year) continue; const id = clinched(s, k); if (!id) continue; flag(s, `core:champ:${k}`, s.year);
    const mine = !s.manager.unemployed && (k === 'teams' ? id === s.playerTeam : player(s).drivers.includes(id)), name = k === 'teams' ? s.teams[id]!.name : driverName(s, id);
    if (mine) { addInbox(s, { kind: 'result', from: 'Todo el equipo', fromRole: 'Fábrica', urgent: true, subject: k === 'teams' ? `¡Somos campeones del mundo de constructores ${s.year}!` : `¡${name} es campeón del mundo ${s.year}!`, body: `Se definió en el ${rd.gpName}. En la fábrica pararon todo para verlo. Esto es tuyo también.`, link: { screen: 'clasificacion' } }); addMoment(s, 10, k === 'teams' ? 'title.constructors' : 'title.drivers', { nombre: name, gp: rd.gpName, anio: s.year }, rd.round); }
    log(s, 'título', `${k}: ${name} en ${rd.gpName}`);
  }
}

/** Cierra la fecha: resultado definitivo, ganchos, suspensiones, paso a la siguiente y, si fue la última, archivo del año. */
export function finishWeekend(s: GameState): void {
  const w = s.weekend; if (!w) return; const rd = s.season.rounds.find(x => x.round === w.round)!;
  passTo(s, rd.dates[1]); finalizeResult(s); rd.status = 'done'; s.season.current = s.season.rounds.indexOf(rd) + 1; if (rd.results.RACE) checkTitles(s, rd);
  s.weekend = null;
  const race = rd.results.RACE;
  for (const t of allTeams(s)) for (const c of t.cars) {
    if (c.driverId) unflag(s, `core:gridDrop:${c.driverId}`); c.gridPenalty = 0; c.pitLaneStart = false; c.tyreSets = [];
    // sanción para la fecha siguiente: la que dictaron los comisarios o el castigo de tiempo que no pudo cumplir porque abandonó
    const x = race?.classification.find(y => y.driverId === c.driverId); if (!race || !x || !c.driverId) continue;
    const g = race.events.filter(e => e.type === 'penalty' && e.car === x.idx && e.data?.kind === 'grid').reduce((q, e) => q + Number(e.data?.places ?? 0), 0), drop = g || (x.status === 'dnf' && x.penaltyS > 0 ? (x.penaltyS >= 10 ? 5 : 3) : 0); if (drop) flag(s, `core:gridDrop:${c.driverId}`, drop);
  }
  runHook(s, 'onRoundDone'); applyBans(s); trimRound(rd);
  if (!upcomingRound(s)) { s.season.phase = 'postseason'; archiveSeason(s); flag(s, 'core:seasonEnd', addDays(s.date, 1)); requestStop(s, 'seasonEnd'); }
}
/** Deja de cada fecha lo que las pantallas muestran después y tira el resto. */
export function trimRound(rd: RoundState): void {
  for (const [k, r] of Object.entries(rd.results) as [SessionKey, SessionResult][]) {
    const race = k === 'RACE'; r.events = race ? r.events.filter(e => e.weight >= 4).slice(0, 80).map(e => { const x = { ...e }; delete x.decision; return x; }) : [];
    for (const c of r.classification) { c.tyreSets = []; c.setupKnowledge = {} as never; if (!race) { c.lapTimes = []; c.positions = []; } else c.lapTimes = c.lapTimes.map(x => Math.round(x * 1000) / 1000); }
  }
}

// ───────────── Acciones del jugador ─────────────
export function setSetup(s: GameState, car: 0 | 1, setup: Partial<CarSetup>): ActionResult {
  const slot = player(s).cars[car], w = s.weekend; if (w?.parcFerme && !slot.pitLaneStart) return fail('El auto está en parque cerrado. Si lo tocás, larga desde boxes.');
  for (const k of SETUP_KEYS) { const v = setup[k]; if (v !== undefined && Number.isFinite(v)) slot.setup[k] = Math.round(clamp(v, 0, 100) * 10) / 10; } return ok();
}
/** Rompe el parque cerrado: libera la puesta a punto a cambio de largar desde boxes. */
export function breakParcFerme(s: GameState, car: 0 | 1): ActionResult { if (!s.weekend?.parcFerme) return fail('El auto no está en parque cerrado.'); player(s).cars[car].pitLaneStart = true; return ok(); }
export function chooseStrategy(s: GameState, car: 0 | 1, plan: StrategyPlan): ActionResult {
  const w = s.weekend; if (!w) return fail('No hay una carrera en curso.'); if (w.done.includes('RACE')) return fail('La carrera ya se corrió.');
  const sets = player(s).cars[car].tyreSets; if (!plan.stints.length) return fail('El plan no tiene tandas.');
  for (const st of plan.stints) { const t = sets.find(x => x.id === st.set); if (!t || t.returned) return fail('Ese juego de neumáticos ya no está disponible.'); }
  w.chosen[car] = plan; return ok();
}
export function changePuElement(s: GameState, car: 0 | 1, element: string, pool: number | 'new'): ActionResult {
  const type = PU_TYPES.find(x => x === element); if (!type) return fail('Elemento desconocido.'); const w = s.weekend, slot = player(s).cars[car]; if (w?.done.includes('RACE')) return fail('La carrera ya terminó.');
  const r = mountElement(s, s.playerTeam, car, type, pool); if (!r.ok) return r;
  const rd = w && s.season.rounds.find(x => x.round === w.round); if (rd?.grid) makeGrid(s, rd, 'RACE');
  return { ok: true, value: undefined, messageKey: r.value.penalty ? `Montado. ${slot.gridPenalty > 15 ? 'Larga detrás de todos.' : `Suma ${slot.gridPenalty} puestos de sanción.`}` : 'Montado sin sanción.' };
}

// ───────────── Simulación ─────────────
export type SessionRunner = (cfg: SessionConfig) => SessionResult;
/** Corre lo que falta del fin de semana sin interfaz. Por defecto con el modelo rápido; se le puede pasar el motor real. */
export function simulateWeekend(s: GameState, run: SessionRunner = quickSession, geom: TrackGeom = null as unknown as TrackGeom): void {
  if (!s.weekend) { const r = startWeekend(s); if (!r.ok) return; }
  for (const k of [...s.weekend!.sessions]) if (!s.weekend!.done.includes(k)) applySession(s, run(buildSession(s, k, geom)));
  finishWeekend(s);
}
