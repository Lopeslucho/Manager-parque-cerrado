/**
 * Lo común a pilotos, mercado, personal, academia y boxes: palabras, lecturas del estado y puerta a las consultas de personas.
 * Los textos de src/content mandan si existen; acá está el respaldo para las claves que el banco no trae.
 */
import type { Commitment, Contract, Driver, DriverId, GameApi, GameState, Negotiation, Rumor, SessionResult, Staff, StaffRole, Team, TeamId } from '@core/types';
import { JUNIOR_SERIES } from '@core/data';
import { ageAt, diffDays, fechaCorta, yearOf } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { hasApi, query } from '@app/api';
import { hash, say } from '@ui/kit';

// ───────────── Consultas ─────────────
/** Consulta por nombre: sirve también para las que el contrato de tipos todavía no nombra. Si no está, devuelve `fallback`. */
export const ask = <T>(name: string, fallback: T, ...args: unknown[]): T => query(name as keyof GameApi, (a) => (a as unknown as Record<string, (...x: unknown[]) => T>)[name]!(...args), fallback);
export const can = (name: string): boolean => hasApi(name as keyof GameApi);
export const flagNum = (s: GameState, k: string): number => { const v = s.flags[k]; return typeof v === 'number' ? v : 0; };
export const flagStr = (s: GameState, k: string): string | null => { const v = s.flags[k]; return typeof v === 'string' ? v : null; };

