/** Guardado: IndexedDB con varias ranuras, autoguardado con copia anterior, archivo exportable y copia opcional en la nube. */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { SAVE_VERSION, type GameState } from '@core/types';
import { cloudDelete, cloudLoad, cloudSave } from './cloud';
import { usePrefs } from './prefs';

export interface SaveMeta {
  id: string; gameId: string; kind: 'auto' | 'previo' | 'manual'; name: string; team: string; teamName: string; shortCode: string; colors: { primary: string; secondary: string; accent: string; text: string }; /** decoración del equipo propio; falta en los guardados viejos */ livery?: string;
  manager: string; date: string; year: number; round: number; rounds: number; pos: number | null; nextGp?: string; savedAt: number; size: number; version: number; mode: GameState['mode']; cloud?: boolean;
}
interface Schema extends DBSchema { meta: { key: string; value: SaveMeta }; data: { key: string; value: Uint8Array } }
let dbp: Promise<IDBPDatabase<Schema> | null> | null = null;
const memory = { meta: new Map<string, SaveMeta>(), data: new Map<string, Uint8Array>() }; // si el navegador no deja guardar
const db = (): Promise<IDBPDatabase<Schema> | null> => (dbp ??= openDB<Schema>('parque-cerrado', 1, { upgrade: (d) => { d.createObjectStore('meta', { keyPath: 'id' }); d.createObjectStore('data'); }, terminated: () => { dbp = null; } }).catch((e) => { console.warn('sin IndexedDB: la partida vive sólo en memoria', e); return null; }));
export const storagePersistent = async (): Promise<boolean> => !!(await db());

