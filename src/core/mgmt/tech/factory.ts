/** Fábrica: pedidos de piezas, repuestos, montaje, reparación y quién estrena primero la mejora. */
import type { TeamId } from '../../types/data';
import type { ActionResult, GameState, Id, ISODate, PartDesign, PartType, PartUnit, RoundState, Team } from '../../types/game';
import { addDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { rndRange } from '../../util/rng';
import { addLedger, delegated, driverName, driverStanding, fail, isShutdown, newId, ok, reportDelegated, upcomingRound } from '../common';
import { circuitKit } from './circuits';
import { facLevel, factoryCapacity } from './facilities';
import { biz } from './finance';
import { lapValue } from './lapgain';
import { believed, bestDesign, designOf, unitOf, usable } from './level';
import { con, mail, PART_NAME, PART_SHORT } from './mails';
import { addStats, PARTS, PART_TYPES, priceIndex } from './parts';
import { repairQuote } from './views';

export const unitDays = (t: Team, type: PartType, rush: boolean): number => PARTS[type].buildDays * (1.42 - 0.06 * facLevel(t, 'factory')) * (rush ? 0.6 : 1);
/** La caja y la suspensión compradas a otro equipo ya vienen pagas en el contrato anual: acá queda sólo la adaptación. */
const BOUGHT: Partial<Record<PartType, number>> = { gearbox: 0.2, suspension: 0.5 };
export const unitCostM = (s: GameState, t: Team, type: PartType, rush: boolean): number => (biz.buysParts(s, t.id) ? BOUGHT[type] ?? 1 : 1) * priceIndex(s.year) * PARTS[type].unitCostM * (1.14 - 0.02 * facLevel(t, 'factory')) * (rush ? 1.45 : 1);
/** Piezas en producción hoy. */
export const inProduction = (s: GameState, t: Team): number => t.units.filter(u => u.readyOn && u.readyOn > s.date && !u.broken).length;

/** Encarga unidades y devuelve cuándo está lista la primera. Con la fábrica saturada, se atrasa todo lo nuevo. */
export function orderUnits(s: GameState, t: Team, d: PartDesign, qty: number, rush: boolean, extraDays = 0): ISODate {
  const cost = d.unitCostM * (rush ? 1.45 : 1) * qty, cap = factoryCapacity(facLevel(t, 'factory')), days = unitDays(t, d.type, rush);
  addLedger(s, t.id, 'manufacture', -cost, { inCap: true, noteKey: 'led.manufacture' });
  let first = '9999';
  for (let i = 0; i < qty; i++) {
    const over = Math.max(0, inProduction(s, t) + 1 - cap) / cap, step = Math.floor(i / 2) * 3; // de a pares: un juego por auto
    const readyOn = addDays(s.date, Math.max(2, Math.round(extraDays + days * (1 + over) + step)));
    t.units.push({ id: newId(s, 'u'), designId: d.id, condition: Math.round(rush ? rndRange(s, 90, 97) : 100), km: 0, readyOn });
    if (readyOn < first) first = readyOn;
  }
  return first;
}
export function manufactureFor(s: GameState, team: TeamId, designId: Id, qty: number, rush: boolean): ActionResult {
  const t = s.teams[team]!, d = designOf(t, designId), n = Math.round(qty);
  if (!d) return fail('Ese diseño no existe.');
  if (d.withdrawn) return fail('Ese diseño quedó fuera de reglamento.');
  if (d.year !== s.year) return fail('Es un diseño de otra temporada: ya no se puede usar.');
  if (n < 1 || n > 10) return fail('Podés pedir entre 1 y 10 unidades por vez.');
  if (isShutdown(s)) return fail('La fábrica está cerrada por el receso obligatorio.');
  const cost = d.unitCostM * (rush ? 1.45 : 1) * n;
  if (!biz.canSpend(s, team, cost, true)) return fail(`No hay fondos: el pedido sale ${cost.toFixed(2).replace('.', ',')} M.`);
  orderUnits(s, t, d, n, rush);
  return ok();
}

// ───────────── Montaje ─────────────
/** Auto que tiene prioridad para estrenar: regla interna firmada, orden de equipo o quien va adelante en el campeonato. */
export function priorityCar(s: GameState, t: Team): 0 | 1 {
  const [a, b] = t.drivers, rule = t.houseRules?.newParts ?? (t.teamOrders === 'firstDriver' ? 'first' : 'ahead');
  const role = (id: string | null): string | undefined => (id ? s.drivers[id]?.contract?.role : undefined);
  if (rule === 'first' || role(a) === 'first' || role(b) === 'first') { if (role(b) === 'first' && role(a) !== 'first') return 1; if (role(a) === 'first' && role(b) !== 'first') return 0; }
  if (rule === 'alternate') return (s.season.current % 2) as 0 | 1;
  const pa = a ? driverStanding(s, a)?.points ?? 0 : -1, pb = b ? driverStanding(s, b)?.points ?? 0 : -1;
  if (pa !== pb) return pb > pa ? 1 : 0;
  const q = (id: string | null): number => (id ? s.drivers[id]?.attrs.pace ?? 0 : 0);
  return q(b) > q(a) ? 1 : 0;
}
/** Cuánto vale montar esa unidad en ese circuito, según lo que el equipo cree. */
function unitValue(t: Team, u: PartUnit, circuit: string | undefined): number {
  const d = designOf(t, u.designId); if (!d) return -1e6;
  const b = believed(d);
  // un diseño de circuito sólo se considera donde corresponde
  if (d.trackType && d.trackType !== circuitKit(circuit)) return -1e5 + lapValue(b);
  return lapValue(b, { circuit, race: true }) * (1 - 0.03 * (1 - u.condition / 100)) + (b.reliability ?? 0) * 0.004 * (0.5 + 0.5 * u.condition / 100) - (u.condition < 30 ? 0.4 : 0);
}
function setFitted(t: Team, car: 0 | 1, type: PartType, u: PartUnit): void {
  const old = unitOf(t, t.cars[car].fitted[type]); if (old && old.id !== u.id) delete old.fittedTo;
  if (u.fittedTo !== undefined && u.fittedTo !== car && t.cars[u.fittedTo].fitted[type] === u.id) delete t.cars[u.fittedTo].fitted[type];
  t.cars[car].fitted[type] = u.id; u.fittedTo = car;
}
/** Monta en los dos autos lo mejor que hay para la próxima fecha. */
export function autoFitTeam(s: GameState, t: Team, circuit = upcomingRound(s)?.circuit): void {
  const first = priorityCar(s, t), order: (0 | 1)[] = first === 0 ? [0, 1] : [1, 0];
  for (const type of PART_TYPES) {
    const pool = t.units.filter(u => designOf(t, u.designId)?.type === type && usable(s, t, u)).map(u => ({ u, v: unitValue(t, u, circuit) })).sort((x, y) => y.v - x.v);
    for (const car of order) { const best = pool.shift(); if (best) setFitted(t, car, type, best.u); }
  }
  ensureFit(s, t, circuit); refreshAsym(s, t);
}
/** Ningún auto queda sin una pieza: repuesto igual, especificación vieja o, en última instancia, un armado de apuro. */
export function ensureFit(s: GameState, t: Team, circuit = upcomingRound(s)?.circuit): void {
  for (const car of [0, 1] as const) for (const type of PART_TYPES) {
    const slot = t.cars[car], cur = unitOf(t, slot.fitted[type]);
    if (cur && usable(s, t, cur)) continue;
    const was = designOf(t, cur?.designId); if (cur) delete cur.fittedTo;
    delete slot.fitted[type];
    const free = t.units.filter(u => designOf(t, u.designId)?.type === type && u.fittedTo === undefined && usable(s, t, u)).map(u => ({ u, v: unitValue(t, u, circuit) + (u.designId === was?.id ? 0.05 : 0) })).sort((a, b) => b.v - a.v)[0];
    if (free) {
      setFitted(t, car, type, free.u);
      const now = designOf(t, free.u.designId)!;
      if (t.isPlayer && was && now.id !== was.id && lapValue(believed(now), { circuit, race: true }) < lapValue(believed(was), { circuit, race: true }) - 0.004) mail.noSpares(s, type, driverName(s, slot.driverId), now.name);
      continue;
    }
    const d = was && !was.withdrawn ? was : bestDesign(t, type) ?? t.designs.filter(x => x.type === type).at(-1); if (!d) continue;
    addLedger(s, t.id, 'crash', -d.unitCostM * 1.5, { inCap: true, noteKey: 'led.emergencyPart' });
    const u: PartUnit = { id: newId(s, 'u'), designId: d.id, condition: 62, km: 0 }; t.units.push(u); setFitted(t, car, type, u);
    if (t.isPlayer) mail.emergency(s, type, driverName(s, slot.driverId));
  }
}
export function fitFor(s: GameState, team: TeamId, car: 0 | 1, unitId: Id): ActionResult {
  const t = s.teams[team]!, u = unitOf(t, unitId), d = designOf(t, u?.designId);
  if (!u || !d) return fail('Esa pieza no existe.');
  if (u.broken) return fail('Está rota: hay que repararla antes de montarla.');
  if (u.readyOn && u.readyOn > s.date) return fail('Todavía está en fabricación.');
  if (!usable(s, t, u)) return fail('Esa pieza ya no se puede usar.');
  const cur = unitOf(t, t.cars[car].fitted[d.type]);
  if (s.weekend?.parcFerme && cur && !cur.broken && cur.designId !== d.id) return fail('Rige el parque cerrado: sólo se puede cambiar por una pieza de la misma especificación, o largar desde boxes.');
  const other = car === 0 ? 1 : 0, mine = cur && !cur.broken ? cur : undefined, stolen = u.fittedTo === other;
  setFitted(t, car, d.type, u);
  if (stolen && mine) setFitted(t, other, d.type, mine); // se las cambian entre ellos
  ensureFit(s, t); refreshAsym(s, t);
  return ok();
}
/** Diferencia de material entre los dos autos, para que `personas` calcule los celos. */
export function refreshAsym(s: GameState, t: Team): void {
  const tech = t.tech, [a, b] = t.drivers; if (!tech) return;
  if (!a || !b) { delete tech.asym; return; }
  const parts: PartType[] = []; let lap = 0;
  for (const type of PART_TYPES) {
    const x = designOf(t, unitOf(t, t.cars[0].fitted[type])?.designId), y = designOf(t, unitOf(t, t.cars[1].fitted[type])?.designId);
    if (x && y && x.id !== y.id) { const dv = lapValue(addStats(believed(x), believed(y), -1), { race: true }); if (Math.abs(dv) > 0.003) { parts.push(type); lap += dv; } }
  }
  if (Math.abs(lap) < 0.015) { delete tech.asym; return; }
  const ahead = lap > 0 ? a : b, behind = lap > 0 ? b : a, prev = tech.asym;
  tech.asym = { ahead, behind, lapS: Math.round(Math.abs(lap) * 1000) / 1000, parts, since: prev?.ahead === ahead ? prev.since : s.date, rounds: prev?.ahead === ahead ? prev.rounds : 0 };
}

// ───────────── Repuestos y reparación ─────────────
export function repairFor(s: GameState, team: TeamId, unitId: Id): ActionResult {
  const t = s.teams[team]!, u = unitOf(t, unitId), d = designOf(t, u?.designId);
  if (!u || !d) return fail('Esa pieza no existe.');
  if (u.readyOn && u.readyOn > s.date) return fail('Ya está en el taller.');
  if (!u.broken && u.condition >= 88) return fail('Está en buen estado: no hace falta tocarla.');
  if (u.condition < 6) return fail('No tiene arreglo: conviene fabricar otra.');
  const q = repairQuote(s, team, unitId)!, cost = q.costM;
  if (!biz.canSpend(s, team, cost, true)) return fail('No hay fondos para la reparación.');
  addLedger(s, team, 'crash', -cost, { inCap: true, noteKey: 'led.repair' });
  u.readyOn = addDays(s.date, q.days); u.condition = q.condition; delete u.broken;
  if (u.fittedTo !== undefined) { delete t.cars[u.fittedTo].fitted[d.type]; delete u.fittedTo; ensureFit(s, t); }
  return ok();
}
/** Mantiene el almacén: repara lo que conviene y repone el diseño vigente. Lo usan la IA y el jugador que delega fabricación. */
export function restock(s: GameState, t: Team): void {
  if (isShutdown(s) || biz.frozen(s, t.id)) return;
  const up = upcomingRound(s), kit = circuitKit(up?.circuit), done: string[] = [];
  for (const type of PART_TYPES) {
    const best = bestDesign(t, type); if (!best) continue;
    const target = 2 + PARTS[type].spares, mine = t.units.filter(u => u.designId === best.id);
    for (const u of mine) if (u.broken && u.condition >= 12 && !(u.readyOn && u.readyOn > s.date) && allow(s, t, best.unitCostM * 0.4) && repairFor(s, t.id, u.id).ok) done.push(`reparación ${con('de', PART_NAME[type])}`);
    const good = mine.filter(u => !u.broken && (u.condition > 42 || (u.readyOn && u.readyOn > s.date))).length;
    // a fin de año ya no se repone de más
    const need = Math.min(target, up ? target : 0) - good;
    if (need > 0 && allow(s, t, best.unitCostM * need) && manufactureFor(s, t.id, best.id, need, need >= target - 1).ok) done.push(`${need} × ${best.name}`);
  }
  if (kit) for (const d of t.designs) if (d.trackType === kit && !d.withdrawn && d.year === s.year && t.units.filter(u => u.designId === d.id && !u.broken).length < 2 && allow(s, t, d.unitCostM * 2)) manufactureFor(s, t.id, d.id, 2, false);
  if (t.isPlayer && done.length) reportDelegated(s, 'manufacture', `Encargamos ${done.join(', ')}.`);
}
const allow = (s: GameState, t: Team, costM: number): boolean => (!t.isPlayer ? biz.spare(s, t.id, costM) : delegated(s, 'manufacture', { costM, ...(biz.projectedCapM(s, t.id) > t.finance.capLimitM * 0.99 ? { touches: ['tope' as const] } : {}) }));

/** Ayer u hoy terminó de fabricarse algo: se monta (IA o delegado) o se avisa. */
export function factoryDay(s: GameState): void {
  if (isShutdown(s)) { for (const id of s.teamOrder) for (const u of s.teams[id]!.units) if (u.readyOn && u.readyOn >= s.date) u.readyOn = addDays(u.readyOn, 1); return; }
  for (const id of s.teamOrder) {
    const t = s.teams[id]!; let fresh = false;
    for (const u of t.units) if (u.readyOn && u.readyOn <= s.date) { delete u.readyOn; fresh = true; }
    if (!fresh) continue;
    for (const p of t.projects) if (p.stage === 'manufacture' && t.units.some(u => u.designId === p.designId && !u.readyOn)) { p.stage = 'done'; p.closedOn = s.date; }
    if (!t.isPlayer || delegated(s, 'parts')) autoFitTeam(s, t);
  }
}
/** Descarta diseños viejos sin unidades y unidades sin arreglo, para que la partida no crezca sin fin. */
export function cleanStock(s: GameState, t: Team): void {
  t.units = t.units.filter(u => u.fittedTo !== undefined || (u.condition > 5 && designOf(t, u.designId)?.year === s.year));
  const used = new Set(t.units.map(u => u.designId)), refs = new Set(t.projects.map(p => p.designId));
  for (const type of PART_TYPES) {
    const l = t.designs.filter(d => d.type === type && !d.trackType).sort((a, b) => (a.createdOn < b.createdOn ? 1 : -1)), best = bestDesign(t, type);
    const drop = new Set(l.slice(5).filter(d => !used.has(d.id) && !refs.has(d.id) && d.id !== best?.id && d.version > 1).map(d => d.id));
    if (drop.size) t.designs = t.designs.filter(d => !drop.has(d.id));
  }
}

/** Jueves de carrera: se cierra la especificación con la que viaja cada equipo y queda la fecha de estreno. */
export function prepareRound(s: GameState, r: RoundState): void {
  for (const id of s.teamOrder) {
    const t = s.teams[id]!;
    if (!t.isPlayer || delegated(s, 'parts')) autoFitTeam(s, t, r.circuit); else { ensureFit(s, t, r.circuit); refreshAsym(s, t); }
    if (t.tech?.asym) t.tech.asym.rounds += 1;
    markDebuts(s, t, r.round);
  }
}
export function markDebuts(s: GameState, t: Team, round: number): void {
  for (const c of t.cars) for (const type of PART_TYPES) { const d = designOf(t, unitOf(t, c.fitted[type])?.designId); if (d && d.introducedRound === undefined) { d.introducedRound = round; if (d.baseId && t.tech) t.tech.introduced = { year: s.year, n: (t.tech.introduced?.year === s.year ? t.tech.introduced.n : 0) + 1 }; } }
}
export { PART_SHORT };
