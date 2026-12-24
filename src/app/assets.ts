/** Archivos de public/: rutas relativas (el juego puede vivir en cualquier carpeta) e índices cacheados. */
import type { TrackGeom } from '@core/types';

export const asset = (p: string): string => `${import.meta.env.BASE_URL}${p}`;
export interface TrackSummary {
  id: string; name: string; lengthM: number; elevation: number; corners: number; clockwise: boolean; bytes?: number;
  outline: string; vb: [number, number, number, number]; start: [number, number, number]; sectors?: [number, number][]; cornersXY?: [number, number, number][];
}
const once = <T>(load: () => Promise<T>): (() => Promise<T>) => { let p: Promise<T> | null = null; return () => (p ??= load().catch((e) => { p = null; throw e; })); };
const json = async <T>(p: string): Promise<T> => { const r = await fetch(asset(p)); if (!r.ok || !/json/.test(r.headers.get('content-type') ?? 'json')) throw new Error(`No se pudo leer ${p}`); return r.json() as Promise<T>; };

export const loadTrackIndex = once(async () => { try { return new Map((await json<TrackSummary[]>('tracks/index.json')).map((t) => [t.id, t])); } catch { return new Map<string, TrackSummary>(); } });
export const loadCarIndex = once(async () => { try { return new Set((await json<{ files: string[] }>('img/car/index.json')).files); } catch { return new Set<string>(); } });
const tracks = new Map<string, Promise<TrackGeom>>();
export const loadTrack = (id: string): Promise<TrackGeom> => {
  let p = tracks.get(id);
  if (!p) { p = json<TrackGeom>(`tracks/${id}/track.json`); p.catch(() => tracks.delete(id)); tracks.set(id, p); if (tracks.size > 6) tracks.delete(tracks.keys().next().value!); }
  return p;
};
/** Resumen sacado del trazado completo: para un circuito que todavía no está en el índice */
export const summaryOf = (t: TrackGeom, name = t.id): TrackSummary => {
  const x0 = Math.min(...t.x), x1 = Math.max(...t.x), y0 = Math.min(...t.z), y1 = Math.max(...t.z), // el plano es x-z: y es la altura
    k = 100 / Math.max(x1 - x0, y1 - y0), ox = (100 - (x1 - x0) * k) / 2, oy = (100 - (y1 - y0) * k) / 2;
  const at = (i: number): [number, number] => [ox + (t.x[i]! - x0) * k, oy + (t.z[i]! - y0) * k], atS = (s: number): [number, number] => at(Math.round(s / t.ds) % t.n), step = Math.max(1, Math.round(t.n / 260)), pts: string[] = [];
  for (let i = 0; i < t.n; i += step) { const [x, y] = at(i); pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`); }
  const a = at(0), b = at(2);
  return { id: t.id, name, lengthM: t.lengthM, elevation: t.maxY - t.minY, corners: t.corners.length, clockwise: true, outline: `M${pts.join('L')}Z`, vb: [0, 0, 100, 100], start: [...a, Math.atan2(b[1] - a[1], b[0] - a[0])], sectors: t.sectors.map(atS), cornersXY: t.corners.map((c) => [c.n, ...atS(c.s)] as [number, number, number]) };
};
/** Deja en caché del navegador lo pesado del próximo Gran Premio mientras el jugador está en la fábrica. */
export const preloadRound = (circuit: string): void => {
  const go = (): void => {
    void loadTrack(circuit).catch(() => undefined);
    for (const p of ['models/car.glb', `tracks/${circuit}/scenery.json`]) void fetch(asset(p), { priority: 'low' } as RequestInit).catch(() => undefined);
  };
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 8000 }); else setTimeout(go, 3000);
};
