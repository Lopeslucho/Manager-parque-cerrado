/** Errores de manejo, trompos, choques, toques, pinchaduras y averías. */
import type { TyreSet } from '../types/data';
import type { SimEvent } from '../types/session';
import { ERR, Z, type Car } from './car';
import { endAttack } from './fight';
import type { Incident } from './internal';
import { DT, type Sim } from './sim';
import { TUNE } from './tune';

export type Surface = 'track' | 'kerb' | 'grass' | 'gravel' | 'asphalt';
type Runoff = { s0: number; s1: number; type: string; dist: number };
const zoneAt = (list: Runoff[], s: number): Runoff | undefined => list.find((z) => (z.s0 <= z.s1 ? s >= z.s0 && s <= z.s1 : s >= z.s0 || s <= z.s1));
const nodeOf = (S: Sim, c: Car): number => Math.min(S.track.n - 1, (c.s / S.track.ds) | 0);

export function surfaceAt(S: Sim, c: Car): Surface {
  if (c.pitS >= 0) return 'track'; const T = S.track; const i = nodeOf(S, c); const over = c.d > 0 ? c.d - T.wl[i]! : -c.d - T.wr[i]!;
  if (over < -0.4) return 'track'; if (over < 1.1) return 'kerb';
  const z = zoneAt(c.d > 0 ? T.geom.runoff.l : T.geom.runoff.r, c.s); return z?.type === 'gravel' ? 'gravel' : z?.type === 'asphalt' ? 'asphalt' : 'grass';
}
const runoff = (S: Sim, c: Car, side: number): number => Math.max(2, zoneAt(side > 0 ? S.track.geom.runoff.l : S.track.geom.runoff.r, c.s)?.dist ?? 8);

export function makeIncident(c: Car, kind: Incident['kind'], severity: number, stopped: boolean, canContinue: boolean, other?: number, fault?: number): Incident {
  const o: Incident = { car: c.idx, kind, s: c.s, d: c.d, severity, stopped, canContinue }; if (other !== undefined) o.other = other; if (fault !== undefined) o.fault = fault; return o;
}

/** al pasar de una curva a la siguiente: nuevo ruido de curva y posible error en la próxima frenada */
export function newCorner(S: Sim, c: Car, k: number): void {
  const prev = c.cornerI; c.cornerI = k; if (prev < 0 || S.phase === 'formation' || c.finished) return;
  const co = S.track.corners[k]!; c.cornerForm = c.cornerForm * 0.35 + S.streams.phys.normal(0, TUNE.cornerNoise * c.noise);
  if (c.errKind || c.v < 20 || c.cap < 0.9 || c.failing) return;
  const a = c.entry.attrs; const tr = c.entry.traits; const w = S.weather.wetness; const push = !S.isRace && c.lapType === 'push';
  let p = 0.00115 * TUNE.errRate * Math.exp((82 - a.consistency) * 0.035)
    * (c.gapBehind > 0 && c.gapBehind < 0.9 ? 1 + (85 - a.composure) * 0.012 : 1) * (co.vApex > 55 ? 0.7 : 1)
    * (push ? 1.9 * (1 - Math.min(0.6, c.hold)) : c.paceMode === 5 ? 1.9 : c.paceMode === 4 ? 1.3 : c.paceMode <= 2 ? 0.65 : 1) * (1 + 3.2 * c.tyre.cliff) * (c.tyre.core[0]! < 75 ? 1.8 : 1)
    * (S.lap <= 1 && S.isRace ? 2 : 1) * (1 + Math.abs(c.setupFx.balance) * 0.8) * (c.atk >= 0 ? 1.8 : 1);
  p *= (1 + w * 3.6 * (1 - (a.wet - 70) * 0.012)) * (w > 0.12 && c.tyre.kind !== 'I' && c.tyre.kind !== 'W' ? 3.5 : 1); if (tr.includes('crasher')) p *= 1.35; if (tr.includes('iceCold')) p *= 0.85;
  const x = S.streams.incident; if (!x.chance(p)) return;
  const u = x.float(); const cr = TUNE.crashP * (S.cfg.circuit.street ? 1.8 : 1) * (1 + 0.5 * w); const sp = TUNE.spinP * (1 + 2.2 * w);
  let to = co.brakeS - c.s; if (to < 0) to += S.track.L; if (to > S.track.L * 0.5) to = 0;
  startError(S, c, u < cr ? ERR.crash : u < cr + sp ? ERR.spin : u < cr + sp + TUNE.wideP ? ERR.wide : ERR.lockup, -co.dir, to / Math.max(20, c.v));
}
export function startError(S: Sim, c: Car, kind: number, side: number, delay: number): void {
  const x = S.streams.incident; if (c.atk >= 0) endAttack(S, c);
  c.errKind = kind; c.errSide = side; c.errT = -delay; c.errV0 = 0; c.stuck = 0; c.errDur = kind === ERR.lockup ? x.range(0.8, 1.8) : kind === ERR.wide ? x.range(1.6, 3.6) : 0;
}
function clearError(c: Car): void { if (c.errKind === ERR.lockup) c.cErrors += 0.35; c.errKind = ERR.none; c.errT = 0; c.errV0 = 0; c.offT = 0; }

