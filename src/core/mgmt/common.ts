/** Ayudantes compartidos por todos los subsistemas de gestión. Sin dependencias hacia ninguna subcarpeta. */
import type {
  ActionResult, DecisionRecord, DelegateArea, DelegateRule, Moment, AdvanceStop, CarSlot, Driver, DriverId, Explanation, GameState, Id, InboxItem, ISODate, LedgerCat, LedgerEntry, NewsItem, RoundState, ScheduledEvent,
  StandingRow, Staff, StaffRole, Team, TeamId,
} from '../types';
import { clamp } from '../util/math';
import { addDays, diffDays } from '../util/dates';

// ───────────── Identidad y consulta ─────────────
export const newId = (s: GameState, prefix = 'x'): Id => `${prefix}${(s.nextId++).toString(36)}`;
export const player = (s: GameState): Team => s.teams[s.playerTeam]!;
export const allTeams = (s: GameState): Team[] => s.teamOrder.map(id => s.teams[id]!);
export const aiTeams = (s: GameState): Team[] => allTeams(s).filter(t => !t.isPlayer);
/** Equipo de F1 donde corre (titular, reserva o cedido); null si no tiene. */
export const teamOfDriver = (s: GameState, id: DriverId): Team | null =>
  allTeams(s).find(t => t.drivers[0] === id || t.drivers[1] === id || t.reserve === id) ?? null;
export const isRaceDriver = (s: GameState, id: DriverId): boolean => s.teamOrder.some(t => s.teams[t]!.drivers.includes(id));
export const raceDrivers = (s: GameState): Driver[] => allTeams(s).flatMap(t => t.drivers).filter((d): d is DriverId => !!d).map(d => s.drivers[d]!);
export const teamDrivers = (s: GameState, t: Team): Driver[] => t.drivers.filter((d): d is DriverId => !!d).map(d => s.drivers[d]!);
export const carOf = (s: GameState, id: DriverId): { team: Team; car: 0 | 1; slot: CarSlot } | null => {
  for (const t of allTeams(s)) for (const c of [0, 1] as const) if (t.cars[c].driverId === id) return { team: t, car: c, slot: t.cars[c] };
  return null;
};
export const teammate = (s: GameState, id: DriverId): Driver | null => {
  const t = allTeams(s).find(x => x.drivers.includes(id)); if (!t) return null;
  const o = t.drivers[0] === id ? t.drivers[1] : t.drivers[0]; return o ? s.drivers[o]! : null;
};
export const driverName = (s: GameState, id: DriverId | null | undefined): string => { const d = id ? s.drivers[id] : undefined; return d ? `${d.first} ${d.last}` : '—'; };
export const staffOf = (s: GameState, team: TeamId, role: StaffRole): Staff | null => {
  const t = s.teams[team]; if (!t) return null;
  for (const id of t.staff) { const p = s.staff[id]; if (p && p.role === role) return p; } return null;
};
export const teamStanding = (s: GameState, id: TeamId): StandingRow | undefined => s.season.teams.find(r => r.id === id);
export const driverStanding = (s: GameState, id: DriverId): StandingRow | undefined => s.season.drivers.find(r => r.id === id);
/** Próxima fecha del calendario no disputada, o null si terminó la temporada. */
export const upcomingRound = (s: GameState): RoundState | null => s.season.rounds.find(r => r.status === 'future' || r.status === 'live') ?? null;
export const lastDoneRound = (s: GameState): RoundState | null => [...s.season.rounds].reverse().find(r => r.status === 'done') ?? null;
export const daysToNextRace = (s: GameState): number => { const r = upcomingRound(s); return r ? diffDays(s.date, r.dates[1]) : 999; };
/** Ventana en la que rige el cierre obligatorio de fábrica (receso de verano o fin de año): sin túnel, sin diseño, sin fabricación. */
export const isShutdown = (s: GameState): boolean => s.flags['core:shutdown'] === true;

