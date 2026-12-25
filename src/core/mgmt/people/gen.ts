/** Personas ficticias: pilotos de las camadas nuevas y staff que no figura en los datos reales. */
import type { Driver, DriverAttrs, GameState, RawDriver, RawStaff, Staff, StaffAttrs, StaffRole, TeamId } from '../../types';
import { NAMES } from '../../data';
import { addDays } from '../../util/dates';
import { clamp } from '../../util/math';
import { chance, normal, pick, rnd, rndInt, rndRange, weighted, type RngHost } from '../../util/rng';
import { flag, numFlag } from '../common';
import { ATTR_KEYS, ageExact, has, overall, overallOf, type AttrKey } from './model';

interface NameBank { nat: string; weight: number; firstM: string[]; firstF: string[]; last: string[] }
const B = (nat: string, weight: number, firstM: string, firstF: string, last: string): NameBank => ({ nat, weight, firstM: firstM.split(' '), firstF: firstF.split(' '), last: last.split(' ') });
const FALLBACK: NameBank[] = [
  B('GB', 14, 'Harry Callum Toby Freddie Louis Alfie', 'Jessica Abbi Emily', 'Bennett Harrison Whitmore Clarke Ashdown Pearce'),
  B('IT', 10, 'Matteo Lorenzo Niccolò Davide Pietro', 'Chiara Giulia', 'Bertolini Ferrante Marchesi Rinaldi Colonna'),
  B('BR', 8, 'Rafael Thiago Caio Bruno Enzo', 'Aurelia Luiza', 'Monteiro Carvalho Teixeira Prado Moraes'),
  B('AR', 7, 'Tomás Bautista Ignacio Santino Lautaro Valentín', 'Martina Delfina', 'Etcheverry Luna Peralta Ferreyra Bustamante Giménez'),
  B('FR', 8, 'Théo Hugo Victor Enzo', 'Lola Clara', 'Moreau Lefebvre Garnier Dumont'), B('ES', 6, 'Álvaro Pau Hugo Marc', 'Nerea Carla', 'Vidal Ortega Serrano Rovira'),
  B('DE', 5, 'Jonas Tim Finn Lukas', 'Sophia Lena', 'Hartmann Vogel Brandt Krüger'), B('NL', 4, 'Daan Sem Thijs', 'Maya Emma', 'Visser Dekker Bakker'),
  B('US', 5, 'Jake Tyler Mason', 'Chloe Ava', 'Hayes Sullivan Brooks'), B('AU', 4, 'Jack Cooper Lachlan', 'Joanne Ella', 'Doyle Fraser Mitchell'),
  B('JP', 5, 'Haruto Ren Sota', 'Yuka Miu', 'Kobayashi Matsuda Ishikawa'), B('MX', 3, 'Emiliano Diego Santiago', 'Regina Sofía', 'Cárdenas Villarreal Ibarra'),
  B('DK', 2, 'Frederik Oliver', 'Freja Ida', 'Lund Kjær Holm'), B('FI', 2, 'Aleksi Eetu', 'Aino Emma', 'Laine Koskinen'), B('SE', 2, 'Elias Nils', 'Elsa Maja', 'Lindqvist Berg'),
  B('PL', 2, 'Kacper Jan', 'Zofia Maja', 'Nowak Zieliński'), B('IN', 2, 'Arjun Kabir', 'Anaya Diya', 'Mehra Kapoor'), B('CO', 2, 'Sebastián Nicolás', 'Tatiana Laura', 'Restrepo Londoño'),
];
const BANK: NameBank[] = Array.isArray(NAMES) && NAMES.length ? (NAMES as NameBank[]) : FALLBACK;
export const NATIONS = BANK.map(b => b.nat);
/** Argentina pesa de más a propósito, pero dentro de lo creíble (≈ 8 % de cada camada). */
const natWeight = (b: NameBank, total: number): number => (b.nat === 'AR' ? Math.max(b.weight, total * 0.085) : b.weight);
export function pickNation(s: GameState): string { const tot = BANK.reduce((a, b) => a + b.weight, 0); return weighted(s, BANK, b => natWeight(b, tot)).nat; }

