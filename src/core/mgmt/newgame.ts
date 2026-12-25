/** Partida nueva al 5 de enero de 2026: carrera con equipo real, equipo propio como 12.º o desafío. */
import type {
  CarRatings, DriverId, FacilityKey, GameState, Manager, NewGameOptions, PuMaker, RawTeam, Staff, StaffAttrs, StaffRole, Team, TeamId,
} from '../types';
import { SAVE_VERSION } from '../types';
import { CALENDARS, CIRCUIT_BY_ID, DRIVERS, JUNIORS, NAMES, PUS, STAFF, TEAMS } from '../data';
import { hashSeed, Rng } from '../util/rng';
import { ageAt } from '../util/dates';
import { clamp, round } from '../util/math';
import { addInbox, addNews, allTeams, fail, ok } from './common';
import { setRawCar } from './bridge';
import { defaultDelegation, driverFromRaw, emptyFinance, emptySlot, staffFromRaw } from './defaults';
import type { InitContext } from './hooks';
import { buildRegs } from './regs';
import { applyScenario, scenarioById } from './scenarios';
import { createSeason, fillSeats, scheduleSeason } from './season';
import { recomputeStandings } from './standings';
import { subsystems } from './subsystems';

export const START_DATE = '2026-01-05';
/** Grandes premios de 2025 (sin sprints): 24 triunfos, 24 poles y 72 podios. Fuentes: tabla de resultados de la temporada (Wikipedia) y resúmenes de Mercedes y F1Technical. */
const TALLY_2025: Record<string, { wins: number; podiums: number; poles: number }> = {
  mclaren: { wins: 14, podiums: 34, poles: 13 }, redbull: { wins: 8, podiums: 15, poles: 8 }, mercedes: { wins: 2, podiums: 12, poles: 2 }, ferrari: { wins: 0, podiums: 7, poles: 1 },
  williams: { wins: 0, podiums: 2, poles: 0 }, racingbulls: { wins: 0, podiums: 1, poles: 0 }, audi: { wins: 0, podiums: 1, poles: 0 },
};
const FACILITIES: FacilityKey[] = ['windTunnel', 'cfd', 'simulator', 'factory', 'designOffice', 'pitTraining', 'academy', 'hq'];

const SKILLS: Record<Manager['background'], Manager['skills']> = {
  engineer: { technical: 72, negotiation: 42, media: 38, politics: 40, motivation: 48, strategy: 56 },
  exDriver: { technical: 50, negotiation: 48, media: 62, politics: 42, motivation: 68, strategy: 58 },
  business: { technical: 32, negotiation: 72, media: 54, politics: 60, motivation: 50, strategy: 38 },
  strategist: { technical: 56, negotiation: 42, media: 40, politics: 46, motivation: 48, strategy: 74 },
  journalist: { technical: 38, negotiation: 52, media: 74, politics: 62, motivation: 52, strategy: 44 },
};
const manager = (o: NewGameOptions, raw: RawTeam): Manager => ({
  ...o.manager, reputation: round(clamp(24 + raw.reputation * 0.32, 20, 58)), salaryM: round(0.8 + (raw.reputation / 100) ** 2 * 6, 1), contractUntil: raw.reputation > 80 ? 2027 : 2028,
  skills: { ...SKILLS[o.manager.background] }, xp: 0, perks: [], career: [], jobOffers: [],
});

/** Contratos de motor conocidos al empezar 2026. */
const PU_UNTIL: Record<TeamId, number> = { mclaren: 2030, williams: 2030, alpine: 2028, haas: 2028, cadillac: 2028, racingbulls: 2030 };

