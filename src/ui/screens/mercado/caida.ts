import type { GameState, Negotiation } from '@core/types';
import { diffDays } from '@core/util/dates';

/** la negociación con esa persona que se cayó en los últimos días, si no hay otra abierta */
export const cayo = (s: GameState, id: string): Negotiation | undefined => s.market.negotiations.filter((n) => n.target === id && n.team === s.playerTeam && (n.status === 'broken' || n.status === 'expired') && diffDays(n.log[n.log.length - 1]?.date ?? n.startedOn, s.date) <= 3).pop();
