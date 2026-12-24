/**
 * Informe de calibración del motor. Uso:
 *   npx tsx tools/balance/engine-report.ts race [semillas=3] [circuito,circuito…]   estadísticas de carrera contra 2026 real
 *   npx tsx tools/balance/engine-report.ts pole [circuitos]                          vuelta de clasificación simulada contra refPole
 *   npx tsx tools/balance/engine-report.ts wear [circuitos]                          degradación por compuesto
 * Con WET=1 no se fuerza carrera seca.
 */
import { calib, circuit, circuitIds } from './common';
import { raceConfig } from './strat-common';
import { Session } from '../../src/core/engine/session';
import type { SessionResult } from '../../src/core/types/session';
import { cleanLap, engineTables, fuelTimePerKg } from '../../src/core/engine/pace';
import { tyrePace, tyreWearPerLap } from '../../src/core/engine/tyres';

const [mode = 'race', a1, a2] = process.argv.slice(2);
const f = (x: number, d = 1, w = 6): string => x.toFixed(d).padStart(w);
const avg = (x: number[]): number => (x.length ? x.reduce((p, q) => p + q, 0) / x.length : 0);
const med = (x: number[]): number => { const s = [...x].sort((p, q) => p - q); return s.length ? s[s.length >> 1]! : 0; };
type RealRace = { circuit: string; pole: number; overtakes: number; dnf: { type: string }[]; stopsAvg: number; leadChanges: number; cleanVsPolePct: number; fastestLap: { t: number }; race: string };
const real = new Map((calib.races as unknown as RealRace[]).map((r) => [r.circuit, r]));

/** cambios netos de orden entre cruces de meta, sin contar vuelta 1, boxes ni autos con problemas (igual que calib2026) */
export function netOvertakes(r: SessionResult): number {
  const cars = r.classification.map((c) => { let t = 0; const cum = c.lapTimes.map((x) => (t += x)); const pit = new Set<number>(); c.stints.slice(1).forEach((s) => { pit.add(s.from - 1); pit.add(s.from); }); return { cum, pit, lt: c.lapTimes }; });
  const n = Math.max(...cars.map((c) => c.cum.length)); let ov = 0;
  // sólo vueltas verdes: con SC, VSC o roja el orden cambia por dirección de carrera, no por pases
  const ms = Array.from({ length: n }, (_, l) => med(cars.filter((c) => c.lt.length > l).map((c) => c.lt[l]!))); const ref = med(ms) * 1.07; let green = 0;
  for (let l = 1; l < n; l++) {
    const m = ms[l]!; if (m > ref || ms[l - 1]! > ref) continue; green++;
    const ok = cars.filter((c) => c.cum.length > l && !c.pit.has(l) && !c.pit.has(l + 1) && c.lt[l]! < m * 1.12);
    for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) if ((ok[i]!.cum[l - 1]! - ok[j]!.cum[l - 1]!) * (ok[i]!.cum[l]! - ok[j]!.cum[l]!) < 0) ov++;
  }
  return green ? (ov * n) / green : 0; // llevado a la distancia completa, como calib2026
}

