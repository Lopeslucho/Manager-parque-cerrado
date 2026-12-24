/** Armador corto de sucesos sueltos. */
import { PART } from '../../core/mgmt/world/vars';
import type { InboxKind } from '../../core/types/game';
import { player } from '../cond';
import type { ChoiceDef, EventDef, GameState, Vars } from '../types';

type Firma = { from: string; fromRole: string };
export interface Extra extends Partial<Pick<EventDef, 'actors' | 'vars' | 'choices' | 'effects' | 'action' | 'urgent' | 'expiresDays' | 'news' | 'defaultChoice'>> { /** días de espera antes de repetirse */ cd?: number; max?: number }
/** suceso: id, peso, firma, tipo, asunto, cuerpo y extras. Por defecto no vuelve en 400 días. */
export const ev = (id: string, weight: (s: GameState) => number, firma: Firma, kind: InboxKind, subject: string | string[], body: string | string[], x: Extra = {}): EventDef => {
  const { cd = 400, max, choices, ...rest } = x, l = (v: string | string[]): string[] => (typeof v === 'string' ? [v] : v);
  return { id, kind, ...firma, subject: l(subject), body: l(body), cooldownDays: cd, ...(max ? { maxPerSeason: max } : {}), weight, ...(choices ? { choices } : {}), ...rest };
};
/** con respuesta al día siguiente */
export const con = (c: ChoiceDef, ...reply: string[]): ChoiceDef => ({ ...c, reply });
/** pieza del proyecto más avanzado, con artículo: «el piso» */
export const enCurso = (s: GameState): Vars => { const p = [...player(s).projects].filter(x => x.stage !== 'done').sort((a, b) => b.progress - a.progress)[0]; return p ? { pieza: PART[p.type], avance: Math.round(p.progress * 100) } : {}; };
export const enTaller = (s: GameState): boolean => player(s).projects.some(p => p.stage === 'manufacture' || p.stage === 'design');