function begin(S: Sim, c: Car, edge: number, rl: number): void {
  const x = S.streams.incident; const pl = c.entry.isPlayer ? 1 : 0; c.errV0 = Math.max(8, c.v); c.incidents++;
  if (c.errKind === ERR.lockup) { c.tyre.flat = Math.min(1, c.tyre.flat + x.range(0.05, 0.35)); c.offT = c.errSide * x.range(0.6, 1.8); S.emit('lockup', { car: c.idx, weight: 1 + pl }); return; }
  c.lapValid = false;
  if (c.errKind === ERR.wide) {
    c.offT = c.errSide * (edge + x.range(0.8, 4.2)) - rl; S.emit('offTrack', { car: c.idx, weight: 2 + pl }); S.control.onTrackLimit(c.idx, c.s, 0); S.control.onIncident(makeIncident(c, 'offTrack', 0.15, false, true)); return;
  }
  c.offT = c.errSide * (edge + (c.errKind === ERR.crash ? runoff(S, c, c.errSide) : x.range(-1, 6))) - rl;
  if (c.errKind === ERR.spin) { S.emit('spin', { car: c.idx, weight: 3 + pl }); S.control.onIncident(makeIncident(c, 'spin', 0.4, false, true)); }
}
/** avanza el error en curso (el auto sigue integrándose en el bucle) */
export function stepError(S: Sim, c: Car): void {
  c.errT += DT; if (c.errT < 0) return; const T = S.track; const i = nodeOf(S, c); const edge = c.errSide > 0 ? T.wl[i]! : T.wr[i]!; const x = S.streams.incident;
  if (c.errV0 === 0) begin(S, c, edge, T.rl[i]!);
  if (c.errKind === ERR.lockup) { if (c.errT > c.errDur) clearError(c); return; }
  if (c.errKind === ERR.wide) {
    const s = surfaceAt(S, c); if (s === 'gravel' || s === 'grass') { c.v = Math.max(16, c.v - (s === 'gravel' ? 13 : 5) * DT); c.cErrors += 0.4 * DT; if (s === 'gravel' && x.chance(0.0012)) c.damage.floor = Math.min(1, c.damage.floor + 0.25); }
    if (c.errT > c.errDur) { c.offT = 0; if (Math.abs(c.off) < edge * 0.6) clearError(c); } return;
  }
  // trompo o choque
  c.throttle = 0; c.yaw += c.errSide * 6.2 * Math.min(1, c.v / 30) * DT; if (c.yaw > Math.PI) c.yaw -= 2 * Math.PI; if (c.yaw < -Math.PI) c.yaw += 2 * Math.PI;
  c.v = Math.max(0, c.v - (c.errKind === ERR.crash ? 17 : 19) * DT); c.cErrors += DT;
  if (c.errKind === ERR.crash) {
    if (Math.abs(c.d) >= runoff(S, c, c.errSide) + edge - 1.2 || c.v < 4) { const sev = Math.min(1, 0.25 + c.v / 45); hit(S, c, sev); stopCar(S, c, 'crash', 'accident', sev); } return;
  }
  if (c.v >= 0.6) return; c.v = 0;
  if (c.stuck === 0) { c.stuck = x.range(3, 8); if (surfaceAt(S, c) === 'gravel' && x.chance(0.4)) { stopCar(S, c, 'crash', 'spunOff', 0.3); return; } }
  c.stuck -= DT; if (c.stuck < 2.5 && c.stuck > 0) c.yaw -= c.yaw * Math.min(1, DT / c.stuck); /* acomoda el auto antes de salir */ if (c.stuck <= 0) { c.yaw = 0; clearError(c); c.v = 1; c.tyre.flat = Math.min(1, c.tyre.flat + 0.3); }
}