export function makeTeam(raw: RawTeam, isPlayer: boolean, capM: number, custom = false): Team {
  const pu = PUS.find(p => p.id === raw.pu) ?? PUS[0]!, works = pu.worksTeam === raw.id, cap = 100;
  return {
    id: raw.id, name: raw.name, fullName: raw.fullName, shortCode: raw.shortCode, nat: raw.nat, base: { ...raw.base }, colors: { ...raw.colors }, livery: 'real', ...(custom ? { custom: true } : {}),
    isPlayer, chassis: raw.chassis, reputation: raw.reputation, fanbase: raw.fanbase, prestige: round(clamp(raw.reputation * 0.6 + Math.sqrt(raw.titles.constructors + raw.titles.drivers) * 9, 5, cap)),
    pu: { pu: pu.id, until: works ? 2030 : PU_UNTIL[raw.id] ?? 2028, costM: works ? 0 : pu.costM, works },
    drivers: [null, null], reserve: null, academy: [], staff: [], engineers: 0,
    facilities: Object.fromEntries(FACILITIES.map(k => [k, { level: raw.facilities[k], condition: 100 }])) as Team['facilities'],
    cars: [emptySlot(null, 0), emptySlot(null, 0)], designs: [], units: [], projects: [], nextCar: { focusPct: 15, knowledge: {} }, atr: { pct: 100, runsLeft: 0, cfdLeft: 0, periodEnds: '2026-03-01' },
    finance: emptyFinance(raw.cashM, capM), pit: { skill: clamp((3.5 - raw.pitStopAvg) * 90 + 30, 25, 95), consistency: 60, fatigue: 0, training: 'consistency', best: round(raw.pitStopAvg - 0.6, 2), history: [] },
    relFIA: 0, relTeams: {}, politicalCapital: round(raw.reputation / 4), board: { confidence: 60, targetPos: raw.boardExpectation, targetKey: 'constructorsPos', longTerm: [], history: [] },
    history: [{ year: 2025, pos: raw.results2025.position, points: raw.results2025.points, ...TALLY_2025[raw.id] ?? { wins: 0, podiums: 0, poles: 0 }, drivers: [] }], titles: { ...raw.titles },
    aiProfile: { risk: 0.5, spend: 0.5, patience: 0.5, devFocusNext: 0.3, youth: 0.5 }, teamOrders: 'situational', bankruptRisk: 0, wall: { authority: 60, overrides: [] }, curfew: { used: 0, allowed: 4 },
  };
}

// ───────────── Equipo propio ─────────────
type Budget = NonNullable<NewGameOptions['newTeam']>['budget'];
/** Aporte de los dueños, pago antidilución (450 M a repartir entre los once) e infraestructura con la que arranca. */
export const NEW_TEAM: Record<Budget, { fundM: number; budgetM: number; cashM: number; fac: number; car: number; board: number; rep: number }> = {
  shoestring: { fundM: 620, budgetM: 225, cashM: 38, fac: 3, car: 47, board: 12, rep: 22 }, solid: { fundM: 850, budgetM: 300, cashM: 90, fac: 5, car: 51, board: 11, rep: 30 }, billionaire: { fundM: 1500, budgetM: 420, cashM: 260, fac: 7, car: 54, board: 9, rep: 38 },
};
export const ANTI_DILUTION_M = 450;
export function customRaw(n: NonNullable<NewGameOptions['newTeam']>, seed: number): RawTeam {
  const b = NEW_TEAM[n.budget], g = new Rng(hashSeed(seed, 'nt')), a = (bonus = 0): number => round(clamp(b.car + bonus + g.normal(0, 1.8), 40, 64)), aero = n.specialty === 'aero' ? 5 : 0, mech = n.specialty === 'mechanical' ? 6 : 0, f = (up: boolean): number => clamp(b.fac + (up ? 2 : 0), 1, 10);
  const car: CarRatings = { aeroLow: a(aero), aeroMid: a(aero), aeroHigh: a(aero), dragEff: a(4), mech: a(mech), brakes: a(mech), tyreDeg: a(mech / 2), tyreWarm: a(), cooling: a(), following: a(aero / 2), reliability: a(n.specialty === 'operations' ? 8 : 3), weightOver: n.budget === 'billionaire' ? 9 : n.budget === 'solid' ? 13 : 18 };
  const id = uniqueId(n.name);
  return {
    id, name: n.name, fullName: n.fullName, shortCode: n.shortCode.toUpperCase().slice(0, 3), nat: n.nat, base: n.base, chassis: `${n.shortCode.toUpperCase().slice(0, 3)}-01`, pu: n.pu, colors: n.colors, principal: '', owner: '', founded: 2026,
    pace2026: { startGapPct: 0, endGapPct: 0, notes: '' }, car, reputation: b.rep, budgetM: b.budgetM, cashM: b.cashM, boardExpectation: b.board,
    facilities: { windTunnel: f(n.specialty === 'aero'), cfd: f(n.specialty === 'aero'), simulator: f(n.specialty === 'youth'), factory: f(n.specialty === 'mechanical'), designOffice: f(n.specialty === 'mechanical'), pitTraining: f(n.specialty === 'operations'), academy: f(n.specialty === 'youth'), hq: b.fac },
    pitStopAvg: n.specialty === 'operations' ? 2.95 : 3.3, results2025: { position: 12, points: 0 }, results2026: { position: 12, points: 0 }, titles: { constructors: 0, drivers: 0 }, sponsorsAppeal: b.rep + 12, fanbase: b.rep,
  };
}
const uniqueId = (name: string): TeamId => { const x = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'equipo'; return TEAMS.some(t => t.id === x) ? `${x}gp` : x; };

