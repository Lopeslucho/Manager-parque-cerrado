/** Vocabulario y consultas compartidas por las cuatro pantallas del área Auto (auto, desarrollo, fábrica, motor). */
import type {
  ActionResult, CarRatings, CircuitId, DevProject, GameApi, GameState, Id, ISODate, PartDesign, PartStats, PartType, PartUnit, PuElementState, PuId, PuRatings, RoundState, Team, TeamId,
} from '@core/types';
import { hasApi, query } from '@app/api';
import { CIRCUIT_BY_ID } from '@core/data';
import { diffDays } from '@core/util/dates';
import { num } from '@core/util/format';
import type { IconName } from '@ui/kit';

export type Area = keyof CarRatings;
export type PaceKey = 'slow' | 'mid' | 'fast' | 'straight' | 'traction' | 'braking' | 'stint' | 'weight';
export interface PaceRow { key: PaceKey; teams: { team: TeamId; s: number; err: number }[] }
export interface AtrView {
  pos: number; pct: number; from: ISODate; to: ISODate; index: number; runs: { total: number; left: number }; cfd: { total: number; left: number }; weeks: number;
  perWeek: { runs: number; cfd: number }; use: { parts: number; nextCar: number }; pctIfToday: number; periods: { from: ISODate; to: ISODate }[];
}
export interface Outlook { gainS: number; loS: number; hiS: number; failP: number; daysLeft: number; arrivesRound: number | null }
export interface DesignReport { baseId?: Id; promisedS: number; measuredS: number | null; delta: PartStats; verified: number; verdict?: 'ok' | 'partial' | 'fail' }
export interface UpgradeLog { designId: Id; type: PartType; name: string; round?: number; promisedS: number; measuredS: number | null; verdict?: 'ok' | 'partial' | 'fail'; ambition?: DevProject['ambition'] }
/** Consultas que la técnica suma a la API. Si alguna falta, la pantalla lo dice y sigue. */
export interface Extra {
  lapValue(s: GameState, st: PartStats, o?: { circuit?: CircuitId; race?: boolean }): number;
  paceBreakdown(s: GameState, circuit?: CircuitId): PaceRow[];
  projectOutlook(s: GameState, id: Id): Outlook;
  designReport(s: GameState, id: Id): DesignReport;
  atrView(s: GameState): AtrView;
  workforce(s: GameState): { total: number; capacity: number; parts: number; nextCar: number; free: number };
  factoryView(s: GameState): { capacity: number; inProduction: number; targets: Partial<Record<PartType, number>> };
  manufacturePreview(s: GameState, designId: Id, qty: number, rush: boolean): { costM: number; readyOn: ISODate[]; over: boolean; condition: [number, number]; capAfterM: number };
  repairPreview(s: GameState, unitId: Id): { costM: number; days: number; condition: number } | null;
  puRisk(s: GameState, car: 0 | 1): { type: PuElementState['type']; wear: number; risk: number }[];
  puMode(s: GameState, car: 0 | 1): number;
  setPuMode(s: GameState, car: 0 | 1, mode: number): ActionResult;
  puView(s: GameState): { pu: PuId; ratings: PuRatings; lapS: number; err: number; mine: boolean }[];
  setPuFocus(s: GameState, focus: 'power' | 'ers' | 'reliability'): ActionResult;
}
/** Consulta que puede no existir todavía: devuelve `fb` y no rompe. */
export const ask = <K extends keyof Extra, T>(k: K, f: (a: GameApi & Extra) => T, fb: T): T => query(k as unknown as keyof GameApi, (a) => f(a as GameApi & Extra), fb);
export const can = (k: keyof Extra): boolean => hasApi(k as unknown as keyof GameApi);

