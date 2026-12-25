/** Lo que la agenda necesita saber: con quién es cada actividad, qué mueve, qué chance tiene de salir bien y qué pasa si se deja. */
import '@core/mgmt/api';
import type { AgendaActivity, GameState } from '@core/types';
import { ACTIVITIES, agendaOptions, freeSlots, quality, weekSlots } from '@core/mgmt/world/agenda';
import { hasPerk, weekKind } from '@core/mgmt/world/ctx';
import { ACTIVITY } from '@core/mgmt/world';
import { addDays, mondayOf } from '@core/util/dates';

export type Opcion = ReturnType<typeof agendaOptions>[number];
export const nombre = (a: AgendaActivity): string => ACTIVITY[a];
export const GRUPOS: { id: string; name: string; list: AgendaActivity[] }[] = [
  { id: 'fabrica', name: 'Con la fábrica', list: ['factoryWalk', 'techMeeting', 'pitStopPractice', 'strategyReview', 'simulatorSession', 'academyVisit', 'allHands'] },
  { id: 'pilotos', name: 'Con los pilotos', list: ['driverOneOnOne', 'driverDinner', 'recruit'] },
  { id: 'plata', name: 'Con los que ponen la plata', list: ['boardMeeting', 'ownerCall', 'sponsorEvent', 'sponsorHunt', 'financeReview'] },
  { id: 'paddock', name: 'Con el paddock', list: ['lobby', 'teamPrincipalsLunch', 'fiaMeeting', 'puSupplierVisit'] },
  { id: 'afuera', name: 'Con los de afuera', list: ['mediaDay', 'exclusiveInterview', 'fanEvent'] },
  { id: 'vos', name: 'Con nadie', list: ['rest'] },
];
/** Qué mueve si sale bien y qué queda igual si no se hace. */
export const MUEVE: Record<AgendaActivity, [string, string]> = {
  factoryWalk: ['Ánimo de la fábrica y unidad del equipo', 'La fábrica sigue sin verte por ahí'], techMeeting: ['Ritmo de los proyectos en marcha', 'Los proyectos siguen al ritmo que traen'],
  pitStopPractice: ['Tiempo de las paradas', 'La cuadrilla practica sin vos'], strategyReview: ['Decisiones del muro en la próxima carrera', 'El muro llega con lo que ya sabe'], simulatorSession: ['Puesta a punto con la que llegás el viernes', 'El viernes se arranca más lejos de la puesta a punto'],
  academyVisit: ['Progreso y ganas de un juvenil', 'El juvenil se entera de vos por otros'], allHands: ['Ánimo, unidad y presión, todo junto', 'Nadie explica en voz alta para dónde va el equipo'],
  driverOneOnOne: ['Ánimo y confianza de ese piloto', 'Lo que le molesta sigue sin decirse'], driverDinner: ['Cómo se llevan tus pilotos', 'La distancia entre ellos la manejan ellos'], recruit: ['Cómo viene una negociación abierta', 'La negociación avanza sólo por escrito'],
  boardMeeting: ['Confianza del directorio', 'El directorio saca sus conclusiones con la tabla'], ownerCall: ['Humor del dueño', 'El dueño se entera por los diarios'], sponsorEvent: ['Satisfacción de un patrocinador', 'El patrocinador más frío se enfría un poco más'], sponsorHunt: ['Ofertas nuevas', 'Llegan sólo las ofertas que llegan solas'], financeReview: ['Gastos que se pueden evitar', 'Los gastos siguen como están'],
  lobby: ['Votos en una propuesta abierta', 'Se vota sin que hayas hablado con nadie'], teamPrincipalsLunch: ['Relación con otro jefe de equipo', 'Ese jefe no te debe nada'], fiaMeeting: ['Trato con la FIA', 'La FIA sólo te escucha cuando hay un problema'], puSupplierVisit: ['Trato con el motorista', 'El motorista atiende primero a otros'],
  mediaDay: ['Trato con la prensa', 'La prensa escribe sin tu versión'], exclusiveInterview: ['Tu reputación', 'Otro cuenta tu historia'], fanEvent: ['Hinchada', 'La hinchada se entretiene con otro'], rest: ['Tu energía', 'Seguís con la energía que te queda'],
};
/** Reparto exacto de resultados: el motor suma un azar parejo de ±24 a la calidad y corta en 30, 53 y 80. */
export function reparto(s: GameState, a: AgendaActivity, target?: string): { mal: number; pasa: number; bien: number; muy: number; need: number; fresh: number; energy: number } {
  const x = quality(s, a, target), F = (v: number): number => Math.max(0, Math.min(1, (v - (x.q - 24)) / 48)), rest = a === 'rest', muy = 1 - F(80);
  return { mal: F(30), pasa: F(53) - F(30), bien: F(80) - F(53) + (rest ? muy : 0), muy: rest ? 0 : muy, need: x.need, fresh: x.fresh, energy: ACTIVITIES[a].energy };
}
export const mejorBlanco = (s: GameState, o: Opcion): string | undefined => o.targets?.length ? [...o.targets].sort((a, b) => { const x = quality(s, o.activity, a.id), y = quality(s, o.activity, b.id); return y.need * y.fresh - x.need * x.fresh; })[0]!.id : undefined;
export const falta = (n: number): string => (n >= 0.7 ? 'Urge' : n >= 0.45 ? 'Hace falta' : n >= 0.25 ? 'Suma' : 'Puede esperar');
/** Energía prevista para el lunes que viene: lo que gastás, lo que recuperás y lo que cuesta viajar. */
export function lunes(s: GameState, mas?: AgendaActivity): { energy: number; gasta: number; recupera: number; viaje: number } {
  const a = s.agenda, left: { activity: AgendaActivity }[] = [...a.planned.filter((p) => !p.done), ...(mas ? [{ activity: mas }] : [])], libre = Math.max(0, freeSlots(s) - (mas ? ACTIVITIES[mas].cost : 0)), gasta = left.reduce((n, p) => n + (p.activity === 'rest' ? 0 : ACTIVITIES[p.activity].energy), 0), rest = left.filter((p) => p.activity === 'rest').length * 17, viaje = -{ race: -7, tour: -12, normal: 0, quiet: 4, shutdown: 16 }[weekKind(s, a.week)], recupera = 11 + (hasPerk(s, 'resistente') ? 6 : 0) + libre * 3 + rest;
  return { energy: Math.max(0, Math.min(100, Math.max(0, a.energy - gasta) + recupera - viaje)), gasta, recupera, viaje };
}
const TIPO: Record<ReturnType<typeof weekKind>, string> = { race: 'Semana de carrera', tour: 'Dos carreras seguidas', normal: 'En la fábrica', quiet: 'Sin carreras cerca', shutdown: 'Parada de verano' };
export const semanas = (s: GameState, n = 4): { monday: string; kind: string; race: string | null; slots: number }[] => [...Array(n).keys()].map((i) => { const monday = addDays(mondayOf(s.date), 7 * (i + 1)), r = s.season.rounds.find((x) => x.status !== 'cancelled' && x.dates[1] >= monday && x.dates[1] <= addDays(monday, 6)); return { monday, kind: TIPO[weekKind(s, monday)], race: r ? r.gpName : null, slots: weekSlots(s, monday) }; });
