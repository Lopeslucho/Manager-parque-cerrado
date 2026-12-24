/** Corre carreras completas con todos los módulos y compara estrategia, neutralizaciones y abandonos con strategyStats.json / calib2026.json.
 *  Uso: PC_DEVTRACKS=… npx tsx tools/balance/strat-run.ts [semillas] [circuitos,separados,por,coma] [--wet] [--player=equipo] */
import { readFileSync } from 'node:fs';
import { Session } from '../../src/core/engine/session';
import { stubModules } from '../../src/core/engine/stubs';
import { createBrain } from '../../src/core/engine/strategy';
import { createRaceControl } from '../../src/core/engine/racecontrol';
import { createSetupModel } from '../../src/core/engine/setup';
import { createWeather } from '../../src/core/engine/weather';
import type { EngineModules } from '../../src/core/engine/internal';
import { COMPOUNDS } from '../../src/core/engine/tyres';
import { geom } from './common';
import { raceConfig, rounds } from './strat-common';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), has = (f: string): boolean => process.argv.includes(f), n = Number(args[0] ?? 4), ids = args[1]?.split(',') ?? rounds.map((r) => r.circuit).filter((c) => geom(c));
const real = (JSON.parse(readFileSync(new URL('../../src/core/data/json/strategyStats.json', import.meta.url), 'utf8')) as { circuits: Record<string, { stops?: { avg: number }; firstStop?: { frac: number }; neutral?: { scPct: number; vscPct: number; redPct: number }; dnf?: { perRace: number } }> }).circuits;
// --prop: prueba la propuesta de compuestos (paso 0,30 %, desgaste ×1,25 por escalón)
if (has('--prop')) (['C1', 'C2', 'C3', 'C4', 'C5'] as const).forEach((k, i) => { COMPOUNDS[k].pace = -0.003 * (i - 2); COMPOUNDS[k].wear = 0.024 * 1.25 ** (i - 2); });
let tb = 0; const timed = (m: EngineModules): EngineModules => ({ ...m, brain: (c) => { const b = m.brain(c); for (const k of ['step', 'onDecisionPoint', 'onEvent', 'onLapDone', 'onFlagChange'] as const) { const f = (b[k] as (...a: unknown[]) => unknown).bind(b); (b as unknown as Record<string, unknown>)[k] = (...a: unknown[]) => { const t = performance.now(); const r = f(...a); tb += performance.now() - t; return r; }; } return b; } });
export const mods: EngineModules = { ...stubModules, weather: createWeather, control: createRaceControl, setup: createSetupModel, brain: createBrain };
const pct = (a: number, b: number): string => `${Math.round((100 * a) / b)}`; const tot = { stops: 0, sc: 0, vsc: 0, red: 0, dnf: 0, races: 0, rs: 0, rsc: 0, rv: 0, rr: 0, late: 0, dsq: 0, cliff: 0, ms: 0 };
const evs = new Map<string, number>(); const tally = (k: string): void => { evs.set(k, (evs.get(k) ?? 0) + 1); };
for (const id of ids) {
  const a = { stops: 0, cars: 0, first: 0, nf: 0, sc: 0, vsc: 0, red: 0, dnf: 0, S: 0, M: 0, H: 0, I: 0, W: 0, laps: 0, ov: 0 }, seqs = new Map<string, number>();
  for (let s = 0; s < n; s++) {
    const cfg = raceConfig(id, { seed: s + 1, dry: !has('--wet') }), t0 = performance.now(), ses = new Session(cfg, timed(mods)); ses.runToEnd(); tot.ms += performance.now() - t0; const r = ses.result();
    for (const e of r.events) { if (e.type === 'penalty') tally(`sanción ${String(e.data?.offence)} ${String(e.data?.kind)}`); else if (['noAction', 'blackWhite', 'teamOrderObeyed', 'teamOrderRefused', 'trackLimits', 'contact', 'crash', 'spin', 'offTrack', 'puncture', 'mechanical'].includes(e.type)) tally(e.type + (e.type === 'noAction' ? ` ${String(e.data?.offence)}` : '')); else if (e.type === 'message' && String(e.data?.textKey).startsWith('radio.box')) tally(`box: ${String(e.data?.why)}`); else if (e.type === 'scStart' || e.type === 'vscStart' || e.type === 'redFlag') tally(`${e.type} ${String(e.data?.cause)}`); }
    a.sc += r.sc > 0 ? 1 : 0; a.vsc += r.vsc > 0 ? 1 : 0; a.red += r.red > 0 ? 1 : 0;
    for (const c of r.classification) {
      a.ov += c.overtakes; if (c.status === 'dnf') { a.dnf++; continue; } if (c.status === 'dsq') { tot.dsq++; if (has('-v')) console.log('  DSQ', id, s + 1, c.driverId, c.stints.map((x) => x.kind + x.to).join('-')); } a.cars++; a.stops += c.stops; const f = c.stints[0]; if (c.stints.length > 1 && f) { a.first += f.to / c.laps; a.nf++; }
      for (const x of c.stints) { a[x.kind] += x.to - x.from + 1; a.laps += x.to - x.from + 1; } const last = c.stints[c.stints.length - 1]; if (c.stints.length > 1 && last && last.to - last.from < 2) { tot.late++; if (has('-v')) console.log('  parada al final', id, s + 1, c.driverId, c.pos, c.stints.map((x) => x.kind + x.to).join('-')); }
      const q = c.stints.map((x) => x.kind).join(''); seqs.set(q, (seqs.get(q) ?? 0) + 1);
    }
  }
  const R = real[id]; tot.races += n; tot.stops += a.stops / a.cars; tot.sc += a.sc; tot.vsc += a.vsc; tot.red += a.red; tot.dnf += a.dnf; tot.rs += R?.stops?.avg ?? a.stops / a.cars; const C = raceConfig(id).circuit; tot.rsc += C.scProb * n; tot.rv += C.vscProb * n; tot.rr += C.redFlagProb * n;
  console.log(id.padEnd(14), `paradas ${(a.stops / a.cars).toFixed(2)} (real ${R?.stops?.avg ?? '—'})`, `1ª ${(a.first / Math.max(1, a.nf)).toFixed(2)} (${R?.firstStop?.frac ?? '—'})`, `S/M/H/I/W ${pct(a.S, a.laps)}/${pct(a.M, a.laps)}/${pct(a.H, a.laps)}/${pct(a.I, a.laps)}/${pct(a.W, a.laps)}`, `SC ${pct(a.sc, n)} (${Math.round(C.scProb * 100)}) VSC ${pct(a.vsc, n)} (${Math.round(C.vscProb * 100)}) roja ${pct(a.red, n)} (${Math.round(C.redFlagProb * 100)})`, `aband ${(a.dnf / n).toFixed(1)}`, `adel ${Math.round(a.ov / n)}`, '|', [...seqs].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k}×${v}`).join(' '));
}
const k = ids.length; console.log(`\nTOTAL paradas ${(tot.stops / k).toFixed(2)} (real ${(tot.rs / k).toFixed(2)}) SC ${pct(tot.sc, tot.races)} (${pct(tot.rsc, tot.races)}) VSC ${pct(tot.vsc, tot.races)} (${pct(tot.rv, tot.races)}) roja ${pct(tot.red, tot.races)} (${pct(tot.rr, tot.races)}) aband/carrera ${(tot.dnf / tot.races).toFixed(2)} excluidos ${tot.dsq} paradas al final ${tot.late} | ${(tot.ms / tot.races).toFixed(0)} ms/carrera, estrategia ${(tb / tot.races).toFixed(0)} ms`);
if (has('--ev')) console.log([...evs].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k}: ${(v / tot.races).toFixed(2)}`).join('\n'));