/** Calidad de las decisiones de la IA según dificultad, 0-1. Nunca toca ritmo ni dinero. */
export const aiQuality = (s: GameState): number => ({ accesible: 0.55, realista: 0.75, exigente: 0.9, leyenda: 1 })[s.settings.difficulty];
/** Ancho de lo que el jugador no sabe (informes de ojeadores y estimaciones de autos rivales) según dificultad. 1 = exigente. Sólo cambia lo que se muestra. */
export const reportFog = (s: GameState): number => ({ accesible: 0.65, realista: 0.82, exigente: 1, leyenda: 1.2 })[s.settings.difficulty];
/** Puntos que la dificultad suma a la paciencia (0-100) del directorio del jugador. 0 = exigente. */
export const boardMercy = (s: GameState): number => ({ accesible: 24, realista: 12, exigente: 0, leyenda: -12 })[s.settings.difficulty];

// ───────────── Resultado de acciones ─────────────
export function ok(): ActionResult; export function ok<T>(value: T, messageKey?: string): ActionResult<T>;
export function ok<T>(value?: T, messageKey?: string): ActionResult<T> { return { ok: true, value: value as T, ...(messageKey ? { messageKey } : {}) }; }
/** `reason` es texto para el jugador, en español. */
export const fail = (reason: string): { ok: false; reason: string } => ({ ok: false, reason });

// ───────────── Delegación (I4) ─────────────
/** Regla de un área. `notIf` corta la delegación si la decisión toca armonía, legalidad o tope; `maxM` es el monto hasta el que resuelven solos. */
export const rule = (s: GameState, a: DelegateArea): DelegateRule => s.settings.delegate[a] ?? { mode: 'yo' };
/** ¿El área lo resuelve sin preguntar? Con costo y roces, aplica las condiciones. Si el jugador está sin equipo, resuelven todo. */
export function delegated(s: GameState, a: DelegateArea, o: { costM?: number; touches?: NonNullable<DelegateRule['notIf']> } = {}): boolean {
  if (s.manager.unemployed) return true; const r = rule(s, a);
  return r.mode === 'resolve' && !(r.maxM !== undefined && (o.costM ?? 0) > r.maxM) && !(r.notIf ?? []).some(x => o.touches?.includes(x));
}
/** ¿Hay que consultarle al jugador (correo con opciones)? En modo 'yo' tampoco se hace nada solo: se le avisa. */
export const consults = (s: GameState, a: DelegateArea): boolean => rule(s, a).mode === 'consultame';
/** Anota algo resuelto por delegación: sale en el parte único de los lunes, no como correo suelto. `text` en español, una línea. */
export function reportDelegated(s: GameState, a: DelegateArea, text: string): void { const k = 'core:parte', prev = s.flags[k]; s.flags[k] = `${typeof prev === 'string' && prev ? `${prev}\n` : ''}${a}|${text}`; }

// ───────────── Cuaderno del jefe (I1) y momentos del año (M12) ─────────────
export type DecisionDraft = Omit<DecisionRecord, 'id' | 'date' | 'alternatives'> & { alternatives?: string[] };
/**
 * Registra una decisión de peso del jugador. El día `reviewOn` el núcleo mide `expected.metric` (ver decisions.ts), compara y manda la revisión.
 * Si tu métrica es propia, cargá `actual` y `causeKey` antes de esa fecha y se usa eso.
 */
export function logDecision(s: GameState, d: DecisionDraft): DecisionRecord {
  const r: DecisionRecord = { alternatives: [], ...d, id: newId(s, 'd'), date: s.date }; s.decisions.push(r);
  if (s.decisions.length > 160) s.decisions.splice(0, s.decisions.length - 160); return r;
}
/** Escena para el documental del año. weight 1-10. */
export function addMoment(s: GameState, weight: number, key: string, vars: Moment['vars'] = {}, round?: number): void {
  s.moments.push({ date: s.date, weight, key, vars, ...(round !== undefined ? { round } : {}) });
  if (s.moments.length > 120) { const lim = [...s.moments].sort((a, b) => b.weight - a.weight)[89]!.weight; s.moments = s.moments.filter(m => m.weight >= lim).slice(-110); }
}
/** Probabilidad mostrada al jugador y si se cumplió (M4). Redondea a la decena. */
export function logOdds(s: GameState, p: number, hit: boolean): void {
  const b = Math.round(clamp(p, 0, 1) * 10) / 10; let x = s.odds.buckets.find(o => o.p === b); if (!x) { x = { p: b, shown: 0, hit: 0 }; s.odds.buckets.push(x); } x.shown++; if (hit) x.hit++;
}