/** Pilotos sugeridos: uno con experiencia y el mejor joven disponible que tenga sentido para el proyecto. */
export function suggestDrivers(s: GameState, youth = false): [DriverId, DriverId] {
  const used = new Set(s.teamOrder.flatMap(t => s.teams[t]!.drivers)), free = Object.values(s.drivers).filter(d => !used.has(d.id) && d.series !== 'RETIRED' && d.contract?.role !== 'first' && ageAt(d.birth, s.date) >= 18);
  const now = (d: { attrs: { racePace: number; pace: number } }): number => d.attrs.racePace * 0.6 + d.attrs.pace * 0.4;
  const vet = [...free].sort((a, b) => now(b) + Math.min(b.career.starts, 80) * 0.05 - now(a) - Math.min(a.career.starts, 80) * 0.05)[0]!;
  const yng = free.filter(d => d.id !== vet.id && ageAt(d.birth, s.date) <= 24).sort((a, b) => now(b) * (youth ? 0.4 : 0.7) + b.potential * (youth ? 0.6 : 0.3) - now(a) * (youth ? 0.4 : 0.7) - a.potential * (youth ? 0.6 : 0.3))[0] ?? free.find(d => d.id !== vet.id)!;
  return [vet.id, yng.id];
}
const ROLES: StaffRole[] = ['technicalDirector', 'headAero', 'chiefDesigner', 'headPerformance', 'headStrategy', 'sportingDirector', 'raceEngineer', 'raceEngineer', 'pitCrewChief', 'commercialDirector', 'academyDirector', 'scout'];
/** Plantel base del equipo nuevo: gente libre real si la hay y, si no, profesionales ficticios acordes al presupuesto. */
function staffForNewTeam(s: GameState, t: Team, level: number): void {
  const g = new Rng(hashSeed(s.seed, 'staff', t.id)), used = new Set(Object.values(s.staff).map(x => x.name)); let e = 0;
  for (const role of ROLES) {
    const free = Object.values(s.staff).filter(x => !x.team && x.role === role && !x.gardeningUntil), pick = role !== 'raceEngineer' && free.length && g.chance(0.5) ? g.pick(free) : null; let p: Staff;
    if (pick) p = pick; else {
      const bank = NAMES.length ? g.weighted(NAMES, n => (n.nat === t.nat ? 6 : 1) * n.weight) : null; let name = 'Alex Morgan'; for (let i = 0; i < 12; i++) { name = bank ? `${g.pick(g.chance(0.22) && bank.firstF.length ? bank.firstF : bank.firstM)} ${g.pick(bank.last)}` : `Ingeniero ${i + 1}`; if (!used.has(name)) break; } used.add(name);
      const at = (): number => round(clamp(g.normal(level, 7), 30, 88)), attrs: StaffAttrs = { aero: at(), mech: at(), innovation: at(), leadership: at(), strategy: at(), communication: at(), negotiation: at(), scouting: at(), reliability: at() };
      p = { id: `${t.id}-${role}-${s.nextId++}`, name, nat: bank?.nat ?? t.nat, birth: `${g.int(1968, 1992)}-0${g.int(1, 9)}-1${g.int(0, 9)}`, role, attrs, morale: 72, traits: [], fictional: true, scouted: 0.9 }; s.staff[p.id] = p;
    }
    p.team = t.id; p.contract = { salaryM: round(0.25 + (level / 100) ** 3 * (role === 'technicalDirector' ? 9 : 2.6), 2), from: 2026, until: g.int(2027, 2029) }; if (role === 'raceEngineer') p.engineerOf = t.drivers[e++] ?? undefined; if (!p.engineerOf) delete p.engineerOf; t.staff.push(p.id);
  }
}
/** ¿Se puede inscribir este equipo? Lo usa la pantalla de creación. */
export function checkNewTeam(n: NonNullable<NewGameOptions['newTeam']>): ReturnType<typeof ok> | ReturnType<typeof fail> {
  if (n.name.trim().length < 2) return fail('Ponele nombre al equipo.'); if (!/^[A-Za-z]{3}$/.test(n.shortCode)) return fail('El código tiene que ser de tres letras.');
  if (TEAMS.some(t => t.shortCode === n.shortCode.toUpperCase())) return fail('Ese código ya lo usa otro equipo.'); const p = PUS.find(x => x.id === n.pu); if (!p || p.entryYear > 2026) return fail('Ese motorista no provee en 2026.');
  if (p.customers.length >= 3) return fail(`${p.name} ya abastece a cuatro equipos y no toma más clientes.`); if (n.drivers && n.drivers[0] === n.drivers[1]) return fail('Elegí dos pilotos distintos.'); return ok();
}

