/**
 * Peleas. La decisión de atacar y su resultado son probabilísticos (ritmo, habilidad, circuito, energía);
 * la ejecución es física: el atacante cambia de carril, frena más tarde, quedan lado a lado y se resuelve en la curva.
 */
import { CAR_LEN, ERR, Z, type Car } from './car';
import { DT, type Sim } from './sim';
import { TUNE } from './tune';

const LANE = 2.55; // separación lateral entre ejes de los autos cuando van a la par

export function endAttack(S: Sim, c: Car): void {
  if (c.atk >= 0) { const a = S.cars[c.atk]!; if (a.defBy === c.idx) { a.defBy = -1; if (a.atk < 0 && !a.errKind) a.offT = 0; } c.atk = -1; c.battleWith = -1; }
  c.atkWin = 0; c.offT = 0; c.push = 0;
}
/** distancia en tiempo (s) al paragolpes del de adelante, a la velocidad media de los dos */
export const timeGap = (gap: number, v: number, va: number): number => (gap - CAR_LEN - 1.2) / (0.5 * (v + va) + 1);
/** azar parejo 0-1 que depende sólo de sus dos números: no gasta flujo ni se guarda */
const u01 = (a: number, b: number): number => { let h = Math.imul(a ^ Math.imul(b, 0x9e3779b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** separación en segundos que busca quien va en fila sin atacar. Va y viene: se acerca para intentar y después se descuelga para enfriar gomas. En la raya, los trenes de 2023-26 ruedan entre 0,2 y 1 s */
export function headway(S: Sim, c: Car): number {
  const x = (c.dist / S.track.L) * 1.7, k = Math.floor(x), f = x - k, a = (S.cfg.seed | 0) + c.idx * 977, u = u01(a, k) * (1 - f) + u01(a, k + 1) * f;
  const h = TUNE.headMin + (TUNE.headMax - TUNE.headMin) * u - (c.entry.aggression - 60) * 0.0015 + (c.fight === 'safe' ? 0.3 : c.fight === 'aggressive' ? -0.06 : 0) + Math.min(0.5, S.weather.wetness * 1.2);
  return S.lap <= 1 ? h * 0.6 : S.lap === 2 || S.t - S.phaseT < 90 ? h * 0.8 : h;
}
/** win: 1 = la maniobra sale, 2 = queda en intento. len: metros que dura. brakeAt: distancia de carrera de la frenada donde se define (0 = pase a un auto lento o doblado) */
export function startAttack(S: Sim, c: Car, a: Car, win: number, side: number, len: number, yields: boolean, brakeAt = 0): void {
  if (c.atk >= 0) endAttack(S, c);
  c.atkA = brakeAt ? 0 : 1.6; c.atkD = brakeAt; c.atk = a.idx; c.atkWin = win; c.atkSide = side || 1; c.atkLeft = len; c.clearT = len * 0.42; c.push = win === 1 ? 0.012 : 0;
  a.defBy = c.idx; a.yielded = yields ? 1 : 0; c.battleWith = S.isRace ? a.idx : -1; if (a.defSide) { a.offT = 0; a.defSide = 0; }
}

/** maniobra en curso: se sostiene hasta sacarle un auto de ventaja, quedarse sin espacio o equivocarse */
export function attackStep(S: Sim, c: Car, i: number, noOv: boolean): void {
  const T = S.track; const a = S.cars[c.atk]!; let gap = a.s - c.s; if (gap > T.L / 2) gap -= T.L; else if (gap < -T.L / 2) gap += T.L; c.atkLeft -= c.v * DT;
  if (noOv || c.errKind || a.zone !== Z.track || gap < -(CAR_LEN + 2.4) || gap > 90 || (c.atkLeft < 0 && (c.atkWin !== 1 || gap > 2 || c.atkLeft < -350))) { endAttack(S, c); return; }
  if (gap < -(CAR_LEN + 0.8)) { c.offT = 0; return; }
  // ritmo de acercamiento: lo que falta para llegar a la par en la frenada, hasta un máximo creíble (rebufo + energía); la energía sale de su batería
  if (c.atkD > 0) {
    const left = c.atkD - c.dist; c.atkA = 0;
    if (left > 0 && gap > -1 && (c.atkWin === 1 || c.atkLeft > c.clearT)) { const tr = left / Math.max(20, c.v) + 0.7; const need = (2 * (gap + (c.atkWin === 1 ? 1.5 : -4) - (c.v - a.v) * tr)) / (tr * tr) + a.ax; c.atkA = Math.max(-20, need); }
  }
  // a la par: se reparten la pista a los dos lados de la línea de carrera, los dos se dejan un auto de ancho
  if (gap < CAR_LEN + 1.5) {
    const m = 1.15 + LANE / 2; const rl = T.rl[i]!; const mid = Math.max(-T.wr[i]! + m, Math.min(T.wl[i]! - m, rl)); const w = (LANE / 2) * c.atkSide; c.offT = mid + w - rl; if (a.atk < 0 && !a.errKind && !a.failing) a.offT = mid - w - rl;
    if (c.atkWin !== 1 && c.atkLeft < c.clearT && gap > CAR_LEN + 0.8) c.offT = 0; return;
  }
  // carril del ataque: al costado del rival; si no entra por ahí y todavía está atrás, cambia de lado
  const wl = T.wl[i]! - 1.15; const wr = -(T.wr[i]! - 1.15); let tgt = a.d + c.atkSide * LANE;
  if (tgt > wl || tgt < wr) { if (gap > 9 && c.atkLeft > c.clearT) { c.atkSide = -c.atkSide; tgt = a.d + c.atkSide * LANE; } tgt = tgt > wl ? wl : tgt < wr ? wr : tgt; }
  // intento fallido: en la segunda mitad afloja y vuelve a la fila si ya no está a la par
  c.offT = gap > 14 + Math.max(0, c.v - a.v) * 3.2 || (c.atkWin !== 1 && c.atkLeft < c.clearT && gap > CAR_LEN + 0.8) ? 0 : tgt - T.rl[i]!;
}

/** se llama cada tick con el auto inmediato de adelante a tiro */
export function fight(S: Sim, c: Car, a: Car, gap: number, i: number, noOv: boolean): void {
  const T = S.track; const L = T.L; const r = S.streams.fight;
  if (noOv || c.zone !== Z.track || a.zone !== Z.track || c.errKind) return;
  c.battleWith = gap < c.v * 1.05 && S.isRace && a.dist > c.dist && a.dist - c.dist < L * 0.5 ? a.idx : -1;
  // auto muy lento adelante (avería, trompo, vuelta de calentamiento, orden de equipo): esquivar donde haya lugar
  const slowA = a.slow > 0 || (a.errKind >= ERR.wide && a.errT > 0) || a.failing > 0 || (S.t - S.phaseT < 18 ? a.v < c.v - 8 && a.v < c.v * 0.72 && S.t - S.phaseT < 7 /* se quedó en la largada; en la primera frenada que el de adelante venga más lento es lo normal */ : a.v < 0.6 * a.cap * T.vRef(a.s)) || a.swapTo === c.idx || (!S.isRace && a.lapType !== 'push' && c.lapType === 'push') || (S.busy && S.control.sc.active && S.control.sc.mayUnlap.has(c.idx) && !S.control.sc.mayUnlap.has(a.idx));
  if (!S.isRace && a.giveWay && (gap > 14 || Math.abs(a.d - c.d) > 1.95)) return; // ya le está dejando la línea
  if (slowA) { if (gap < 16 + (c.v - a.v) * 2.2 + c.v * 0.25) startAttack(S, c, a, 1, a.d > 0 ? -1 : 1, 420, true); return; }
  const lapped = S.isRace && a.dist < c.dist - L * 0.4;
  // al que pierden una vuelta le muestran azul: deja pasar en la primera recta o frenada razonable
  if (lapped) { const k = T.corner[i]!; if (gap < 12 + c.v * 0.85 && c.atkCorner !== k && Math.abs(T.kr[i]!) < 0.006) { c.atkCorner = k; if (r.chance(0.8)) { startAttack(S, c, a, 1, a.d > 0 ? -1 : 1, 420 + gap * 4, true); a.yielded = 2; } } return; }
  // una decisión por curva, desde que empieza la recta que lleva a la frenada: tiene que dar el tiempo para ponerse a la par
  const ci = T.ovC[i]!; if (ci < 0 || c.atkCorner === ci) return; const co = T.corners[ci]!; let db = co.brakeS - c.s; if (db < -L * 0.5) db += L;
  const tg = timeGap(gap, c.v, a.v); if (tg > TUNE.reachT) return; let tb = T.tRef(co.brakeS) - T.tRef(c.s); if (tb < 0) tb += T.lapRef; tb += co.brakeLen / Math.max(20, (co.vEntry + co.vApex) / 2) * 0.6;
  const acc = (2.2 * (Math.max(0, tg) * co.vEntry + CAR_LEN + 1)) / (tb * tb); if (acc > TUNE.passAcc) return;
  if (tb > 6.5) return; c.atkCorner = co.i;
  if (S.isRace && S.t - S.phaseT < 12) return;
  if (!S.isRace || (a.team === c.team && (c.noMate || (S.teamOrder === 'hold' && c.entry.isPlayer)))) return;
  const A = c.entry.attrs; const D = a.entry.attrs; /* la energía que cada uno gasta en esta vuelta es ritmo: atacar a uno que recarga es la jugada de 2026, y el que ataca se queda sin nada */ const adv = Math.max(-3, Math.min(S.advMax, a.estPace - c.estPace + TUNE.passMJ * S.cal.perMJ * (c.net - a.net)));
  const fm = c.fight === 'aggressive' ? 1.35 : c.fight === 'safe' ? 0.6 : 1; const dm = a.fight === 'aggressive' ? 0.82 : a.fight === 'safe' ? 1.3 : 1;
  const energy = (c.overtakeMode ? 1.35 : 1) * (1 + 0.5 * (c.soc - a.soc)) * (a.overtakeMode ? 0.8 : 1) * (a.ersMode === 'defend' && a.charge > 0.08 ? 0.75 : 1);
  const skill = 1 + (A.overtaking - D.defending) * TUNE.passSkill + (c.entry.aggression - 60) * 0.004;
  const p = Math.min(0.93, TUNE.passK * co.opp * S.ovF * Math.exp(TUNE.passAdv * adv) * skill * fm * dm * (1.2 - tg / TUNE.reachT) * energy * (S.lap <= 1 ? TUNE.lap1Pass : 1) * (c.lostTo === a.idx && S.t < c.lostT + 100 ? S.repass : 1) * (S.weather.wetness > 0.1 ? 1.25 : 1));
  const x = r.float();
  if (x < p) startAttack(S, c, a, 1, r.chance(0.8) ? co.dir : -co.dir, db + co.brakeLen + 230, false, c.dist + db);
  else if (x < p + TUNE.attemptExtra * p * (1 - p) + 0.004 * fm) startAttack(S, c, a, 2, r.chance(0.65) ? co.dir : -co.dir, db + co.brakeLen + 120, false, c.dist + db);
  else if (gap < 5 + c.v * 0.25 && a.fight !== 'safe' && a.defBy < 0) { a.defSide = co.dir; a.offT = co.dir * 1.5; a.clearT = S.t + 1.6; } // tapa el interior
}

/** cada 1/20 de vuelta: limpia estados de pelea y detecta el modo adelantamiento (una vez por vuelta) */
export function markLogic(S: Sim, c: Car): void {
  const L = S.track.L;
  if (c.defSide && (S.t > c.clearT || c.defBy >= 0)) { c.defSide = 0; c.offT = 0; }
  if (c.atk < 0 && !c.defSide && !c.giveWay && c.errKind === 0 && c.failing !== 1 && c.rejoin < S.t) c.offT = 0;
  if (!S.isRace) return;
  let g = c.s - S.track.geom.overtakeDetect; if (g < 0) g += L; const key = c.lap * 2 + 1;
  if (g < S.markLen * 5.5 && c.decided !== key) {
    c.decided = key; const ok = S.control.overtakeModeEnabled && !S.busy && c.pos > 1 && c.gapAhead > 0 && c.gapAhead < S.cfg.rules.overtakeGapS;
    c.overtakeArmed = ok; c.overLeft = ok ? S.superJ : 0;
  }
}
/** gasta el extra de energía mientras el rival siga a tiro */
export function modeOvertake(S: Sim, c: Car): void {
  if (!S.control.overtakeModeEnabled || S.busy) { c.overtakeArmed = false; c.overtakeMode = false; return; }
  if (!c.overtakeArmed) { c.overtakeMode = false; return; }
  if (c.overLeft <= 0) { c.overtakeArmed = false; c.overtakeMode = false; return; }
  const was = c.overtakeMode;
  if (c.autoOvertake && c.gapAhead < 1.4 && c.soc > 0.08) c.overtakeMode = true; else if (c.gapAhead > 2.2 || !c.autoOvertake) c.overtakeMode = false;
  if (c.overtakeMode && !was) S.emit('overtakeModeUsed', { car: c.idx, weight: 1 });
}
