/**
 * Catálogo de lo que se vota en la Comisión de F1: tema, interés de cada equipo, postura de la FIA y de la FOM, e impacto en el reglamento.
 * Temas y cifras tomados de los debates reales de 2026 (reparto 60/40, V8 turbo 2030, más sprints, sedes): ver docs/creditos/mundo.md.
 * `impact`: 'd.<campo>' suma, '<campo>' reemplaza, 'reset.<área>' multiplica, 'atrTable'/'points' lista con comas, 'extra.<clave>' va a regs.extra.
 */
import type { CarRatings, GameState, Regulations, Team } from '../../types';
import { clamp, round } from '../../util/math';
import { allTeams } from '../common';
import { fittedDesigns } from './effects';
import { teamPos } from './ctx';
import { placeOf } from './vars';

export type Impact = Record<string, number | string | boolean>;
export interface ProposalDef {
  key: string; topic: string; title: string; body: string;
  /** supermayoría: cambios grandes o de última hora */
  sup?: boolean;
  /** años de anticipación con los que entra en vigencia */
  lead: number;
  weight: (s: GameState) => number;
  /** -100..100 según lo que le conviene a ese equipo */
  interest: (s: GameState, t: Team) => number;
  fia: number; fom: number;
  impact: (s: GameState) => Impact;
}

/** 1 = el más alto de la grilla, -1 = el más bajo. */
export function rankOf(s: GameState, t: Team, f: (x: Team) => number): number {
  const v = f(t), l = allTeams(s), below = l.filter(x => f(x) < v).length, same = l.filter(x => f(x) === v).length;
  return l.length > 1 ? clamp(((below + (same - 1) / 2) / (l.length - 1)) * 2 - 1, -1, 1) : 0;
}
const rich = (s: GameState, t: Team): number => rankOf(s, t, x => x.reputation * 0.6 + (x.facilities.windTunnel.level + x.facilities.factory.level) * 2);
const front = (s: GameState, t: Team): number => -rankOf(s, t, x => teamPos(s, x.id));
const fans = (s: GameState, t: Team): number => rankOf(s, t, x => x.fanbase);
const youth = (s: GameState, t: Team): number => rankOf(s, t, x => x.facilities.academy.level + x.academy.length);
const works = (t: Team): number => (t.pu.works ? 1 : -1);
const pu = (s: GameState, t: Team, k: 'icePower' | 'ersDeploy' | 'ersHarvest' | 'reliability'): number => rankOf(s, t, x => s.puMakers[x.pu.pu]?.ratings[k] ?? 50);
const cap = (s: GameState): number => s.nextRegs.costCapM;
const ex = (s: GameState, k: string): number | undefined => { const v = s.nextRegs.extra[k] ?? s.regs.extra[k]; return typeof v === 'number' ? v : undefined; };
const raced = (s: GameState, id: string): boolean => s.season.rounds.some(r => r.circuit === id) || String(s.nextRegs.extra.calendarAdd ?? '').split(',').includes(id) || s.flags[`core:venue:${id}`] === true;

const atrTilt = (s: GameState, k: number): string => { const t = s.nextRegs.atrTable, m = t.reduce((a, b) => a + b, 0) / Math.max(1, t.length); return t.map(v => round(m + (v - m) * k, 1)).join(','); };
const spread = (s: GameState): number => Math.max(...s.nextRegs.atrTable) - Math.min(...s.nextRegs.atrTable);

/** Sedes que pueden pedir pista. Buenos Aires primero: negocia de verdad para 2028-2029. */
export const VENUES: readonly { id: string; base: number; from: number; why: string }[] = [
  { id: 'buenos-aires', base: 2.2, from: 2028, why: 'El Oscar y Juan Gálvez se renovó para recibir al MotoGP desde 2027 y ofrece un contrato de cinco años. Sería la primera carrera en la Argentina desde 1998.' },
  { id: 'istanbul', base: 1, from: 2027, why: 'Turquía ofrece plata del Estado y un circuito que los pilotos quieren.' },
  { id: 'portimao', base: 1, from: 2027, why: 'Portugal pide una plaza europea en rotación. La pista ya está homologada.' },
  { id: 'kyalami', base: 0.9, from: 2028, why: 'Sudáfrica sería la única fecha en África. Falta plata para la última etapa de la obra.' },
  { id: 'imola', base: 0.6, from: 2027, why: 'Imola perdió su lugar y vuelve con un contrato más corto y más caro.' },
  { id: 'hockenheim', base: 0.6, from: 2028, why: 'Alemania quiere volver ahora que hay más marcas alemanas en la grilla.' },
  { id: 'sepang', base: 0.5, from: 2028, why: 'Malasia vuelve a poner plata y la logística de Asia lo agradece.' },
];
const DROP_SAFE = new Set(['monaco', 'monza', 'silverstone', 'spa', 'suzuka', 'interlagos', 'melbourne', 'albert-park']);
export const dropCandidate = (s: GameState): string | null => {
  const l = s.season.rounds.filter(r => !DROP_SAFE.has(r.circuit) && r.status !== 'cancelled').map(r => r.circuit); return l.length ? l[(s.year * 7 + l.length) % l.length]! : null;
};

