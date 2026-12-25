/** Vida del piloto: crecimiento y declive, forma, confianza, moral con causas, duelo interno, fatiga, lesiones y retiro. */
import type { Driver, DriverAttrs, DriverId, GameState, SessionCarResult, SessionKey, SessionResult, Team, TeamId } from '../../types';
import { CIRCUIT_BY_ID } from '../../data';
import { addDays, diffDays, monthOf } from '../../util/dates';
import { avg, clamp } from '../../util/math';
import { chance, normal, pick, rnd, rndInt, rndRange } from '../../util/rng';
import { addInbox, addLedger, allTeams, driverStanding, flag, isShutdown, lastDoneRound, log, moraleEvent, numFlag, player, teammate, unflag, upcomingRound } from '../common';
import { ATTR_KEYS, ageExact, ageOf, contractIn, deserves, freeToLeave, has, hasSeat, marketSalary, overall, teamOutlook, teamRank, type AttrKey } from './model';
import { bumpPromise, keepPromise } from './commitments';
import { newPartRule } from './dynamics';
import { fullName, logMove, refreshCars, unavailable } from './seats';

// ───────────── Crecimiento y declive ─────────────
/** Lo físico madura antes y se pierde antes; el oficio llega tarde y casi no se va. [aprendizaje joven, aprendizaje maduro, caída] */
const CURVE: Record<AttrKey, [number, number, number]> = {
  pace: [1.15, 0.7, 1.15], racePace: [1.1, 1, 0.95], tyreMgmt: [0.8, 1.35, 0.35], wet: [1, 1, 0.8], overtaking: [1.1, 0.85, 1], defending: [0.9, 1.1, 0.6], consistency: [0.85, 1.3, 0.55],
  starts: [1.05, 0.9, 1.2], energyMgmt: [0.95, 1.2, 0.6], feedback: [0.7, 1.4, 0.1], adaptability: [1.05, 0.95, 1.1], composure: [0.75, 1.35, 0.4], fitness: [1.1, 0.8, 1.8],
};
/** Parte del aprendizaje de un titular de F1 que logra un juvenil. Con 1, la F2 pasaba de 66,7 a 73,8 de nivel medio en tres años. */
const JUNIOR_PACE = 0.76;
/** Velocidad de aprendizaje según edad efectiva (corrida por la curva propia). */
export const learnRate = (eff: number): number => (eff < 18 ? 1.1 : eff < 21 ? 1.1 - (eff - 18) * 0.04 : eff < 25 ? 0.98 - (eff - 21) * 0.11 : eff < 30 ? 0.54 - (eff - 25) * 0.085 : eff < 33 ? 0.115 - (eff - 30) * 0.035 : 0);
/** Puntos de media que se pierden por año según años pasados del inicio de la caída. */
export const declineRate = (over: number): number => (over <= 0 ? 0 : 0.35 + 0.42 * over);
function environment(s: GameState, d: Driver, t: Team | undefined): number {
  const racing = hasSeat(s, d.id);
  let k = racing ? 1.12 : d.series === 'F2' ? 1.02 : d.series === 'F3' ? 1 : d.series === 'OTHER' ? 0.72 : d.contract?.role === 'reserve' ? 0.6 : 0.35;
  if (t) {
    k *= 0.92 + t.facilities.simulator.level * 0.012; if (!racing) k *= 0.95 + t.facilities.academy.level * 0.018;
    const mate = racing ? teammate(s, d.id) : null; if (mate && has(mate, 'mentor') && d.relMate > -20) k *= 1.1;
  }
  return k * (0.9 + clamp(d.morale, 20, 95) * 0.0016) * (1 + clamp(numFlag(s, `people:tpc:${d.id}`), 0, 4) * 0.03);
}
export function developMonth(s: GameState, d: Driver): void {
  const age = ageExact(s, d), eff = age - (d.peakAge - 29.5), o = overall(d), a = d.attrs, team = d.contract ? s.teams[d.contract.team] : d.academy ? s.teams[d.academy] : undefined;
  if (o < d.potential - 0.05) {
    const school = d.series === 'F2' || d.series === 'F3' ? JUNIOR_PACE : 1; // pocas fechas y autos iguales: se aprende menos que en la F1
    const gain = clamp((d.potential - o) * 0.032 * school * learnRate(eff) * d.growthRate * environment(s, d, team) + (eff < 25 ? normal(s, 0, 0.09) : 0), -0.25, 2.2), old = clamp((eff - 21) / 6, 0, 1);
    for (const k of ATTR_KEYS) { const c = CURVE[k]; a[k] = clamp(a[k] + gain * (c[0] * (1 - old) + c[1] * old), 5, 99); }
  }
  const over = age - (d.peakAge + 3.8);
  if (over > 0) { const loss = (declineRate(over) / 12) * (has(d, 'workaholic') ? 0.85 : has(d, 'partyLife') ? 1.15 : 1); for (const k of ATTR_KEYS) a[k] = clamp(a[k] - loss * CURVE[k][2] * rndRange(s, 0.6, 1.4), 5, 99); d.potential = Math.min(d.potential, overall(d) + 0.5); }
  else if (eff < 24 && chance(s, 0.12)) {
    // la carrera de un juvenil no está escrita: un buen año sube el techo, uno malo lo baja. En promedio las promesas quedan algo cortas
    const push = (d.form - 50) * 0.012 - 0.24 + normal(s, 0, 0.6); d.potential = clamp(d.potential + push, o, 99);
  }
  unflag(s, `people:tpc:${d.id}`);
}

