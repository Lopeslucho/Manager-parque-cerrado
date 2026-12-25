/**
 * Estado de la aplicación. GameState es un objeto que el núcleo MUTA; `rev` avisa que cambió algo.
 * - `useGame()` devuelve la partida y redibuja en cada cambio: usalo en la raíz de cada pantalla.
 * - `useSel(fn)` redibuja sólo si cambia lo elegido: usalo en piezas que viven siempre (barra, riel).
 * - `run((api, s) => api.x(s, …))` es la única manera de modificar la partida.
 */
import { useRef, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import type { ActionResult, GameApi, GameState, InboxItem } from '@core/types';
import { applyTheme } from '@ui/kit/color';
import { usePrefs } from './prefs';
import { say } from '@ui/kit/text';
import { toast } from '@ui/kit/overlay';
import { api } from './api';
import { sfx, type UiSound } from './audio';
import { navigate } from './router';
import { askPersistence, autosave, keepLatest, loadSave, SaveError, type SaveMeta } from './saves';

interface AppState { game: GameState | null; rev: number; saving: boolean; lastSaved: SaveMeta | null; saveError: boolean; /** partida de muestra: no se guarda */ dev: boolean; /** última acción rechazada y cuántas veces seguidas: lo escucha la jefa de gabinete */ fail: { reason: string; n: number; at: number } | null }
export const useApp = create<AppState>()(() => ({ game: null, rev: 0, saving: false, lastSaved: null, saveError: false, dev: false, fail: null }));
export const game = (): GameState => { const g = useApp.getState().game; if (!g) throw new Error('No hay partida abierta'); return g; };
export const bump = (): void => useApp.setState((s) => ({ rev: s.rev + 1 }));

export const useGame = (): GameState => { useApp((s) => s.rev); const g = useApp((s) => s.game); if (!g) throw new Error('No hay partida abierta'); return g; };
const shallow = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return typeof a !== 'object' || a === null; // misma referencia mutable: puede haber cambiado por dentro
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const x = Object.entries(a), y = b as Record<string, unknown>;
  return x.length === Object.keys(y).length && x.every(([k, v]) => Object.is(v, y[k]) && (typeof v !== 'object' || v === null));
};
/** igualdad cuando la partida no cambió: alcanza con que sean los mismos elementos */
const sameItems = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const x = Object.entries(a), y = b as Record<string, unknown>;
  return x.length === Object.keys(y).length && x.every(([k, v]) => Object.is(v, y[k]));
};
/** Elegí valores simples o un objeto/lista plana de valores simples: así se compara bien. Con objetos de la partida redibuja siempre. */
export function useSel<T>(fn: (s: GameState) => T, eq: (a: T, b: T) => boolean = shallow): T {
  const c = useRef<{ rev: number; game: GameState | null; fn: (s: GameState) => T; box: { v: T } } | null>(null);
  const box = useSyncExternalStore(useApp.subscribe, () => {
    const { rev, game: g } = useApp.getState(), p = c.current;
    if (p && p.rev === rev && p.game === g && p.fn === fn) return p.box;
    const v = g ? fn(g) : (undefined as T);
    c.current = { rev, game: g, fn, box: p && (p.rev === rev && p.game === g ? sameItems(p.box.v, v) : eq(p.box.v, v)) ? p.box : { v } };
    return c.current.box;
  });
  return box.v;
}

// ───────────── Guardado ─────────────
let timer = 0, saveBusy: Promise<void> | null = null, again = false;
export const saveNow = async (): Promise<void> => {
  const { game: g, dev } = useApp.getState();
  if (!g || dev) return;
  clearTimeout(timer);
  if (saveBusy) { again = true; return saveBusy; }
  useApp.setState({ saving: true });
  saveBusy = (async () => {
    try { do { again = false; const m = await autosave(g); useApp.setState({ lastSaved: m, saveError: false }); } while (again); } catch (e) {
      console.error('autoguardado:', e);
      if (!useApp.getState().saveError) toast('No se pudo guardar: el navegador no tiene lugar o no da permiso. Exportá la partida desde Opciones.', { tone: 'bad', ms: 12_000 });
      useApp.setState({ saveError: true });
    } finally { saveBusy = null; useApp.setState({ saving: false }); }
  })();
  return saveBusy;
};
export const saveSoon = (ms = 2500): void => { if (!useApp.getState().game?.settings.autosave) return; clearTimeout(timer); timer = window.setTimeout(() => void saveNow(), ms); };

