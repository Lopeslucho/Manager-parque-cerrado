/** Punto de entrada del motor: `createSession`, `restoreSession`. */
import type { CommandResult, CreateSession, RestoreSession, SessionCommand, SessionConfig, SessionFrame, SessionResult, SessionSim, SimEvent, StrategyPlan, WeatherForecast } from '../types/session';
import { fillFrame, makeFrame } from './frame';
import type { EngineModules, StrategyBrain } from './internal';
import { defaultModules } from './modules';
import { buildResult } from './result';
import { DT, Sim } from './sim';

type WhatIf = SessionSim['whatIf'];
/** simulacro (I10): `laps` son las vueltas que se corren y arranca en `startLap`; el motor cuenta vueltas de carrera completa */
const drillLaps = (c: SessionConfig): SessionConfig => {
  const d = c.drill?.startLap ?? 1, n = c.laps ?? c.circuit.laps; if (d <= 1 || n >= d) return c;
  return { ...c, laps: d - 1 + n, drill: { ...c.drill, ...(c.drill?.forceScLap ? { forceScLap: c.drill.forceScLap < d ? d - 1 + c.drill.forceScLap : c.drill.forceScLap } : {}) } };
};
export class Session implements SessionSim {
  readonly config: SessionConfig; readonly sim: Sim; private readonly out: SessionFrame; private acc = 0; private readonly mods: EngineModules;
  constructor(cfg0: SessionConfig, mods: EngineModules = defaultModules, saved?: unknown) {
    const cfg = drillLaps(cfg0); this.config = cfg; this.mods = mods; this.sim = new Sim(cfg, mods, saved !== undefined); if (saved !== undefined) { const s = saved as { sim: unknown; acc: number }; this.sim.load(s.sim); this.acc = s.acc; }
    this.out = makeFrame(this.sim); this.sim.frame = this.out; this.sim.fork = (salt: number) => this.fork(salt);
  }
  get time(): number { return this.sim.t; }
  get finished(): boolean { return this.sim.done; }
  step(dt: number): void { this.acc += dt; let n = Math.floor(this.acc / DT + 1e-6); this.acc -= n * DT; if (this.acc < 1e-9) this.acc = 0; while (n-- > 0 && !this.sim.done) this.sim.step(); }
  frame(): SessionFrame { return fillFrame(this.sim, this.out); }
  command(cmd: SessionCommand): CommandResult { return this.sim.command(cmd, 'player'); }
  decide(id: string, option: string): CommandResult { return this.sim.brain.decide(id, option); }
  drainEvents(): SimEvent[] { const s = this.sim; const e = s.events.slice(s.drained); s.drained = s.events.length; return e; }
  forecast(): WeatherForecast { return this.sim.weather.forecast(this.sim.t); }
  strategies(car: number): StrategyPlan[] { return this.sim.brain.plans(car); }
  insight(car: number): ReturnType<SessionSim['insight']> { return this.sim.brain.insight(car); }
  whatIf(car: number, q: Parameters<WhatIf>[1]): ReturnType<WhatIf> {
    const b = this.sim.brain as StrategyBrain & { whatIf?: WhatIf }; if (b.whatIf) return b.whatIf(car, q); const p = this.sim.cars[car]!.pos; return { pos: [Math.max(1, p - 1), p + 1], likely: p, risk: 0.5 };
  }
  runToEnd(): void { for (const c of this.sim.cars) c.auto = true; this.sim.skipPre(); let guard = 0; while (!this.sim.done && guard++ < 200000) this.sim.step(); }
  result(): SessionResult { return buildResult(this.sim); }
  save(): unknown { return { sim: this.sim.save(), acc: this.acc }; }
  /** copia independiente con otros flujos de azar (para «¿y si…?» y la autopsia del lunes): nunca ve el futuro real */
  fork(salt: number): Session { const s = new Session(this.config, this.mods, this.save()); for (const r of Object.values(s.sim.streams)) r.rng = (Math.imul(r.rng ^ (salt * 0x9e3779b1), 0x85ebca6b) + salt) | 0; return s; }
}
export const createSession: CreateSession = (config) => new Session(config);
export const restoreSession: RestoreSession = (config, saved) => new Session(config, defaultModules, saved);