// ───────────── Compresión ─────────────
const pack = async (text: string): Promise<Uint8Array> => {
  if (typeof CompressionStream === 'function') { try { return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); } catch { /* sigue con fflate */ } }
  return gzipSync(strToU8(text), { level: 5 });
};
const MAX = 200 * 1024 * 1024;
const unpack = async (u: Uint8Array): Promise<string> => {
  if (u.length < 20 || u[0] !== 0x1f || u[1] !== 0x8b) throw new SaveError('Ese archivo no es una partida de Parque Cerrado.');
  if (new DataView(u.buffer, u.byteOffset + u.byteLength - 4, 4).getUint32(0, true) > MAX) throw new SaveError('El archivo es demasiado grande para ser una partida.');
  try {
    if (typeof DecompressionStream === 'function') return await new Response(new Blob([u as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return strFromU8(gunzipSync(u));
  } catch { throw new SaveError('El guardado está dañado y no se puede leer.'); }
};
export class SaveError extends Error {}

// ───────────── Versión y migración ─────────────
const saveMods = import.meta.glob<{ migrate?: (raw: unknown) => GameState; migrateSave?: (raw: unknown) => GameState }>('../core/mgmt/save.ts');
const revive = async (text: string): Promise<GameState> => {
  let raw: GameState;
  try { raw = JSON.parse(text) as GameState; } catch { throw new SaveError('El guardado está dañado y no se puede leer.'); }
  if (!raw || typeof raw !== 'object' || typeof raw.version !== 'number' || !raw.teams || !raw.season || !raw.playerTeam) throw new SaveError('Ese archivo no es una partida de Parque Cerrado.');
  if (raw.version > SAVE_VERSION) throw new SaveError('Esta partida es de una versión más nueva del juego. Actualizá la página y probá de nuevo.');
  const m = await saveMods['../core/mgmt/save.ts']?.(), f = m?.migrate ?? m?.migrateSave;
  return f ? f(raw) : raw;
};

// ───────────── Ranuras ─────────────
const describe = (s: GameState, id: string, kind: SaveMeta['kind'], name: string, size: number): SaveMeta => {
  const t = s.teams[s.playerTeam]!, r = s.season.rounds, row = s.season.teams.find((x) => x.id === s.playerTeam), done = r.filter((x) => x.status === 'done').length;
  return {
    id, gameId: s.id, kind, name, team: t.id, teamName: t.name, shortCode: t.shortCode, colors: t.colors, livery: t.livery, manager: s.manager.name, date: s.date, year: s.year, round: done, rounds: r.length,
    pos: row && done ? row.pos : null, nextGp: r[s.season.current]?.gpName, savedAt: Date.now(), size, version: s.version, mode: s.mode,
  };
};
const put = async (m: SaveMeta, bytes: Uint8Array): Promise<void> => {
  const d = await db();
  if (!d) { memory.meta.set(m.id, m); memory.data.set(m.id, bytes); return; }
  const tx = d.transaction(['meta', 'data'], 'readwrite');
  await Promise.all([tx.objectStore('data').put(bytes, m.id), tx.objectStore('meta').put(m), tx.done]);
};
const lastWeek = new Map<string, string>();
let lastCloud = 0;
/** Autoguardado de la partida. Cada semana de juego, la copia anterior pasa a «previo» para poder volver atrás. */
export const autosave = async (s: GameState): Promise<SaveMeta> => {
  const id = `auto:${s.id}`, bytes = await pack(JSON.stringify(s)), week = s.date.slice(0, 7) + Math.floor(Number(s.date.slice(8)) / 7), d = await db();
  if (d && lastWeek.get(s.id) !== week) {
    if (lastWeek.has(s.id)) { const [m, b] = await Promise.all([d.get('meta', id), d.get('data', id)]); if (m && b) await put({ ...m, id: `previo:${s.id}`, kind: 'previo' }, b); }
    lastWeek.set(s.id, week);
  }
  const m = describe(s, id, 'auto', s.name, bytes.length);
  await put(m, bytes);
  if (usePrefs.getState().cloud && Date.now() - lastCloud > 90_000) { lastCloud = Date.now(); void cloudSave(m, bytes); }
  return m;
};
/** Antes de abrir una copia vieja: el autoguardado más adelantado pasa a «previo», así no se pisa con lo que se juegue ahora. Devuelve si había algo que cuidar. */
export const keepLatest = async (gameId: string, opening?: SaveMeta): Promise<boolean> => {
  const id = `auto:${gameId}`, d = await db(), m = d ? await d.get('meta', id) : memory.meta.get(id), b = d ? await d.get('data', id) : memory.data.get(id);
  if (!m || !b || opening?.id === id || (opening && opening.savedAt === m.savedAt)) return false;
  const was = d ? await d.get('meta', `previo:${gameId}`) : memory.meta.get(`previo:${gameId}`);
  if (was && was.date > m.date && was.id !== opening?.id) return false; // la copia que ya está llegó más lejos: se deja
  await put({ ...m, id: `previo:${gameId}`, kind: 'previo' }, b); return true;
};
export const saveManual = async (s: GameState, name: string, overwrite?: string): Promise<SaveMeta> => {
  const bytes = await pack(JSON.stringify(s)), m = describe(s, overwrite ?? `manual:${s.id}:${Date.now().toString(36)}`, 'manual', name.trim() || s.name, bytes.length);
  await put(m, bytes);
  if (usePrefs.getState().cloud) void cloudSave(m, bytes);
  return m;
};
export const listSaves = async (): Promise<SaveMeta[]> => { const d = await db(); return (d ? await d.getAll('meta') : [...memory.meta.values()]).sort((a, b) => b.savedAt - a.savedAt); };
export const loadSave = async (m: Pick<SaveMeta, 'id' | 'cloud'>): Promise<GameState> => {
  const d = await db(), b = m.cloud ? await cloudLoad(m.id) : d ? await d.get('data', m.id) : memory.data.get(m.id);
  if (!b) throw new SaveError(m.cloud ? 'No se pudo bajar la copia de la nube. Revisá la conexión y probá otra vez.' : 'Ese guardado ya no está.');
  return revive(await unpack(b));
};
export const deleteSave = async (m: SaveMeta): Promise<void> => {
  if (m.cloud) { await cloudDelete(m.id); return; }
  const d = await db();
  if (!d) { memory.meta.delete(m.id); memory.data.delete(m.id); return; }
  const tx = d.transaction(['meta', 'data'], 'readwrite');
  await Promise.all([tx.objectStore('data').delete(m.id), tx.objectStore('meta').delete(m.id), tx.done]);
};

// ───────────── Archivo ─────────────
export const exportSave = async (s: GameState): Promise<{ filename: string; blob: Blob }> => {
  const bytes = await pack(JSON.stringify(s)), slug = s.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'partida';
  return { filename: `${slug}-${s.date}.parquecerrado`, blob: new Blob([bytes as BlobPart], { type: 'application/gzip' }) };
};
export const importFile = async (f: File): Promise<GameState> => {
  if (f.size > 60 * 1024 * 1024) throw new SaveError('El archivo es demasiado grande para ser una partida.');
  return revive(await unpack(new Uint8Array(await f.arrayBuffer())));
};
export const askPersistence = (): void => { void navigator.storage?.persist?.().catch(() => undefined); };
