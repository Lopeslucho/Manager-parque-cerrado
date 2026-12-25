/** Dueños y directorios. Son personalidades de juego por tipo de propiedad: no describen a personas reales. */
import type { GameState, ISODate, RawTeam, TeamId } from '../../types';
import { clamp } from '../../util/math';
import { pick, rndRange } from '../../util/rng';
import type { OwnerKind, OwnerState } from './state';

export interface KindInfo {
  label: string; from: string;
  wealth: number; ambition: number; patience: number; interference: number; frugality: number;
  /** aporte anual habitual y parte del excedente que retira */
  commitM: number; extract: number;
  /** probabilidad anual base de vender */
  sellP: number;
}
export const KINDS: Record<OwnerKind, KindInfo> = {
  manufacturer: { label: 'Fabricante', from: 'Directorio de la marca', wealth: 85, ambition: 78, patience: 50, interference: 55, frugality: 55, commitM: 95, extract: 0.6, sellP: 0.035 },
  fund: { label: 'Fondo de inversión', from: 'Consejo del fondo', wealth: 72, ambition: 60, patience: 45, interference: 35, frugality: 72, commitM: 45, extract: 0.5, sellP: 0.07 },
  tycoon: { label: 'Magnate', from: 'Presidencia del equipo', wealth: 80, ambition: 88, patience: 32, interference: 82, frugality: 25, commitM: 85, extract: 0.1, sellP: 0.05 },
  family: { label: 'Empresa familiar', from: 'Presidencia del equipo', wealth: 48, ambition: 45, patience: 66, interference: 48, frugality: 82, commitM: 24, extract: 0.2, sellP: 0.045 },
  energyDrink: { label: 'Marca de bebidas', from: 'Dirección deportiva de la marca', wealth: 82, ambition: 90, patience: 36, interference: 66, frugality: 45, commitM: 70, extract: 0.45, sellP: 0.02 },
  corporate: { label: 'Grupo empresario', from: 'Directorio del grupo', wealth: 84, ambition: 66, patience: 58, interference: 45, frugality: 48, commitM: 80, extract: 0.4, sellP: 0.035 },
  founder: { label: 'Socios fundadores', from: 'Directorio', wealth: 45, ambition: 55, patience: 72, interference: 30, frugality: 60, commitM: 30, extract: 0.1, sellP: 0.05 },
};
/**
 * Tipo de propiedad real a comienzos de 2026, con retoques. El aporte sale de restar premios y patrocinio a los ingresos publicados (Forbes, 2025):
 * en 2026 todos gastan al tope menos Haas (Komatsu, The Race y Autosport, 2026). Lo que pone cada dueño es estimación nuestra.
 */
const REAL: Record<TeamId, { kind: OwnerKind; tweak?: Partial<OwnerState> }> = {
  mercedes: { kind: 'manufacturer', tweak: { ambition: 88, patience: 62, interference: 35 } },
  ferrari: { kind: 'manufacturer', tweak: { ambition: 96, patience: 34, interference: 78 } },
  mclaren: { kind: 'fund', tweak: { ambition: 90, patience: 60, wealth: 90, frugality: 45, commitM: 60 } },
  redbull: { kind: 'energyDrink' }, racingbulls: { kind: 'energyDrink', tweak: { ambition: 48, patience: 58, commitM: 95, frugality: 62 } },
  alpine: { kind: 'manufacturer', tweak: { ambition: 60, patience: 36, commitM: 125, frugality: 62 } },
  haas: { kind: 'family' }, audi: { kind: 'manufacturer', tweak: { ambition: 82, patience: 64, commitM: 150 } },
  williams: { kind: 'fund', tweak: { patience: 74, ambition: 68, commitM: 75 } }, astonmartin: { kind: 'tycoon', tweak: { commitM: 170 } },
  cadillac: { kind: 'corporate', tweak: { patience: 72, commitM: 215 } },
};
export const ownerInfo = (o: OwnerState): KindInfo => KINDS[o.kind];
export function makeOwner(s: GameState, kind: OwnerKind, name: string, since: ISODate, tweak: Partial<OwnerState> = {}): OwnerState {
  const k = KINDS[kind], j = (v: number): number => Math.round(clamp(v + rndRange(s, -7, 7), 5, 98));
  return {
    kind, name, wealth: j(k.wealth), ambition: j(k.ambition), patience: j(k.patience), interference: j(k.interference), frugality: j(k.frugality),
    commitM: Math.round(k.commitM * rndRange(s, 0.85, 1.15)), since, askedYear: 0, askedM: 0, lastDemand: since, missedYears: 0, ...tweak,
  };
}
export function initialOwner(s: GameState, raw: RawTeam, custom: boolean, budget?: 'shoestring' | 'solid' | 'billionaire'): OwnerState {
  if (custom) {
    const kind: OwnerKind = budget === 'billionaire' ? 'tycoon' : budget === 'solid' ? 'fund' : 'founder';
    return makeOwner(s, kind, raw.owner || KINDS[kind].label, s.date, budget === 'billionaire' ? { commitM: 180 } : budget === 'solid' ? { commitM: 110, patience: 65 } : { commitM: 60 });
  }
  const r = REAL[raw.id] ?? { kind: 'corporate' as OwnerKind };
  return makeOwner(s, r.kind, raw.owner, s.date, r.tweak);
}
/** Nombres ficticios para compradores. */
const BUYERS: Record<OwnerKind, string[]> = {
  manufacturer: ['Grupo Kaskel Motors', 'Norvik Automotriz', 'Tianhe Motor'], fund: ['Aldergate Capital', 'Fondo Bahía Norte', 'Meridian Partners', 'Cerro Alto Capital', 'Brackwater Deportes', 'Fondo Ribera Sur'],
  tycoon: ['Holding Varenne', 'Grupo Oskarsson', 'Inversiones Lacroix-Mendes'], family: ['Familia Bellandi', 'Hermanos Achterberg'],
  energyDrink: ['Voltara Bebidas', 'Rayo Energy'], corporate: ['Consorcio Halden', 'Grupo Pacífico Sur', 'Stellmark Industries'], founder: ['Sociedad de Empleados y Socios'],
};
/** Cómo gasta un equipo manejado por la IA según quién pone la plata. */
export const spendProfile = (o: OwnerState): number => Math.round(clamp((o.wealth - o.frugality) / 100 + 0.5, 0.1, 0.95) * 100) / 100;
export const buyerName = (s: GameState, k: OwnerKind): string => pick(s, BUYERS[k]);
