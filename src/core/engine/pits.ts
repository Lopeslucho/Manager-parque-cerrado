/** Calle de boxes: entrada, límite, cajón, doble parada con espera, salida a pista; garaje en prácticas; fila con bandera roja. */
import { CAR_LEN, ERR, Z, type Car } from './car';
import { endAttack } from './fight';
import { bestSet } from './incidents';
import { DT, GEAR, PASS, type Sim } from './sim';

/** pitPhase: 0 entrando al cajón, 1 detenido en el cajón, 2 saliendo o de paso, 4 fila de bandera roja, 5 esperando para largar desde boxes */
export const canPit = (S: Sim, c: Car): boolean => !c.finished && (S.control.pitOpen || S.control.redFlag !== null || c.failing > 0 || c.tyre.puncture) && c.failing !== 1 && c.errKind < ERR.wide;

/** velocidad máxima en pista para llegar al límite de la calle */
export function pitApproach(S: Sim, c: Car): number {
  const T = S.track; let d = T.pitEntryS - c.s; if (d < 0) d += T.L; if (d > 400 || !canPit(S, c)) return 1e9;
  return Math.sqrt(S.vPit * S.vPit + 2 * 24 * Math.max(0, d + T.geom.pit.limitS0 - 3));
}
export function tryPitEntry(S: Sim, c: Car, old: number): void {
  const L = S.track.L; const e = S.track.pitEntryS; const k = Math.floor((c.dist - e) / L); if (k === Math.floor((old - e) / L) || !canPit(S, c)) return;
  if (c.atk >= 0) endAttack(S, c); c.entryDist = k * L + e; c.zone = Z.pit; c.pitS = c.dist - c.entryDist; c.status = 'pitEntry'; c.pitPhase = 0; c.pitIn = S.t; c.offT = 0; c.pitErr = 0; c.boxDur = -1;
  // drive-through o stop&go: se cumple sin tocar el auto
  if (S.isRace && !c.pitRequest && !c.failing && S.control.mustPit(c.idx)) { const s = S.control.pitServe(c.idx); if (s && s.kind === 'driveThrough') c.pitPhase = 2; else if (s) c.boxDur = s.addS; }
  if (S.control.redFlag && S.isRace && !c.failing) { c.pitPhase = 4; c.queue = S.redQueue++; }
  if (S.isRace) { S.emit('pitIn', { car: c.idx, weight: 1 + (c.entry.isPlayer ? 2 : 0) }); S.control.onPitEntry(c.idx); }
}
export function drivePit(S: Sim, c: Car): void {
  const pit = S.track.geom.pit; const vL = S.vPit; const ps = c.pitS; const ph = c.pitPhase; const box = pit.boxS[c.team % pit.boxS.length]!;
  if (ph === 1) { inBox(S, c); return; }
  if (ph === 5) { if (S.phase === 'running' && S.t > S.phaseT + 6 && pitClear(S, c)) { c.pitPhase = 2; c.status = 'pitExit'; if (!c.lapStart) c.lapStart = S.raceStart; c.secT = S.t; } return; }
  let vt = ps < pit.limitS0 ? Math.sqrt(vL * vL + 2 * 28 * (pit.limitS0 - ps)) : ps < pit.limitS1 ? vL : 95;
  if (ph === 0) {
    const busy = S.boxBusy[c.team]! >= 0 && S.boxBusy[c.team] !== c.idx; const rem = (busy ? box - 6.4 : box) - ps; vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * 8.5 * rem)));
    if (rem < 0.25) { if (busy) vt = 0; else { c.v = 0; stopInBox(S, c); return; } }
  } else if (ph === 4) { const rem = pit.limitS1 - 6 - 7.5 * c.queue - ps; vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * 5 * rem))); if (rem < 0.3) { c.v = 0; c.status = 'pitBox'; c.throttle = 0; return; } }
  for (const o of S.cars) { // fila en la calle rápida
    if (o === c || o.zone !== Z.pit || o.pitPhase === 1 || o.pitPhase === 5) continue; const g = o.pitS - ps;
    if (g > 0 && g < 40 && !(o.pitPhase === 0 && o.team !== c.team && o.v < 6)) vt = Math.min(vt, Math.max(0, o.v + (g - CAR_LEN - 1.6) / 0.6));
  }
  const v = c.v; const acc = v < vL + 1 ? 11 : 12 - Math.max(0, v - 40) * 0.14; const nv = v < vt ? Math.min(vt, v + acc * DT) : Math.max(0, vt, v - 34 * DT); const a = (nv - v) / DT;
  c.ax += (a - c.ax) * 0.6; c.ay = 0; c.brake += ((a < 0 ? Math.min(1, -a / 40) : 0) - c.brake) * 0.6; c.throttle += ((a > 0 ? 0.6 : nv > 0 ? 0.15 : 0) - c.throttle) * 0.5; c.v = nv; c.pitS = ps + (v + nv) * 0.5 * DT; c.yaw *= 0.8; c.steer *= 0.8; c.ersKW = 0;
  const kmh = nv * 3.6; let r = kmh * GEAR[c.gear]!; if (r > 10500 && c.gear < 8) r = kmh * GEAR[++c.gear]!; else if (r < 6000 && c.gear > 1) r = kmh * GEAR[--c.gear]!; c.rpm += (Math.max(4500, r) - c.rpm) * 0.5; c.fuelKg = Math.max(0, c.fuelKg - 0.0009);
  pitMap(S, c); if (S.isRace && S.phase === 'running') c.cPit += DT * (1 - Math.min(1, ((nv / pit.lengthM) * S.pitSpan) / Math.max(20, S.track.vRef(c.s))));
  if (c.pitS >= pit.lengthM) leavePit(S, c);
}
/** traduce el avance en la calle a distancia de carrera: marcas, sectores y meta se cruzan también por boxes */
export function pitMap(S: Sim, c: Car): void {
  const old = c.dist; const L = S.track.L; c.dist = c.entryDist + (c.pitS / S.track.geom.pit.lengthM) * S.pitSpan; c.s = S.wrap(c.dist);
  const mk = Math.floor(c.dist / S.markLen); if (mk !== c.mark) { c.mark = mk; if (mk >= 0) S.pass[c.idx * PASS + (mk % PASS)] = S.t; }
  const se = S.track.sectorOf(c.s); if (se !== c.secI) S.sectorDone(c, se, 1);
  const k = Math.floor(c.dist / L); if (k !== Math.floor(old / L) && k >= 1 && (S.isRace ? k > c.lapTimes.length : c.lapType === 'in')) S.line(c, S.t);
}
function stopInBox(S: Sim, c: Car): void {
  if (!S.isRace || c.failing) { toGarage(S, c); return; }
  const r = S.streams.pit; const e = c.entry.crew; c.pitPhase = 1; c.status = 'pitBox'; S.boxBusy[c.team] = c.idx;
  if (c.boxDur >= 0) { c.boxT = S.t + c.boxDur; c.pitErr = -1; return; }
  const serve = S.control.pitServe(c.idx); if (serve?.kind === 'stopGo') { c.boxT = S.t + serve.addS; c.pitErr = -1; return; }
  let w = Math.max(1.75, r.normal(e.stopMean - 0.12, e.stopSigma * 0.8) + (r.chance(0.18) ? Math.abs(r.normal(0, e.stopSigma * 1.6)) : 0)); let err = 0; if (r.chance(e.errorProb)) { err = r.range(1.6, 7.5); w += err; }
  const q = c.pitRequest; if (q?.repairWing && c.frontWingSpares > 0) w = Math.max(w, r.range(7.5, 10.5)); else if (q?.wingAdjust) w += 0.15;
  c.boxDur = w; c.boxT = S.t + (serve?.addS ?? 0) + w; c.pitErr = err;
}
/** pitErr mientras está detenido: ≥0 trabajando (s perdidos por error), -1 listo, -2 esperando hueco */
function inBox(S: Sim, c: Car): void {
  c.v = 0; c.ax = 0; c.throttle = 0; c.brake = 1; c.rpm += (4500 - c.rpm) * 0.2; if (S.phase === 'running') c.cPit += DT; if (S.t < c.boxT) return;
  if (c.pitErr >= 0) {
    const q = c.pitRequest; S.mount(c, q?.set ?? bestSet(S, c) ?? c.tyre.set, c.lap); c.stops++; c.slow = 0; if (q?.repairWing && c.frontWingSpares > 0) { c.frontWingSpares--; c.damage.frontWing = 0; }
    if (q?.wingAdjust) { c.setup.frontWing = Math.max(0, Math.min(100, c.setup.frontWing + q.wingAdjust)); S.rebuild(c); }
    c.pitTimes.push(Math.round(c.boxDur * 100) / 100); c.pitRequest = null; c.pitPlanned = false; const w = c.entry.isPlayer ? 3 : c.pos <= 6 ? 2 : 1;
    S.emit('pitStop', { car: c.idx, weight: w, data: { time: c.boxDur, kind: c.tyre.kind, compound: c.tyre.compound ?? '' } }); if (c.pitErr > 0) S.emit('pitError', { car: c.idx, weight: w + 1, data: { lost: c.pitErr } }); c.pitErr = -1;
  }
  if (!pitClear(S, c)) {
    if (c.pitErr === -2) return; c.pitErr = -2; if (!S.streams.pit.chance(0.03)) return;
    const o = S.cars.find((x) => x !== c && x.zone === Z.pit && x.pitPhase !== 1 && x.pitS < c.pitS && x.pitS > c.pitS - 30); if (!o) return; S.control.onUnsafeRelease(c.idx, o.idx);
  }
  c.pitPhase = 2; c.status = 'pitExit'; c.boxDur = -1; if (S.boxBusy[c.team] === c.idx) S.boxBusy[c.team] = -1;
}
function pitClear(S: Sim, c: Car): boolean {
  for (const o of S.cars) if (o !== c && o.zone === Z.pit && o.pitPhase !== 1 && o.pitPhase !== 5 && !(o.pitPhase === 0 && o.team === c.team)) { const g = c.pitS - o.pitS; if (g > -5 && g < Math.max(9, o.v * 1.35)) return false; } return true;
}
function leavePit(S: Sim, c: Car): void {
  const T = S.track; c.zone = Z.track; c.pitS = -1; c.dist = c.entryDist + S.pitSpan; c.s = S.wrap(c.dist); c.status = S.isRace ? 'track' : 'outLap'; c.wantIn = false; const i = Math.min(T.n - 1, (c.s / T.ds) | 0);
  const sd = T.geom.pit.side === 'L' ? 1 : -1; c.d = sd * ((sd > 0 ? T.wl[i]! : T.wr[i]!) - 1.3); c.off = c.d - S.rlAt(c.s); c.offV = 0; c.offT = c.off; c.rejoin = S.t + 2.2; c.cornerI = S.cornerAt(c.s); c.mark = Math.floor(c.dist / S.markLen); c.cap = 1; c.atkCorner = -1;
  if (S.isRace) { S.emit('pitOut', { car: c.idx, weight: 1 + (c.entry.isPlayer ? 1 : 0), data: { pos: c.pos } }); S.control.onPitExit(c.idx); }
}
export function toGarage(S: Sim, c: Car): void {
  c.v = 0; c.zone = Z.garage; c.status = 'garage'; c.pitPhase = 0; c.throttle = 0; c.brake = 0; c.ax = 0; c.pitS = -1; if (c.failing) { S.act.retire(c.idx, c.dnfCause === 'retired' ? 'retired' : 'mechanical', c.dnfCause ?? 'engine'); return; }
  const old = c.tyreSets.find((x) => x.id === c.tyre.set); if (old) { old.wear = c.tyre.wear; old.ageLaps = c.tyre.age; } c.run = null; c.wantIn = false; c.lapType = 'in';
  S.setup.onRunDone(c.idx); S.planner.onRunDone(c.idx); S.emit('runDone', { car: c.idx, weight: c.entry.isPlayer ? 2 : 1 });
}