// ───────────── Rendimiento del día ─────────────
/** Atributos con los que el piloto sale a pista hoy. El motor suma aparte clima, tráfico y puesta a punto. */
export function sessionDriver(s: GameState, id: DriverId, kind: SessionKey): { attrs: DriverAttrs; morale: number; confidence: number; aggression: number } {
  const d = s.drivers[id]!, a: DriverAttrs = { ...d.attrs }, up = upcomingRound(s), c = up ? CIRCUIT_BY_ID[up.circuit] : undefined, race = kind === 'RACE' || kind === 'SPRINT', q = kind === 'Q' || kind === 'SQ';
  const add = (v: Partial<Record<AttrKey, number>>): void => { for (const k in v) a[k as AttrKey] += v[k as AttrKey]!; };
  const form = (d.form - 50) / 50, conf = (d.confidence - 58) / 42, mor = (d.morale - 62) / 38, tired = clamp((d.fatigue - 45) / 55, 0, 1);
  // 1 punto ≈ 0,065 s por vuelta. La confianza ya la suma el motor aparte: acá pesa poco. La moral sola no pasa de ±0,15 s (con lo que arrastra en confianza y ritmo).
  const pace = form * 1.6 + conf * 0.5 + clamp(mor, -1.6, 1) * 1 - tired * 0.9;
  add({ pace, racePace: pace - tired * 0.6, overtaking: conf * 2, defending: conf * 1.2, consistency: form * 2 + mor * 2.2 - tired * 4, composure: conf * 2.5 + mor * 1.5 - tired * 2, fitness: -tired * 14, tyreMgmt: mor * 1, feedback: mor * 3 });
  for (const t of d.traits) {
    if (t === 'rainMaster') add({ wet: 5 }); else if (t === 'tyreWhisperer') add({ tyreMgmt: 4 }); else if (t === 'lateBraker') add({ overtaking: 4, consistency: -0.5 }); else if (t === 'crasher') add({ consistency: -5 });
    else if (t === 'iceCold') add({ composure: 5 }); else if (t === 'hothead') add({ composure: -5, defending: 3 }); else if (t === 'techSavvy') add({ feedback: 5, energyMgmt: 3 }); else if (t === 'rocketStart') add({ starts: 7 });
    else if (t === 'consistentPoints') add({ consistency: 4 }); else if (t === 'workaholic') add({ feedback: 2, fitness: 2 }); else if (t === 'partyLife') add({ fitness: -3 });
    else if (t === 'qualyBeast' && q) add({ pace: 1.4 }); else if (t === 'sundaySpecialist' && race) add({ racePace: 1.2, tyreMgmt: 1.5 });
    else if (t === 'streetFighter' && c?.street) add({ pace: 1.1, racePace: 0.9, composure: 2 }); else if (t === 'homeHero' && c && c.nat === d.nat) add({ pace: 1.1, racePace: 1, starts: 2 });
    else if (t === 'slowStarter' && up) { const early = clamp(1 - (up.round - 1) / 6, 0, 1); add({ pace: -1.4 * early, racePace: -1.2 * early }); }
    else if (t === 'comebackKid' && kind === 'RACE') { const g = up?.grid?.indexOf(id) ?? -1; if (g >= 0 && g + 1 > expectedPos(s, id) + 4) add({ racePace: 1.6, overtaking: 5 }); }
  }
  if (d.injury) add({ pace: -d.injury.severity * 1.5, racePace: -d.injury.severity * 2.5, fitness: -d.injury.severity * 12 });
  for (const k of ATTR_KEYS) a[k] = clamp(a[k], 1, 99);
  return { attrs: a, morale: d.morale, confidence: d.confidence, aggression: clamp(d.aggression + (has(d, 'hothead') ? 6 : 0) + form * 3, 0, 100) };
}