// ───────────── Correo y noticias ─────────────
const INBOX_MAX = 260, NEWS_MAX = 220;
export type InboxDraft = Omit<InboxItem, 'id' | 'date' | 'read'> & { date?: ISODate; read?: boolean };
/** Correo para el jugador. Si tiene opciones, vence, es urgente o su tipo está en settings.stopOn, frena el avance del calendario. */
export function addInbox(s: GameState, d: InboxDraft): InboxItem {
  const it: InboxItem = { ...d, id: newId(s, 'm'), date: d.date ?? s.date, read: d.read ?? false };
  s.inbox.unshift(it);
  // se descartan primero los viejos sin decisión pendiente
  for (let i = s.inbox.length - 1; i > 0 && s.inbox.length > INBOX_MAX; i--) if (!isPending(s.inbox[i]!)) s.inbox.splice(i, 1);
  if (isPending(it)) requestStop(s, 'decision', it.id);
  else if (it.urgent || s.settings.stopOn[it.kind]) requestStop(s, 'news', it.id);
  return it;
}
/** Correo con decisión sin tomar. */
export const isPending = (m: InboxItem): boolean => !!m.choices?.length && !m.chosen;
export type NewsDraft = Omit<NewsItem, 'id' | 'date'> & { date?: ISODate };
export function addNews(s: GameState, d: NewsDraft): NewsItem {
  const it: NewsItem = { ...d, id: newId(s, 'n'), date: d.date ?? s.date };
  s.news.unshift(it); if (s.news.length > NEWS_MAX) s.news.length = NEWS_MAX;
  return it;
}

// ───────────── Dinero ─────────────
/** Categorías que por defecto computan para el tope de gastos (sueldos de pilotos, tres mejores sueldos, motor, marketing, etc. quedan afuera). */
export const CAP_CATS: ReadonlySet<LedgerCat> = new Set<LedgerCat>(['salStaff', 'salEngineers', 'development', 'manufacture', 'logistics', 'crash', 'scouting', 'other_out']);
/**
 * Único camino para mover plata. amountM > 0 entra, < 0 sale. Actualiza caja y, si corresponde, gasto computable del tope.
 * Los movimientos repetidos del mismo día/categoría/nota se suman en un renglón.
 */
export function addLedger(s: GameState, team: TeamId, cat: LedgerCat, amountM: number, o: { inCap?: boolean; noteKey?: string; vars?: LedgerEntry['vars'] } = {}): void {
  const t = s.teams[team]; if (!t || !Number.isFinite(amountM) || amountM === 0) return;
  const inCap = o.inCap ?? (amountM < 0 && CAP_CATS.has(cat)), f = t.finance;
  f.cashM += amountM;
  if (inCap) f.capSpentM -= amountM;
  const last = f.ledger[f.ledger.length - 1];
  if (last && last.date === s.date && last.cat === cat && last.inCap === inCap && last.noteKey === o.noteKey && !o.vars && !last.vars) { last.amountM += amountM; return; }
  f.ledger.push({ date: s.date, cat, amountM, inCap, ...(o.noteKey ? { noteKey: o.noteKey } : {}), ...(o.vars ? { vars: o.vars } : {}) });
}