// ───────────── Partida ─────────────
export function newGame(o: NewGameOptions): GameState {
  const sc = o.mode === 'scenario' && o.scenarioId ? scenarioById(o.scenarioId) : undefined, custom = (o.mode === 'newTeam' || (sc?.newTeam && o.newTeam)) && o.newTeam ? customRaw(o.newTeam, o.seed) : undefined;
  const wanted = custom?.id ?? sc?.team ?? o.team ?? TEAMS[0]!.id, raws = [...TEAMS, ...(custom ? [custom] : [])], me = raws.find(t => t.id === wanted) ?? TEAMS[0]!, raw = Object.fromEntries(raws.map(t => [t.id, t])) as Record<TeamId, RawTeam>;
  const settings = structuredClone(o.settings); if (!settings.delegate || typeof settings.delegate.setup !== 'object') settings.delegate = defaultDelegation(settings.rookieHelp);
  const s: GameState = {
    version: SAVE_VERSION, id: `p${hashSeed(o.seed, o.saveName, o.createdOn) >>> 0}`, name: o.saveName, seed: o.seed, rng: hashSeed(o.seed, 'mgmt'), createdOn: o.createdOn, playedMin: 0, date: START_DATE, year: 2026, mode: o.mode, playerTeam: me.id,
    manager: manager(o, me), settings, teams: {}, teamOrder: raws.map(t => t.id), drivers: {}, staff: {}, puMakers: {}, season: null as never, regs: null as never, nextRegs: null as never, weekend: null, archive: [],
    market: { negotiations: [], rumors: [], scouting: [], reports: [], transferLog: [] }, agenda: { week: START_DATE, slots: 5, planned: [], energy: 100, log: [] }, storylines: [], climate: { factoryMorale: 65, pressure: 30, unity: 65, leaks: 10 }, debriefs: {},
    juniors: { year: 2026, f2: { rounds: [], standings: [], teams: [] }, f3: { rounds: [], standings: [], teams: [] } }, inbox: [], news: [], press: null, politics: { proposals: [], investigations: [], intel: [], directives: [], concorde: { until: 2030, shares: [] } },
    achievements: [], events: [], flags: {}, records: {}, nextId: 1, decisions: [], commitments: [], moments: [], odds: { buckets: [] }, voices: [],
  };
  for (const d of [...JUNIORS, ...DRIVERS]) s.drivers[d.id] = driverFromRaw(d); for (const x of STAFF) s.staff[x.id] = staffFromRaw(x);
  s.regs = buildRegs(s, 2026); s.nextRegs = buildRegs(s, 2027, s.regs);
  for (const p of PUS) s.puMakers[p.id] = { ...structuredClone(p), development: { focus: 'power', progress: 0 }, aduo: { eligible: false, upgradesLeft: 0, gapPct: 0 }, budgetM: 190, active: p.entryYear <= 2026 } satisfies PuMaker;
  for (const r of raws) { const t = makeTeam(r, r.id === me.id, s.regs.costCapM, r === custom); s.teams[r.id] = t; setRawCar(r.id, r.car); }
  if (custom) { const t = s.teams[custom.id]!; t.livery = o.newTeam!.livery; const m = s.puMakers[custom.pu]; if (m && !m.customers.includes(custom.id)) m.customers.push(custom.id); }
  seatDrivers(s, custom?.id); for (const x of Object.values(s.staff)) if (x.team && s.teams[x.team]) s.teams[x.team]!.staff.push(x.id);
  s.season = createSeason(s, 2026, CALENDARS[2026]!);
  if (custom && o.newTeam) { const t = s.teams[custom.id]!, pr = o.newTeam.drivers ?? suggestDrivers(s, o.newTeam.specialty === 'youth'); hireForNew(s, t, pr, o.newTeam.budget); staffForNewTeam(s, t, { shoestring: 52, solid: 60, billionaire: 69 }[o.newTeam.budget]); }
  // en la carrera real, vos sos el jefe: el titular del cargo pasa a ser parte del plantel sólo en los rivales
  for (const id of [...s.teams[me.id]!.staff]) if (s.staff[id]!.role === 'teamPrincipal') { s.teams[me.id]!.staff = s.teams[me.id]!.staff.filter(x => x !== id); const p = s.staff[id]!; delete p.team; delete p.contract; }
  seedKnowledge(s); fillSeats(s);
  const ctx: InitContext = { opts: o, raw, ...(custom ? { customTeam: custom.id } : {}) }; for (const [, x] of subsystems()) x.init(s, ctx);
  fillSeats(s); recomputeStandings(s); scheduleSeason(s);
  if (custom && o.newTeam) enterNewTeam(s, s.teams[custom.id]!, o.newTeam.budget); if (sc) applyScenario(s, sc);
  return s;
}
function seatDrivers(s: GameState, custom?: TeamId): void {
  for (const r of DRIVERS) {
    const t = r.team ? s.teams[r.team] : undefined; if (!t || t.id === custom) continue;
    if (r.contract && r.contract.role !== 'reserve' && r.contract.role !== 'academy') { const c = t.drivers[0] ? 1 : 0; if (!t.drivers[c]) t.drivers[c] = r.id; } else if (!t.reserve) t.reserve = r.id;
  }
  for (const d of Object.values(s.drivers)) if (d.academy && s.teams[d.academy] && !s.teams[d.academy]!.drivers.includes(d.id)) s.teams[d.academy]!.academy.push(d.id);
  for (const t of allTeams(s)) for (const c of [0, 1] as const) { const id = t.drivers[c]; t.cars[c].driverId = id; if (id) t.cars[c].number = s.drivers[id]!.number ?? 0; }
}
function hireForNew(s: GameState, t: Team, ids: [DriverId, DriverId], budget: Budget): void {
  ids.forEach((id, i) => {
    const d = s.drivers[id]; if (!d) return; for (const o of allTeams(s)) { if (o.reserve === id) o.reserve = null; o.drivers = o.drivers.map(x => (x === id ? null : x)) as Team['drivers']; }
    d.series = 'F1'; delete d.seriesTeam; d.contract = { team: t.id, from: 2026, until: i === 0 ? 2027 : 2028, salaryM: round(Math.max(0.6, ((d.attrs.racePace - 68) / 30) ** 2 * (budget === 'billionaire' ? 34 : 20)), 1), role: i === 0 ? 'first' : 'equal', signedOn: '2025-11-20' }; t.drivers[i as 0 | 1] = id; t.cars[i as 0 | 1].driverId = id;
  });
}
/** Los titulares ya conocen los circuitos donde corrieron; los novatos, los de F2 y F3. */
function seedKnowledge(s: GameState): void {
  const juniorTracks = new Set(['bahrain', 'jeddah', 'albert-park', 'imola', 'monaco', 'barcelona', 'red-bull-ring', 'silverstone', 'spa', 'hungaroring', 'monza', 'baku', 'lusail', 'yas-marina']);
  for (const d of Object.values(s.drivers)) { const y = d.career.starts / 22; for (const c of Object.keys(CIRCUIT_BY_ID)) { const cur = s.season.rounds.some(r => r.circuit === c), k = (cur ? 1 - 0.72 ** y : 1 - 0.9 ** y) * (c === 'madring' ? 0 : 1), j = juniorTracks.has(c) ? 0.28 : 0; const v = Math.round(Math.max(k, d.series === 'F3' ? j * 0.5 : j) * 100) / 100; if (v > 0) d.trackKnowledge[c] = Math.min(0.98, v); } }
}
/** Ingreso del 12.º: pago antidilución repartido entre los rivales y carta de bienvenida. */
function enterNewTeam(s: GameState, t: Team, b: Budget): void {
  const n = NEW_TEAM[b], each = ANTI_DILUTION_M / (s.teamOrder.length - 1);
  for (const o of allTeams(s)) if (o.id !== t.id) { o.finance.cashM += each; o.finance.ledger.push({ date: s.date, cat: 'other_in', amountM: each, inCap: false, noteKey: 'led.antiDilution' }); }
  t.finance.ledger.push({ date: s.date, cat: 'owner', amountM: n.fundM, inCap: false, noteKey: 'led.ownerFund' }, { date: s.date, cat: 'entryFee', amountM: -ANTI_DILUTION_M, inCap: false, noteKey: 'led.antiDilution' }, { date: s.date, cat: 'facilityBuild', amountM: -(n.fundM - ANTI_DILUTION_M - n.cashM), inCap: false, noteKey: 'led.newFactory' });
  addInbox(s, { kind: 'fia', from: 'Secretaría del Campeonato', fromRole: 'FIA', subject: `${t.name} queda inscripto en el Mundial 2026`, body: `La inscripción de ${t.fullName} fue aceptada. Los dueños pusieron US$ ${n.fundM} millones: ${ANTI_DILUTION_M} se repartieron entre los once equipos como pago antidilución, ${n.fundM - ANTI_DILUTION_M - n.cashM} fueron a la fábrica y quedan ${n.cashM} en la caja. La grilla pasa a 24 autos: en la Q1 y en la Q2 quedan eliminados siete en cada una.`, link: { screen: 'finanzas' } });
  addNews(s, { outlet: 'Paddock Express', headline: `${t.name} será el 12.º equipo de la F1`, body: `La parrilla de 2026 tendrá 24 autos. ${t.fullName} pagó US$ ${ANTI_DILUTION_M} millones para entrar y correrá con motor ${s.puMakers[t.pu.pu]?.name ?? ''}.`, tone: 1, about: [t.id], big: true });
}