// ───────────── Acciones ─────────────
export interface RunOpts<T> { /** aviso al salir bien; dice lo mismo que el botón */ ok?: string | ((v: T) => string); sound?: UiSound | null; /** el que llama muestra el error */ quiet?: boolean }
export function run<T = undefined>(fn: (a: GameApi, s: GameState) => ActionResult<T> | void, o: RunOpts<T> = {}): ActionResult<T> {
  let r: ActionResult<T>;
  try { r = fn(api, game()) ?? ({ ok: true, value: undefined } as ActionResult<T>); } catch (e) {
    console.error(e); bump();
    toast('Algo falló y la acción no se completó. Tu último guardado está a salvo.', { tone: 'bad', action: { label: 'Ir a guardados', run: () => navigate('cargar') } });
    return { ok: false, reason: 'error' };
  }
  bump();
  if (r.ok) {
    if (o.sound) sfx(o.sound);
    const m = typeof o.ok === 'function' ? o.ok(r.value) : (o.ok ?? (r.messageKey ? say(r.messageKey) : ''));
    if (m && (o.ok || !o.quiet)) toast(m, { tone: 'ok', silent: !!o.sound });
    saveSoon();
  } else {
    const reason = say(r.reason), f = useApp.getState().fail, at = Date.now();
    useApp.setState({ fail: { reason, at, n: f?.reason === reason && at - f.at < 90_000 ? f.n + 1 : 1 } });
    if (!o.quiet) toast(reason, { tone: 'warn' });
  }
  return r;
}

// ───────────── Abrir y cerrar partida ─────────────
/** la votación a la que responde una carta, si es una de esas */
export const votoDe = (i: InboxItem): string | undefined => /^w:vote:([^:]+):/.exec(i.choices?.[0]?.action ?? '')?.[1];
/** Una carta sobre una votación que ya se hizo no espera nada: si quedara abierta, frenaría el calendario para siempre. */
export const cerrarVotadas = (g: GameState): void => { for (const i of g.inbox) { if (!i.choices?.length || i.chosen) continue; const v = votoDe(i); if (v && g.politics.proposals.find((x) => x.id === v)?.status !== 'open') { i.chosen = i.defaultChoice ?? 'abstain'; i.read = true; i.vars = { ...i.vars, _auto: 1 }; } } };
export const openGame = (g: GameState, o: { dev?: boolean; go?: string; param?: string } = {}): void => {
  cerrarVotadas(g);
  useApp.setState((s) => ({ game: g, rev: s.rev + 1, dev: !!o.dev, lastSaved: null, saveError: false }));
  applyTheme(g.teams[g.playerTeam]!.colors);
  if (!o.dev) { askPersistence(); saveSoon(400); }
  navigate(o.go ?? 'escritorio', o.param, { force: true });
};
/** Abre un guardado. Si es una copia, el autoguardado más nuevo de esa carrera pasa a copia automática y no se pierde. */
export const openSaved = async (m: SaveMeta): Promise<void> => {
  await saveNow();
  const g = await loadSave(m), kept = await keepLatest(g.id, m.cloud ? undefined : m);
  openGame(g);
  if (kept) toast('Abriste una copia. Lo último que habías jugado quedó como copia automática en Partidas guardadas.', { ms: 8000 });
};
export const closeGame = async (): Promise<void> => { await saveNow(); navigate('titulo', undefined, { force: true }); useApp.setState((s) => ({ game: null, rev: s.rev + 1, dev: false })); applyTheme(null); };
/** Si el jugador cambia de equipo a mitad de la partida, la interfaz cambia de color. */
export const watchTeam = (): void => { watchMedals(); let last = ''; useApp.subscribe((s) => { const id = s.game ? `${s.game.id}${s.game.playerTeam}` : ''; if (id !== last) { last = id; applyTheme(s.game ? s.game.teams[s.game.playerTeam]!.colors : null); } }); };
/** La medalla de un desafío queda anotada en el aparato apenas se gana. Una mejor reemplaza a la anterior. */
const RANK = { gold: 3, silver: 2, bronze: 1 };
const watchMedals = (): void => { useApp.subscribe(({ game: g, dev }) => {
  const c = g?.scenario; if (dev || c?.status !== 'won' || !c.medal) return;
  const { medals, set } = usePrefs.getState(), had = medals[c.id]; if (!had || RANK[c.medal] > RANK[had]) set({ medals: { ...medals, [c.id]: c.medal } });
}); };
export const initSaving = (): void => {
  document.addEventListener('visibilitychange', () => { if (document.hidden && useApp.getState().game?.settings.autosave) void saveNow(); });
  let t0 = Date.now();
  setInterval(() => { const g = useApp.getState().game, n = Date.now(); if (g && !document.hidden && n - t0 < 90_000) g.playedMin += (n - t0) / 60_000; t0 = n; }, 30_000);
};
export const errorText = (e: unknown): string => (e instanceof SaveError ? e.message : 'Algo falló. Probá de nuevo; si sigue, exportá la partida desde Opciones.');
