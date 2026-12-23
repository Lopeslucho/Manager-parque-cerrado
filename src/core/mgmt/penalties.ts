/** Sanciones de grilla, cupos de unidad de potencia, puntos de superlicencia y descalificaciones posteriores. */
import type { ActionResult, CarSlot, DriverId, GameState, PuElementState, SessionResult, Team, TeamId } from '../types';
import { CIRCUIT_BY_ID } from '../data';
import { addDays } from '../util/dates';
import { chance, rndRange } from '../util/rng';
import { clamp } from '../util/math';
import { addInbox, addLedger, allTeams, carOf, driverName, fail, log, numFlag, ok, upcomingRound } from './common';
import { PU_TYPES } from './defaults';
import { puLimit } from './regs';
import { awardPoints, isClassified, recomputeStandings } from './standings';

export const PU_NAMES: Record<PuElementState['type'], string> = { ICE: 'motor de combustión', TC: 'turbo', EXH: 'escape', ES: 'batería', CE: 'electrónica de control', MGUK: 'MGU-K' };

// ───────────── Unidad de potencia ─────────────
/** Elementos usados por el auto en el año (el cupo se cuenta por auto: el reemplazante hereda el uso, B8.2.7). */
export const usedCount = (slot: CarSlot, type: PuElementState['type']): number => Math.max(0, ...slot.puPool.filter(e => e.type === type).map(e => e.index));
/** Puestos que costaría montar un elemento nuevo hoy. */
export function newElementPenalty(s: GameState, team: TeamId, car: 0 | 1, type: PuElementState['type']): number {
  const slot = s.teams[team]!.cars[car], over = usedCount(slot, type) + 1 - puLimit(s, team, type); return over <= 0 ? 0 : over === 1 ? 10 : 5;
}
/** Monta un elemento del pozo o uno nuevo; si pasa el cupo, suma la sanción de grilla. */
export function mountElement(s: GameState, team: TeamId, car: 0 | 1, type: PuElementState['type'], pool: number | 'new'): ActionResult<{ penalty: number }> {
  const slot = s.teams[team]!.cars[car];
  if (pool === 'new') {
    const penalty = newElementPenalty(s, team, car, type);
    slot.puPool.push({ type, wear: 0, index: usedCount(slot, type) + 1 }); slot.puActive[type] = slot.puPool.length - 1;
    if (penalty) { slot.gridPenalty += penalty; log(s, 'pu', `${team}/${car} ${type} nuevo: +${penalty} puestos`); }
    return ok({ penalty });
  }
  const e = slot.puPool[pool]; if (!e || e.type !== type) return fail('Ese elemento no está en el pozo de este auto.');
  if (e.wear >= 1) return fail('Ese elemento está roto: no se puede volver a usar.');
  slot.puActive[type] = pool; return ok({ penalty: 0 });
}
const active = (slot: CarSlot, t: PuElementState['type']): PuElementState | undefined => slot.puPool[slot.puActive[t] ?? -1];

/**
 * Plan de motores de un auto antes del fin de semana. Reparte el cupo en el año, rota el pozo y, si hace falta pasarse,
 * concentra las sanciones donde se puede adelantar. Es el mismo criterio para la IA y para el jugador que lo delega.
 */
