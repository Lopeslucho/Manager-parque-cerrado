/**
 * Elenco ficticio de la fábrica. Las ocho voces fijas (M1) viven en `state.voices` y se nombran con variables;
 * el resto son personajes de reparto que aparecen en historias y sucesos.
 */
import type { FactoryVoice } from '../core/types/game';

export type VoiceRole = FactoryVoice['role'];
/** variable de plantilla de cada voz fija */
export const VOICE_VAR: Record<VoiceRole, string> = {
  cabinet: 'gabinete', pressChief: 'jefaPrensa', chiefMechanic: 'mecanico', truckDriver: 'camionero', composites: 'compuestos', telemetry: 'telemetrista', cook: 'cocinero', tunnel: 'tunelera',
};
export const VOICE_AREA: Record<VoiceRole, string> = {
  cabinet: 'Jefa de gabinete', pressChief: 'Jefa de prensa', chiefMechanic: 'Jefe de mecánicos', truckDriver: 'Chofer del camión', composites: 'Encargada de compuestos', telemetry: 'Telemetría', cook: 'Cocina', tunnel: 'Ingeniera del túnel',
};
/** Intermediario ficticio: trae lo que nadie quiere proponer con su nombre. Las maniobras turbias van con él y no con jefes reales. */
export const REX = { from: 'Rex Halloran', fromRole: 'Consultor del paddock' };
/** Nombres posibles por voz: al cambiar de equipo se eligen otros. El primero es el de respaldo. */
export const VOICE_NAMES: Record<VoiceRole, readonly string[]> = {
  cabinet: ['Signe Halvorsen', 'Philippa Oakes', 'Renata Ferrarese'], pressChief: ['Bruna Salvatierra', 'Colette Marchand', 'Saoirse Devlin'],
  chiefMechanic: ['Owen Talbot', 'Piero Galvani', 'Dietmar Rausch'], truckDriver: ['Ruud Hoekstra', 'Fausto Bellucci', 'Ged Larkin'],
  composites: ['Deirdre Pryce', 'Agnieszka Wrona', 'Lorella Benassi'], telemetry: ['Ike Nwosu', 'Yusuf Demirel', 'Theo Castellan'],
  cook: ['Amadeo Perea', 'Basile Fontaine', 'Nando Quaglia'], tunnel: ['Kaja Nyholm', 'Ottilie Brenner', 'Imogen Sayer'],
};

/** Reparto ficticio: [nombre, área] */
export const CAST = {
  finanzas: ['Graciela Monti', 'Directora financiera'],
  legales: ['Ifeoma Adeyemi', 'Directora legal'],
  personal: ['Nuria Castellanos', 'Jefa de personal'],
  logistica: ['Tobías Kern', 'Jefe de logística'],
  simulacion: ['Leila Haddad', 'Jefa de simulación y correlación'],
  produccion: ['Hideo Kurata', 'Jefe de producción'],
  calidad: ['Sunniva Aas', 'Jefa de inspección'],
  medica: ['Pilar Quiroga', 'Médica del equipo'],
  preparador: ['Joaquín Beltrame', 'Preparador físico'],
  enlace: ['Augusto Brandt', 'Enlace del directorio'],
  sistemas: ['Emeka Balogun', 'Jefe de sistemas'],
  edificio: ['Colin Farraday', 'Mantenimiento de planta'],
  tester: ['Mirko Palacios', 'Piloto de simulador'],
  digital: ['Zoe Marchetti', 'Contenidos y redes'],
  viajes: ['Bettina Krol', 'Viajes y hoteles'],
  fiaTecnica: ['Oficina técnica de la FIA', 'FIA'],
  fiaCap: ['Administración del Tope de Gastos', 'FIA'],
  comisarios: ['Comisarios deportivos', 'FIA'],
} as const satisfies Record<string, readonly [string, string]>;
export type CastKey = keyof typeof CAST;
type From = { from: string; fromRole: string };
/** remitente del reparto */
export const de = (k: CastKey): From => ({ from: CAST[k][0], fromRole: CAST[k][1] });
/** remitente: una de las ocho voces fijas */
export const voz = (r: VoiceRole): From => ({ from: `{${VOICE_VAR[r]}}`, fromRole: VOICE_AREA[r] });
/** remitentes que salen del estado; los nombres los completa vars.ts */
export const PIL: From = { from: '{piloto}', fromRole: 'Piloto' }, PIL2: From = { from: '{companero}', fromRole: 'Piloto' }, STF: From = { from: '{staff}', fromRole: '{area}' };
export const DT: From = { from: '{dt}', fromRole: 'Dirección técnica' }, AERO: From = { from: '{jefeAero}', fromRole: 'Aerodinámica' }, DISENO: From = { from: '{disenador}', fromRole: 'Diseño' };
export const RENDI: From = { from: '{jefeRendimiento}', fromRole: 'Rendimiento en pista' }, ESTRAT: From = { from: '{estratega}', fromRole: 'Estrategia' }, DEPOR: From = { from: '{directorDeportivo}', fromRole: 'Dirección deportiva' };
export const BOXES: From = { from: '{jefeBoxes}', fromRole: 'Equipo de paradas' };
export const COMER: From = { from: '{comercial}', fromRole: 'Área comercial' }, ACAD: From = { from: '{directorAcademia}', fromRole: 'Academia' }, MOTOR: From = { from: '{motorista}', fromRole: 'Motorista' };
export const RIVAL: From = { from: '{jefeRival}', fromRole: 'Jefatura de {rival}' }, DIRECT: From = { from: 'Secretaría del directorio', fromRole: 'Directorio' };
