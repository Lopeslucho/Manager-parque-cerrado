/** Planificador de tandas: elige clasificación o prácticas según la sesión. En carrera no hace nada (manda strategy.ts). */
import type { EngineCtx, RunPlanner } from './internal';
import { Practice } from './practice';
import { Quali } from './quali';

const idle = (ctx: EngineCtx): RunPlanner => ({ init: () => {}, step: () => {}, onRunLap: () => 'in', onRunDone: () => {}, onPlayerCommand: () => null, order: () => ctx.order, practice: () => undefined, save: () => null, load: () => {} });
export const createPlanner = (ctx: EngineCtx): RunPlanner => (ctx.isRace ? idle(ctx) : ctx.cfg.kind === 'Q' || ctx.cfg.kind === 'SQ' ? new Quali(ctx) : new Practice(ctx));