export function managePu(s: GameState, t: Team, car: 0 | 1): { type: PuElementState['type']; penalty: number; fresh: boolean }[] {
  const slot = t.cars[car], rd = upcomingRound(s), out: { type: PuElementState['type']; penalty: number; fresh: boolean }[] = []; if (!rd) return out;
  const total = s.season.rounds.length, left = total - s.season.current, c = CIRCUIT_BY_ID[rd.circuit], easy = (c?.overtaking ?? 50) >= 55, power = c?.powerSens ?? 50;
  const over: PuElementState['type'][] = [];
  for (const type of PU_TYPES) {
    const cur = active(slot, type), limit = puLimit(s, t.id, type), used = usedCount(slot, type), per = 1 / Math.max(1, total / limit) * 0.92;
    const spare = slot.puPool.map((e, i) => ({ e, i })).filter(x => x.e.type === type && x.e !== cur && x.e.wear < 1).sort((a, b) => a.e.wear - b.e.wear)[0];
    const need = !cur || cur.wear >= 1 || cur.wear + per > 0.97, due = used < limit && total - left >= Math.round((used * total) / limit) - (power > 65 ? 1 : 0);
    if (due) { mountElement(s, t.id, car, type, 'new'); out.push({ type, penalty: 0, fresh: true }); continue; }
    if (!need) { if (spare && cur && spare.e.wear + 0.25 < cur.wear && power > 60) { slot.puActive[type] = spare.i; } continue; }
    if (used < limit) { mountElement(s, t.id, car, type, 'new'); out.push({ type, penalty: 0, fresh: true }); }
    else if (spare && spare.e.wear + per < 0.97) { slot.puActive[type] = spare.i; out.push({ type, penalty: 0, fresh: false }); }
    else over.push(type);
  }
  if (over.length) {
    const broken = over.some(x => { const e = active(slot, x); return !e || e.wear >= 1; });
    // conviene penalizar en un circuito donde se pasa; si no está roto y quedan pocas, se estira
    if (broken || easy || chance(s, 0.25)) {
      const take = new Set(over);
      if (easy && left > 3) for (const x of ['ICE', 'TC', 'EXH'] as const) if ((active(slot, x)?.wear ?? 1) > 0.6) take.add(x);
      for (const type of take) { const r = mountElement(s, t.id, car, type, 'new'); out.push({ type, penalty: r.ok ? r.value.penalty : 0, fresh: true }); }
    } else for (const type of over) { // se queda con el menos gastado
      const best = slot.puPool.map((e, i) => ({ e, i })).filter(x => x.e.type === type && x.e.wear < 1).sort((a, b) => a.e.wear - b.e.wear)[0]; if (best) slot.puActive[type] = best.i;
    }
  }
  return out;
}

/** Desgaste de la sesión sobre los elementos montados. Lo que se rompió queda en 1. */
export function applyPuWear(s: GameState, r: SessionResult): void {
  const K = { ICE: 'ice', TC: 'tc', ES: 'es', CE: 'ce', MGUK: 'mguk', EXH: 'exh' } as const;
  for (const c of r.classification) {
    const x = s.teams[c.teamId]?.cars.find(z => z.driverId === c.driverId) ?? s.teams[c.teamId]?.cars[(c.idx % 2) as 0 | 1]; if (!x) continue;
    for (const t of PU_TYPES) { const e = active(x, t); if (!e) continue; const w = c.wear?.[K[t]] ?? 0; e.wear = clamp(e.wear + (Number.isFinite(w) ? w : 0), 0, 1); if (c.partsBroken.includes(t)) e.wear = 1; }
    x.gearboxWear = clamp(x.gearboxWear + (Number.isFinite(c.wear?.gearbox) ? c.wear.gearbox : 0), 0, 1); if (c.partsBroken.includes('gearboxInternals')) x.gearboxWear = 1;
  }
}

// ───────────── Grilla (B2.5.4) ─────────────
/** Arma la grilla a partir de la clasificación. Quien suma más de 15 puestos larga detrás de todos los clasificados. */
export function buildGrid(order: DriverId[], penalty: (d: DriverId) => number): DriverId[] {
  const pen = order.map((d, i) => ({ d, q: i + 1, p: penalty(d) })), slots: (DriverId | undefined)[] = [], back = pen.filter(x => x.p > 15);
  const temp = pen.filter(x => x.p > 0 && x.p <= 15).map(x => ({ ...x, want: x.q + x.p })).sort((a, b) => b.want - a.want || b.q - a.q);
  // si comparten puesto, el peor clasificado lo conserva y los demás quedan inmediatamente adelante
  for (const x of temp) { let k = x.want; while (slots[k] !== undefined && k > 1) k--; slots[k] = x.d; }
  let k = 1; for (const x of pen.filter(y => y.p <= 0)) { while (slots[k] !== undefined) k++; slots[k] = x.d; }
  return [...slots.filter((d): d is DriverId => d !== undefined), ...back.map(x => x.d)];
}
/** Sanción total del piloto para la próxima carrera: la del auto más la que arrastra de comisarios. */
export const gridDropOf = (s: GameState, id: DriverId): number => (carOf(s, id)?.slot.gridPenalty ?? 0) + numFlag(s, `core:gridDrop:${id}`);