const slug = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function makeName(s: GameState, nat: string, female: boolean): { first: string; last: string } {
  const b = BANK.find(x => x.nat === nat) ?? BANK[0]!;
  let first = '', last = '';
  const taken = new Set<string>(); for (const id in s.drivers) taken.add(s.drivers[id]!.last); for (const id in s.staff) taken.add(s.staff[id]!.name);
  for (let i = 0; i < 24; i++) { first = pick(s, female && b.firstF.length ? b.firstF : b.firstM); last = pick(s, b.last); if (!taken.has(last) && !taken.has(`${first} ${last}`)) break; }
  return { first, last };
}
/** Nombre suelto para personal de taller: no reserva apellidos ni toca el azar de la partida. */
export function nameFor(g: RngHost, home: string): { name: string; nat: string } {
  const u = rnd(g), b = (u < 0.45 ? BANK.find(x => x.nat === home) : u < 0.7 ? BANK.find(x => x.nat === 'GB') : undefined) ?? weighted(g, BANK, x => x.weight), f = chance(g, 0.12) && b.firstF.length > 0; return { name: `${pick(g, f ? b.firstF : b.firstM)} ${pick(g, b.last)}`, nat: b.nat };
}
function codeFor(s: GameState, last: string): string {
  const L = slug(last).replace(/-/g, '').toUpperCase().padEnd(3, 'X'), used = new Set(Object.values(s.drivers).filter(d => d.series !== 'RETIRED').map(d => d.code));
  const c = [L.slice(0, 3)]; for (let i = 2; i < L.length; i++) c.push(L.slice(0, 2) + L[i]); for (let i = 3; i < L.length; i++) c.push(L[0]! + L[2] + L[i]);
  return c.find(x => !used.has(x)) ?? c[0]!;
}
const HELMET = ['#e4002b', '#0033a0', '#f6c700', '#ffffff', '#111111', '#00843d', '#ff6a13', '#6cace4', '#c8c9c7', '#7a1f3d', '#00a19b', '#f28cb1', '#5b3f8c', '#b5e300'];
const TRAITS: [string, number][] = [
  ['rainMaster', 5], ['qualyBeast', 6], ['tyreWhisperer', 6], ['lateBraker', 7], ['streetFighter', 5], ['crasher', 6], ['iceCold', 6], ['hothead', 7], ['teamPlayer', 7], ['egoist', 6], ['fanFavourite', 5], ['techSavvy', 6],
  ['slowStarter', 4], ['rocketStart', 5], ['comebackKid', 5], ['moneyDriven', 5], ['loyal', 6], ['partyLife', 3], ['workaholic', 6], ['politician', 3], ['mediaShy', 4], ['injuryProne', 2], ['sundaySpecialist', 5], ['consistentPoints', 6], ['homeHero', 4],
];
const CLASH: Record<string, string[]> = { crasher: ['consistentPoints', 'iceCold'], consistentPoints: ['crasher', 'hothead'], iceCold: ['hothead', 'crasher'], hothead: ['iceCold', 'consistentPoints'], teamPlayer: ['egoist'], egoist: ['teamPlayer'], loyal: ['moneyDriven'], moneyDriven: ['loyal'], partyLife: ['workaholic'], workaholic: ['partyLife'], slowStarter: ['rocketStart'], fanFavourite: ['mediaShy'], mediaShy: ['fanFavourite'] };
export function rollTraits(s: GameState, n: number, base: string[] = []): string[] {
  const out = [...base];
  for (let g = 0; out.length < n && g < 20; g++) { const t = weighted(s, TRAITS, x => x[1])[0]; if (!out.includes(t) && !out.some(o => CLASH[o]?.includes(t))) out.push(t); }
  return out;
}

/** Reparte atributos alrededor de una media `target`, con perfil propio. */
export function rollAttrs(s: GameState, target: number, spread = 5): DriverAttrs {
  const a = {} as DriverAttrs; for (const k of ATTR_KEYS) a[k] = target + normal(s, 0, spread * (k === 'pace' || k === 'racePace' ? 0.55 : 1));
  a.fitness = Math.max(a.fitness, 62 + rnd(s) * 14);
  shiftTo(a, target); return a;
}
export function shiftTo(a: DriverAttrs, target: number): void { for (let i = 0; i < 4; i++) { const e = target - overallOf(a); if (Math.abs(e) < 0.05) break; for (const k of ATTR_KEYS) a[k] = clamp(a[k] + e, 5, 99); } }

/** Techo de una promesa. `shift` corrige despacio para que el nivel de la F1 se mantenga estable por décadas. */
export function rollPotential(s: GameState, shift = 0): number {
  const u = rnd(s);
  if (u < 0.006) return clamp(rndRange(s, 94, 98.5), 0, 99);                     // prodigio: uno cada ~10 años
  if (u < 0.05) return clamp(rndRange(s, 87.5, 93.5) + shift * 0.7, 60, 95);    // futura figura
  if (u < 0.21) return clamp(rndRange(s, 79.5, 87) + shift, 55, 93);             // titular de F1
  return clamp(normal(s, 71, 5) + shift, 55, 83);                                // la mayoría no llega
}