export function hit(S: Sim, c: Car, sev: number): void {
  const x = S.streams.incident; const D = c.damage; const add = (k: 'frontWing' | 'floor' | 'suspension' | 'gearbox', v: number): void => { D[k] = Math.min(1, D[k] + v); };
  add('frontWing', sev * x.range(0.5, 1.2)); add('floor', sev * x.range(0.1, 0.7)); add('suspension', sev * x.range(0, 0.9)); if (sev > 0.6) add('gearbox', sev * x.range(0, 0.6));
  c.damageCost += D.frontWing * 0.22 + D.floor * 0.3 + D.suspension * 0.35 + D.gearbox * 0.4 + (sev > 0.7 ? sev * 0.8 : 0);
  const br = (k: string, on: boolean): void => { if (on && !c.broken.includes(k)) c.broken.push(k); }; br('frontWing', D.frontWing > 0.4); br('floor', D.floor > 0.45); br('suspension', D.suspension > 0.5); br('gearbox', D.gearbox > 0.5);
}
/** roce entre dos autos lado a lado (b viene de atrás) */
export function rub(S: Sim, a: Car, b: Car): void {
  if (S.phase !== 'running' || !S.isRace || a.v < 12 || a.finished || b.finished) return; const x = S.streams.incident;
  const p = 0.0011 * TUNE.contact * (Math.abs(S.track.kr[nodeOf(S, a)]!) > 0.004 ? 1 : 0.25) * (S.t - S.raceStart < 40 ? 0.55 : 1) * (1 + (a.entry.aggression + b.entry.aggression - 120) * 0.008)
    * (a.fight === 'aggressive' || b.fight === 'aggressive' ? 1.5 : 1) * (S.weather.wetness > 0.1 ? 1.5 : 1);
  if (!x.chance(p)) return;
  const sev = Math.min(1, Math.abs(x.normal(0.12, 0.28))); const fault = x.range(0.2, 0.9); a.incidents++; b.incidents++;
  S.emit('contact', { car: b.idx, other: a.idx, weight: Math.min(5, 3 + Math.round(sev * 2)), data: { severity: sev } });
  for (let q = 0; q < 2; q++) {
    const c = q ? a : b; const o = q ? b : a; const z = sev * (q ? 0.8 : 1) * x.range(0.4, 1.3); const side = c.d > o.d ? 1 : -1;
    if (z > 0.18) { hit(S, c, z * 0.55); S.emit('damage', { car: c.idx, weight: 2 + (c.entry.isPlayer ? 2 : 0), data: { wing: c.damage.frontWing, floor: c.damage.floor } }); }
    if (x.chance(z * 0.22)) puncture(S, c);
    if (z > 0.75) { const out = x.chance(0.45); startError(S, c, out ? ERR.crash : ERR.spin, side, 0); if (out) c.dnfKind = 'collision'; } else if (z > 0.4 && x.chance(0.3)) startError(S, c, ERR.spin, side, 0);
  }
  S.control.onIncident(makeIncident(b, 'contact', sev, false, true, a.idx, fault));
}
export function puncture(S: Sim, c: Car): void {
  if (c.tyre.puncture) return; c.tyre.puncture = true; c.slow = 0.62; S.emit('puncture', { car: c.idx, weight: 3 + (c.entry.isPlayer ? 1 : 0) }); S.control.onIncident(makeIncident(c, 'puncture', 0.2, false, true));
  const s = bestSet(S, c); if (s && !c.pitRequest) c.pitRequest = { set: s, by: 'engineer', repairWing: c.damage.frontWing > 0.2 };
}
/** juego razonable para montar ya, según agua y lo que queda */
export function bestSet(S: Sim, c: Car): string | null {
  const w = S.weather.wetness; const kinds: TyreSet[] = w > 0.5 ? ['W', 'I'] : w > 0.12 ? ['I', 'W'] : c.usedKinds.has('H') ? ['M', 'H', 'S'] : ['H', 'M', 'S'];
  for (const k of kinds) { const s = c.tyreSets.filter((x) => x.kind === k && x.id !== c.tyre.set && !x.returned).sort((p, q) => p.wear - q.wear)[0]; if (s) return s.id; }
  return c.tyreSets.find((x) => x.id !== c.tyre.set && !x.returned)?.id ?? null;
}