// ───────────── Expectativa ─────────────
const EMA = (id: DriverId): string => `people:ema:${id}`;
/** Resultado que corresponde esperar por auto y piloto. */
export function expectedPos(s: GameState, id: DriverId): number {
  const t = allTeams(s).find(x => x.cars[0].driverId === id || x.cars[1].driverId === id || x.drivers.includes(id)); if (!t) return 20;
  const d = s.drivers[id]!, r = teamRank(s, t.id), mate = t.drivers.find(x => x && x !== id), gap = mate ? overall(d) - overall(s.drivers[mate]!) : 0;
  const base = clamp(2 * r - 0.5 - clamp(gap * 0.35, -2.5, 2.5) - clamp((overall(d) - 84) * 0.12, -1.5, 1.5), 1.5, 2 * s.teamOrder.length), e = numFlag(s, EMA(id));
  return e ? base * 0.45 + e * 0.55 : base;
}
const ego = (d: Driver): number => (has(d, 'egoist') ? 1.7 : has(d, 'teamPlayer') ? 0.55 : 1) * (d.wants.roleFirst ? 1.25 : 1);
const mor = (s: GameState, d: Driver, delta: number, key: string, vars?: Record<string, string | number>): void => { if (Math.abs(delta) >= 0.4) moraleEvent(s, d.id, Math.round(delta * 10) / 10, key, vars); };
export const relMateBoth = (s: GameState, a: DriverId, b: DriverId, delta: number): void => { for (const [x, y] of [[a, b], [b, a]] as const) { const d = s.drivers[x]; if (d && s.drivers[y]) d.relMate = clamp(d.relMate + delta * (delta < 0 ? ego(d) : 1), -100, 100); } };