export function wantsFor(s: GameState, d: Pick<Driver, 'traits' | 'birth' | 'attrs'>): Driver['wants'] {
  const T = (t: string): boolean => d.traits.includes(t), o = overallOf(d.attrs);
  return {
    roleFirst: T('egoist') || (o >= 90 && !T('teamPlayer') && rnd(s) < 0.6) || rnd(s) < 0.08,
    winning: clamp(0.55 + (o - 80) * 0.02 + normal(s, 0, 0.12), 0.15, 1), money: clamp((T('moneyDriven') ? 0.8 : T('loyal') ? 0.25 : 0.42) + normal(s, 0, 0.1), 0.08, 1),
    loyalty: clamp((T('loyal') ? 0.75 : T('moneyDriven') ? 0.12 : 0.32) + normal(s, 0, 0.1), 0.02, 1), project: clamp(0.45 + normal(s, 0, 0.13) + (T('techSavvy') ? 0.12 : 0), 0.1, 1),
  };
}
/** Completa la personalidad y las curvas de un piloto recién creado por el núcleo o por el generador. */
export function personalise(s: GameState, d: Driver): void {
  const age = ageExact(s, d), o = overall(d);
  if (!d.traits.length) d.traits = rollTraits(s, rndInt(s, 1, 2), age >= 34 && o > 80 && rnd(s) < 0.35 ? ['mentor'] : []);
  d.wants = wantsFor(s, d);
  d.growthRate = clamp(normal(s, 1, 0.16) + (has(d, 'workaholic') ? 0.1 : 0) - (has(d, 'partyLife') ? 0.12 : 0), 0.6, 1.5);
  // veteranos que siguen en gran nivel: su curva es más larga que la de la mayoría
  d.peakAge = clamp(normal(s, 29.5, 1.6), 26, 34); if (age > 33 && o >= 80) d.peakAge = Math.max(d.peakAge, age - 6.5);
  d.potential = Math.max(d.potential, o);
  d.retireIntent = age < 33 ? 0 : clamp((age - 33) * 5 + normal(s, 0, 6), 0, 60);
}

export interface GenOpts { nat?: string; age?: number; overall?: number; potential?: number; series: Driver['series']; seriesTeam?: string; female?: boolean }
export function createDriver(s: GameState, o: GenOpts): Driver {
  const nat = o.nat ?? pickNation(s), female = o.female ?? chance(s, 0.05), n = makeName(s, nat, female), age = o.age ?? rndRange(s, 16.6, 18.6);
  const potential = o.potential ?? rollPotential(s, numFlag(s, 'people:talentShift')), raw = clamp(o.overall ?? 0, 0, 99);
  // a los 17 un gran talento ya se nota, pero no del todo
  const target = raw || clamp(51.5 + (potential - 71) * 0.32 + (age - 17.5) * 2.2 + normal(s, 0, 2.6), 38, potential - 1);
  const traits = rollTraits(s, rnd(s) < 0.35 ? 2 : 1);
  let id = slug(`${n.first} ${n.last}`); if (s.drivers[id]) id = `${id}-${(numFlag(s, 'people:seq') + 1).toString(36)}`; flag(s, 'people:seq', numFlag(s, 'people:seq') + 1);
  const d: Driver = {
    id, first: n.first, last: n.last, code: codeFor(s, n.last), nat, birth: addDays(s.date, -Math.round(age * 365.25)), gender: female ? 'f' : 'm',
    attrs: rollAttrs(s, target), potential, aggression: clamp(normal(s, 55, 15), 10, 95), marketability: clamp(normal(s, 38 + (potential - 71) * 0.7, 11) + (female ? 14 : 0) + (traits.includes('fanFavourite') ? 15 : 0), 8, 90), traits,
    helmet: [pick(s, HELMET), pick(s, HELMET), pick(s, HELMET)], fictional: true, series: o.series, ...(o.seriesTeam ? { seriesTeam: o.seriesTeam } : {}),
    morale: 65, confidence: 58, form: 50, fatigue: 10, superLicence: [], penaltyPoints: [],
    career: { starts: 0, wins: 0, podiums: 0, poles: 0, fastestLaps: 0, points: 0, titles: 0 }, seasons: [], trackKnowledge: {}, relTeam: 0, relMate: 0,
    wants: { roleFirst: false, winning: 0.5, money: 0.4, loyalty: 0.3, project: 0.5 }, scouted: 0.12, moraleLog: [], growthRate: 1, peakAge: 29.5, retireIntent: 0,
  };
  personalise(s, d); s.drivers[id] = d; return d;
}