// ───────────── Piezas ─────────────
export const PARTS: PartType[] = ['frontWing', 'suspension', 'brakes', 'chassis', 'floor', 'sidepods', 'gearbox', 'rearWing'];
interface Word { name: string; /** con artículo */ the: string; other: string; un: string; icon: IconName; plural?: boolean; fem?: boolean; many: string }
export const PART: Record<PartType, Word> = {
  frontWing: { name: 'Alerón delantero', the: 'el alerón delantero', other: 'otro alerón delantero', un: 'un alerón delantero', many: 'alerones delanteros', icon: 'aleron' },
  rearWing: { name: 'Alerón trasero', the: 'el alerón trasero', other: 'otro alerón trasero', un: 'un alerón trasero', many: 'alerones traseros', icon: 'aleronTrasero' },
  floor: { name: 'Piso', the: 'el piso', other: 'otro piso', un: 'un piso', many: 'pisos', icon: 'piso' },
  sidepods: { name: 'Pontones', the: 'los pontones', other: 'otros pontones', un: 'un juego de pontones', many: 'juegos de pontones', icon: 'pontones', plural: true },
  suspension: { name: 'Suspensión', the: 'la suspensión', other: 'otra suspensión', un: 'una suspensión', many: 'suspensiones', icon: 'suspension', fem: true },
  brakes: { name: 'Frenos', the: 'los frenos', other: 'otros frenos', un: 'un juego de frenos', many: 'juegos de frenos', icon: 'freno', plural: true },
  gearbox: { name: 'Caja', the: 'la caja', other: 'otra caja', un: 'una caja', many: 'cajas', icon: 'caja', fem: true },
  chassis: { name: 'Monocasco', the: 'el monocasco', other: 'otro monocasco', un: 'un monocasco', many: 'monocascos', icon: 'chasis' },
};
export const isPart = (x: string | undefined): x is PartType => !!x && x in PART;
/** concuerda: g('floor', 'nuevo') → «nuevo»; g('gearbox', 'nuevo') → «nueva»; g('brakes', 'nuevo') → «nuevos» */
export const g = (t: PartType, adj: string): string => `${PART[t].fem ? adj.replace(/o$/, 'a') : adj}${PART[t].plural ? 's' : ''}`;
export const AREA: Record<Area, string> = {
  aeroLow: 'curva lenta', aeroMid: 'curva media', aeroHigh: 'curva rápida', dragEff: 'recta', mech: 'tracción y pianos', brakes: 'frenada', tyreDeg: 'cuidado de la goma', tyreWarm: 'temperatura de goma',
  cooling: 'refrigeración', following: 'aire sucio', reliability: 'confiabilidad', weightOver: 'peso',
};
export const PACE: Record<PaceKey, { name: string; tip: string; areas: Area[] }> = {
  slow: { name: 'Curva lenta', tip: 'Horquillas y chicanas: manda la carga a baja velocidad.', areas: ['aeroLow'] },
  mid: { name: 'Curva media', tip: 'Las más comunes del calendario.', areas: ['aeroMid'] },
  fast: { name: 'Curva rápida', tip: 'Casi a fondo: manda el piso.', areas: ['aeroHigh'] },
  straight: { name: 'Recta', tip: 'Resistencia al avance más unidad de potencia.', areas: ['dragEff'] },
  traction: { name: 'Tracción y pianos', tip: 'Agarre mecánico a la salida de las curvas y sobre los pianos.', areas: ['mech'] },
  braking: { name: 'Frenada', tip: 'Potencia y temperatura de los frenos.', areas: ['brakes'] },
  stint: { name: 'Tanda larga', tip: 'Lo que se pierde por vuelta en carrera por desgaste de goma y aire sucio. No se ve en clasificación.', areas: ['tyreDeg', 'following', 'tyreWarm'] },
  weight: { name: 'Peso', tip: 'Kilos por encima del mínimo del reglamento.', areas: ['weightOver'] },
};
export const FOCUS: Record<DevProject['focus'], { name: string; gives: string; costs: string }> = {
  peak: { name: 'Rendimiento puro', gives: 'Lo más rápido en vuelta sola.', costs: 'Menos confiable, ventana de goma más angosta y más riesgo de que no funcione.' },
  balanced: { name: 'Equilibrado', gives: 'Suma un poco en todo.', costs: 'No se destaca en nada.' },
  tyres: { name: 'Cuidar la goma', gives: 'Tandas más largas y constantes.', costs: 'Resigna más de un tercio del ritmo a una vuelta.' },
  following: { name: 'Seguir de cerca', gives: 'Pierde menos carga detrás de otro auto.', costs: 'Gana menos en aire limpio.' },
  weight: { name: 'Bajar peso', gives: 'Saca kilos: vale en todos los circuitos.', costs: 'Cada unidad sale más cara y puede fallar el ensayo de choque.' },
  reliability: { name: 'Confiabilidad', gives: 'Menos roturas y mejor refrigeración.', costs: 'Casi no da ritmo.' },
};
export const AMBITION: Record<DevProject['ambition'], { name: string; hint: string }> = {
  minor: { name: 'Retoque', hint: 'Barato y rápido. Suma poco, pero casi siempre funciona.' },
  major: { name: 'Paquete mayor', hint: 'El que se nota en los tiempos. Pide túnel y gente.' },
  concept: { name: 'Concepto nuevo', hint: 'Empezar la pieza de cero. Sube lo que el auto puede llegar a dar; también es lo que más falla.' },
};
export const STAGE: Record<DevProject['stage'], string> = { concept: 'Concepto', cfd: 'Cálculo', tunnel: 'Túnel', design: 'Diseño', manufacture: 'Fabricación', done: 'Terminado' };
export const STAGE_ORDER: DevProject['stage'][] = ['concept', 'cfd', 'tunnel', 'design', 'manufacture'];
export const BLOCKED: Record<'noRuns' | 'noCfd' | 'noMoney' | 'shutdown' | 'homologation', string> = {
  noRuns: 'Frenado: no tiene corridas de túnel', noCfd: 'Frenado: no tiene horas de cálculo', noMoney: 'Frenado: no hay caja para pagarlo', shutdown: 'En pausa por el receso obligatorio', homologation: 'Rehaciendo: no pasó el ensayo de choque',
};
export const WARN: Record<string, string> = {
  'warn.noEngineers': 'Con menos de 4 ingenieros no arranca.', 'warn.engineersOver': 'Pide más ingenieros de los que tenés libres.', 'warn.tooManyCooks': 'Tanta gente en una sola pieza se estorba: rinde menos por persona.',
  'warn.noRuns': 'Esta pieza necesita túnel: asignale corridas.', 'warn.atrOver': 'A este ritmo el cupo de túnel se termina antes que el período.', 'warn.capOver': 'Con este gasto, la proyección pasa el tope del año.',
  'warn.noCash': 'No alcanza la caja para pagarlo.', 'warn.legality': 'Tan al límite del reglamento, un rival puede protestarla o la FIA sacar una directiva.', 'warn.rush': 'Apurar cuesta un 35 % más y sube el riesgo de que no rinda.',
  'warn.diminishing': 'El concepto actual ya está cerca de su techo: cada mejora paga menos.', 'warn.tooLate': 'No llega a correr este año.',
};