/** Resultado de la sesión → forma, confianza, moral y duelo interno. */
export function afterSession(s: GameState, r: SessionResult): void {
  if (r.kind === 'FP1' || r.kind === 'FP2' || r.kind === 'FP3') { for (const c of r.classification) { const d = s.drivers[c.driverId]; if (d && c.dnfKind === 'crash') { d.confidence = clamp(d.confidence - 4, 0, 100); mor(s, d, -1.5, 'mor.crash'); } } return; }
  const race = r.kind === 'RACE', k = race ? 1 : r.kind === 'SPRINT' ? 0.45 : r.kind === 'Q' ? 0.5 : 0.25, isQ = r.kind === 'Q' || r.kind === 'SQ', by = new Map(r.classification.map(c => [c.idx, c]));
  const pits = r.classification.flatMap(c => c.pitTimes).sort((a, b) => a - b), med = pits.length ? pits[pits.length >> 1]! : 0;
  for (const c of r.classification) {
    const d = s.drivers[c.driverId]; if (!d) continue;
    const exp = expectedPos(s, d.id), out = c.status === 'dnf' || c.status === 'dns', delta = clamp(exp - c.pos, -9, 9);
    if (!isQ && out) {
      if (c.dnfKind === 'mechanical') { mor(s, d, -4.5 * k, 'mor.carBroke'); d.relTeam = clamp(d.relTeam - 1.5 * k, -100, 100); }
      else if (c.dnfKind === 'crash') { mor(s, d, -4 * k, 'mor.crash'); d.confidence = clamp(d.confidence - 7 * k, 0, 100); }
      else if (c.dnfKind === 'collision') { mor(s, d, -3 * k, 'mor.crash'); d.confidence = clamp(d.confidence - 2.5 * k, 0, 100); }
      if (c.dnfKind === 'crash' || c.dnfKind === 'collision') maybeInjury(s, d, race ? 0.013 : 0.006);
      d.form = clamp(d.form - (c.dnfKind === 'crash' ? 4 : 0.5) * k, 0, 100);
    } else {
      const score = 50 + delta * 4.5 + ((c.rating || 6) - 6) * 5; d.form = clamp(d.form + (score - d.form) * 0.2 * k, 0, 100);
      d.confidence = clamp(d.confidence + (delta * 0.75 + ((c.rating || 6) - 6) * 0.8) * k + (60 - d.confidence) * 0.03, 0, 100);
      if (race) {
        if (c.pos === 1) mor(s, d, clamp(3 + exp * 0.9, 4, 11), 'mor.win'); else if (c.pos <= 3) mor(s, d, clamp(exp * 0.7, 1, 8), 'mor.podium');
        else if (c.points > 0 && exp > 9) mor(s, d, 3, 'mor.points'); else if (delta <= -5) mor(s, d, -3.5, 'mor.badRace', { pos: c.pos }); else if (delta >= 4) mor(s, d, 2.5, 'mor.points');
        const c0 = CIRCUIT_BY_ID[r.circuit]; if (c0?.nat === d.nat && c.pos <= Math.max(3, exp)) mor(s, d, 2, 'mor.homeRace');
      }
      // error de boxes: contra la mediana de la carrera, así vale tanto si se mide detenido como en la calle
      if (med) for (const p of c.pitTimes) if (p > med + 3.5 && p < med + 45) { mor(s, d, -clamp((p - med) * 0.35, 1.2, 5) * k, 'mor.pitError', { tiempo: Math.round(p * 10) / 10 }); break; }
    }
    if (race) { const e = numFlag(s, EMA(d.id)), seen = out ? Math.min(c.pos, exp + 2) : c.pos; flag(s, EMA(d.id), e ? e * 0.86 + seen * 0.14 : seen * 0.5 + exp * 0.5); evaluate(s, d, delta, out); }
  }
  // duelo interno
  for (const t of allTeams(s)) {
    const p = r.classification.filter(c => c.teamId === t.id); if (p.length < 2) continue;
    const [a, b] = p[0]!.pos < p[1]!.pos ? [p[0]!, p[1]!] : [p[1]!, p[0]!], w = s.drivers[a.driverId], l = s.drivers[b.driverId]; if (!w || !l) continue;
    const clean = !isQ ? a.status === 'finished' && b.status === 'finished' : true; if (!clean) continue;
    const surprise = clamp((overall(l) - overall(w)) * 0.25, 0, 2);
    mor(s, l, -(0.7 + surprise) * ego(l) * k, 'mor.lostToMate', { companero: w.last }); mor(s, w, (0.6 + surprise * 0.6) * k, 'mor.beatMate', { companero: l.last });
    if (Math.abs(overall(w) - overall(l)) < 5) relMateBoth(s, w.id, l.id, -0.5 * k * (a.pos <= 6 ? 1.6 : 1));
  }
  for (const e of r.events) {
    const x = e.car !== undefined ? by.get(e.car) : undefined, y = e.other !== undefined ? by.get(e.other) : undefined;
    if (e.type === 'teamOrderObeyed' && x) teamOrder(s, x, true); else if (e.type === 'teamOrderRefused' && x) teamOrder(s, x, false);
    else if ((e.type === 'contact' || e.type === 'crash') && x && y && x.teamId === y.teamId && x.driverId !== y.driverId) mateCrash(s, x, y);
  }
}
function teamOrder(s: GameState, c: SessionCarResult, obeyed: boolean): void {
  const d = s.drivers[c.driverId], m = teammate(s, c.driverId); if (!d || !m) return;
  if (obeyed) { mor(s, d, -4.5 * ego(d), 'mor.teamOrderAgainst'); mor(s, m, 1.5, 'mor.teamOrderFavour'); d.relTeam = clamp(d.relTeam - 3 * ego(d), -100, 100); d.relMate = clamp(d.relMate - 5 * ego(d), -100, 100); }
  else { mor(s, m, -4, 'mor.teamOrderAgainst'); m.relMate = clamp(m.relMate - 14, -100, 100); d.relTeam = clamp(d.relTeam - 5, -100, 100); }
}
function mateCrash(s: GameState, x: SessionCarResult, y: SessionCarResult): void {
  const a = s.drivers[x.driverId], b = s.drivers[y.driverId]; if (!a || !b || numFlag(s, `people:mc:${a.id}`) === s.nextId) return;
  mor(s, a, -5, 'mor.mateCrash', { companero: b.last }); mor(s, b, -5, 'mor.mateCrash', { companero: a.last }); relMateBoth(s, a.id, b.id, -16);
}
/** Evaluación que hace el equipo de su piloto, -100..100. La usa el mercado para renovar o despedir. */
export const evalOf = (s: GameState, id: DriverId): number => numFlag(s, `people:eval:${id}`);
function evaluate(s: GameState, d: Driver, delta: number, out: boolean): void {
  const m = teammate(s, d.id), mine = driverStanding(s, d.id)?.points ?? 0, his = m ? driverStanding(s, m.id)?.points ?? 0 : 0, tot = mine + his, share = tot >= 6 ? (mine / tot - 0.5) * 80 : 0;
  const need = m ? clamp((overall(d) - overall(m)) * 1.2, -14, 14) : 0; // a la figura se le exige más
  const x = clamp(delta * 5 + share - need - (out ? 6 : 0), -100, 100), e = evalOf(s, d.id); flag(s, `people:eval:${d.id}`, Math.round((e * 0.88 + x * 0.12) * 100) / 100);
}