/** Alta de un juvenil real que por edad no estaba en los datos de 2026. Nombre, nacimiento y academia son hechos; el nivel es una estimación del juego. */
export function createReal(s: GameState, o: { first: string; last: string; nat: string; birth: string; potential: number }): Driver | null {
  const id = slug(`${o.first} ${o.last}`); if (s.drivers[id]) return null; const d = createDriver(s, { nat: o.nat, series: 'OTHER', age: 16.4, potential: clamp(normal(s, o.potential, 2), 70, 96) }), was = d.id;
  d.id = id; d.first = o.first; d.last = o.last; d.code = codeFor(s, o.last); d.birth = o.birth; d.gender = 'm'; d.fictional = false; delete s.drivers[was]; s.drivers[id] = d; return d;
}

// ───────────── Staff ─────────────
export const STAFF_KEYS: (keyof StaffAttrs)[] = ['aero', 'mech', 'innovation', 'leadership', 'strategy', 'communication', 'negotiation', 'scouting', 'reliability'];
/** Qué pesa en cada puesto. */
export const ROLE_WEIGHTS: Record<StaffRole, Partial<StaffAttrs>> = {
  teamPrincipal: { leadership: 0.4, negotiation: 0.2, communication: 0.2, strategy: 0.2 }, technicalDirector: { leadership: 0.25, aero: 0.25, mech: 0.2, innovation: 0.3 },
  headAero: { aero: 0.65, innovation: 0.25, leadership: 0.1 }, chiefDesigner: { mech: 0.45, innovation: 0.25, reliability: 0.2, aero: 0.1 }, headPerformance: { mech: 0.35, strategy: 0.25, aero: 0.2, reliability: 0.2 },
  headStrategy: { strategy: 0.7, communication: 0.2, leadership: 0.1 }, sportingDirector: { leadership: 0.35, strategy: 0.25, communication: 0.2, negotiation: 0.2 }, raceEngineer: { communication: 0.45, strategy: 0.25, mech: 0.3 },
  pitCrewChief: { leadership: 0.4, reliability: 0.4, communication: 0.2 }, commercialDirector: { negotiation: 0.6, communication: 0.4 }, academyDirector: { scouting: 0.5, leadership: 0.25, communication: 0.25 }, scout: { scouting: 0.8, communication: 0.2 }, headPU: { reliability: 0.4, innovation: 0.35, mech: 0.25 },
};
export function roleRating(p: { attrs: StaffAttrs }, role: StaffRole): number { let t = 0, w = 0; const W = ROLE_WEIGHTS[role]; for (const k in W) { const x = W[k as keyof StaffAttrs]!; t += p.attrs[k as keyof StaffAttrs] * x; w += x; } return w ? t / w : 50; }
/** Sueldo de mercado del staff (M USD/año, 2026). Director técnico de punta 5-8; jefe de aero 1,5-2,5; ingeniero de pista 0,2-0,6. */
const STAFF_TOP: Record<StaffRole, number> = { teamPrincipal: 12, technicalDirector: 8.5, headAero: 2.8, chiefDesigner: 2.4, headPerformance: 1.8, headStrategy: 0.9, sportingDirector: 1.6, raceEngineer: 0.7, pitCrewChief: 0.35, commercialDirector: 1.8, academyDirector: 0.7, scout: 0.25, headPU: 2.4 };
export const staffSalary = (role: StaffRole, rating: number, idx = 1): number => Math.max(0.06, Math.round(STAFF_TOP[role] * Math.pow(clamp(rating, 30, 97) / 95, 5) * idx * 100) / 100);
export function createStaff(s: GameState, role: StaffRole, rating: number, o: { nat?: string; age?: number; team?: TeamId } = {}): Staff {
  const nat = o.nat ?? (rnd(s) < 0.45 ? 'GB' : pickNation(s)), female = chance(s, 0.14), n = makeName(s, nat, female), W = ROLE_WEIGHTS[role];
  const attrs = {} as StaffAttrs; for (const k of STAFF_KEYS) attrs[k] = clamp(W[k] ? rating + normal(s, 0, 4) : normal(s, 48, 10), 15, 97);
  const e = rating - roleRating({ attrs }, role); for (const k in W) attrs[k as keyof StaffAttrs] = clamp(attrs[k as keyof StaffAttrs] + e, 15, 97);
  const id = `st-${slug(`${n.first} ${n.last}`)}-${(s.nextId++).toString(36)}`;
  const p: Staff = { id, name: `${n.first} ${n.last}`, nat, birth: addDays(s.date, -Math.round((o.age ?? rndRange(s, 31, 55)) * 365.25)), role, attrs, morale: 65, traits: [], fictional: true, scouted: o.team === s.playerTeam ? 1 : 0.35, ...(o.team ? { team: o.team } : {}) };
  s.staff[id] = p; return p;
}
export type { AttrKey, RawDriver, RawStaff };