// ───────────── Puntos de superlicencia ─────────────
export const livePenaltyPoints = (s: GameState, id: DriverId): number => (s.drivers[id]?.penaltyPoints ?? []).reduce((a, p) => a + p.points, 0);
export function expirePenaltyPoints(s: GameState): void { const lim = addDays(s.date, -365); for (const d of Object.values(s.drivers)) if (d.penaltyPoints.length) d.penaltyPoints = d.penaltyPoints.filter(p => p.date > lim); }
/** Suma los puntos nuevos de la sesión, castigos no cumplidos y multas. */
export function applyStewards(s: GameState, r: SessionResult): void {
  for (const c of r.classification) {
    const d = s.drivers[c.driverId]; if (!d) continue;
    if (c.newPenaltyPoints > 0) d.penaltyPoints.push({ date: s.date, points: c.newPenaltyPoints });
    // un castigo de tiempo que no se pudo cumplir por abandono se convierte en puestos de grilla
    if (c.status === 'dnf' && c.penaltyS > 0 && r.kind === 'RACE') s.flags[`core:gridDrop:${d.id}`] = numFlag(s, `core:gridDrop:${d.id}`) + (c.penaltyS >= 10 ? 5 : 3);
    const speeding = r.events.filter(e => e.car === c.idx && e.type === 'penalty' && e.data?.reason === 'pitSpeeding').length;
    if (speeding) addLedger(s, c.teamId, 'fines', -0.001 * speeding * Math.round(rndRange(s, 1, 10)), { inCap: false, noteKey: 'led.pitSpeeding' });
  }
}
/** Después de la fecha: quien llegó a 12 queda suspendido para la siguiente y se le descuentan 12 puntos. */
export function applyBans(s: GameState): void {
  for (const t of allTeams(s)) for (const id of t.cars.map(c => c.driverId)) {
    const d = id ? s.drivers[id] : undefined; if (!d || d.banned || livePenaltyPoints(s, d.id) < 12) continue;
    d.banned = 1; let left = 12;
    d.penaltyPoints = d.penaltyPoints.map(p => { const x = Math.min(left, p.points); left -= x; return { ...p, points: p.points - x }; }).filter(p => p.points > 0);
    if (t.isPlayer) addInbox(s, { kind: 'fia', from: 'Comisarios Deportivos', fromRole: 'FIA', urgent: true, subject: `${driverName(s, d.id)} queda suspendido una fecha`, body: `${driverName(s, d.id)} llegó a 12 puntos de penalización en doce meses. No puede correr el próximo Gran Premio y tenés que presentar un reemplazo. Cumplida la fecha se le descuentan 12 puntos de la superlicencia.`, link: { screen: 'drivers', id: d.id } });
    log(s, 'fia', `${d.id} suspendido por puntos`);
  }
}

// ───────────── Descalificación posterior ─────────────
/** Descalifica autos de una carrera cerrada: rehace clasificación, puntos, tablas y estadísticas. Devuelve los pilotos afectados. */
export function disqualify(s: GameState, round: number, driverIds: DriverId[], reasonKey: string): ActionResult<DriverId[]> {
  const rd = s.season.rounds.find(r => r.round === round), res = rd?.results.RACE; if (!rd || !res) return fail('Esa carrera no tiene resultado.');
  const hit = res.classification.filter(c => driverIds.includes(c.driverId) && c.status !== 'dsq'); if (!hit.length) return fail('Esos autos no figuran en la clasificación.');
  const stat = (sign: 1 | -1): void => res.classification.forEach(c => {
    const k = s.drivers[c.driverId]?.career; if (!k) return; k.points += sign * c.points;
    if (isClassified(res, c)) { if (c.pos === 1) k.wins += sign; if (c.pos <= 3) k.podiums += sign; }
  });
  stat(-1);
  for (const c of hit) { c.status = 'dsq'; c.dnfCause = reasonKey; }
  res.classification = [...res.classification.filter(c => c.status !== 'dsq'), ...res.classification.filter(c => c.status === 'dsq')];
  res.classification.forEach((c, i) => { c.pos = i + 1; });
  awardPoints(s, res, CIRCUIT_BY_ID[rd.circuit]?.laps ?? res.classification[0]?.laps ?? 0); stat(1); recomputeStandings(s);
  return ok(hit.map(c => c.driverId));
}