/** Temperatura del duelo interno de un equipo, 0-100: rencor, paridad y lo que hay en juego. */
export function duelHeat(s: GameState, team: TeamId): number {
  const t = s.teams[team]!, [a, b] = t.drivers.map(x => (x ? s.drivers[x]! : null)); if (!a || !b) return 0;
  const rel = (a.relMate + b.relMate) / 2, pa = driverStanding(s, a.id), pb = driverStanding(s, b.id), close = clamp(1 - Math.abs((pa?.points ?? 0) - (pb?.points ?? 0)) / 60, 0, 1), stake = pa && pb && Math.min(pa.pos, pb.pos) <= 4 ? 1 : 0.55;
  const h = t.houseRules, calm = !h ? 1 : h.broken.length === 0 ? 0.8 : h.broken.length === 1 ? 1 : 1.2; // reglas claras enfrían; reglas rotas calientan más que no tenerlas
  return clamp((38 - rel * 0.75 + (ego(a) + ego(b) - 2) * 14) * (0.55 + 0.45 * close * stake) * calm, 0, 100);
}

// ───────────── Fatiga, lesiones ─────────────
const INJURIES: [string, number, number, number][] = [['una fisura en la mano', 14, 35, 1.2], ['una contusión en la espalda', 7, 18, 0.8], ['una conmoción leve', 10, 21, 1], ['una fractura de muñeca', 35, 70, 1.8], ['un golpe en las costillas', 10, 24, 0.9]];
const OFFTRACK: [string, number, number, number][] = [['una fractura de clavícula entrenando en bicicleta', 25, 50, 1.6], ['una lesión muscular en el gimnasio', 7, 20, 0.7], ['una gripe fuerte', 5, 9, 0.6], ['una apendicitis', 14, 25, 1.2]];
function maybeInjury(s: GameState, d: Driver, p: number, off = false): void {
  if (d.injury || !chance(s, p * (has(d, 'injuryProne') ? 2.5 : 1) * (d.fatigue > 70 ? 1.4 : 1))) return;
  const [desc, lo, hi, sev] = pick(s, off ? OFFTRACK : INJURIES), days = rndInt(s, lo, hi); d.injury = { until: addDays(s.date, days), desc, severity: sev };
  mor(s, d, -6, 'mor.injury'); d.confidence = clamp(d.confidence - 5, 0, 100); log(s, 'people', `lesión ${d.id} ${days} días`);
  if (d.contract?.team === s.playerTeam) {
    refreshCars(s); const t = player(s), i = t.drivers.indexOf(d.id), sub = i >= 0 ? t.cars[i as 0 | 1].driverId : null, r = s.season.rounds.filter(x => x.status === 'future' && x.dates[0] < d.injury!.until).length;
    addInbox(s, { kind: 'driver', from: 'Cuerpo médico', fromRole: 'Rendimiento humano', urgent: i >= 0, subject: `${d.last}: ${desc}`, link: { screen: 'drivers', id: d.id },
      body: `${fullName(d)} tiene ${desc}. El parte habla de unos ${days} días de recuperación${i >= 0 ? r ? `, así que se perdería ${r === 1 ? 'una carrera' : `${r} carreras`}` : ' y llegaría a la próxima carrera' : ''}.${sub && sub !== d.id && r ? ` En su auto corre ${fullName(s.drivers[sub]!)} hasta que vuelva.` : ''}` });
  }
}
export function driversDay(s: GameState): void {
  let dirty = false;
  for (const t of allTeams(s)) for (const c of [0, 1] as const) { const id = t.drivers[c], d = id ? s.drivers[id] : undefined; if (d && (unavailable(d) ? t.cars[c].driverId === id : t.cars[c].driverId !== id)) dirty = true; }
  for (const id in s.drivers) { const d = s.drivers[id]!; if (d.injury && d.injury.until <= s.date) { delete d.injury; dirty = true; if (d.contract?.team === s.playerTeam && hasSeat(s, id)) addInbox(s, { kind: 'driver', from: 'Cuerpo médico', fromRole: 'Rendimiento humano', subject: `${d.last} tiene el alta`, body: `${fullName(d)} pasó los controles de la FIA y vuelve a estar disponible para correr.`, link: { screen: 'drivers', id } }); } }
  if (dirty) refreshCars(s);
}
export function driversWeek(s: GameState): void {
  const rest = isShutdown(s) ? 12 : 4.2, f1 = new Set(allTeams(s).flatMap(t => [t.drivers[0], t.drivers[1], t.reserve]).filter((x): x is string => !!x));
  for (const id in s.drivers) {
    const d = s.drivers[id]!; if (d.series === 'RETIRED') continue;
    d.fatigue = clamp(d.fatigue - rest * (has(d, 'partyLife') ? 0.8 : 1) - d.fatigue * 0.05, 0, 100); d.form += (50 - d.form) * 0.02;
    if (f1.has(id)) { moodDrift(s, d); maybeInjury(s, d, 0.00045, true); } else d.morale += (65 - d.morale) * 0.05;
    d.relMate += (8 - d.relMate) * 0.012; if (d.contract?.team === s.playerTeam || d.academy === s.playerTeam) d.scouted = clamp(d.scouted + 0.06, 0, 1);
  }
}
/** Punto de equilibrio de la moral según la situación de fondo. */
function moodBase(s: GameState, d: Driver): number {
  const c = d.contract, t = c ? s.teams[c.team] : undefined; if (!t || !c) return 50;
  const gap = deserves(overall(d)) - teamOutlook(s, t.id), pay = Math.log(Math.max(0.1, c.salaryM) / marketSalary(s, d));
  let b = 64 - clamp(gap, -40, 60) * 0.22 * d.wants.winning * 1.6 + clamp(pay, -1.5, 0.8) * 9 * d.wants.money + d.relTeam * 0.07 + clamp(d.relMate, -100, 20) * 0.05 * ego(d);
  if (c.role === 'second') b -= 4 * ego(d); if (monthOf(s.date) >= 8 && c.until === s.year && !d.nextContract) b -= has(d, 'iceCold') ? 2 : 6;
  if (t.isPlayer) b += (s.climate?.factoryMorale ?? 60) * 0.05 - 3; b -= numFlag(s, `biz.unpaid.${t.id}`) * 8; return clamp(b, 15, 88);
}
const moodDrift = (s: GameState, d: Driver): void => { d.morale = clamp(d.morale + (moodBase(s, d) - d.morale) * 0.07, 0, 100); };