const venueDefs: ProposalDef[] = VENUES.map(v => ({
  key: `venue.${v.id}`, topic: 'venue', title: `Sumar ${placeOf(v.id)} al calendario`, body: v.why, lead: v.from > 2027 ? 2 : 1,
  weight: s => (raced(s, v.id) || s.year + (v.from > 2027 ? 2 : 1) < v.from ? 0 : v.base * (s.season.rounds.length >= 24 ? 0.7 : 1.2)),
  interest: (s, t) => (s.season.rounds.length >= 24 ? -4 : 12) + 28 * fans(s, t) - 14 * front(s, t) + (v.id === 'buenos-aires' && t.drivers.some(d => d && s.drivers[d]?.nat === 'AR') ? 45 : 0) + (v.id === 'hockenheim' && (t.nat === 'DE' || t.pu.pu === 'mercedes' || t.pu.pu === 'audi') ? 35 : 0),
  fia: 25, fom: 45, impact: () => ({ 'extra.calendarAdd': v.id }),
}));

export const PROPOSALS: readonly ProposalDef[] = [
  { key: 'cap.up', topic: 'cap', title: 'Subir el tope de gastos US$ 10 M', lead: 1, weight: () => 1.1,
    body: 'Los equipos grandes dicen que la inflación y los fletes se comieron el margen. Los chicos responden que todavía no llegan al tope actual.',
    interest: (s, t) => 62 * rich(s, t) + 8 * front(s, t), fia: -8, fom: 5, impact: () => ({ 'd.costCapM': 10 }) },
  { key: 'cap.down', topic: 'cap', title: 'Bajar el tope de gastos US$ 8 M', lead: 1, weight: s => (cap(s) > 200 ? 0.9 : 0.2),
    body: 'La FIA quiere que un equipo mediano pueda pelear sin quemar plata. Los de arriba avisan que habría despidos.',
    interest: (s, t) => -66 * rich(s, t) - 6 * front(s, t), fia: 40, fom: 12, impact: () => ({ 'd.costCapM': -8 }) },
  { key: 'sprints.up', topic: 'sprints', title: 'Más fines de semana sprint', lead: 1, weight: s => (s.nextRegs.sprints < 12 ? 1.4 : 0),
    body: 'La FOM pide tres sprints más: los promotores los pagan mejor. El plantel técnico pierde prácticas y suma repuestos.',
    interest: (s, t) => 6 + 30 * fans(s, t) - 22 * front(s, t) + 12 * rich(s, t), fia: 5, fom: 75, impact: s => ({ sprints: Math.min(12, s.nextRegs.sprints + 3) }) },
  { key: 'sprints.down', topic: 'sprints', title: 'Menos fines de semana sprint', lead: 1, weight: s => (s.nextRegs.sprints > 3 ? 0.6 : 0),
    body: 'Varios equipos quieren volver a tener tres prácticas en más circuitos. La FOM pone cara larga.',
    interest: (s, t) => 10 - 24 * fans(s, t) + 26 * front(s, t), fia: 15, fom: -18, impact: s => ({ sprints: Math.max(0, s.nextRegs.sprints - 2) }) },
  { key: 'weight.down', topic: 'weight', title: 'Bajar 8 kg el peso mínimo', lead: 1, weight: s => (s.nextRegs.minMassKg > 745 ? 1 : 0),
    body: 'Los pilotos piden autos más ágiles. El que hoy carga lastre festeja; el que está excedido tiene que rehacer medio auto.',
    interest: (s, t) => 45 - 11 * over(t) + 14 * rich(s, t), fia: 35, fom: 15, impact: () => ({ 'd.minMassKg': -8 }) },
  { key: 'weight.up', topic: 'weight', title: 'Subir 5 kg el peso mínimo', lead: 1, weight: s => (allTeams(s).filter(t => over(t) > 4).length >= 4 ? 1 : 0.25),
    body: 'Media grilla no llega al mínimo y corre excedida. Los que hicieron bien los deberes no quieren regalar la ventaja.',
    interest: (_s, t) => -42 + 14 * over(t), fia: 0, fom: 0, impact: () => ({ 'd.minMassKg': 5 }) },
  { key: 'atr.steep', topic: 'atr', title: 'Más escala en las horas de túnel', lead: 1, weight: s => (spread(s) < 70 ? 0.9 : 0),
    body: 'Que el último tenga todavía más túnel y el campeón todavía menos. La idea es apretar la grilla en dos años.',
    interest: (s, t) => -70 * front(s, t), fia: 28, fom: 34, impact: s => ({ atrTable: atrTilt(s, 1.25) }) },
  { key: 'atr.flat', topic: 'atr', title: 'Menos escala en las horas de túnel', lead: 1, weight: s => (spread(s) > 25 ? 0.7 : 0),
    body: 'Los de adelante dicen que se castiga al que trabaja bien. Los de atrás dicen que es justo la gracia.',
    interest: (s, t) => 70 * front(s, t), fia: -12, fom: -14, impact: s => ({ atrTable: atrTilt(s, 0.75) }) },
  { key: 'rookie.up', topic: 'rookie', title: 'Una práctica más para novatos', lead: 1, weight: s => (s.nextRegs.mandatoryRookieFP1 < 6 ? 0.8 : 0),
    body: 'Cada auto cedería una primera práctica más a un debutante. Bueno para la academia, malo para el titular que necesita vueltas.',
    interest: (s, t) => 46 * youth(s, t) - 20 * front(s, t) + 6, fia: 32, fom: 14, impact: () => ({ 'd.mandatoryRookieFP1': 1 }) },
  { key: 'rookie.down', topic: 'rookie', title: 'Una práctica menos para novatos', lead: 1, weight: s => (s.nextRegs.mandatoryRookieFP1 > 1 ? 0.4 : 0),
    body: 'Con tantos sprints quedan pocas prácticas y nadie quiere regalarlas.',
    interest: (s, t) => -44 * youth(s, t) + 22 * front(s, t) + 5, fia: -10, fom: 2, impact: () => ({ 'd.mandatoryRookieFP1': -1 }) },
  { key: 'stops.two', topic: 'stops', title: 'Dos paradas obligatorias', lead: 1, sup: true, weight: s => ((ex(s, 'minStops') ?? 1) < 2 ? 1 : 0),
    body: 'La FOM quiere más movimiento en el muro. Los estrategas advierten que todos terminarían parando en las mismas vueltas.',
    interest: (s, t) => 44 * rankOf(s, t, x => x.pit.skill) - 18 * front(s, t), fia: 6, fom: 48, impact: () => ({ 'extra.minStops': 2 }) },
  { key: 'stops.one', topic: 'stops', title: 'Volver a una parada obligatoria', lead: 1, weight: s => ((ex(s, 'minStops') ?? 1) >= 2 ? 1.6 : 0),
    body: 'Las dos paradas fijas emparejaron las estrategias y no sumaron sobrepasos. Se propone volver atrás.',
    interest: (s, t) => 26 - 30 * rankOf(s, t, x => x.pit.skill), fia: 20, fom: 4, impact: () => ({ 'extra.minStops': 1 }) },
  { key: 'tyres.less', topic: 'tyres', title: 'Un juego menos de neumáticos por fin de semana', lead: 1, weight: s => ((ex(s, 'tyreSets') ?? 13) > 11 ? 0.8 : 0),
    body: 'Menos goma fabricada, menos flete y menos vueltas de práctica. El que cuida el neumático sale ganando.',
    interest: (s, t) => 34 * rankOf(s, t, x => avgAttr(s, x, 'tyreMgmt')) - 8, fia: 30, fom: 8, impact: s => ({ 'extra.tyreSets': (ex(s, 'tyreSets') ?? 13) - 1 }) },
  { key: 'tyres.more', topic: 'tyres', title: 'Un juego más de neumáticos por fin de semana', lead: 1, weight: s => ((ex(s, 'tyreSets') ?? 13) < 13 ? 1 : 0.2),
    body: 'Con más goma hay más autos en pista los viernes. El proveedor dice que puede; la planilla de carbono, no tanto.',
    interest: (s, t) => 10 - 30 * rankOf(s, t, x => avgAttr(s, x, 'tyreMgmt')), fia: -8, fom: 18, impact: s => ({ 'extra.tyreSets': (ex(s, 'tyreSets') ?? 13) + 1 }) },
  { key: 'pu.extra', topic: 'puAlloc', title: 'Un elemento de motor extra por temporada', lead: 1, weight: s => ((ex(s, 'puExtraElements') ?? 0) < 1 ? 1 : 0),
    body: 'Los que ya van por la última unidad quieren evitar sanciones de grilla. Los fiables no ven por qué pagar la cuenta ajena.',
    interest: (s, t) => 8 - 52 * pu(s, t, 'reliability') - 6 * front(s, t), fia: 10, fom: 22, impact: () => ({ 'extra.puExtraElements': 1 }) },
  { key: 'pu.noExtra', topic: 'puAlloc', title: 'Eliminar el elemento de motor extra', lead: 1, weight: s => ((ex(s, 'puExtraElements') ?? 0) >= 1 ? 1.1 : 0),
    body: 'La concesión era por la novedad del reglamento. Se propone volver a la asignación normal.',
    interest: (s, t) => 4 + 46 * pu(s, t, 'reliability'), fia: 26, fom: 0, impact: () => ({ 'extra.puExtraElements': 0 }) },
  { key: 'pu.split', topic: 'puSplit', title: 'Motor 60/40: más combustión, menos eléctrico', lead: 1, sup: true, weight: s => (s.nextRegs.mgukKW > 310 ? 1.4 : 0),
    body: 'Bajar 50 kW la parte eléctrica y subir lo mismo en combustión, para que no se queden sin batería a mitad de recta. Al motorista que ya resolvió la batería no le causa gracia.',
    interest: (s, t) => 46 * (pu(s, t, 'icePower') - pu(s, t, 'ersDeploy')) + 10 + 4 * works(t), fia: 38, fom: 42, impact: () => ({ 'd.iceKW': 50, 'd.mgukKW': -50 }) },
  { key: 'pu.harvest', topic: 'puHarvest', title: 'Recortar 1 MJ la recarga por vuelta', lead: 1, weight: s => (s.nextRegs.harvestMJ > 6.5 ? 0.8 : 0),
    body: 'Menos levantar el pie antes de frenar para cargar batería, sobre todo en clasificación. Premia al motor de combustión.',
    interest: (s, t) => -48 * pu(s, t, 'ersHarvest') + 6, fia: 24, fom: 16, impact: () => ({ 'd.harvestMJ': -1 }) },
  { key: 'pu.v8', topic: 'puFormula', title: 'V8 turbo con combustible sostenible', lead: 4, sup: true, weight: s => (s.year <= 2027 && !s.regs.extra.puFormula && !s.flags['world:v8'] ? 1.1 : 0),
    body: 'Un V8 turbo de 2,1 litros, más liviano y más barato, con una parte híbrida menor. Los motoristas nuevos quieren amortizar lo que ya gastaron.',
    interest: (s, t) => 26 + 22 * pu(s, t, 'icePower') - 20 * pu(s, t, 'ersDeploy') - (t.pu.pu === 'audi' || t.pu.pu === 'honda' ? 18 : 0), fia: 80, fom: 60,
    impact: () => ({ 'extra.puFormula': 'v8t', iceKW: 500, mgukKW: 250, 'd.minMassKg': -15 }) },
  { key: 'aero.cut', topic: 'aero', title: 'Recorte de carga en el piso', lead: 1, sup: true, weight: s => (s.year >= 2027 ? 0.9 : 0.35),
    body: 'Los autos ganaron carga demasiado rápido y vuelve a costar seguirse de cerca. El recorte empareja y obliga a todos a rehacer cuentas.',
    interest: (s, t) => -58 * front(s, t) - 8, fia: 34, fom: 30, impact: () => ({ 'reset.aeroMid': 0.92, 'reset.aeroHigh': 0.9, 'reset.aeroLow': 0.96 }) },
  { key: 'points.twelve', topic: 'points', title: 'Puntos hasta el puesto 12', lead: 1, weight: s => (s.nextRegs.points.length <= 10 ? 0.9 : 0),
    body: 'Que del 10.º para atrás también haya algo en juego. Los de adelante dicen que un punto tiene que doler.',
    interest: (s, t) => -56 * front(s, t) + 4, fia: 4, fom: 20, impact: () => ({ points: '25,18,15,12,10,8,6,5,4,3,2,1' }) },
  { key: 'cal.less', topic: 'rounds', title: 'Dos fechas menos', lead: 1, weight: s => (s.season.rounds.length >= 24 ? 0.7 : 0),
    body: 'El plantel de viaje no da más: correr tres fines de semana seguidos, varias veces al año, vacía el equipo. La FOM pregunta quién paga la diferencia.',
    interest: (s, t) => 20 + 18 * front(s, t) - 26 * fans(s, t), fia: 18, fom: -28, impact: s => ({ 'extra.maxRounds': s.season.rounds.length - 2 }) },
  { key: 'curfew', topic: 'curfew', title: 'Toque de queda más estricto en el circuito', lead: 1, weight: s => (s.nextRegs.extra.strictCurfew ? 0 : 0.5),
    body: 'Menos noches sin dormir para los mecánicos y menos margen para reconstruir un auto roto el viernes.',
    interest: (s, t) => 24 + 14 * front(s, t) - 10 * rich(s, t), fia: 40, fom: 6, impact: () => ({ 'extra.strictCurfew': true }) },
  ...venueDefs,
  { key: 'venue.drop', topic: 'venueDrop', title: 'No renovar una sede', lead: 1, weight: s => (s.season.rounds.length >= 23 && dropCandidate(s) ? 0.45 : 0),
    body: 'El promotor viene atrasado con el canon y hay otros países golpeando la puerta. Se propone dejarla afuera del próximo calendario.',
    interest: (s, t) => 8 - 16 * fans(s, t) + 12 * front(s, t), fia: 2, fom: 20, impact: s => ({ 'extra.calendarDrop': dropCandidate(s) ?? '' }) },
];
/** Kilos de más del auto: se leen de las piezas y del chasis. */
function over(t: Team): number { const l = fittedDesigns(t); return clamp(l.reduce((a, d) => a + (d.stats.weightOver ?? 0), 0), 0, 25); }
function avgAttr(s: GameState, t: Team, k: 'tyreMgmt'): number { const l = t.drivers.map(d => (d ? s.drivers[d]?.attrs[k] : undefined)).filter((x): x is number => x !== undefined); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 60; }
export const proposalDef = (key: string): ProposalDef | undefined => PROPOSALS.find(p => p.key === key);

