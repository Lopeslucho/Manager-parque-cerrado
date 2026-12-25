/**
 * Tanda de carreras con diagnóstico, una línea JSON por carrera (se puede cortar y seguir; después se resume con engine-sum).
 * Uso: engine-batch.ts <salida.jsonl> [semillas: 1-3] [circuitos] [--wet]
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { calib, circuitIds } from './common';
import { raceConfig } from './strat-common';
import { avg, med, netOvertakes } from './engine-metrics';
import { Session } from '../../src/core/engine/session';
import { PASS_FIT, TUNE } from '../../src/core/engine/tune';
Object.assign(TUNE, JSON.parse(process.env.TUNE ?? '{}')); Object.assign(PASS_FIT, JSON.parse(process.env.PASS_FIT ?? '{}')); // probar perillas sin tocar el motor

const args = process.argv.slice(2).filter((a) => !a.startsWith('--')); const wet = process.argv.includes('--wet'); const out = args[0]!;
const [a, b] = (args[1] ?? '1-3').split('-').map(Number) as [number, number]; const ids = args[2] ? args[2].split(',') : circuitIds(); writeFileSync(out, '');
const n = (x: number, d = 3): number => +x.toFixed(d);
for (let seed = a; seed <= (b ?? a); seed++) for (const id of ids) {
  const cfg = raceConfig(id, { seed, weatherSeed: seed, dry: !wet }); let qms = 0;
  // --q: la grilla sale de la clasificación simulada (así «gana la pole» mide el motor entero y no la grilla de prueba)
  if (process.argv.includes('--q')) { const t0 = process.cpuUsage().user; const Q = new Session(raceConfig(id, { kind: 'Q', seed, weatherSeed: seed, dry: !wet })); Q.runToEnd(); Q.result().classification.forEach((c, i) => { cfg.entries[c.idx]!.gridPos = i + 1; }); qms = (process.cpuUsage().user - t0) / 1000; }
  const c0 = process.cpuUsage().user; const ss = new Session(cfg); const S = ss.sim; for (const c of S.cars) c.auto = true; S.skipPre();
  // tiempo a la par por causa, en s·par; pases por causa; quién vuelve a pasar enseguida
  const par: Record<string, number> = {}; const pas: Record<string, number> = {}; const cont: Record<string, number> = {}; const sep: Record<string, number> = {}; const lastAtk = new Map<number, number>(); const lastOv = new Map<number, number>(); let back = 0; let evi = 0; const L = S.track.L; const add = (o: Record<string, number>, k: string, v = 1): void => { o[k] = (o[k] ?? 0) + v; };
  const why = (x: number, y: number): string => { // x quiere pasar a y
    const X = S.cars[x]!; const Y = S.cars[y]!; if (S.t - S.phaseT < 18 || S.lap <= 1) return 'largada'; if (S.t - S.raceStart > 60 && S.t - S.phaseT < 60) return 'relanzamiento'; if (Y.slow || Y.failing || Y.errKind >= 2 || X.slow || X.errKind >= 2) return 'problema'; if (Math.abs(X.dist - Y.dist) > L * 0.5) return 'doblado';
    if (X.atk === y) return X.atkWin === 1 ? 'ataque' : 'intento'; if (Y.atk === x) return Y.atkWin === 1 ? 'ataque' : 'intento'; if (S.t - Math.max(lastAtk.get(x * 32 + y) ?? -99, lastAtk.get(y * 32 + x) ?? -99) < 8) return 'despues'; if (X.cap < 0.95 || Y.cap < 0.95) return 'neutral'; return 'sin';
  };
  const plan0 = (): number => avg(S.cars.map((c) => (c.plan ? c.plan.stints.length - 1 : 0))); while (S.phase !== 'running') S.step(); const planned = plan0(); let maxOverlap = 0; let overlapT = 0;
  while (!S.done && S.tick < 200000) {
    if (S.t > 14000 && !S.busy) { console.log('TRABADA', id, seed, S.phase, 'vuelta', S.lap, S.cars.filter((c) => c.zone === 2 || c.zone === 3).map((c) => `${c.idx} z${c.zone} v${c.v.toFixed(1)} s${c.s.toFixed(0)} d${c.d.toFixed(1)} ${c.status} ph${c.pitPhase} atk${c.atk}/${c.atkWin} e${c.errKind} f${c.failing} slow${c.slow} cap${c.cap.toFixed(2)} pos${c.pos}`).join('\n  ')); break; }
    S.step(); for (const c of S.cars) if (c.atk >= 0) lastAtk.set(c.idx * 32 + c.atk, S.t);
    if (S.phase === 'running' && S.raceStart > 0) for (let q = 0; q < S.nRing; q++) { const B = S.cars[S.ring[q]!]!; const A = S.cars[S.ring[(q + 1) % S.nRing]!]!; if (A === B || A.zone !== 2 || B.zone !== 2) continue; let g = A.s - B.s; if (g < 0) g += L; if (g < 5.4) { add(par, why(B.idx, A.idx), 0.1); const ov = 1.9 - Math.abs(A.d - B.d); if (ov > 0 && g < 5.1) { overlapT += 0.1; if (ov > maxOverlap) maxOverlap = ov; } } }
    for (; evi < S.events.length; evi++) { const e = S.events[evi]!; if (e.type === 'overtake') { const x = e.car!; const y = e.other!; add(pas, why(x, y)); if (S.t - (lastOv.get(y * 32 + x) ?? -99) < 40) back++; lastOv.set(x * 32 + y, S.t); } else if (e.type === 'contact') add(cont, why(e.car!, e.other!)); }
  }
  const whyStop: Record<string, number> = {}; for (const e of S.events) if (e.type === "message" && e.data?.textKey === "radio.box") add(whyStop, String(e.data.why)); void sep; const ms = (process.cpuUsage().user - c0) / 1000; const r = ss.result(); const cl = r.classification; const w = cl[0]!; const pole = cfg.circuit.refPole; const fin = cl.filter((c) => c.status === 'finished'); const dnf = cl.filter((c) => c.status === 'dnf'); const green = w.lapTimes.slice(4).filter((x) => x < med(w.lapTimes) * 1.03);
  const ev = (t: string): number => r.events.filter((e) => e.type === t).length; const pens: Record<string, number> = {}; for (const e of r.events) if (e.type === 'penalty') add(pens, String(e.data?.offence ?? e.data?.reason ?? e.data?.textKey ?? '?')); const last = (k: number): number => (cl[k]!.lapsDown ? cl[k]!.lapsDown * med(w.lapTimes) + cl[k]!.gap : cl[k]!.gap);
  const kinds: Record<string, number> = {}; for (const c of cl) for (const t of c.stints) add(kinds, t.kind, t.to - t.from + 1); const stopLaps = cl.map((c) => c.stints.slice(1).map((s) => s.from - 1)); const scEv = r.events.filter((e) => e.type === 'scStart' || e.type === 'vscStart').map((e) => [e.type === 'scStart' ? 'sc' : 'vsc', e.lap]);
  const l1 = S.cars.filter((c) => c.positions.length); const row = { id, seed, wet, ov: n(netOvertakes(r), 1), ev: ev('overtake'), back, par, pas, cont, overlapT: n(overlapT, 1), maxOverlap: n(maxOverlap, 2), dnf: dnf.length, acc: dnf.filter((c) => c.dnfKind === 'crash' || c.dnfKind === 'collision').length, stops: n(avg(fin.map((c) => c.stops)), 2), planned: n(planned, 2), why: whyStop, sc: r.sc, vsc: r.vsc, red: r.red, pens, clean: n((med(green) / pole - 1) * 100, 2), fl: n((r.fastest!.time / pole - 1) * 100, 2),
    win1: w.gridPos === 1 ? 1 : 0, wgrid: w.gridPos, pos: n(avg(fin.map((c) => Math.abs(c.pos - c.gridPos))), 2), v1: n(avg(l1.map((c) => Math.abs(c.positions[0]! - c.entry.gridPos!))), 2), led1: S.cars.find((c) => c.entry.gridPos === 1)!.positions[0] === 1 ? 1 : 0, lead: r.leaders.length - 1, g2: cl[1]!.gap, p10: n(last(9), 1), pl: n(last(fin.length - 1), 1), cont_n: ev('contact'), dmg: ev('damage'), punc: ev('puncture'), spin: ev('spin'), wide: ev('offTrack'), lock: ev('lockup'), pitErr: ev('pitError'), tob: ev('teamOrderObeyed'), dec: ev('decision'), kinds, stopLaps, scEv, plank: n(Math.max(...cl.map((c) => c.plank ?? 0)), 2), dsq: cl.filter((c) => c.status === 'dsq').length, dur: n(r.duration, 0), who: cl.filter((c) => c.status === 'finished').slice(0, 10).map((c) => c.driverId), fin: [...cl].sort((a, b) => a.gridPos - b.gridPos).map((c) => (c.status === 'finished' ? c.pos : 0)), ms: n(ms, 0), qms: n(qms, 0), ghost: n((S.cars.find((c) => c.entry.gridPos === 1)!.ghost / Math.min(...S.cars.map((c) => c.ghost)) - 1) * 100, 2), wghost: n((S.cars[w.idx]!.ghost / Math.min(...S.cars.map((c) => c.ghost)) - 1) * 100, 2), rain: r.weatherSummary.rainShare };
  appendFileSync(out, JSON.stringify(row) + '\n');
}
void calib;