export function driversMonth(s: GameState): void {
  const g = mateAvg(s), ref = numFlag(s, 'people:refLevel'); if (ref) flag(s, 'people:levelShift', Math.round((g - ref) * 100) / 100); // los sueldos se pagan por escasez, no por nivel absoluto
  for (const id in s.drivers) { const d = s.drivers[id]!; if (d.series !== 'RETIRED') developMonth(s, d); }
  for (const t of allTeams(s)) for (const id of t.drivers) {
    if (!id) continue; const d = s.drivers[id]!, c = d.contract; if (!c) continue;
    if (numFlag(s, `biz.unpaid.${t.id}`)) mor(s, d, -6, 'mor.contractStalled');
    const m = teammate(s, id), mc = m?.contract; // comparación de sueldos dentro del garaje, sólo cada tanto
    if (m && mc && overall(d) > overall(m) + 1 && c.salaryM < mc.salaryM * 0.5 && chance(s, 0.16)) mor(s, d, -3 * (0.5 + d.wants.money), 'mor.salaryGap', { companero: m.last });
    const gap = deserves(overall(d)) - teamOutlook(s, t.id); if (s.season.rounds.some(r => r.status === 'done') && chance(s, 0.3)) { if (gap > 35) mor(s, d, -2.5 * d.wants.winning, 'mor.carSlow'); else if (gap < -20) mor(s, d, 1.5, 'mor.carFast'); }
  }
  retirementMonth(s);
}