// ───────────── Formato ─────────────
/** segundos por vuelta con la precisión que tiene sentido */
export const seg = (v: number, d = 2): string => { const a = Math.abs(v); return a < 0.0005 ? '0,00 s' : `${num(a, a < 0.1 && d === 2 ? 3 : d)} s`; };
export const segS = (v: number, d = 2): string => (Math.abs(v) < 0.0005 ? 'igual' : `${v > 0 ? '+' : '−'}${seg(v, d)}`);
export const enDe = (p: number): string => { const n = Math.round(p * 10); return n <= 0 ? 'casi nunca' : n >= 10 ? 'casi siempre' : `${n} de cada 10`; };
/** una lista en español: «a, b y c» */
export const lista = (x: string[]): string => (x.length < 2 ? (x[0] ?? '') : `${x.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(x[x.length - 1]!) ? 'e' : 'y'} ${x[x.length - 1]}`);
export const cap1 = (x: string): string => x.charAt(0).toLocaleUpperCase('es') + x.slice(1);
export const diasTxt = (n: number): string => (n <= 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);

// ───────────── Carreras ─────────────
export const gpShort = (r: Pick<RoundState, 'gpName' | 'circuit'>): string => r.gpName.replace(/^(Gran Premio|GP) (de los |de las |de la |del |de )?/i, '') || (CIRCUIT_BY_ID[r.circuit]?.shortName ?? r.circuit);
export const upcoming = (s: GameState): RoundState[] => s.season.rounds.filter((r) => r.status === 'future' || r.status === 'live');
/** primera carrera a la que llega algo que está listo ese día */
export const roundFor = (s: GameState, date: ISODate): RoundState | null => upcoming(s).find((r) => date <= r.dates[0]) ?? null;
export const margen = (r: RoundState, date: ISODate): number => diffDays(date, r.dates[0]);

