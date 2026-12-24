/**
 * Ganchos opcionales cuando el juego corre como artifact de Claude: guardado privado en la nube y descargas.
 * Todo se degrada solo: sin `window.claude`, sin permiso o sin respuesta, el juego sigue con el guardado local.
 * Una partida comprimida va partida en trozos porque cada documento admite hasta 256 KiB.
 */
import type { SaveMeta } from './saves';

interface Snap { id: string; exists: boolean; data(): Record<string, unknown> | undefined }
interface DocRef { get(): Promise<Snap>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
interface ColRef { get(): Promise<{ docs: Snap[] }>; doc(id: string): DocRef; where(f: string, op: string, v: unknown): ColRef }
interface Db { collection(p: string): ColRef }
interface Downloads { save(o: { filename: string; data: Blob | string }): Promise<unknown> }
interface ClaudeHost { use(name: string): Promise<unknown> }
declare global { interface Window { claude?: ClaudeHost } }

const TROZO = 170_000;
const limit = <T>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
const use = async <T>(name: string, ms = 10_000): Promise<T | null> => { try { return window.claude?.use ? ((await limit(window.claude.use(name), ms)) as T | null) : null; } catch { return null; } };

let col: Promise<ColRef | null> | null = null;
/** colección privada del jugador: ni el dueño del artifact la ve */
const mine = (): Promise<ColRef | null> => (col ??= (async () => {
  if (!window.claude?.use) return null;
  const [db, user] = await Promise.all([use<Db>('db'), use<{ id(): Promise<string | null> }>('user')]);
  const uid = db && user ? await limit(user.id(), 8000) : null;
  try { return db && uid ? db.collection(`data/users/${uid}`) : null; } catch { return null; }
})());
export const cloudAvailable = async (): Promise<boolean> => !!(await mine());

const b64 = (u: Uint8Array): string => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s: string): Uint8Array => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const key = (id: string): string => id.replace(/[^\w.-]/g, '-').slice(0, 80);

let queue: Promise<unknown> = Promise.resolve();
const enqueue = <T>(f: () => Promise<T>): Promise<T> => { const p = queue.then(f, f); queue = p.catch(() => undefined); return p; };
/** Primero los trozos nuevos, después la ficha que los nombra y recién ahí se borran los viejos: un corte no pierde la copia anterior. */
export const cloudSave = (meta: SaveMeta, bytes: Uint8Array): Promise<boolean> => enqueue(async () => {
  const c = await mine();
  if (!c) return false;
  const k = key(meta.id), text = b64(bytes), n = Math.ceil(text.length / TROZO), rev = meta.savedAt.toString(36);
  try {
    const old = (await c.doc(k).get()).data() as { rev?: string; n?: number } | undefined;
    for (let i = 0; i < n; i++) await c.doc(`${k}.${rev}.${i}`).set({ kind: 'part', d: text.slice(i * TROZO, (i + 1) * TROZO) });
    await c.doc(k).set({ kind: 'save', rev, n, meta: JSON.stringify(meta) });
    if (old?.rev && old.rev !== rev) for (let i = 0; i < (old.n ?? 0); i++) await c.doc(`${k}.${old.rev}.${i}`).delete();
    return true;
  } catch (e) { console.warn('nube: no se guardó', e); return false; }
});
export const cloudList = async (): Promise<SaveMeta[]> => {
  const c = await mine();
  if (!c) return [];
  const r = await limit(c.where('kind', '==', 'save').get(), 10_000);
  return (r?.docs ?? []).flatMap((d) => { try { return [{ ...(JSON.parse(String(d.data()?.meta)) as SaveMeta), cloud: true }]; } catch { return []; } });
};
export const cloudLoad = async (id: string): Promise<Uint8Array | null> => {
  const c = await mine();
  if (!c) return null;
  const k = key(id), m = (await limit(c.doc(k).get(), 10_000))?.data() as { rev: string; n: number } | undefined;
  if (!m) return null;
  const parts = await Promise.all(Array.from({ length: m.n }, (_, i) => c.doc(`${k}.${m.rev}.${i}`).get()));
  return parts.every((p) => p.exists) ? unb64(parts.map((p) => String(p.data()!.d)).join('')) : null;
};
export const cloudDelete = (id: string): Promise<void> => enqueue(async () => {
  const c = await mine();
  if (!c) return;
  const k = key(id);
  try { const m = (await c.doc(k).get()).data() as { rev: string; n: number } | undefined; if (!m) return; await c.doc(k).delete(); for (let i = 0; i < m.n; i++) await c.doc(`${k}.${m.rev}.${i}`).delete(); } catch (e) { console.warn('nube: no se borró', e); }
});

/** Entrega un archivo al jugador por el camino que haya. */
export const saveFile = async (filename: string, blob: Blob): Promise<'ok' | 'cancelled'> => {
  const d = await use<Downloads>('downloads', 4000);
  if (d) { try { await d.save({ filename, data: blob }); return 'ok'; } catch { return 'cancelled'; } }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'ok';
};
