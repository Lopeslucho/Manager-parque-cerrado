/** Puente con `business`: usa sus consultas si ya están y, si no, una cuenta propia equivalente. */
import type { TeamId } from '../../types/data';
import type { GameState } from '../../types/game';
import { diffDays } from '../../util/dates';
import { clamp } from '../../util/math';
import * as business from '../business';

interface BizHooks {
  techBudget?(s: GameState, team: TeamId): { capRoomM: number; cashRoomM: number; planM: number };
  canSpend?(s: GameState, team: TeamId, amountM: number, inCap: boolean): boolean;
  projectedCapM?(s: GameState, team: TeamId): number;
}
/** En la partida nueva técnica arranca antes que negocio: hasta que haya contabilidad se usa la cuenta propia. */
const b = (s: GameState): BizHooks => ((s as unknown as { biz?: unknown }).biz ? (business as unknown as BizHooks) : {});
const yearLeft = (s: GameState): number => clamp(diffDays(s.date, `${s.year}-12-31`) / 365, 0, 1);

export const biz = {
  frozen: (s: GameState, team: TeamId): boolean => s.flags[`biz.freeze.${team}`] === true,
  /** M USD que quedan este año para desarrollo + piezas + choques */
  techBudget(s: GameState, team: TeamId): { capRoomM: number; cashRoomM: number; planM: number } {
    const f = b(s).techBudget;
    if (f) return f(s, team);
    const t = s.teams[team]!, left = yearLeft(s);
    // sueldos, logística y demás computables que faltan pagar
    const fixed = 118 * left;
    const capRoomM = t.finance.capLimitM - t.finance.capSpentM - fixed, cashRoomM = t.finance.cashM - 12 + (t.finance.ownerBudgetM || 250) * left - 190 * left;
    return { capRoomM, cashRoomM, planM: Math.max(0, Math.min(capRoomM, cashRoomM, 75 * left)) };
  },
  canSpend(s: GameState, team: TeamId, amountM: number, inCap: boolean): boolean {
    if (biz.frozen(s, team)) return false;
    const f = b(s).canSpend;
    return f ? f(s, team, amountM, inCap) : s.teams[team]!.finance.cashM - amountM > -5;
  },
  /** ¿Compra caja y suspensión a otro equipo? */
  buysParts: (s: GameState, team: TeamId): boolean => !!s.biz?.parts.some(p => p.buyer === team && p.until >= s.year),
  /** Lo mismo, guardando un resto para choques y cierre de año. Los rivales no se comen el tope a propósito; el jugador decide solo. */
  spare(s: GameState, team: TeamId, amountM: number): boolean {
    const t = s.teams[team]!; if (t.isPlayer && !s.manager.unemployed) return biz.canSpend(s, team, amountM, true);
    return biz.canSpend(s, team, amountM + 1.5 + 0.22 * s.season.rounds.filter(r => r.status === 'future').length, true);
  },
  /** gasto computable proyectado al cierre del año */
  projectedCapM(s: GameState, team: TeamId): number {
    const f = b(s).projectedCapM;
    if (f) return f(s, team);
    const t = s.teams[team]!;
    return t.finance.capSpentM + 118 * yearLeft(s);
  },
  atrCut(s: GameState, team: TeamId): number {
    const v = s.flags[`biz.atrPenalty.${team}`], u = s.flags[`biz.atrPenaltyUntil.${team}`];
    return typeof v === 'number' && (typeof u !== 'string' || u >= s.date) ? v : 0;
  },
};
