/**
 * Prácticas libres: cada equipo reparte la hora entre puesta a punto, aerodinámica, tandas largas y simulación de clasificación.
 * Lo que se aprende queda en setupKnowledge (setup.ts) y en practice(): qué tan bien se conoce el auto y la goma, y ritmos estimados con su error.
 */
import type { TyreSet } from '../types/data';
import type { CommandResult, RunProgram, SessionCommand, TyreSetState } from '../types/session';
import { clamp, clamp01 } from '../util/math';
import type { CarState, EngineCtx, LapInfo, RunOrder, RunPlanner } from './internal';
import { fuelPerLap, fuelTimePerKg } from './pace';
import { SETUP_KEYS, knowledgeLevel, suggestSetup } from './setup';
import { compoundOf, isSlick, StratModel } from './stratmodel';
import { CROSS, lineWater } from './weather';

interface Job { program: RunProgram; laps: number; kind: TyreSet; at: number }
interface PCar { jobs: Job[]; next: number; laps: Partial<Record<RunProgram, number>>; long: number[]; quick: number; cool: number; starts: number }
interface PSave { endAt: number; called: boolean; cars: PCar[] }
export type PracticeInfo = NonNullable<ReturnType<RunPlanner['practice']>>;

export class Practice implements RunPlanner {
  private st: PSave; private readonly fuelLap: number; private readonly m: StratModel; private readonly dur: number;
  constructor(private readonly ctx: EngineCtx) { this.fuelLap = fuelPerLap(ctx.cfg); this.m = new StratModel(ctx.cfg); this.dur = ctx.cfg.durationS ?? 3600; this.st = { endAt: 0, called: false, cars: ctx.cars.map(() => ({ jobs: [], next: 0, laps: {}, long: [], quick: 0, cool: 0, starts: 0 })) }; }
  private r() { return this.ctx.rng('quali'); }
  init(): void {
    this.ctx.act.startSegment(0); this.st.endAt = this.ctx.t + this.dur; const only = !['FP2', 'FP3'].includes(this.ctx.cfg.kind) && this.ctx.cfg.entries.some((e) => e.tyreSets.filter((s) => s.kind === 'M').length > 3); // fin de semana sprint: una sola práctica
    for (const c of this.ctx.cars) { const s = this.st.cars[c.idx]!; s.jobs = this.agenda(this.ctx.cfg.kind, only); s.next = this.ctx.t + this.r().range(5, 160); }
  }
  /** programa típico: en FP1 correlación y puesta a punto; en FP2 clasificación y tanda larga con la nafta de carrera; en FP3 a una vuelta */
  private agenda(kind: string, only: boolean): Job[] {
    const r = this.r(), D = this.dur, j = (program: RunProgram, laps: number, k: TyreSet, f: number): Job => ({ program, laps, kind: k, at: f * D + r.range(-60, 60) }), race: TyreSet = r.chance(0.6) ? 'M' : 'H';
    if (only) return [j('installation', 1, 'M', 0), j('setup', 5, 'M', 0.08), j('setup', 5, 'H', 0.27), j('longRun', 9, race, 0.45), j('qualiSim', 1, 'S', 0.72), j('longRun', 6, 'M', 0.85)];
    if (kind === 'FP1') return [j(r.chance(0.5) ? 'aeroTest' : 'installation', r.chance(0.5) ? 3 : 1, 'H', 0), j('aeroTest', 4, 'H', 0.1), j('setup', 6, 'M', 0.26), j('setup', 5, 'M', 0.45), j('qualiSim', 1, 'S', 0.62), j('longRun', 8, 'M', 0.76)];
    if (kind === 'FP2') return [j('setup', 5, 'M', 0), j('setup', 4, 'M', 0.17), j('qualiSim', 1, 'S', 0.33), j('qualiSim', 1, 'S', 0.45), j('longRun', r.int(11, 15), race, 0.58), j('longRun', 5, race === 'M' ? 'H' : 'M', 0.9)];
    return [j('setup', 5, 'M', 0), j('longRun', 6, 'H', 0.16), j('qualiSim', 1, 'S', 0.38), j('setup', 3, 'S', 0.55), j('qualiSim', 1, 'S', 0.7), j('startPractice', 1, 'S', 0.92)];
  }
  /** no quema blandos nuevos que hacen falta el sábado */
  private pickSet(c: CarState, kind: TyreSet): TyreSetState | undefined {
    const w = lineWater(this.ctx.weather), k: TyreSet = w > CROSS.wet ? 'W' : w > CROSS.inter ? 'I' : kind, ok = c.tyreSets.filter((s) => !s.returned && (!s.reservedFor || s.reservedFor === this.ctx.cfg.kind) && s.wear < 0.72), of = (x: TyreSet): TyreSetState[] => ok.filter((s) => s.kind === x).sort((a, b) => a.wear - b.wear);
    const keep: Record<TyreSet, number> = { S: this.ctx.cfg.kind === 'FP1' ? 6 : this.ctx.cfg.kind === 'FP2' ? 5 : 4, M: 1, H: 1, I: 2, W: 1 }; for (const x of [k, 'M', 'H', 'S', 'I'] as TyreSet[]) { if (isSlick(k) !== isSlick(x)) continue; const a = of(x), nw = a.filter((s) => !s.used), used = a.find((s) => s.used); if (nw.length > keep[x]) return nw[0]; if (used && used.wear < 0.5) return used; } return of(k)[0] ?? ok[0];
  }
  step(): void {
    const ctx = this.ctx, st = this.st, left = (ctx.timeLeft = Math.max(0, st.endAt - ctx.t)); if (left <= 0) { if (!st.called) { st.called = true; ctx.act.chequered(); ctx.emit('segmentEnd', { weight: 2, data: { seg: ctx.cfg.kind, last: true } }); } if (ctx.cars.every((c) => c.status === 'garage' || c.retired) || ctx.t > st.endAt + 330) ctx.act.finish(); return; }
    if (ctx.control.redFlag) return; const storm = lineWater(ctx.weather) > 0.64;
    for (const c of ctx.cars) {
      if (c.status !== 'garage' || c.retired || !c.auto || storm) continue; const s = st.cars[c.idx]!, el = this.dur - left; if (ctx.t < s.next) continue; const j = s.jobs[0]; if (!j || el < j.at) continue; const lap = ctx.track.lapRef; if (left < lap * 2.5) { s.jobs = []; continue; }
      s.jobs.shift(); const set = this.pickSet(c, j.kind); if (!set) continue; const laps = Math.min(j.laps, Math.max(1, Math.floor(left / lap) - 1)); this.ctx.act.sendOut(c.idx, this.order_(c, j.program, set, laps));
    }
  }
  private order_(c: CarState, program: RunProgram, set: TyreSetState, laps: number): RunOrder {
    const long = program === 'longRun' || program === 'tyreTest', fuelKg = long ? Math.min(this.ctx.cfg.rules.fuelMaxKg * 0.8, this.fuelLap * (laps + 14)) : this.fuelLap * (laps * 1.1 + (program === 'qualiSim' ? 1.8 : 5)), o: RunOrder = { program, set: set.id, laps, fuelKg, push: true };
    if (program === 'setup' || program === 'aeroTest') { // tantea alrededor de lo que cree mejor para acotar el rango
      const b = suggestSetup(c.setupKnowledge), r = this.r(); for (const k of SETUP_KEYS) { const h = (c.setupKnowledge[k].hi - c.setupKnowledge[k].lo) / 2; b[k] = Math.round(clamp(b[k] + r.normal(0, h * 0.35), 0, 100)); } o.setup = b;
    } else o.setup = suggestSetup(c.setupKnowledge); return o;
  }
  onRunLap(car: number, info: LapInfo): 'push' | 'cool' | 'in' {
    const c = this.ctx.cars[car]!, s = this.st.cars[car]!, p = c.run?.program ?? 'setup'; if (info.type === 'push') this.learn(c, s, p, info); if (this.st.called || this.ctx.control.redFlag || this.ctx.control.flag === 'chequered') return 'in';
    if (p === 'installation') return 'in'; if (info.type === 'out' || info.type === 'cool') return 'push'; if (c.runLapsLeft <= 0) { if (!info.valid && p === 'qualiSim' && s.cool < 1) { s.cool++; return 'cool'; } return 'in'; } return p === 'qualiSim' ? 'cool' : 'push';
  }
  private learn(c: CarState, s: PCar, p: RunProgram, i: LapInfo): void {
    s.laps[p] = (s.laps[p] ?? 0) + 1; const w = lineWater(this.ctx.weather); if (w > 0.03 || !i.valid || i.time > this.ctx.track.lapRef * 1.25) return; const k = this.ctx.weather.now, comp = i.compound ?? compoundOf(this.ctx.cfg, i.kind);
    const t = i.time - i.traffic - this.m.pace(c.entry, { kind: i.kind, ...(comp ? { compound: comp } : {}), wear: i.wear, age: i.tyreAge }, { track: k.track, air: k.air, water: 0 }) - fuelTimePerKg(this.ctx.cfg) * i.fuelKg; if (p === 'longRun' || p === 'tyreTest') s.long.push(t); else if (p === 'qualiSim' && (!s.quick || i.time < s.quick)) s.quick = i.time;
  }
  onRunDone(car: number): void { const s = this.st.cars[car]!; s.cool = 0; s.next = this.ctx.t + this.r().range(110, 260); }
  practice(car: number): PracticeInfo {
    const c = this.ctx.cars[car]!, s = this.st.cars[car]!, n = (p: RunProgram): number => s.laps[p] ?? 0, sat = (x: number, k: number): number => 1 - Math.exp(-x / k); const mid = this.m.fuelSec * this.m.fuelAt(Math.round(this.m.N / 2));
    const long = s.long.slice().sort((a, b) => a - b), out: PracticeInfo = { setup: knowledgeLevel(c.setupKnowledge), tyres: clamp01(sat(n('longRun') + 0.8 * n('tyreTest') + 0.25 * n('setup'), 16) * (0.75 + 0.0025 * c.entry.attrs.feedback)), aero: clamp01(sat(n('aeroTest') + 0.15 * n('setup'), 7)) }; if (long.length >= 3) out.racePaceEst = Math.round((long[long.length >> 1]! + mid) * 1000) / 1000; if (s.quick) out.qualiEst = Math.round(s.quick * 1000) / 1000; return out;
  }
  order(): number[] { return this.ctx.cars.map((c) => c.idx).sort((a, b) => (this.ctx.cars[a]!.bestLap || 1e6 + a) - (this.ctx.cars[b]!.bestLap || 1e6 + b)); }
  onPlayerCommand(cmd: SessionCommand): CommandResult | null {
    if (cmd.type !== 'run') return null; const c = this.ctx.cars[cmd.car]; if (!c?.entry.isPlayer) return { ok: false, reason: 'notYours' }; if (this.st.called) return { ok: false, reason: 'noTime' }; const s = c.tyreSets.find((x) => x.id === cmd.set); if (!s || s.returned) return { ok: false, reason: 'noSet' };
    const o = this.order_(c, cmd.program, s, clamp(cmd.laps || 1, 1, 30)); if (cmd.fuelKg !== undefined) o.fuelKg = cmd.fuelKg; if (cmd.setup) o.setup = cmd.setup; else delete o.setup; if (cmd.push !== undefined) o.push = cmd.push; return this.ctx.act.sendOut(c.idx, o);
  }
  save(): unknown { return structuredClone(this.st); }
  load(d: unknown): void { this.st = structuredClone(d) as PSave; }
}
