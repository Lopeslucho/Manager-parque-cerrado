/** La cuadrilla de boxes con nombre y puesto: una sola para los dos autos, como en la F1 real. Ficticia, estable por semilla; se renueva un puesto por año. Sale de los valores reales de team.pit. */
import type { GameState, Team, TeamId } from '../../types';
import { clamp } from '../../util/math';
import { gauss, hashSeed, Rng } from '../../util/rng';
import { numFlag } from '../common';
import { nameFor } from './gen';

export const CREW_ROLES = ['gunFL', 'gunFR', 'gunRL', 'gunRR', 'offFL', 'offFR', 'offRL', 'offRR', 'onFL', 'onFR', 'onRL', 'onRR', 'jackFront', 'jackRear', 'steadyL', 'steadyR', 'wingL', 'wingR', 'release', 'spareJackFront', 'spareJackRear'] as const;
export type CrewRole = (typeof CREW_ROLES)[number];
export interface CrewMember { name: string; nat: string; role: CrewRole; skill: number; fatigue: number; errors: number; since: number }
/** Puestos que deciden el tiempo de la parada: pesan más en el error que muestra cada uno. */
const LOAD: Partial<Record<CrewRole, number>> = { gunFL: 1, gunFR: 1, gunRL: 1.15, gunRR: 1.15, jackFront: 0.8, jackRear: 0.7, onRL: 0.6, onRR: 0.6, onFL: 0.5, onFR: 0.5, release: 0.6 };

/** Año en que entró quien hoy ocupa el puesto. Cada año cambia un puesto; con sueldos atrasados se van más. */
function joined(s: GameState, team: TeamId, car: 0 | 1, i: number): number {
  const n = CREW_ROLES.length, off = (hashSeed(s.seed, team, car, 'crew') >>> 0) % n; for (let y = s.year; y > 2026; y--) if ((off + (y - 2026) * 5) % n === i) return y;
  return 2026 - ((hashSeed(s.seed, team, car, i, 'antes') >>> 0) % 6);
}
export function pitCrews(s: GameState, team: TeamId): { car: 0 | 1; people: CrewMember[] }[] {
  const t: Team | undefined = s.teams[team]; if (!t) return []; const p = t.pit;
  return ([0] as const).map(car => ({
    car, people: CREW_ROLES.map((role, i): CrewMember => {
      const since = joined(s, team, car, i), g = new Rng(hashSeed(s.seed, team, car, role, since)), who = nameFor(g, t.nat), own = gauss(g) * 5, green = clamp(2 - (s.year - since), 0, 2) * 2.5, skill = clamp((p.skill + p.consistency) / 2 + own - green, 15, 99);
      // errores del año por cada cien paradas, según la regularidad del equipo y lo exigido del puesto
      return { name: who.name, nat: who.nat, role, since, skill: Math.round(skill), fatigue: Math.round(clamp(p.fatigue * (0.85 + g.float() * 0.3), 0, 100)), errors: Math.round(clamp((104 - p.consistency) * 0.055 * (LOAD[role] ?? 0.3) - own * 0.05, 0, 9) * 10) / 10 };
    }),
  }));
}
export const crewTurnover = (s: GameState, team: TeamId): number => numFlag(s, `people:pitNew:${team}`);
