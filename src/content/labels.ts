/**
 * Nombres en español de los valores enumerados de src/core/types. `L.<grupo>[valor]`; `label(grupo, valor)` tolera lo que falte.
 * Los puestos van por área y no por persona, para no suponer el género de nadie.
 */
import { placeOf } from '../core/mgmt/world/vars';

export const L = {
  partType: { frontWing: 'Alerón delantero', rearWing: 'Alerón trasero', floor: 'Piso', sidepods: 'Pontones', suspension: 'Suspensión', brakes: 'Frenos', gearbox: 'Caja', chassis: 'Chasis' },
  facility: { windTunnel: 'Túnel de viento', cfd: 'Centro de cálculo', simulator: 'Simulador', factory: 'Taller', designOffice: 'Oficina técnica', pitTraining: 'Centro de paradas', academy: 'Academia', hq: 'Sede' },
  staffRole: { teamPrincipal: 'Jefatura de equipo', technicalDirector: 'Dirección técnica', headAero: 'Aerodinámica', chiefDesigner: 'Diseño', headPerformance: 'Rendimiento del auto', headStrategy: 'Estrategia', sportingDirector: 'Dirección deportiva', raceEngineer: 'Ingeniería de carrera', pitCrewChief: 'Jefatura de boxes', commercialDirector: 'Área comercial', academyDirector: 'Academia', scout: 'Ojeo', headPU: 'Motores' },
  staffAttr: { aero: 'Aerodinámica', mech: 'Mecánica', innovation: 'Ideas nuevas', leadership: 'Conducción', strategy: 'Lectura de carrera', communication: 'Comunicación', negotiation: 'Negociación', scouting: 'Ojo para el talento', reliability: 'Prolijidad' },
  driverAttr: { pace: 'Una vuelta', racePace: 'Ritmo de carrera', tyreMgmt: 'Cuidado de gomas', wet: 'Lluvia', overtaking: 'Sobrepaso', defending: 'Defensa', consistency: 'Regularidad', starts: 'Largadas', energyMgmt: 'Manejo de energía', feedback: 'Devolución al ingeniero', adaptability: 'Adaptación', composure: 'Sangre fría', fitness: 'Físico' },
  carArea: { aeroLow: 'Curva lenta', aeroMid: 'Curva media', aeroHigh: 'Curva rápida', dragEff: 'Velocidad en recta', mech: 'Agarre mecánico', brakes: 'Frenos', tyreDeg: 'Cuidado de gomas', tyreWarm: 'Calentamiento de gomas', cooling: 'Refrigeración', following: 'Aire sucio', reliability: 'Fiabilidad', weightOver: 'Peso de más' },
  puArea: { icePower: 'Potencia térmica', ersDeploy: 'Entrega eléctrica', ersHarvest: 'Recuperación de energía', reliability: 'Fiabilidad', driveability: 'Entrega progresiva', fuelEff: 'Consumo', weight: 'Peso' },
  puElement: { ICE: 'Motor de combustión', TC: 'Turbo', ES: 'Batería', CE: 'Centralita', MGUK: 'Motor eléctrico', EXH: 'Escape' },
  session: { FP1: 'Práctica 1', FP2: 'Práctica 2', FP3: 'Práctica 3', SQ: 'Clasificación sprint', SPRINT: 'Carrera sprint', Q: 'Clasificación', RACE: 'Carrera' },
  tyre: { S: 'Blandas', M: 'Medias', H: 'Duras', I: 'Intermedias', W: 'De lluvia' },
  compound: { C1: 'C1, el más duro', C2: 'C2', C3: 'C3', C4: 'C4', C5: 'C5, el más blando' },
  contractRole: { first: 'Primer piloto', second: 'Segundo piloto', equal: 'Titular, en igualdad', reserve: 'Reserva', academy: 'Academia', loan: 'A préstamo' },
  series: { F1: 'Fórmula 1', F2: 'Fórmula 2', F3: 'Fórmula 3', FREE: 'Sin equipo', OTHER: 'Otra categoría', RETIRED: 'Retirado' },
  projectStage: { concept: 'Idea', cfd: 'Cálculo', tunnel: 'Túnel', design: 'Diseño', manufacture: 'Fabricación', done: 'Terminado' },
  projectFocus: { peak: 'Rendimiento puro', balanced: 'Parejo', reliability: 'Fiabilidad', weight: 'Peso', following: 'Aire sucio', tyres: 'Cuidado de gomas' },
  ambition: { minor: 'Retoque', major: 'Evolución', concept: 'Concepto nuevo' },
  verdict: { ok: 'Rinde lo prometido', partial: 'Rinde a medias', fail: 'No rinde' },
  blocked: { noRuns: 'Sin horas de túnel', noCfd: 'Sin horas de cálculo', noMoney: 'Sin plata', shutdown: 'Fábrica cerrada por reglamento', homologation: 'Espera el ensayo de choque' },
  trackType: { high: 'Alta carga', low: 'Baja carga' },
  conceptId: { bold: 'Audaz', balanced: 'Equilibrado', safe: 'Conservador' },
  ledgerCat: {
    prize: 'Premios', sponsor: 'Patrocinadores', owner: 'Aporte de los dueños', merch: 'Tienda', engineSales: 'Venta de motores y piezas', driverSales: 'Venta de pilotos', other_in: 'Otros ingresos',
    salDrivers: 'Sueldos de pilotos', salStaff: 'Sueldos de jefes y apoyo', salEngineers: 'Sueldos de ingeniería', development: 'Desarrollo', manufacture: 'Fabricación', pu: 'Unidad de potencia', facilities: 'Mantenimiento', facilityBuild: 'Obras', logistics: 'Logística', hospitality: 'Hospitalidad', entryFee: 'Inscripción',
    crash: 'Choques', academy: 'Academia', scouting: 'Ojeadores', fines: 'Multas', interest: 'Intereses', marketing: 'Marketing', politics: 'Política', other_out: 'Otros gastos',
  },
  sponsorTier: { title: 'Patrocinador principal', major: 'Patrocinador mayor', minor: 'Patrocinador menor', supplier: 'Proveedor' },
  sponsorObjective: { finishAbove: 'Terminar por encima de un puesto', pointsInRace: 'Puntos en una carrera', podiums: 'Podios', wins: 'Victorias', qTop10: 'Entrar en la Q3', constructorsPos: 'Puesto en constructores', beatTeam: 'Terminar delante de un rival', media: 'Presencia en medios', noDnf: 'Carreras sin abandonos' },
  capVerdict: { ok: 'En regla', procedural: 'Falta de procedimiento', minor: 'Exceso menor', material: 'Exceso grave' },
  seasonPhase: { preseason: 'Pretemporada', testing: 'Ensayos', season: 'Temporada', summerBreak: 'Receso de agosto', postseason: 'Fin de temporada' },
  roundStatus: { future: 'Por correr', live: 'En curso', done: 'Corrida', cancelled: 'Cancelada' },
  weekendStage: { briefing: 'Previa', garage: 'En el box', live: 'En pista', debrief: 'Informe', done: 'Terminado' },
  resultStatus: { finished: 'Terminó', dnf: 'Abandonó', dns: 'No largó', dsq: 'Descalificado' },
  dnfKind: { crash: 'Despiste', collision: 'Choque con otro auto', mechanical: 'Rotura', puncture: 'Pinchadura', retired: 'Retirado por el equipo' },
  carStatus: { garage: 'En el box', grid: 'En la grilla', track: 'En pista', pitEntry: 'Entra a boxes', pitBox: 'Parado en boxes', pitExit: 'Sale de boxes', outLap: 'Vuelta de salida', inLap: 'Vuelta de regreso', slowing: 'Lento', stopped: 'Detenido', retired: 'Fuera de carrera', finished: 'Terminó' },
  flag: { green: 'Pista libre', yellow: 'Bandera amarilla', doubleYellow: 'Doble amarilla', vsc: 'Auto de seguridad virtual', sc: 'Auto de seguridad', red: 'Bandera roja', chequered: 'Bandera a cuadros', formation: 'Vuelta de formación' },
  paceMode: { 1: 'Conservar', 2: 'Cuidar', 3: 'Normal', 4: 'Apurar', 5: 'A fondo' },
  ersMode: { recharge: 'Recargar', balanced: 'Normal', push: 'Empujar', attack: 'Atacar', defend: 'Defender' },
  fightMode: { safe: 'Sin riesgos', normal: 'Normal', aggressive: 'Al límite' },
  runProgram: { setup: 'Puesta a punto', longRun: 'Tanda larga', qualiSim: 'Simulacro de clasificación', tyreTest: 'Comparar gomas', aeroTest: 'Medición aerodinámica', startPractice: 'Práctica de largada', installation: 'Vuelta de instalación' },
  setupKey: { frontWing: 'Alerón delantero', rearWing: 'Alerón trasero', rideHeight: 'Altura', suspension: 'Suspensión', antiRoll: 'Barras estabilizadoras', diff: 'Diferencial', brakeBias: 'Reparto de freno', cooling: 'Refrigeración' },
  teamOrders: { none: 'Libertad para correr', situational: 'Según la carrera', firstDriver: 'Primero, el primer piloto' },
  inboxKind: { info: 'Fábrica', decision: 'Para decidir', report: 'Informes', offer: 'Ofertas', board: 'Directorio', fia: 'FIA', press: 'Prensa', staff: 'Personal', driver: 'Pilotos', sponsor: 'Patrocinadores', academy: 'Academia', result: 'Resultados' },
  pressContext: { prerace: 'Conferencia del viernes', postQuali: 'Después de la clasificación', postRace: 'Después de la carrera', season: 'Antes de empezar el año', launch: 'Presentación del auto', silly: 'Mercado de pilotos', crisis: 'Rueda de crisis', title: 'Pelea por el título' },
  tone: { calm: 'Sereno', bold: 'Desafiante', honest: 'Frontal', evasive: 'Esquivo', attack: 'Al ataque' },
  negotiationStatus: { open: 'Abierta', agreed: 'Acordada', broken: 'Rota', expired: 'Vencida' },
  proposalStatus: { open: 'En debate', passed: 'Aprobada', rejected: 'Rechazada' },
  vote: { yes: 'A favor', no: 'En contra', abstain: 'Abstención' },
  investigationSubject: { cap: 'Tope de gastos', espionage: 'Espionaje', pu: 'Unidad de potencia', procedure: 'Procedimiento' },
  investigationStatus: { open: 'Abierta', guilty: 'Con sanción', cleared: 'Sin falta', settled: 'Acordada' },
  intelType: { photos: 'Fotos del auto', gps: 'Datos de GPS', poach: 'Contactar gente', leak: 'Filtración' },
  intelStatus: { running: 'En curso', success: 'Salió bien', failed: 'No dio nada', caught: 'Descubierta' },
  managerSkill: { technical: 'Técnica', negotiation: 'Negociación', media: 'Prensa', politics: 'Política', motivation: 'Motivación', strategy: 'Estrategia' },
  background: { engineer: 'Ingeniería', exDriver: 'Ex piloto', business: 'Negocios', strategist: 'Estrategia', journalist: 'Periodismo' },
  agendaActivity: {
    factoryWalk: 'Recorrer la fábrica', techMeeting: 'Reunión técnica', driverOneOnOne: 'Charla a solas con un piloto', driverDinner: 'Cena con los dos pilotos', allHands: 'Reunión general', boardMeeting: 'Reunión de directorio', ownerCall: 'Llamado con los dueños', sponsorEvent: 'Evento de patrocinador',
    sponsorHunt: 'Salir a buscar patrocinador', mediaDay: 'Día de prensa', exclusiveInterview: 'Entrevista exclusiva', fiaMeeting: 'Reunión con la FIA', teamPrincipalsLunch: 'Almuerzo con otro jefe de equipo', lobby: 'Juntar votos', recruit: 'Reclutar', academyVisit: 'Visita a la academia', pitStopPractice: 'Práctica de paradas',
    simulatorSession: 'Sesión de simulador', financeReview: 'Revisión de cuentas', puSupplierVisit: 'Visita al motorista', strategyReview: 'Repaso de estrategia', fanEvent: 'Encuentro con hinchas', rest: 'Descansar',
  },
  weekendActivity: { trackWalk: 'Caminar la pista', fridayTalk: 'Charla del viernes', f2Garage: 'Pasar por el box de F2', rivalBoss: 'Café con otro jefe', partnersNight: 'Cena con socios', driverTime: 'Un rato con el piloto', wallHour: 'Una hora en el muro' },
  decisionKind: { signing: 'Fichaje', release: 'Salida', part: 'Pieza', focus: 'Reparto del desarrollo', concept: 'Concepto', vote: 'Voto', promise: 'Promesa', override: 'Desautorización al muro', strategy: 'Estrategia', sponsor: 'Patrocinio', facility: 'Obra', pu: 'Motor', press: 'Prensa', story: 'Historia', other: 'Otra' },
  decisionVerdict: { better: 'Mejor de lo previsto', asExpected: 'Como se esperaba', worse: 'Peor de lo previsto', unknown: 'Sin medir' },
  commitmentStatus: { open: 'Vigente', kept: 'Cumplida', broken: 'Rota', renegotiated: 'Renegociada', void: 'Sin efecto' },
  commitmentTo: { driver: 'Piloto', staff: 'Personal', board: 'Directorio', sponsor: 'Patrocinador', press: 'Prensa', team: 'Otro equipo' },
  voiceRole: { cabinet: 'Jefatura de gabinete', pressChief: 'Prensa', chiefMechanic: 'Mecánica', truckDriver: 'Camión', composites: 'Compuestos', telemetry: 'Telemetría', cook: 'Cocina', tunnel: 'Túnel de viento' },
  pitPriority: { ahead: 'Para primero el que va adelante', first: 'Para primero el primer piloto', alternate: 'Se alterna' },
  racing: { free: 'Carrera libre', noContact: 'Libre, sin tocarse', holdAfterStops: 'Se mantienen puestos después de la última parada' },
  newParts: { ahead: 'Al que va mejor en el campeonato', first: 'Al primer piloto', alternate: 'Se alternan' },
  pitTraining: { speed: 'Velocidad', consistency: 'Regularidad', rest: 'Descanso' },
  delegateArea: { setup: 'Puesta a punto', strategy: 'Estrategia', parts: 'Piezas', pu: 'Motor', sponsors: 'Patrocinio', press: 'Prensa', scouting: 'Ojeo', pitTraining: 'Práctica de boxes', manufacture: 'Fabricación', staff: 'Personal' },
  delegateMode: { yo: 'Decido yo', resolve: 'Que lo resuelvan' },
  difficulty: { accesible: 'Accesible', realista: 'Realista', exigente: 'Exigente', leyenda: 'Leyenda' },
  mode: { career: 'Carrera', newTeam: 'Equipo propio', scenario: 'Desafío' },
  medal: { bronze: 'Bronce', silver: 'Plata', gold: 'Oro' },
  /** motivos de sanción del motor (Offence en racecontrol.ts), para después de «por» */
  offence: {
    collision: 'causar un choque', offTrackAdvantage: 'sacar ventaja fuera de la pista', trackLimits: 'exceder los límites de pista', pitSpeeding: 'exceso de velocidad en boxes', jumpStart: 'adelantarse en la largada', unsafeRelease: 'salida insegura del box',
    scOvertake: 'pasar con el auto de seguridad en pista', vscOvertake: 'pasar con el auto de seguridad virtual', yellowOvertake: 'pasar con bandera amarilla', blueFlags: 'no respetar las banderas azules', impeding: 'estorbar a otro auto', tyreRule: 'no usar los dos compuestos obligatorios',
  },
} as const satisfies Record<string, Record<string, string>>;
export type LabelGroup = keyof typeof L;

