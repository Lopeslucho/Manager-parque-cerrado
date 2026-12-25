/** Partidas: migración de versiones, recorte para que no crezcan sin fin y versión comprimida para pruebas y exportación. */
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { SAVE_VERSION, type GameState } from '../types';
import { yearOf } from '../util/dates';
import { isPending } from './common';
import { defaultDelegation, defaultSettings } from './defaults';

type Raw = Record<string, unknown> & { version: number };
/** Un paso por versión: MIGRATIONS[n] lleva de la versión n a la n+1. */
const MIGRATIONS: Record<number, (r: Raw) => void> = {};

/** Lleva una partida vieja al formato de hoy. Los campos nuevos que falten arrancan con un valor neutro. */
export function migrate(raw: unknown): GameState {
  const r = raw as Raw; if (!r || typeof r !== 'object' || typeof r.version !== 'number') throw new Error('No es una partida de Parque Cerrado.');
  if (r.version > SAVE_VERSION) throw new Error('La partida es de una versión más nueva del juego.');
  while (r.version < SAVE_VERSION) { MIGRATIONS[r.version]?.(r); r.version++; }
  const s = r as unknown as GameState, fresh = (k: keyof GameState, v: unknown): void => { if (s[k] === undefined) (s as unknown as Record<string, unknown>)[k] = v; };
  for (const k of ['decisions', 'commitments', 'moments', 'voices', 'storylines', 'achievements', 'events', 'inbox', 'news', 'archive'] as const) fresh(k, []);
  fresh('odds', { buckets: [] }); fresh('flags', {}); fresh('records', {}); fresh('debriefs', {}); fresh('climate', { factoryMorale: 65, pressure: 30, unity: 65, leaks: 10 });
  const def = defaultSettings(); s.settings = { ...def, ...s.settings, stopOn: { ...def.stopOn, ...s.settings?.stopOn } }; const dl = defaultDelegation(false);
  for (const a of Object.keys(dl) as (keyof typeof dl)[]) { const v = (s.settings.delegate as unknown as Record<string, unknown> | undefined)?.[a]; dl[a] = v && typeof v === 'object' ? (v as (typeof dl)[typeof a]) : v === true ? { mode: 'resolve' } : dl[a]; }
  // «consultame» no hacía nada propio: en motor resolvían igual y en el resto decidía el jugador. Las partidas viejas quedan como se comportaban
  for (const a of Object.keys(dl) as (keyof typeof dl)[]) if ((dl[a].mode as string) === 'consultame') dl[a] = { ...dl[a], mode: a === 'pu' ? 'resolve' : 'yo' };
  s.settings.delegate = dl;
  for (const t of Object.values(s.teams)) { t.wall ??= { authority: 60, overrides: [] }; t.curfew ??= { used: 0, allowed: 4 }; }
  return s;
}

/** Descarta detalle viejo. Corre cada 1 de enero: lo de temporadas pasadas queda en `archive`. */
export function compact(s: GameState): void {
  const y = s.year;
  for (const t of Object.values(s.teams)) {
    // el libro diario lo poda negocio el día 1 de cada mes (books.ts): recortarlo acá le corría el índice y se perdían los asientos del primer trimestre
    const f = t.finance; if (f.months.length > 36) f.months = f.months.slice(-36); if (t.pit.history.length > 60) t.pit.history = t.pit.history.slice(-60);
    if (t.board.history.length > 60) t.board.history = t.board.history.slice(-60); if (t.wall && t.wall.overrides.length > 40) t.wall.overrides = t.wall.overrides.slice(-40);
  }
  for (const d of Object.values(s.drivers)) if (d.moraleLog.length > 12) d.moraleLog = d.moraleLog.slice(-12);
  s.inbox = s.inbox.filter(m => isPending(m) || yearOf(m.date) >= y - 1); s.news = s.news.filter(n => yearOf(n.date) >= y - 1 || n.big).slice(0, 180); s.agenda.log = s.agenda.log.slice(-80);
  const m = s.market; m.negotiations = m.negotiations.filter(n => n.status === 'open' || n.status === 'agreed' || yearOf(n.startedOn) >= y - 1); m.rumors = m.rumors.filter(r => yearOf(r.date) >= y - 1); m.transferLog = m.transferLog.slice(0, 400); m.reports = m.reports.filter(r => yearOf(r.date) >= y - 2);
  s.storylines = s.storylines.filter(x => !x.done || yearOf(x.startedOn) >= y - 2); s.commitments = s.commitments.filter(c => c.status === 'open' || yearOf(c.madeOn) >= y - 2);
  s.politics.proposals = s.politics.proposals.filter(p => p.status === 'open' || p.effectiveYear >= y - 1); s.politics.investigations = s.politics.investigations.filter(i => i.status === 'open' || yearOf(i.date) >= y - 2); s.politics.intel = s.politics.intel.filter(i => i.status === 'running' || yearOf(i.startedOn) >= y - 2);
  // ficticios retirados sin carrera en F1: nadie los va a buscar
  const used = new Set([...s.teamOrder.flatMap(t => [...s.teams[t]!.drivers, s.teams[t]!.reserve, ...s.teams[t]!.academy]), ...s.archive.flatMap(a => a.drivers.map(d => d.id))]);
  for (const d of Object.values(s.drivers)) if (d.series === 'RETIRED' && d.fictional && !d.career.starts && !used.has(d.id)) delete s.drivers[d.id];
}

export const serialize = (s: GameState): string => JSON.stringify(s, (_k, v: unknown) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e6) / 1e6 : v));
export const packSave = (s: GameState): Uint8Array => gzipSync(strToU8(serialize(s)), { level: 6 });
export const unpackSave = (u: Uint8Array): GameState => migrate(JSON.parse(strFromU8(gunzipSync(u))));