// ───────────── Después de la fecha ─────────────
export function driversRound(s: GameState): void {
  const r = lastDoneRound(s), prev = r ? s.season.rounds.find(x => x.round === r.round - 1) : undefined, tight = !!r && !!prev && diffDays(prev.dates[1], r.dates[1]) <= 7;
  for (const t of allTeams(s)) {
    for (const c of [0, 1] as const) { const id = t.cars[c].driverId; if (!id) continue; const d = s.drivers[id]!, age = ageOf(s, d); d.fatigue = clamp(d.fatigue + (6.2 + (r?.sprint ? 2 : 0) + (tight ? 3 : 0) + Math.max(0, age - 34) * 0.35) * (1.25 - d.attrs.fitness / 200) * (has(d, 'workaholic') ? 1.08 : 1), 0, 100); if (d.fatigue > 78 && chance(s, 0.3)) mor(s, d, -2.5, 'mor.fatigue'); }
    for (const id of t.drivers) if (id) { const d = s.drivers[id]!; if (d.banned) { d.banned = Math.max(0, d.banned - 1); if (!d.banned) delete d.banned; } }
    partsFairness(s, t);
  }
  refreshCars(s);
}
/** Piezas nuevas para uno solo: el otro lo nota. */
function partsFairness(s: GameState, t: Team): void {
  const ver = (c: 0 | 1): number => { let v = 0; for (const u of Object.values(t.cars[c].fitted)) { const un = t.units.find(x => x.id === u), de = un && t.designs.find(x => x.id === un.designId); if (de) v += de.year * 100 + de.version; } return v; };
  const a = t.cars[0], b = t.cars[1]; if (Object.keys(a.fitted).length !== Object.keys(b.fitted).length) return; const va = ver(0), vb = ver(1); if (va === vb) { unflag(s, `people:uneven:${t.id}`); return; }
  const [up, down] = va > vb ? [t.drivers[0], t.drivers[1]] : [t.drivers[1], t.drivers[0]]; if (!up || !down) return; const n = numFlag(s, `people:uneven:${t.id}`) + 1; flag(s, `people:uneven:${t.id}`, n);
  const U = s.drivers[up]!, D = s.drivers[down]!; if (n === 1) mor(s, U, 1.5, 'mor.upgradeFirst'); if (D.contract?.role === 'second' && n < 3) return;
  const hurt = newPartRule(s, t, up, down, n === 1); // si estaba pactado, duele bastante menos
  mor(s, D, -(1.6 + 0.6 * Math.min(n, 4)) * ego(D) * hurt, 'mor.upgradeSecond', { companero: U.last }); D.relTeam = clamp(D.relTeam - 1.5 * n * hurt, -100, 100); bumpPromise(s, down, 'equalParts');
}

// ───────────── Retiro y regreso ─────────────
const RET = (id: DriverId): string => `people:retire:${id}`;
/** También respeta el aviso que deja el guion (`people:retiring:`). */
export const isRetiring = (s: GameState, id: DriverId): boolean => numFlag(s, RET(id)) === s.year || numFlag(s, `people:retiring:${id}`) === s.year;
function retirementMonth(s: GameState): void {
  const m = monthOf(s.date);
  for (const id in s.drivers) {
    const d = s.drivers[id]!; if (d.series === 'RETIRED') continue; const age = ageOf(s, d); if (age < 32) { d.retireIntent = 0; continue; }
    const seat = hasSeat(s, id), over = Math.max(0, ageExact(s, d) - (d.peakAge + 3.8)), o = overall(d);
    d.retireIntent = clamp(d.retireIntent + (age - 34) * 0.42 + over * 0.5 + (60 - d.morale) * 0.05 + (seat ? 0 : 3.2) - (seat && d.contract && teamOutlook(s, d.contract.team) > 80 ? 1.4 : 0) - (o > 90 ? 0.8 : 0) + normal(s, 0, 1.2), 0, 100);
    if (m < 7 || m > 11 || !seat || isRetiring(s, id)) continue;
    const locked = !!contractIn(d, s.year + 1), old = clamp((age - 42) * 0.09, 0, 0.45), p = Math.max(clamp((d.retireIntent - 58) / 120, 0, 0.4) * (locked ? 0.35 : 1) * (d.nextContract ? 0.1 : 1), old * (locked ? 0.4 : 1)); // después de los 43 casi nadie sigue
    if (chance(s, p)) announceRetirement(s, d);
  }
}
export function announceRetirement(s: GameState, d: Driver): void {
  flag(s, RET(d.id), s.year); delete d.nextContract; if (d.contract && d.contract.until > s.year) d.contract.until = s.year; s.market.rumors.unshift({ id: `r${(s.nextId++).toString(36)}`, date: s.date, key: 'rum.retire', vars: { piloto: fullName(d) }, truth: 1, about: [d.id] });
  if (d.contract?.team === s.playerTeam) addInbox(s, {
    kind: 'driver', from: fullName(d), fromRole: 'Piloto', urgent: true, subject: 'Quiero que lo sepas por mí', link: { screen: 'drivers', id: d.id }, expires: addDays(s.date, 10), defaultChoice: 'ok',
    body: `Jefe, lo pensé mucho con mi familia: este va a ser mi último año en la Fórmula 1. Quiero cerrar bien y ayudar en lo que haga falta con el que venga.\n\nTe lo digo antes que a la prensa para que puedas moverte en el mercado.`,
    choices: [{ id: 'ok', label: 'Respetar la decisión y organizar la despedida', hint: 'Queda en buenos términos y te ayuda con el recambio', action: `people:farewell:${d.id}` }, { id: 'ask', label: 'Pedirle un año más', hint: 'Depende de la relación, el auto y cómo se siente', action: `people:oneMore:${d.id}` }],
  });
}
/** Fin de temporada: se concretan los retiros; los veteranos sin butaca también cuelgan el casco. */
export function settleRetirements(s: GameState): void {
  for (const id in s.drivers) {
    const d = s.drivers[id]!; if (d.series === 'RETIRED') continue; const age = ageOf(s, d), named = isRetiring(s, id), idle = !hasSeat(s, id) && !contractIn(d, s.year + 1) && d.series !== 'F2' && d.series !== 'F3';
    if (named || (idle && (age >= 40 || (age >= 35 && d.retireIntent > 45 && chance(s, 0.6))))) {
      const was = d.contract?.team; d.series = 'RETIRED'; delete d.nextContract; flag(s, `people:retYear:${id}`, s.year); unflag(s, RET(id)); unflag(s, `people:retiring:${id}`); if (d.career.starts > 0) logMove(s, id, 'retire', was ? { from: was } : {});
    }
  }
}
/** Ex pilotos que extrañan: sólo en silly season, con buen nivel y poco tiempo afuera. */
export function comebacks(s: GameState): void {
  for (const id in s.drivers) {
    const d = s.drivers[id]!; if (d.series !== 'RETIRED') continue; const y = numFlag(s, `people:retYear:${id}`); if (!y || s.year - y > 3 || ageOf(s, d) > 42 || overall(d) < 84 || has(d, 'injuryProne')) continue;
    if (chance(s, 0.006)) { d.series = 'FREE'; d.retireIntent = 30; d.potential = overall(d); s.market.rumors.unshift({ id: `r${(s.nextId++).toString(36)}`, date: s.date, key: 'rum.comeback', vars: { piloto: fullName(d) }, truth: 0.9, about: [id] }); }
  }
}

