/** Carreras y tandas cortas con los equipos reales para probar el motor completo. */
import { Session } from '../../src/core/engine/session';
import type { SessionConfig, SimEvent, StrategyPlan } from '../../src/core/types/session';
import { raceConfig, type CfgOpts } from '../../tools/balance/strat-common';

export { raceConfig };
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
export function make(id: string, o: CfgOpts = {}, edit?: (c: SessionConfig) => void): Session { const cfg = clone(raceConfig(id, { dry: true, seed: 1, weatherSeed: o.seed ?? 1, ...o })); edit?.(cfg); return new Session(cfg); }
/** corre sin pantalla con los autos del jugador en manos del ingeniero; `each` se llama en cada paso de 0,1 s */
export function auto(s: Session, each?: (s: Session) => void, max = 160000): Session { for (const c of s.sim.cars) c.auto = true; s.sim.skipPre(); for (let i = 0; i < max && !s.finished; i++) { s.sim.step(); each?.(s); } return s; }
/** corre como lo hace la interfaz: el jugador contesta cada pregunta con `answer` (undefined = la deja vencer) */
export function player(s: Session, answer: (d: NonNullable<SimEvent['decision']>, e: SimEvent) => string | undefined, max = 16000): SimEvent[] {
  const all: SimEvent[] = []; for (let i = 0; i < max && !s.finished; i++) { s.step(1); for (const e of s.drainEvents()) { all.push(e); if (e.decision) { const a = answer(e.decision, e); if (a !== undefined) s.decide(e.decision.id, a); } } } all.push(...s.drainEvents()); return all;
}
export const crash = (s: Session, car: number, sev: number): void => { const c = s.sim.cars[car]!; s.sim.control.report({ kind: 'crash', car, s: c.s, severity: sev, stopped: true }); };
export const events = (s: Session, type: string): SimEvent[] => s.sim.events.filter((e) => e.type === type);
/** nada raro en ningún rincón del resultado */
export function badNumbers(x: unknown, path = '', out: string[] = []): string[] { if (typeof x === 'number') { if (!Number.isFinite(x)) out.push(path); } else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) badNumbers(v, `${path}.${k}`, out); return out; }
export type { StrategyPlan };
