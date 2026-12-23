/** Variables para las plantillas y nombres en español que usa el mundo. */
import type { Actors, Vars } from '../../../content/types';
import type { AgendaActivity, DriverId, GameState, PartType, StaffRole, TeamId } from '../../types';
import { ageAt } from '../../util/dates';
import { lastDoneRound, player, staffOf, teammate, upcomingRound } from '../common';
import { closestRival, doneRounds, teamPoints, teamPos } from './ctx';
import { content } from './content';

export const ROLE: Record<StaffRole, string> = {
  teamPrincipal: 'jefe de equipo', technicalDirector: 'director técnico', headAero: 'jefe de aerodinámica', chiefDesigner: 'diseñador jefe',
  headPerformance: 'jefe de rendimiento', headStrategy: 'jefe de estrategia', sportingDirector: 'director deportivo', raceEngineer: 'ingeniero de carrera',
  pitCrewChief: 'jefe de mecánicos', commercialDirector: 'director comercial', academyDirector: 'director de la academia', scout: 'ojeador', headPU: 'jefe de unidades de potencia',
};
/** Con artículo, para insertar en frases. */
export const PART: Record<PartType, string> = {
  frontWing: 'el alerón delantero', rearWing: 'el alerón trasero', floor: 'el piso', sidepods: 'los pontones', suspension: 'la suspensión',
  brakes: 'los conductos de freno', gearbox: 'la caja de cambios', chassis: 'el chasis',
};
/** Nombre del circuito apto para «en {lugar}». */
export const PLACE: Record<string, string> = {
  'albert-park': 'Melbourne', shanghai: 'Shanghái', suzuka: 'Suzuka', bahrain: 'Sakhir', jeddah: 'Yeda', miami: 'Miami', montreal: 'Montreal', monaco: 'Mónaco',
  barcelona: 'Barcelona', 'red-bull-ring': 'Spielberg', silverstone: 'Silverstone', spa: 'Spa', hungaroring: 'Budapest', zandvoort: 'Zandvoort', monza: 'Monza',
  madring: 'Madrid', baku: 'Bakú', singapore: 'Singapur', cota: 'Austin', mexico: 'México', interlagos: 'Interlagos', 'las-vegas': 'Las Vegas', lusail: 'Lusail',
  'yas-marina': 'Abu Dabi', portimao: 'Portimão', istanbul: 'Estambul', imola: 'Imola', 'paul-ricard': 'Le Castellet', hockenheim: 'Hockenheim',
  nurburgring: 'Nürburgring', sepang: 'Sepang', 'buenos-aires': 'Buenos Aires', kyalami: 'Kyalami', estoril: 'Estoril', mugello: 'Mugello',
  'magny-cours': 'Magny-Cours', indianapolis: 'Indianápolis',
};
export const placeOf = (id: string | undefined): string => (id ? PLACE[id] ?? id : '—');

export function driverVars(s: GameState, id: DriverId | null | undefined, prefix = 'piloto'): Vars {
  const d = id ? s.drivers[id] : undefined; if (!d) return {};
  return { [prefix]: `${d.first} ${d.last}`, [`${prefix}Apellido`]: d.last, [`${prefix}_g`]: d.gender ?? 'm' };
}
export const bossName = (s: GameState, id: TeamId): string =>
  id === s.playerTeam ? s.manager.name : staffOf(s, id, 'teamPrincipal')?.name ?? `el jefe de ${s.teams[id]?.name ?? 'equipo'}`;

export function baseVars(s: GameState): Vars {
  const t = player(s), up = upcomingRound(s), last = lastDoneRound(s), r = up ?? last;
  const td = staffOf(s, t.id, 'technicalDirector'), st = staffOf(s, t.id, 'headStrategy');
  return {
    equipo: t.name, jefe: s.manager.name, anio: s.year, pos: teamPos(s, t.id), puntos: teamPoints(s, t.id), ronda: doneRounds(s),
    gp: r?.gpName ?? 'la próxima carrera', circuito: placeOf(r?.circuit), lugar: placeOf(r?.circuit), motorista: s.puMakers[t.pu.pu]?.maker ?? 'el motorista',
    dueno: String(s.flags[`biz.owner.${t.id}`] ?? 'el dueño'), sede: t.base.city, dt: td?.name ?? 'el director técnico', estratega: st?.name ?? 'el jefe de estrategia',
    proximoGp: up?.gpName ?? 'la próxima temporada', objetivo: t.board.targetPos,
  };
}
/** Básicas + actores + lo que aporte el guion. */
export function actorVars(s: GameState, a: Actors): Vars {
  const v = baseVars(s), rival = a.team ? s.teams[a.team] : closestRival(s), mate = a.driver ? a.driver2 ?? teammate(s, a.driver)?.id : a.driver2;
  Object.assign(v, driverVars(s, a.driver), driverVars(s, mate, 'companero'));
  if (rival) { v.rival = rival.name; v.jefeRival = bossName(s, rival.id); }
  const p = a.staff ? s.staff[a.staff] : undefined; if (p) { v.staff = p.name; v.rol = ROLE[p.role]; v.edad = ageAt(p.birth, s.date); }
  if (a.sponsor) { const dl = player(s).finance.deals.find(x => x.id === a.sponsor || x.sponsorId === a.sponsor); v.patrocinador = String(s.flags[`biz.sponsorName.${dl?.sponsorId ?? a.sponsor}`] ?? dl?.sponsorId ?? a.sponsor); }
  if (a.pu) v.motorista = s.puMakers[a.pu]?.maker ?? a.pu;
  return { ...v, ...(content().actorVars?.(s, a) ?? {}) };
}

export const ACTIVITY: Record<AgendaActivity, string> = {
  factoryWalk: 'Recorrer la fábrica', techMeeting: 'Reunión técnica', driverOneOnOne: 'Charla mano a mano con un piloto', driverDinner: 'Cena con los dos pilotos',
  allHands: 'Reunión general', boardMeeting: 'Reunión de directorio', ownerCall: 'Llamado con el dueño', sponsorEvent: 'Evento de patrocinador', sponsorHunt: 'Salir a buscar patrocinador',
  mediaDay: 'Día de prensa', exclusiveInterview: 'Entrevista exclusiva', fiaMeeting: 'Reunión con la FIA', teamPrincipalsLunch: 'Almuerzo con otro jefe de equipo', lobby: 'Hacer lobby',
  recruit: 'Reclutar', academyVisit: 'Visita a la academia', pitStopPractice: 'Práctica de paradas', simulatorSession: 'Sesión de simulador', financeReview: 'Revisión de cuentas',
  puSupplierVisit: 'Visita al motorista', strategyReview: 'Repaso de estrategia', fanEvent: 'Encuentro con hinchas', rest: 'Descansar',
};
