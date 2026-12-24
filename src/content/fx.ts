/** Atajos para escribir efectos declarativos (los interpreta src/core/mgmt/world/effects.ts). Escalas: src/content/INDICE.md. */
import type { LedgerCat } from '../core/types/game';
import type { ChoiceDef, EffectSpec } from './types';

type Tgt = '$driver' | '$driver2' | '$staff' | '$team' | '$sponsor' | (string & {});
const mk = (type: EffectSpec['type'], value: number, target?: Tgt): EffectSpec => (target ? { type, target, value } : { type, value });

export const D = '$driver', D2 = '$driver2', S = '$staff', T = '$team', P = '$sponsor';
/** moral: sin destino, los dos titulares */
export const mor = (v: number, t: Tgt = 'both'): EffectSpec => mk('morale', v, t);
export const conf = (v: number, t: Tgt = 'both'): EffectSpec => mk('confidence', v, t);
/** relación del piloto con el equipo */
export const relD = (v: number, t: Tgt = D): EffectSpec => mk('relDriver', v, t);
/** relación entre los dos titulares */
export const mates = (v: number): EffectSpec => mk('relDriver', v, 'mates');
/** plata en M USD: negativa sale, positiva entra */
export const cash = (v: number, cat: LedgerCat = v < 0 ? 'other_out' : 'other_in'): EffectSpec => mk('cash', v, cat);
export const board = (v: number): EffectSpec => mk('board', v);
/** reputación del jefe de equipo; con 'team', la del equipo */
export const rep = (v: number, t: 'manager' | 'team' = 'manager'): EffectSpec => mk('reputation', v, t);
export const fans = (v: number): EffectSpec => mk('fanbase', v);
export const relT = (v: number, t: Tgt = T): EffectSpec => mk('relTeam', v, t);
export const fia = (v: number): EffectSpec => mk('relFIA', v);
export const pol = (v: number): EffectSpec => mk('politicalCapital', v);
/** ánimo de la fábrica entera, o de una persona con S */
export const fab = (v: number, t?: Tgt): EffectSpec => mk('staffMorale', v, t);
export const spon = (v: number, t?: Tgt): EffectSpec => mk('sponsorSat', v, t);
/** % de avance de los proyectos en curso; 'nextCar' = auto del año próximo */
export const dev = (v: number, t?: 'nextCar'): EffectSpec => mk('devBoost', v, t);
export const legal = (v: number): EffectSpec => mk('legality', v);
export const pit = (v: number): EffectSpec => mk('pitSkill', v);
/** cansancio: 'manager' gasta la energía del jefe */
export const fat = (v: number, t: '$driver' | '$driver2' | 'both' | 'manager' | 'pit'): EffectSpec => mk('fatigue', v, t);
export const flag = (name: string, v = 1): EffectSpec => mk('flag', v, name);
/** clima interno (se suma): presión, unidad, filtraciones */
export const pres = (v: number): EffectSpec => flag('climate.pressure', v);
export const uni = (v: number): EffectSpec => flag('climate.unity', v);
export const leak = (v: number): EffectSpec => flag('climate.leaks', v);
/** estado de una instalación (se suma) */
export const inst = (k: 'windTunnel' | 'cfd' | 'simulator' | 'factory' | 'designOffice' | 'pitTraining' | 'academy' | 'hq', v: number): EffectSpec => flag(`facility.${k}`, v);
/** % de túnel del período (se suma) */
export const atr = (v: number): EffectSpec => flag('atr', v);

// ───────────── Opciones ─────────────
type Extra = Partial<Pick<ChoiceDef, 'action' | 'when' | 'reply'>>;
/** opción: id, botón, pista, efectos, etapa siguiente y extras */
export const op = (id: string, label: string, hint: string, effects: EffectSpec[], next?: ChoiceDef['next'] | null, x: Extra = {}): ChoiceDef =>
  ({ id, label, hint, effects, ...(next ? { next } : {}), ...x });
/** ramas con peso: az('bien', 6, 'mal', 4) */
export const az = (...p: (string | number)[]): { stage: string; weight: number }[] => {
  const out: { stage: string; weight: number }[] = [];
  for (let i = 0; i < p.length; i += 2) out.push({ stage: String(p[i]), weight: Number(p[i + 1]) });
  return out;
};