// ───────────── Ánimo, directorio, relaciones ─────────────
/** Cambia la moral de un piloto y deja registrado por qué. */
export function moraleEvent(s: GameState, id: DriverId, delta: number, reasonKey: string, vars?: Record<string, string | number>): void {
  const d = s.drivers[id]; if (!d || !Number.isFinite(delta) || delta === 0) return;
  d.morale = clamp(d.morale + delta, 0, 100);
  d.moraleLog.unshift({ date: s.date, delta, reasonKey, ...(vars ? { vars } : {}) });
  if (d.moraleLog.length > 12) d.moraleLog.length = 12;
}
/** Confianza del directorio de un equipo (jugador o IA). */
export function boardEvent(s: GameState, team: TeamId, delta: number, reasonKey: string): void {
  const b = s.teams[team]?.board; if (!b || !Number.isFinite(delta) || delta === 0) return;
  b.confidence = clamp(b.confidence + delta, 0, 100);
  b.history.unshift({ date: s.date, delta, reasonKey }); if (b.history.length > 40) b.history.length = 40;
}
export function relTeamsDelta(s: GameState, a: TeamId, b: TeamId, delta: number): void {
  const A = s.teams[a], B = s.teams[b]; if (!A || !B || a === b) return;
  A.relTeams[b] = clamp((A.relTeams[b] ?? 0) + delta, -100, 100); B.relTeams[a] = clamp((B.relTeams[a] ?? 0) + delta, -100, 100);
}
export function explain(s: GameState, ref: string, items: Explanation[]): void { s.debriefs[ref] = items; }

// ───────────── Agenda interna de eventos ─────────────
/** Programa un evento. `type` lleva prefijo de carpeta: 'tech:…', 'people:…', 'business:…', 'world:…', 'core:…'. `date` = fecha o días desde hoy. */
export function schedule(s: GameState, date: ISODate | number, type: string, data?: Record<string, unknown>): ScheduledEvent {
  const ev: ScheduledEvent = { id: newId(s, 'e'), date: typeof date === 'number' ? addDays(s.date, date) : date, type, ...(data ? { data } : {}) };
  s.events.push(ev); return ev;
}
export const unschedule = (s: GameState, id: Id): void => { s.events = s.events.filter(e => e.id !== id); };

// ───────────── Banderas ─────────────
/** flag(s,'x') lee; flag(s,'x',v) escribe; para borrar, unflag. Prefijá con tu carpeta: 'tech:…'. */
export function flag(s: GameState, key: string, value?: number | string | boolean): number | string | boolean | undefined {
  if (value !== undefined) s.flags[key] = value; return s.flags[key];
}
export const numFlag = (s: GameState, key: string): number => { const v = s.flags[key]; return typeof v === 'number' ? v : 0; };
export const unflag = (s: GameState, key: string): void => { delete s.flags[key]; };

// ───────────── Paradas del avance (no se guardan en la partida) ─────────────
const stops = new WeakMap<GameState, AdvanceStop[]>();
const STOP_PRIO: Record<AdvanceStop['reason'], number> = { fired: 0, seasonEnd: 1, scenario: 2, weekend: 3, testing: 4, decision: 5, negotiation: 6, press: 7, news: 8, dayLimit: 9 };
/** Pide que el avance del calendario se detenga al terminar el día. */
export function requestStop(s: GameState, reason: AdvanceStop['reason'], ref?: string): void {
  const l = stops.get(s) ?? []; l.push({ reason, date: s.date, ...(ref ? { ref } : {}) }); stops.set(s, l);
}
/** Devuelve la parada más importante y limpia la lista. Lo usa advance.ts. */
export function takeStop(s: GameState): AdvanceStop | null {
  const l = stops.get(s); stops.delete(s); if (!l?.length) return null;
  return l.sort((a, b) => STOP_PRIO[a.reason] - STOP_PRIO[b.reason])[0]!;
}

// ───────────── Traza para balance y pruebas ─────────────
type LogSink = (date: ISODate, area: string, msg: string) => void;
let sink: LogSink | null = null;
export const setLogSink = (f: LogSink | null): void => { sink = f; };
/** Traza de depuración (no se guarda): la muestra tools/balance/season-report.ts --log. */
export const log = (s: GameState, area: string, msg: string): void => { sink?.(s.date, area, msg); };