// ───────────── Piezas montadas y repuestos (lo que el equipo cree, nunca la verdad oculta) ─────────────
export const mine = (s: GameState): Team => s.teams[s.playerTeam]!;
export const believed = (d: PartDesign): PartStats => d.measured ?? d.expected;
export const designOf = (t: Team, id: Id | undefined): PartDesign | undefined => (id ? t.designs.find((d) => d.id === id) : undefined);
export const unitOf = (t: Team, id: Id | undefined): PartUnit | undefined => (id ? t.units.find((u) => u.id === id) : undefined);
export const mounted = (t: Team, car: 0 | 1, type: PartType): { u?: PartUnit; d?: PartDesign } => { const u = unitOf(t, t.cars[car].fitted[type]); return { u, d: designOf(t, u?.designId) }; };
export const making = (s: GameState, u: PartUnit): boolean => !!u.readyOn && u.readyOn > s.date;
export const ready = (s: GameState, u: PartUnit): boolean => !u.broken && !making(s, u);
export const usable = (s: GameState, t: Team, u: PartUnit): boolean => ready(s, u) && u.condition > 8 && !designOf(t, u.designId)?.withdrawn;
/** nombre corto de la especificación: «espec. 2», «baja carga», «base» */
export const specName = (d: PartDesign | undefined): string => { if (!d) return '–'; if (d.trackType) return d.trackType === 'low' ? 'baja carga' : 'alta carga'; return d.version <= 1 ? 'base' : `espec. ${d.version}`; };
export const minus = (a: PartStats, b: PartStats): PartStats => { const o: PartStats = { ...a }; for (const k in b) o[k as Area] = (o[k as Area] ?? 0) - b[k as Area]!; return o; };
/** diferencia creída entre dos diseños, s por vuelta (+ = el primero es más rápido) */
export const gainS = (s: GameState, a: PartDesign | undefined, b: PartDesign | undefined, circuit?: CircuitId): number | null =>
  (a && b ? (a.id === b.id ? 0 : ask('lapValue', (x) => x.lapValue(s, minus(believed(a), believed(b)), { race: true, ...(circuit ? { circuit } : {}) }), null as number | null)) : null);
export const activeProjects = (t: Team): DevProject[] => t.projects.filter((p) => p.stage !== 'done' && !p.closedOn);
export const condTone = (c: number): 'ok' | 'warn' | 'bad' | 'neutral' => (c < 30 ? 'bad' : c < 50 ? 'warn' : 'neutral');
export const lastName = (s: GameState, id: string | null | undefined): string => (id ? s.drivers[id]?.last : undefined) ?? 'sin piloto';
export const projectTitle = (p: Pick<DevProject, 'type' | 'trackType'>): string => `${PART[p.type].name}${p.trackType ? (p.trackType === 'low' ? ' de baja carga' : ' de alta carga') : ''}`;