// ───────────── Cierre de año ─────────────
export function driversSeasonEnd(s: GameState): void {
  const champ = s.season.drivers[0]; if (champ && s.drivers[champ.id]) mor(s, s.drivers[champ.id]!, 14, 'mor.title');
  settleRetirements(s);
}
export function driversSeasonStart(s: GameState): void {
  for (const id in s.drivers) { const d = s.drivers[id]!; d.fatigue *= 0.25; d.form = 50 + (d.form - 50) * 0.3; d.confidence += (60 - d.confidence) * 0.4; delete d.banned; unflag(s, EMA(id)); if (numFlag(s, `people:eval:${id}`)) flag(s, `people:eval:${id}`, evalOf(s, id) * 0.4); }
}
/** Cláusula de salida: a la vuelta del receso, si el equipo está peor que lo pactado, el piloto queda en libertad de irse. */
export function checkExitClauses(s: GameState): void {
  if (monthOf(s.date) !== 8) return;
  for (const t of allTeams(s)) for (const id of t.drivers) {
    const d = id ? s.drivers[id] : undefined, c = d?.contract; if (!d || !c?.exitBelowPos || c.until <= s.year || freeToLeave(s, d)) continue; const pos = s.season.teams.find(x => x.id === t.id)?.pos ?? 0; if (pos <= c.exitBelowPos) continue;
    flag(s, `people:exit:${d.id}`, s.year); log(s, 'people', `cláusula activada ${d.id}`);
    if (t.isPlayer) addInbox(s, { kind: 'driver', from: `Representante de ${d.last}`, fromRole: 'Representación', urgent: true, subject: `Se activó la cláusula de ${d.last}`, link: { screen: 'drivers', id: d.id }, body: `El contrato de ${fullName(d)} dice que, si el equipo está por debajo del ${c.exitBelowPos}.º puesto en el receso, puede irse gratis a fin de año. Hoy están ${pos}.º.\n\nMi obligación es escuchar lo que haya. Si querés que se quede, es momento de sentarse a hablar.` });
  }
}
export const mateAvg = (s: GameState): number => avg(allTeams(s).flatMap(t => t.drivers).filter((x): x is string => !!x).map(x => overall(s.drivers[x]!)));
export { rnd };