const LIMITS: Partial<Record<keyof Regulations, [number, number]>> = { costCapM: [140, 320], minMassKg: [700, 800], sprints: [0, 12], mandatoryRookieFP1: [0, 8], iceKW: [350, 650], mgukKW: [120, 400], harvestMJ: [4, 10] };
const mergeList = (a: unknown, b: string): string => [...new Set([...String(a ?? '').split(','), ...b.split(',')].map(x => x.trim()).filter(Boolean))].join(',');
/** Vuelca el impacto de una propuesta en un reglamento, con límites sanos. */
export function applyImpact(r: Regulations, impact: Impact): void {
  const n = r as unknown as Record<string, unknown>;
  const setNum = (k: string, v: number): void => { const l = LIMITS[k as keyof Regulations]; n[k] = l ? clamp(v, l[0], l[1]) : v; };
  for (const [k, v] of Object.entries(impact)) {
    if (k.startsWith('d.')) { const f = k.slice(2); if (typeof n[f] === 'number') setNum(f, (n[f] as number) + Number(v)); }
    else if (k.startsWith('reset.')) { const a = k.slice(6) as keyof CarRatings; r.reset[a] = (r.reset[a] ?? 1) * Number(v); }
    else if (k.startsWith('extra.')) { const f = k.slice(6); r.extra[f] = f === 'calendarAdd' || f === 'calendarDrop' ? mergeList(r.extra[f], String(v)) : v; }
    else if (k === 'atrTable' || k === 'points') n[k] = String(v).split(',').map(Number).filter(Number.isFinite);
    else if (typeof n[k] === 'number') setNum(k, Number(v));
    else r.extra[k] = v;
  }
}