const human = (k: string): string => { const x = k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').toLocaleLowerCase('es'); return x.charAt(0).toLocaleUpperCase('es') + x.slice(1); };
export const label = (group: string, v: string | number): string => (L as Record<string, Record<string, string>>)[group]?.[String(v)] ?? human(String(v));
/** nombre del circuito sin artículo: sirve para «en {lugar}» y «de {lugar}» */
export const circuitPlace = (id: string): string => placeOf(id);

/** Lo mismo, pero listo para meter en una frase: con artículo y en minúscula. */
export const CON_ARTICULO: Record<string, Record<string, string>> = {
  partType: { frontWing: 'el alerón delantero', rearWing: 'el alerón trasero', floor: 'el piso', sidepods: 'los pontones', suspension: 'la suspensión', brakes: 'los conductos de freno', gearbox: 'la caja de cambios', chassis: 'el chasis' },
  facility: { windTunnel: 'el túnel de viento', cfd: 'el centro de cálculo', simulator: 'el simulador', factory: 'el taller', designOffice: 'la oficina técnica', pitTraining: 'el centro de paradas', academy: 'la academia', hq: 'la sede' },
  puElement: { ICE: 'el motor de combustión', TC: 'el turbo', ES: 'la batería', CE: 'la centralita', MGUK: 'el motor eléctrico', EXH: 'el escape' },
};

/** Rótulos cortos del muro en celular (uso con el pulgar). */
export const MURO_MOVIL = {
  ordenes: 'Órdenes',
  puesta: 'Puesta a punto',
  ingeniero: 'Ingeniero',
  frenarProg: 'Frenar tanda',
  seguirProg: 'Seguir tanda',
  abrirMandos: 'Abrir mandos',
  achicarMandos: 'Achicar mandos',
  verTabla: 'Tiempos',
  corte: 'Corte',
  enZona: 'en zona',
  boxes: 'A boxes',
  cancelar: 'Cancelar',
  salir: 'Que salga',
  volver: 'Que vuelva',
  sinTiempo: 'Sin t.',
  enGaraje: 'En box',
  enPista: 'Pista',
  adelante: 'Adel.',
  atras: 'Atrás',
  verOtro: 'Ver otro auto',
} as const;
