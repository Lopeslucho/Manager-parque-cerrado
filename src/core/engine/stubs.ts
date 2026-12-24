/** Reemplazos mínimos de los módulos de motor-estrategia: permiten correr el motor solo (pruebas de física, tools/balance). */
import type { StrategyPlan } from '../types/session';
import { NEUTRAL_SETUP, type EngineCtx, type EngineModules, type RaceControl, type RunPlanner, type SetupModel, type StrategyBrain, type WeatherModel } from './internal';
import { circuitWear, carWear, specOf } from './tyres';

const none = (): unknown => null; const noop = (): void => {};

export function stubWeather(ctx: EngineCtx): WeatherModel {
  const c = ctx.cfg.circuit.climate[0]; const air = c ? (c.airMin + c.airMax) / 2 : 24; const track = c ? air + (c.trackMax - air) * 0.6 : 38; const wet = ctx.cfg.startWetness ?? 0;
  const now = { t: 0, rain: 0, cloud: 0.3, air, track, wind: 8, windDir: 0, humidity: 50 }; let rubber = ctx.cfg.rubber;
  return {
    now, wetness: wet, dryLine: 0, sectorWet: [wet, wet, wet], sectorDry: [0, 0, 0], get rubber() { return rubber; }, daylight: 1,
    step: (t, dt, n) => { now.t = t; rubber = Math.min(1, rubber + dt * n * 0.0000035); }, wetAt: () => wet, wetOffLine: () => wet,
    forecast: (t) => ({ issuedAt: t, points: [{ ...now, rainProb: 0, rainLo: 0, rainHi: 0 }] }), summary: () => ({ rainShare: 0, airAvg: air, trackAvg: track }),
    save: () => rubber, load: (x) => { rubber = x as number; },
  };
}
export function stubControl(ctx: EngineCtx): RaceControl {
  const st = { flag: 'green' as const };
  const rem: { car: number; at: number }[] = [];
  return {
    flag: st.flag, sectorFlags: ['green', 'green', 'green'], sc: { active: false, s: 0, v: 0, d: 0, ending: false, mayUnlap: new Set() }, pitOpen: true, raceOver: false,
    get overtakeModeEnabled() { return ctx.lap >= 2; }, straightModeEnabled: true, redFlag: null, counts: { sc: 0, vsc: 0, red: 0 },
    step: () => { for (const r of rem) if (r.at > 0 && ctx.t > r.at) { r.at = -1; ctx.act.recover(r.car); } },
    onIncident: (i) => { if (i.stopped) rem.push({ car: i.car, at: ctx.t + 40 }); }, onTrackLimit: noop, onPitSpeeding: noop, onJumpStart: noop, onUnsafeRelease: noop, onLapDone: noop, onPitEntry: noop, onPitExit: noop, onOvertakeUnder: noop,
    speedCap: () => 1, noOvertake: () => false,
    blueFlag: (i) => { const c = ctx.cars[i]!; const L = ctx.track.L; for (const o of ctx.cars) if (o !== c && !o.retired && o.dist - c.dist > L * 0.5 && o.pitS < 0) { const g = ((c.s - o.s) % L + L) % L; if (g < 90) return true; } return false; },
    pitServe: () => null, mustPit: () => false, finalTimePenalty: () => 0, newPenaltyPoints: () => 0, disqualified: () => false, save: none, load: noop,
  };
}
/** estrategia fija de una o dos paradas según desgaste, con algo de azar por auto */
export function stubBrain(ctx: EngineCtx): StrategyBrain {
  const stopLaps: number[][] = [];
  return {
    init: () => {
      const r = ctx.rng('strategy');
      for (const c of ctx.cars) {
        const life = (k: 'M' | 'H' | 'S'): number => { const set = c.tyreSets.find((s) => s.kind === k); return 0.66 / (specOf(k, set?.compound).wear * circuitWear(ctx.cfg.circuit) * carWear(c.entry.car, c.entry.attrs)); };
        const N = ctx.totalLaps; const one = life('M') + life('H'); const n = one >= N * 0.98 ? 1 : 2; const f = r.normal(0, 0.05);
        stopLaps[c.idx] = n === 1 ? [Math.round(N * (0.42 + f))] : [Math.round(N * (0.29 + f)), Math.round(N * (0.64 + r.normal(0, 0.05)))];
      }
    },
    step: noop,
    onDecisionPoint: (i) => {
      const c = ctx.cars[i]!; if (!ctx.isRace || !c.auto || c.pitRequest || ctx.cfg.kind === 'SPRINT') return;
      const due = stopLaps[i]?.[c.stops]; const left = ctx.totalLaps - c.lap; if (left < 2) return;
      if (((due !== undefined && c.lap >= due) || c.tyre.cliff > 0.5 || c.tyre.puncture) && left >= 2) {
        const want = c.stops === 0 ? ['H', 'M', 'S'] : ['M', 'H', 'S'];
        for (const k of want) { const s = c.tyreSets.find((x) => x.kind === k && !x.used); if (s) { ctx.command({ type: 'pit', car: i, set: s.id, repairWing: c.damage.frontWing > 0.25 }, 'ai'); return; } }
      }
    },
    onFlagChange: noop, onEvent: noop, onLapDone: noop, plans: (): StrategyPlan[] => [],
    insight: () => ({ pitWindow: null, undercut: null, rejoinPos: 0, rejoinGapAhead: 0, rejoinGapBehind: 0, tyreCliffLap: 0, expectedFinish: 0 }),
    decide: () => ({ ok: false, reason: 'none' }), onPlayerCommand: () => null, save: () => stopLaps, load: (x) => { (x as number[][]).forEach((v, i) => { stopLaps[i] = v; }); },
  };
}
/** clasificación simple: dos salidas por segmento, 1 vuelta lanzada; prácticas: tandas de 6 vueltas */
export function stubPlanner(ctx: EngineCtx): RunPlanner {
  const st = { next: [] as number[], runs: [] as number[], endAt: 0, brk: 0, called: false };
  const segs = ctx.cfg.kind === 'Q' ? ctx.cfg.rules.qualiSegments : ctx.cfg.kind === 'SQ' ? ctx.cfg.rules.sprintQualiSegments : null;
  const best = (i: number): number => { const c = ctx.cars[i]!; for (let q = ctx.segment; q >= 0; q--) if (c.segBest[q]) return (ctx.segment - q) * 1e4 + c.segBest[q]!; return 1e9 + i; };
  const order = (): number[] => ctx.cars.map((c) => c.idx).sort((a, b) => (segs ? best(a) - best(b) : (ctx.cars[a]!.bestLap || 1e6 + a) - (ctx.cars[b]!.bestLap || 1e6 + b)));
  const startSeg = (k: number): void => { ctx.act.startSegment(k); const r = ctx.rng('quali'); st.endAt = ctx.t + (segs ? segs[k]!.durationS : ctx.cfg.durationS ?? 3600); st.called = false; st.brk = 0; ctx.cars.forEach((c) => { st.next[c.idx] = ctx.t + r.range(10, 200); st.runs[c.idx] = 0; }); };
  return {
    init: () => startSeg(0),
    step: () => {
      ctx.timeLeft = Math.max(0, st.endAt - ctx.t); const r = ctx.rng('quali');
      if (st.brk > 0) { if (ctx.t > st.brk) startSeg(ctx.segment + 1); return; }
      for (const c of ctx.cars) if (c.status === 'garage' && !c.eliminated && !c.retired && ctx.timeLeft > ctx.track.lapRef * 1.35 && ctx.t > st.next[c.idx]!) {
        const kind = segs ? 'S' : 'M'; const sets = c.tyreSets.filter((s) => s.kind === kind && s.wear < 0.5).sort((a, b) => a.wear - b.wear); const set = sets[0] ?? c.tyreSets[0]!;
        ctx.act.sendOut(c.idx, { program: segs ? 'qualiSim' : 'longRun', set: set.id, laps: segs ? 1 : 6, fuelKg: segs ? 6 : 40, push: true });
        st.runs[c.idx]!++; st.next[c.idx] = segs ? st.endAt - ctx.track.lapRef * r.range(1.5, 2.6) : ctx.t + 900;
      }
      if (ctx.timeLeft <= 0) {
        if (!st.called) { st.called = true; ctx.act.chequered(); }
        if (ctx.cars.every((c) => c.status === 'garage' || c.retired)) {
          const o = order(); if (segs && ctx.segment < segs.length - 1) { o.slice(segs[ctx.segment]!.advance).forEach((i) => { ctx.cars[i]!.eliminated = true; }); ctx.phase = 'segmentBreak'; st.brk = ctx.t + 60; } else ctx.act.finish();
        }
      }
    },
    onRunLap: (i, info) => { const c = ctx.cars[i]!; if (st.called) return 'in'; if (info.type === 'out') return 'push'; return c.runLapsLeft > 0 ? 'push' : 'in'; },
    onRunDone: noop, onPlayerCommand: () => null, order, practice: () => undefined, save: () => st, load: (x) => { Object.assign(st, x); },
  };
}
export const stubSetup = (_ctx: EngineCtx): SetupModel => ({ effect: () => NEUTRAL_SETUP, onLap: noop, onRunDone: noop, save: none, load: noop });
export const stubModules: EngineModules = { weather: stubWeather, control: stubControl, brain: stubBrain, planner: stubPlanner, setup: stubSetup };