if (mode === 'race') {
  const seeds = Number(a1 ?? 3); const ids = a2 ? a2.split(',') : circuitIds(); const all: Record<string, number[]> = {}; const push = (k: string, v: number): void => { (all[k] ??= []).push(v); };
  console.log('circuito        ov(real) ev   dnf acc  stops(r)  sc vsc red  pen clean%(r) fl%(r)  gan→2  P10   P20  win1  ms  part%neum'); const kinds: Record<string, number> = {};
  for (const id of ids) {
    const R = real.get(id); const acc: Record<string, number[]> = {}; const p = (k: string, v: number): void => { (acc[k] ??= []).push(v); push(k, v); };
    for (let s = 1; s <= seeds; s++) {
      const cfg = raceConfig(id, { seed: s, weatherSeed: s, dry: process.env.WET !== '1' }); const c0 = process.cpuUsage().user; const S = new Session(cfg); S.runToEnd(); const ms = (process.cpuUsage().user - c0) / 1000; const r = S.result(); const cl = r.classification; const w = cl[0]!;
      const pole = cfg.circuit.refPole; const green = w.lapTimes.slice(4).filter((x) => x < med(w.lapTimes) * 1.03); p('ov', netOvertakes(r)); p('ev', r.events.filter((e) => e.type === 'overtake').length);
      const out = cl.filter((c) => c.status === 'dnf'); p('dnf', out.length); p('acc', out.filter((c) => c.dnfKind === 'crash' || c.dnfKind === 'collision').length); p('stops', avg(cl.filter((c) => c.status === 'finished').map((c) => c.stops))); p('sc', r.sc); p('vsc', r.vsc); p('red', r.red);
      p('pen', r.events.filter((e) => e.type === 'penalty').length); p('clean', (med(green) / pole - 1) * 100); p('fl', (r.fastest!.time / pole - 1) * 100); p('g2', cl[1]!.gap); const last = (k: number): number => (cl[k]!.lapsDown ? cl[k]!.lapsDown * med(w.lapTimes) : cl[k]!.gap); p('p10', last(9)); p('p20', cl[19]!.status === 'finished' ? last(19) : last(cl.filter((c) => c.status === 'finished').length - 1)); p('win1', w.gridPos === 1 ? 1 : 0); p('ms', ms);
      p('pos', avg(cl.filter((c) => c.status === 'finished').map((c) => Math.abs(c.pos - c.gridPos)))); p('lead', r.leaders.length - 1); p('err', r.events.filter((e) => ['spin', 'offTrack', 'lockup'].includes(e.type)).length); p('cont', r.events.filter((e) => e.type === 'contact').length);
      for (const c of cl) for (const t of c.stints) kinds[t.kind] = (kinds[t.kind] ?? 0) + (t.to - t.from + 1);
    }
    const g = (k: string): number => avg(acc[k]!); console.log(id.padEnd(15), f(g('ov'), 0, 4), `(${String(R?.overtakes ?? '-').padStart(3)})`, f(g('ev'), 0, 4), f(g('dnf'), 1, 5), f(g('acc'), 1, 4), f(g('stops'), 2, 5), `(${R?.stopsAvg ?? '-'})`, f(g('sc'), 1, 4), f(g('vsc'), 1, 3), f(g('red'), 1, 3), f(g('pen'), 1, 4), f(g('clean'), 2, 5), `(${R?.cleanVsPolePct ?? '-'})`, f(g('fl'), 2, 5), `(${R ? ((R.fastestLap.t / R.pole - 1) * 100).toFixed(1) : '-'})`, f(g('g2'), 1, 5), f(g('p10'), 0, 5), f(g('p20'), 0, 5), f(g('win1'), 2, 5), f(g('ms'), 0, 5));
  }
  const tot = Object.values(kinds).reduce((p, q) => p + q, 0); console.log('PROMEDIO', Object.entries(all).map(([k, v]) => `${k} ${avg(v).toFixed(2)}`).join(' | ')); console.log('vueltas por compuesto', Object.entries(kinds).map(([k, v]) => `${k} ${((100 * v) / tot).toFixed(0)}%`).join(' '));
  console.log('META 2026: ov 47.2 · dnf 3.96 (acc 1.2) · stops 1.56 · sc .48 · vsc .70 · red .17 (fracción de carreras) · clean 6.25 · fl 4.16 · win1 .65 · pos 2.05 · lead 3.8');
} else if (mode === 'pole') {
  console.log('circuito        refPole    sim   dif  grip   sens  s/kg  fuel/v'); for (const id of a1 ? a1.split(',') : circuitIds()) { const T = engineTables(raceConfig(id)); const p = circuit(id).refPole; const c = T.cal; console.log(id.padEnd(15), f(p, 3, 8), f(p + c.residual, 3, 8), f(c.residual, 2, 6), f(c.grip, 3, 6), f(c.sens, 3, 6), f(fuelTimePerKg(raceConfig(id)), 4, 7), f(c.fuelLap, 2, 6)); }
 
} else if (mode === 'wear') {
  for (const id of a1 ? a1.split(',') : circuitIds()) { const cfg = raceConfig(id); const e = cfg.entries[0]!; const line = cfg.compounds.map((c) => { const w = tyreWearPerLap({ kind: 'M', compound: c, trackTemp: 35, wetness: 0, fuelKg: 40, pace: 3, entry: e, circuit: cfg.circuit }); const at = (n: number): number => tyrePace({ kind: 'M', compound: c, wear: Math.min(1.2, w * n), trackTemp: 35, wetness: 0, dryLine: 1, entry: e, circuit: cfg.circuit }); return `${c} ${(w * 100).toFixed(2)}%/v +10v ${at(10).toFixed(2)} +20v ${at(20).toFixed(2)} +30v ${at(30).toFixed(2)}`; }); console.log(id.padEnd(15), f(cleanLap(cfg, e, { fuelKg: 40, trackTemp: 35, wetness: 0, rubber: 0.8, kind: 'M', wear: 0, dryLine: 1 }), 2, 7), line.join(' | ')); }
}
