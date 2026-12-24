/** Qué puede resolver tu gente y qué cambia de verdad en el motor con cada modo (leído de src/core/mgmt). */
import type { DelegateArea, DelegateRule, GameState, Staff, StaffRole } from '@core/types';
import { roleRating } from '@core/mgmt/people/gen';
import type { IconName } from '@ui/kit';

/** En la partida hay tres modos; el motor distingue «yo», «resuelven con límite» (maxM / notIf) y «resuelven». */
export type Mode = 'yo' | 'limite' | 'ellos';
export interface AreaDef {
  id: DelegateArea; title: string; icon: IconName; group: 'auto' | 'pista' | 'gente'; role?: StaffRole; voice?: 'pressChief' | 'composites';
  yo: string; ellos: string; /** sólo las áreas donde el motor mira un monto o el tope */ limite?: { text: string; from: number; min: number; max: number; step: number; unit: string; tope?: boolean };
}
export const DELEGABLE: AreaDef[] = [
  { id: 'parts', title: 'Desarrollo y montaje', icon: 'aleron', group: 'auto', role: 'technicalDirector', yo: 'Vos elegís qué pieza se desarrolla y qué lleva cada auto.', ellos: 'La dirección técnica planea las mejoras del año, abre los proyectos y monta lo mejor que haya. El auto del año que viene lo seguís decidiendo vos.' },
  { id: 'manufacture', title: 'Repuestos', icon: 'taller', group: 'auto', voice: 'composites', yo: 'Vos encargás cada unidad. Si falta un alerón de repuesto, te avisan.', ellos: 'El taller fabrica para que siempre haya repuestos, sin preguntar cuánto sale.', limite: { text: 'Fabrican solos los pedidos chicos. Lo que pase del límite queda para vos.', from: 2, min: 0.5, max: 10, step: 0.5, unit: 'por pedido', tope: true } },
  { id: 'pu', title: 'Motor', icon: 'motor', group: 'auto', role: 'headPU', yo: 'Vos decidís cuándo se estrena cada elemento y cuándo se paga una sanción.', ellos: 'Los de motores rotan los elementos y eligen dónde conviene la sanción. Si hay puestos de penalización, te llega un aviso urgente.' },
  { id: 'setup', title: 'Puesta a punto', icon: 'ajustes', group: 'pista', role: 'raceEngineer', yo: 'En las prácticas trabajás con cada ingeniero y cerrás la puesta a punto.', ellos: 'Cada ingeniero de carrera la busca solo en las prácticas. Vale lo que valga tu ingeniero.' },
  { id: 'strategy', title: 'Muro de boxes', icon: 'muro', group: 'pista', role: 'headStrategy', yo: 'Las paradas y las gomas las decidís vos, con la recomendación del muro a la vista.', ellos: 'El muro maneja la carrera entera. Vos podés mirar.' },
  { id: 'pitTraining', title: 'Práctica de paradas', icon: 'pistola', group: 'pista', role: 'pitCrewChief', yo: 'Vos elegís entre velocidad, constancia y descanso.', ellos: 'El jefe de boxes elige la rutina de la semana según el cansancio y reemplaza a los lesionados.' },
  { id: 'sponsors', title: 'Patrocinadores', icon: 'acuerdo', group: 'gente', role: 'commercialDirector', yo: 'Cada oferta te llega al correo y la firma es tuya.', ellos: 'El área comercial negocia y firma lo que valga la pena, de cualquier tamaño.', limite: { text: 'Firman solos los contratos chicos. Los grandes te esperan.', from: 5, min: 1, max: 60, step: 1, unit: 'por año' } },
  { id: 'staff', title: 'Personal', icon: 'personal', group: 'gente', role: 'sportingDirector', yo: 'Si quieren llevarse a alguien o se vence un contrato, resolvés vos.', ellos: 'Igualan las ofertas de los rivales y renuevan los contratos que se vencen.', limite: { text: 'Retienen y renuevan a quien cueste hasta este sueldo. Por los caros te preguntan.', from: 1, min: 0.1, max: 8, step: 0.1, unit: 'por año' } },
  { id: 'scouting', title: 'Ojeo y academia', icon: 'ojeador', group: 'gente', role: 'academyDirector', yo: 'Vos mandás a los ojeadores y ubicás a los chicos en F2 y F3.', ellos: 'Los ojeadores salen solos y la academia busca butaca para cada juvenil.' },
  { id: 'press', title: 'Prensa', icon: 'prensa', group: 'gente', voice: 'pressChief', yo: 'Las ruedas de prensa las das vos y el calendario te espera.', ellos: 'Va la jefa de prensa: respuestas correctas, ningún título, y nadie te pregunta a vos.' },
];
export const GROUPS: { id: AreaDef['group']; title: string }[] = [{ id: 'auto', title: 'El auto' }, { id: 'pista', title: 'En la pista' }, { id: 'gente', title: 'La gente y la plata' }];

/** «consultame» hoy no hace nada propio en el motor: en motor actúan igual que con «resuelven» y en el resto igual que con «yo». */
export const modeOf = (a: AreaDef, r: DelegateRule): Mode => (r.mode === 'yo' ? 'yo' : r.mode === 'consultame' ? (a.id === 'pu' ? 'ellos' : 'yo') : a.limite && (r.maxM !== undefined || r.notIf?.length) ? 'limite' : 'ellos');
export const ruleOf = (a: AreaDef, m: Mode): DelegateRule => (m === 'yo' ? { mode: 'yo' } : m === 'ellos' || !a.limite ? { mode: 'resolve' } : { mode: 'resolve', maxM: a.limite.from, ...(a.limite.tope ? { notIf: ['tope' as const] } : {}) });

/** quién lo haría, y qué tan bueno es: delegar rinde lo que rinde esa persona */
export function incharge(s: GameState, a: AreaDef): { name: string; level: string } | null {
  if (a.voice) { const v = s.voices.find((x) => x.role === a.voice && !x.gone); return v ? { name: v.name, level: '' } : null; }
  const of = (id: string): Staff[] => s.teams[id]!.staff.map((x) => s.staff[x]!).filter((x) => x?.role === a.role), q = (l: Staff[]): number => (l.length ? l.reduce((n, x) => n + roleRating(x, x.role), 0) / l.length : 0);
  const l = of(s.playerTeam), p = l[0];
  if (!p) return null;
  const mine = q(l), pos = 1 + s.teamOrder.filter((id) => id !== s.playerTeam && q(of(id)) > mine).length;
  return { name: l.length > 1 ? l.slice(0, 2).map((x) => x.name).join(' y ') : p.name, level: pos <= 2 ? 'de lo mejor de la parrilla' : pos <= 5 ? 'por encima de la media' : pos <= 8 ? 'en la media de la parrilla' : 'por debajo de la media' };
}