const PU_FAIL = ['engine', 'battery', 'turbo', 'mguk', 'electrical', 'waterLeak']; const CAR_FAIL = ['gearbox', 'hydraulics', 'brakes', 'suspension', 'overheating'];
export function checkFail(S: Sim, c: Car): void {
  if (c.finished) return; if (c.puncAt < c.dist) { c.puncAt = 1e12; puncture(S, c); }
  if (c.damage.suspension > 0.85 && !c.failing && c.failAt > c.dist + 3000) { c.failAt = c.dist + 2000; c.failKind = 63; }
  if (c.failing || c.dist < c.failAt) return;
  const isPu = c.failKind < 62 - (c.entry.pu.reliability - 75) * 0.5; const list = isPu ? PU_FAIL : CAR_FAIL; const cause = list[c.failKind % list.length]!; const pl = c.entry.isPlayer ? 1 : 0;
  c.dnfCause = cause; c.failing = c.failKind % 5 < 3 ? 1 : 2; if (cause === 'engine' || cause === 'turbo') c.damage.engine = 1; if (cause === 'gearbox') c.damage.gearbox = 1; if (c.atk >= 0) endAttack(S, c);
  const data: SimEvent['data'] = { cause, limping: c.failing === 2 }; S.emit('mechanical', { car: c.idx, weight: Math.min(5, 3 + (c.pos <= 6 ? 1 : 0) + pl), data }); c.status = 'slowing';
  if (c.failing === 1) { const T = S.track; const i = nodeOf(S, c); const side = S.streams.incident.chance(0.5) ? 1 : -1; c.offT = side * ((side > 0 ? T.wl[i]! : T.wr[i]!) + 2) - T.rl[i]!; S.control.onIncident(makeIncident(c, 'mechanical', 0.4, false, false)); }
  else { c.slow = 0.75; c.wantIn = true; }
}
export function stopCar(S: Sim, c: Car, kind: NonNullable<Car['dnfKind']>, cause: string, sev: number): void {
  const k = c.dnfKind === 'collision' ? 'collision' : kind; S.act.retire(c.idx, k, cause); c.zone = Z.stopped; c.status = 'stopped'; c.v = 0; c.throttle = 0; c.brake = 0; c.ax = 0; c.ay = 0;
  if (kind === 'crash') S.emit('crash', { car: c.idx, weight: 5, data: { severity: sev } }); S.control.onIncident(makeIncident(c, kind === 'mechanical' ? 'stopped' : 'crash', sev, true, false));
}