// ───────────── Palabras ─────────────
export const plural = (n: number, uno: string, varios: string): string => `${num(n)} ${n === 1 ? uno : varios}`;
export const anios = (n: number): string => plural(n, 'año', 'años');
export const enDias = (hoy: string, d: string): string => { const n = diffDays(hoy, d); return n < 0 ? `venció el ${fechaCorta(d)}` : n === 0 ? 'hoy' : n === 1 ? 'mañana' : n < 60 ? `en ${n} días` : `el ${fechaCorta(d)}${d.slice(0, 4) !== hoy.slice(0, 4) ? ` de ${d.slice(0, 4)}` : ''}`; };
export const lower = (t: string): string => t.charAt(0).toLocaleLowerCase('es') + t.slice(1);
export const upper = (t: string): string => t.charAt(0).toLocaleUpperCase('es') + t.slice(1);
export const lista = (l: string[]): string => (l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} ${/^h?i/i.test(l[l.length - 1]!) ? 'e' : 'y'} ${l[l.length - 1]}`);

export const ROL_PILOTO: Record<string, string> = { first: 'Primer piloto', equal: 'Titular, en igualdad', second: 'Segundo piloto', reserve: 'Reserva', academy: 'Academia', loan: 'A préstamo por un año' };
export const ROL: Record<StaffRole, string> = {
  teamPrincipal: 'Jefe de equipo', technicalDirector: 'Dirección técnica', headAero: 'Aerodinámica', chiefDesigner: 'Diseño', headPerformance: 'Rendimiento del auto', headStrategy: 'Estrategia', sportingDirector: 'Dirección deportiva',
  raceEngineer: 'Ingeniería de pista', pitCrewChief: 'Jefatura de boxes', commercialDirector: 'Dirección comercial', academyDirector: 'Dirección de la academia', scout: 'Ojeo', headPU: 'Unidad de potencia',
};
/** qué cambia en el juego quien ocupa cada puesto: dicho en lo que el jefe puede ver */
export const APORTE: Record<StaffRole, string> = {
  teamPrincipal: 'La cara del equipo.', technicalDirector: 'Marca el ritmo de todo el desarrollo y cuánto de lo que promete el túnel aparece en la pista.', headAero: 'Cuánta carga gana cada pieza nueva.', chiefDesigner: 'Peso, fiabilidad y tiempo de fabricación de las piezas.',
  headPerformance: 'Que las simulaciones del viernes se parezcan al domingo.', headStrategy: 'Las ventanas de parada y las llamadas bajo auto de seguridad.', sportingDirector: 'Las paradas, las reglas y las discusiones con los comisarios.',
  raceEngineer: 'La puesta a punto y la radio: cuánto le saca el piloto al auto.', pitCrewChief: 'Cuánto crece la cuadrilla y qué tan seguido se equivoca.', commercialDirector: 'La plata de los patrocinadores y lo contentos que están.', academyDirector: 'Cuánto crecen los juveniles y si quieren venir.',
  scout: 'Qué tan angostas son las dudas sobre un piloto.', headPU: 'La evolución y la fiabilidad del motor propio.',
};
/** lo que más pesa en cada puesto, en orden */
export const PESA: Record<StaffRole, [string, string, string]> = {
  teamPrincipal: ['leadership', 'negotiation', 'communication'], technicalDirector: ['innovation', 'aero', 'leadership'], headAero: ['aero', 'innovation', 'leadership'], chiefDesigner: ['mech', 'innovation', 'reliability'], headPerformance: ['mech', 'strategy', 'reliability'],
  headStrategy: ['strategy', 'communication', 'leadership'], sportingDirector: ['leadership', 'strategy', 'communication'], raceEngineer: ['communication', 'mech', 'strategy'], pitCrewChief: ['leadership', 'reliability', 'communication'], commercialDirector: ['negotiation', 'communication', 'leadership'],
  academyDirector: ['scouting', 'leadership', 'communication'], scout: ['scouting', 'communication', 'negotiation'], headPU: ['reliability', 'innovation', 'mech'],
};
export const ATR_STAFF: Record<string, string> = { aero: 'Aerodinámica', mech: 'Mecánica', innovation: 'Ideas nuevas', leadership: 'Conducción', strategy: 'Lectura de carrera', communication: 'Comunicación', negotiation: 'Negociación', scouting: 'Ojo para el talento', reliability: 'Prolijidad' };
export const ATR: Record<string, string> = {
  pace: 'Una vuelta', racePace: 'Ritmo de carrera', tyreMgmt: 'Cuidado de goma', wet: 'Lluvia', overtaking: 'Sobrepaso', defending: 'Defensa', consistency: 'Regularidad', starts: 'Largadas', energyMgmt: 'Manejo de energía', feedback: 'Devolución al ingeniero', adaptability: 'Adaptación', composure: 'Sangre fría', fitness: 'Físico',
};
export const ATR_GRUPOS: [string, string[]][] = [['Rápido', ['pace', 'racePace', 'wet']], ['Cuerpo a cuerpo', ['overtaking', 'defending', 'starts']], ['Cuida el resultado', ['tyreMgmt', 'energyMgmt', 'consistency']], ['Con el equipo', ['feedback', 'adaptability', 'composure', 'fitness']]];
/** rasgo: nombre y qué hace */
export const RASGO: Record<string, [string, string]> = {
  rainMaster: ['Especialista en lluvia', 'Con pista mojada rinde por encima de su nivel.'], qualyBeast: ['Una vuelta bestial', 'Los sábados saca lo que el auto no promete.'], tyreWhisperer: ['Cuida las gomas', 'Estira los relevos sin perder ritmo.'], lateBraker: ['Frena tarde', 'Pasa donde otros no; a veces se pasa de largo.'],
  streetFighter: ['Le gustan los muros', 'Rinde más en circuitos callejeros.'], crasher: ['Rompe autos', 'Comete más errores caros que la media.'], iceCold: ['Hielo en las venas', 'La presión no lo mueve.'], hothead: ['Se calienta rápido', 'El enojo le dura y se nota en la pista.'],
  teamPlayer: ['Juega para el equipo', 'Acepta órdenes y se lleva bien con el compañero.'], egoist: ['Primero yo', 'Mide cada gesto contra el del compañero.'], fanFavourite: ['Ídolo de la tribuna', 'Vende y atrae patrocinadores.'], techSavvy: ['Entiende el auto', 'Su devolución acelera el desarrollo.'],
  slowStarter: ['Le cuesta arrancar', 'Tarda en encontrar el ritmo en la temporada.'], rocketStart: ['Larga como nadie', 'Gana lugares en los primeros metros.'], comebackKid: ['Remontador', 'Cuanto más atrás larga, mejor corre.'], moneyDriven: ['Va por la plata', 'El sueldo pesa más que el proyecto.'],
  loyal: ['Leal', 'Le cuesta irse de donde lo tratan bien.'], partyLife: ['Vida nocturna', 'Vende, pero descansa poco.'], workaholic: ['No para nunca', 'Crece más rápido y se cansa más.'], politician: ['Sabe moverse', 'Usa a la prensa a su favor.'], mediaShy: ['Rehúye los micrófonos', 'La prensa lo desgasta.'],
  injuryProne: ['Se lesiona fácil', 'Cada golpe puede dejarlo afuera.'], sundaySpecialist: ['Hombre de domingos', 'En carrera rinde más que en clasificación.'], consistentPoints: ['Siempre suma', 'Pocas carreras en cero.'], homeHero: ['Se agranda en casa', 'En su país rinde más.'], mentor: ['Maestro', 'El compañero joven crece más rápido a su lado.'],
};
const ES: Record<string, string> = {
  // negociación
  'neg.openRenew': 'Quiere seguir. Para firmar pide {monto} por temporada y {anios}.', 'neg.openKeen': 'Le interesa de verdad. Arranca en {monto} por temporada y {anios}.', 'neg.openNeutral': 'Escucha. Pide {monto} por temporada y {anios}.', 'neg.openCold': 'Se sentó por cortesía. Habla de {monto} por temporada y {anios}.',
  'neg.staffRenew': 'Está dispuesto a seguir en {rol} por {monto} al año.', 'neg.staffOpen': 'Escucharía una propuesta para {rol}. Pide {monto} al año.', 'neg.weOffer': 'Ofreciste {monto} por temporada y {anios}.', 'neg.agreeFast': 'Dijo que sí sin pensarlo. {monto} por temporada: quizá alcanzaba con menos.', 'neg.agree': 'Hay trato en {monto} por temporada. Falta la firma.',
  'neg.buyoutLow': 'El equipo actual no lo suelta por menos de {monto}.', 'neg.insult': 'La oferta cayó mal. El representante la leyó dos veces, por si faltaba una hoja.', 'neg.walkAway': 'Se levantaron de la mesa.', 'neg.lastWord': 'Última palabra: {monto} por temporada y {anios}. No va a haber otra.', 'neg.counter': 'Contraoferta: {monto} por temporada y {anios}.',
  'neg.claimRival': 'El representante deslizó que {equipo} también llamó.', 'neg.bluffFades': 'Lo del otro equipo se desinfló. Era humo.', 'neg.rivalOffer': '{equipo} puso una oferta concreta sobre la mesa.', 'neg.lastDays': '{equipo} espera respuesta. Quedan pocos días.', 'neg.weLeave': 'Te levantaste de la mesa.',
  'neg.signedElsewhere': 'Firmó con {equipo}.', 'neg.expired': 'Pasaron cuatro semanas sin hablar y la charla se enfrió.', 'neg.agreementLapsed': 'El acuerdo se cayó por falta de firma.', 'neg.faceToFace': 'Fuiste a verlo en persona.', 'neg.sent': 'Oferta enviada', 'neg.signed': 'Contrato firmado',
  // mercado
  'mkt.winning.good': 'Cree que acá puede ganar', 'mkt.winning.bad': 'No ve un auto para ganar', 'mkt.money.good': 'La plata le cierra', 'mkt.money.bad': 'La plata no le cierra', 'mkt.project.good': 'Le gusta hacia donde va el equipo', 'mkt.project.bad': 'No ve hacia dónde va el equipo',
  'mkt.loyalty.good': 'Se siente parte del equipo', 'mkt.loyalty.bad': 'Está cómodo donde está', 'mkt.grudge': 'Quedó dolido con el equipo', 'mkt.needsSeat': 'Necesita una butaca',
  'src.insider': 'lo cuenta alguien de adentro', 'src.agent': 'lo mueve el representante', 'src.press': 'lo publicó la prensa', 'src.paddock': 'charla de motorhome', 'src.incumbent': 'es el que está hoy',
  'rum.driverTo': '{piloto} estaría hablando con {equipo}', 'rum.talks': '{piloto} y {equipo} se sentaron a hablar', 'rum.retire': '{piloto} piensa en el retiro', 'rum.comeback': '{piloto} quiere volver a correr', 'rum.seatAtRisk': 'La butaca de {piloto} en {equipo} está en duda', 'rum.staffTo': '{rival} busca a {staff}, de {equipo}',
  'rumor.driverOut': '{piloto} no seguiría en {equipo}', 'rumor.driverIn': '{equipo} mira a {piloto}', 'rumor.seat': 'La butaca de {piloto} en {equipo} está en duda', 'rumor.tension': 'Mal clima en {equipo}', 'rumor.staffOut': '{staff} dejaría {equipo}', 'rumor.boss': 'Dudas sobre la conducción de {equipo}', 'rumor.sale': '{equipo} busca comprador', 'rumor.pu': '{equipo} estudia cambiar de motor', 'rumor.tech': '{equipo} prueba algo distinto en {pieza}',
  // informes de ojeadores
  'sco.fast': 'En una vuelta es de los mejores de su camada', 'sco.slow': 'A una vuelta le falta', 'sco.racePace': 'El ritmo de carrera es su fuerte', 'sco.racePaceLow': 'El ritmo de carrera se le cae', 'sco.tyres': 'Cuida las gomas como un veterano', 'sco.tyresLow': 'Se come las gomas', 'sco.wet': 'Con lluvia se destaca', 'sco.wetLow': 'Con lluvia sufre',
  'sco.overtaking': 'Pasa limpio y decidido', 'sco.overtakingLow': 'Le cuesta pasar', 'sco.consistent': 'Casi no se equivoca', 'sco.erratic': 'Alterna carreras enormes con errores tontos', 'sco.starts': 'Larga muy bien', 'sco.startsLow': 'Pierde lugares en la largada', 'sco.feedback': 'Explica el auto como un ingeniero', 'sco.feedbackLow': 'Le cuesta explicar qué hace el auto',
  'sco.cool': 'No se inmuta bajo presión', 'sco.nervous': 'La presión le pesa', 'sco.adapts': 'Se adapta a cualquier auto', 'sco.adaptsLow': 'Tarda en acomodarse a un auto nuevo', 'sco.special': 'Puede ser algo especial', 'sco.ceiling': 'Está cerca de su techo', 'sco.temper': 'Se calienta con facilidad', 'sco.backing': 'Trae patrocinadores propios',
  // ánimo
  'mor.win': 'Ganó', 'mor.podium': 'Subió al podio', 'mor.points': 'Sumó puntos', 'mor.noPoints': 'Se fue sin puntos', 'mor.badRace': 'Carrera para el olvido', 'mor.crash': 'Chocó', 'mor.carBroke': 'El auto lo dejó a pie', 'mor.pitError': 'Una parada de {tiempo} s', 'mor.lostToMate': 'Terminó detrás de {companero}', 'mor.beatMate': 'Terminó delante de {companero}',
  'mor.teamOrderAgainst': 'Una orden de equipo en contra', 'mor.teamOrderFavour': 'Una orden de equipo a favor', 'mor.mateCrash': 'Se tocó con el compañero', 'mor.injury': 'Está lesionado', 'mor.contractRejected': 'Se sintió rechazado en la negociación', 'mor.contractStalled': 'Su contrato no avanza', 'mor.contractSigned': 'Firmó contrato', 'mor.salaryGap': 'Gana mucho menos que el compañero',
  'mor.carSlow': 'El auto está lejos de lo que quiere', 'mor.carFast': 'El auto le da para pelear', 'mor.fatigue': 'Llega cansado', 'mor.upgradeFirst': 'Estrenó piezas antes que el compañero', 'mor.upgradeSecond': 'El compañero estrenó piezas antes', 'mor.promiseKept': 'Cumpliste lo que prometiste', 'mor.promiseBroken': 'Rompiste una promesa', 'mor.talkGood': 'Una buena charla con vos', 'mor.talkBad': 'Una charla que salió mal',
  'mor.rulesChanged': 'Cambiaste las reglas a mitad de camino', 'mor.rulesSigned': 'Reglas claras desde el principio', 'mor.ruleBroken': 'No se respetó una regla interna', 'mor.statusFirst': 'Lo nombraste primer piloto', 'mor.statusSecond': 'Quedó como segundo piloto', 'mor.statusEqual': 'Los dos en igualdad', 'mor.rumorReplace': 'Lee que buscás a {piloto} para su butaca', 'mor.teammateSigned': 'No le gusta el compañero nuevo',
  'mor.staffLeft': 'Se fue gente que trabajaba con él', 'mor.engineerChange': 'Le cambiaron el ingeniero', 'mor.rest': 'Descansó', 'mor.benched': 'Lo bajaste del auto', 'mor.bossBacked': 'Lo bancaste en público', 'mor.publicPraise': 'Lo elogiaste en público', 'mor.publicCriticism': 'Lo criticaste en público', 'mor.homeRace': 'Corrió en su casa', 'mor.title': 'Salió campeón',
  // avisos
  'people.staffStays': 'Se queda', 'people.staffLeaves': 'Se va igual', 'people.oneMoreYes': 'Aceptó pensarlo un año más', 'people.oneMoreNo': 'La decisión está tomada',
};
const human = (k: string): string => { const x = (k.split(/[.:]/).pop() ?? k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').toLocaleLowerCase('es'); return x.charAt(0).toLocaleUpperCase('es') + x.slice(1); };
type Vars = Record<string, string | number>;
/** Texto de una clave. Primero el banco del juego; si no la trae, el respaldo de acá; si tampoco, null. */
export function txt(key: string, vars: Vars = {}): string | null {
  const v: Vars = { ...vars, ...(typeof vars.anios === 'number' ? { anios: anios(vars.anios) } : {}), ...(typeof vars.tiempo === 'number' ? { tiempo: num(vars.tiempo, 1) } : {}) };
  const own = ES[key], bank = say(key, v);
  if (bank && bank !== human(key) && (!own || key.startsWith('mor.'))) return bank;
  return own ? own.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? '…')) : null;
}
export const texto = (key: string, vars?: Vars): string => txt(key, vars) ?? human(key);

// ───────────── Escalas en palabras ─────────────
export const animo = (v: number): string => (v >= 78 ? 'Con todo' : v >= 63 ? 'Bien' : v >= 50 ? 'Regular' : v >= 35 ? 'Mal' : 'Muy mal');
export const animoTono = (v: number): 'ok' | 'warn' | 'bad' | 'neutral' => (v >= 63 ? 'ok' : v >= 50 ? 'neutral' : v >= 35 ? 'warn' : 'bad');
/** −100..100 */
export const vinculo = (v: number): string => (v >= 50 ? 'De confianza' : v >= 18 ? 'Buena' : v >= -12 ? 'Correcta' : v >= -45 ? 'Fría' : 'Rota');
export const quimica = (v: number): string => (v >= 78 ? 'Se entienden con media palabra' : v >= 60 ? 'Se entienden bien' : v >= 42 ? 'Se van conociendo' : 'Recién se conocen');
export const ganas = (v: number): string => (v >= 72 ? 'Quiere venir' : v >= 57 ? 'Le interesa' : v >= 42 ? 'Escucharía' : v >= 26 ? 'Poco interés' : 'No se sienta');
export const credito = (v: number): string => (v >= 78 ? 'casi hecho' : v >= 58 ? 'suena fuerte' : v >= 35 ? 'se dice' : 'humo');
export const cansancio = (v: number): string => (v >= 75 ? 'Fundidos' : v >= 55 ? 'Cansados' : v >= 35 ? 'Con carga' : 'Frescos');

// ───────────── Personas ─────────────
export const nombre = (d: Driver): string => `${d.first} ${d.last}`;
export const edad = (s: GameState, p: { birth: string }): number => ageAt(p.birth, s.date);
export const ESPERA: Record<string, string> = { F1: 'Fórmula 1', F2: 'F2', F3: 'F3', FREE: 'Sin equipo', OTHER: 'Otra categoría', RETIRED: 'Retirado' };
export const isRace = (c?: Contract): boolean => !!c && (c.role === 'first' || c.role === 'second' || c.role === 'equal' || c.role === 'loan');
export const contractFor = (d: Driver, year: number): Contract | undefined => (d.nextContract && d.nextContract.from <= year && d.nextContract.until >= year ? d.nextContract : d.contract && d.contract.from <= year && d.contract.until >= year ? d.contract : undefined);
export const seatOf = (s: GameState, id: DriverId): { team: Team; car: 0 | 1 } | null => { for (const t of s.teamOrder) { const x = s.teams[t]!, i = x.drivers.indexOf(id); if (i >= 0) return { team: x, car: i as 0 | 1 }; } return null; };
export const engineerOf = (s: GameState, team: Team, id: DriverId): Staff | null => team.staff.map((x) => s.staff[x]).find((p) => p?.role === 'raceEngineer' && p.engineerOf === id) ?? null;
export const chem = (s: GameState, d: DriverId, p: string): number => flagNum(s, `people:chem:${d}:${p}`) || 28;
export const donde = (s: GameState, d: Driver): string => {
  const seat = seatOf(s, d.id); if (seat) return seat.team.name; if (d.series === 'F2' || d.series === 'F3') return `${d.series}, ${juniorTeam(d.seriesTeam)}`;
  if (d.contract) return `${ROL_PILOTO[d.contract.role]?.toLowerCase() ?? ''} de ${s.teams[d.contract.team]?.name ?? d.contract.team}`; return ESPERA[d.series] ?? '';
};
const JT = new Map([...(JUNIOR_SERIES?.f2?.teams ?? []), ...(JUNIOR_SERIES?.f3?.teams ?? [])].map((t) => [t.id, t]));
export const juniorTeam = (id?: string): string => (id ? (JT.get(id)?.name ?? ask<string>('juniorTeamName', id, id)) : 'sin equipo');
export const juniorColors = (id?: string): [string, string] => (id && JT.get(id)?.colors ? (JT.get(id)!.colors as [string, string]) : ['#899195', '#363b3f']);

export const openNegs = (s: GameState): Negotiation[] => s.market.negotiations.filter((n) => n.team === s.playerTeam && (n.kind === 'driver' || n.kind === 'staff') && (n.status === 'open' || n.status === 'agreed'));
export const negFor = (s: GameState, id: string): Negotiation | undefined => openNegs(s).find((n) => n.target === id);
export interface Bid { team: TeamId; salaryM: number; years: number; role: string; buyoutM?: number; ends: string }
export const bidFor = (s: GameState, id: DriverId): Bid | null => { const v = flagStr(s, `people:bid:${id}`); if (!v) return null; try { return JSON.parse(v) as Bid; } catch { return null; } };
export const cooling = (s: GameState, id: string): string | null => { const v = flagStr(s, `people:cool:${id}`); return v && v > s.date ? v : null; };
export const retiring = (s: GameState, id: DriverId): boolean => flagNum(s, `people:retire:${id}`) === s.year || flagNum(s, `people:retiring:${id}`) === s.year;
export const rumorText = (r: Rumor): string => texto(r.key, r.vars);
/** cuánto creerle a un rumor suelto: lo que ve el jefe, nunca la verdad */
export const rumorCredit = (s: GameState, r: Rumor): number => { const n = (hash(`${s.seed}${r.id}`) % 1000) / 1000; return Math.round(Math.max(5, Math.min(92, (r.truth * 0.55 + n * 0.45) * 100 - diffDays(r.date, s.date) * 0.3))); };

// ───────────── Compromisos ─────────────
const COM: Record<string, (c: Commitment) => string> = {
  seat: (c) => `Butaca de titular en F1 antes de ${yearOf(c.due) + 1}`, fp1: (c) => `${c.target === 1 ? 'Una FP1' : `${c.target} FP1`} en ${yearOf(c.due)}`, equalParts: (c) => `Las mismas piezas que su compañero durante ${yearOf(c.due)}`,
  topCar: (c) => `Terminar entre los ${c.target} primeros de constructores en ${yearOf(c.due)}`, firstDriver: (c) => `Estatus de primer piloto hasta fines de ${yearOf(c.due)}`, raise: (c) => `Un aumento antes del ${fechaCorta(c.due)}`, promotion: (c) => `Un ascenso antes del ${fechaCorta(c.due)}`,
};
export const promesa = (c: Commitment): string => ask<string>('promiseText', '', c) || COM[c.metric.split(':')[1] ?? '']?.(c) || texto(c.textKey, c.vars);
export const promesaCon = (s: GameState, id: string): Commitment[] => s.commitments.filter((c) => c.to.id === id && c.metric.startsWith('people:') && c.status === 'open');
/** 'bien' si va en camino, 'riesgo' si el plazo aprieta y no se cumplió */
export const promesaRiesgo = (s: GameState, c: Commitment): 'bien' | 'riesgo' => {
  const k = c.metric.split(':')[1], left = diffDays(s.date, c.due); if (k === 'equalParts') return c.progress >= c.target ? 'riesgo' : 'bien'; if (k === 'topCar') return c.progress > c.target ? 'riesgo' : 'bien'; if (k === 'firstDriver') return 'bien'; return c.progress < c.target && left < 120 ? 'riesgo' : 'bien';
};

// ───────────── Resultados ─────────────
export interface Fecha { round: number; gp: string; circuit: string; date: string; q: number | null; pos: number | null; dnf: boolean; points: number; grid: number | null; mateQ: number | null; mate: number | null; mateId: DriverId | null; gapQ: number | null }
const segs = (r: SessionResult | undefined, id: DriverId): number[] => (r?.classification.find((c) => c.driverId === id) as { segmentTimes?: number[] } | undefined)?.segmentTimes ?? [];
/** Diferencia con el compañero en el último corte de clasificación que corrieron los dos. Negativo = más rápido. */
const quali = (r: SessionResult | undefined, a: DriverId, b: DriverId): number | null => { const x = segs(r, a), y = segs(r, b); for (let i = Math.min(x.length, y.length) - 1; i >= 0; i--) if (x[i]! > 0 && y[i]! > 0 && x[i]! < 400 && y[i]! < 400) return x[i]! - y[i]!; const p = r?.classification.find((c) => c.driverId === a)?.bestLap ?? 0, q = r?.classification.find((c) => c.driverId === b)?.bestLap ?? 0; return p > 0 && q > 0 ? p - q : null; };
export function fechas(s: GameState, id: DriverId): Fecha[] {
  const out: Fecha[] = [];
  for (const r of s.season.rounds) {
    if (r.status !== 'done') continue; const race = r.results.RACE, q = r.results.Q, c = race?.classification.find((x) => x.driverId === id); if (!race || !c) continue;
    const m = race.classification.find((x) => x.teamId === c.teamId && x.driverId !== id), qi = q?.classification.find((x) => x.driverId === id), qm = m && q?.classification.find((x) => x.driverId === m.driverId), sp = r.results.SPRINT?.classification.find((x) => x.driverId === id);
    out.push({ round: r.round, gp: r.gpName, circuit: r.circuit, date: r.dates[1], q: qi?.pos ?? null, pos: c.pos, dnf: c.status !== 'finished', points: (c.points ?? 0) + (sp?.points ?? 0), grid: c.gridPos || null, mateQ: qm?.pos ?? null, mate: m?.pos ?? null, mateId: m?.driverId ?? null, gapQ: m ? quali(q, id, m.driverId) : null });
  }
  return out;
}
export const mediana = (l: number[]): number => { const x = [...l].sort((a, b) => a - b), n = x.length; return !n ? 0 : n % 2 ? x[(n - 1) / 2]! : (x[n / 2 - 1]! + x[n / 2]!) / 2; };
export interface Duelo { q: [number, number]; r: [number, number]; gap: number | null; best: number | null; avg: number | null; points: number; n: number }
export function duelo(s: GameState, id: DriverId, mate: DriverId | null): Duelo {
  const l = fechas(s, id), w = l.filter((f) => f.mateId === mate), g = w.map((f) => f.gapQ).filter((x): x is number => x !== null), fin = l.filter((f) => !f.dnf && f.pos).map((f) => f.pos!);
  return { q: [w.filter((f) => f.q && f.mateQ && f.q < f.mateQ).length, w.filter((f) => f.q && f.mateQ && f.q > f.mateQ).length], r: [w.filter((f) => f.pos && f.mate && f.pos < f.mate).length, w.filter((f) => f.pos && f.mate && f.pos > f.mate).length], gap: g.length ? mediana(g) : null, best: fin.length ? Math.min(...fin) : null, avg: fin.length ? fin.reduce((a, b) => a + b, 0) / fin.length : null, points: s.season.drivers.find((x) => x.id === id)?.points ?? 0, n: w.length };
}

// ───────────── Staff ─────────────
export const plantel = (s: GameState, t: Team, r: StaffRole): Staff[] => t.staff.map((x) => s.staff[x]).filter((p): p is Staff => !!p && p.role === r);
/** Lo que se sabe de alguien del staff: franja estable, angosta si trabaja con vos. */
export function staffRange(p: Staff, k: string): [number, number] {
  const v = (p.attrs as unknown as Record<string, number>)[k] ?? 50, w = p.scouted >= 0.95 ? 0 : 3 + (1 - p.scouted) * 13; if (!w) return [v, v];
  const c = v + ((hash(p.id + k) % 1000) / 1000 - 0.5) * w * 1.1; return [Math.max(5, Math.round(c - w / 2)), Math.min(99, Math.round(c + w / 2))];
}
export const recesos = (s: GameState, p: Staff): string | null => (p.next ? p.next.from : p.gardeningUntil && p.gardeningUntil > s.date ? p.gardeningUntil : null);

// ───────────── Cláusulas ─────────────
export interface Clausula { k: string; n: string; v: string; why: string }
export function clausulas(c: Contract): Clausula[] {
  const o: Clausula[] = [], b = [c.bonusPointM && `${dinero(c.bonusPointM)} por punto`, c.bonusPodiumM && `${dinero(c.bonusPodiumM)} por podio`, c.bonusWinM && `${dinero(c.bonusWinM)} por victoria`, c.bonusTitleM && `${dinero(c.bonusTitleM)} por título`].filter((x): x is string => !!x);
  if (b.length) o.push({ k: 'bonos', n: 'Premios', v: b.join(', '), why: 'Se pagan aparte del sueldo.' });
  if (c.exitBelowPos) o.push({ k: 'exit', n: 'Salida', v: `Puede irse si el equipo termina peor que ${c.exitBelowPos}.º`, why: 'Se mira al cierre de la temporada.' });
  if (c.releaseClauseM) o.push({ k: 'release', n: 'Cláusula de compra', v: `Otro equipo se lo lleva por ${dinero(c.releaseClauseM)}`, why: 'No hace falta que aceptes.' });
  if (c.optionYear) o.push({ k: 'option', n: 'Opción tuya', v: `Podés extenderlo a ${c.until + 1} sin negociar`, why: 'Decide el equipo, no el piloto.' });
  if (c.loanFrom) o.push({ k: 'loan', n: 'Préstamo', v: 'Vuelve a su equipo al terminar', why: '' });
  return o;
}
