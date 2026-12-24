/** Navegación por estado con espejo en el hash: #pantalla o #pantalla/detalle. */
import { create } from 'zustand';

export interface Route { screen: string; param?: string }
interface RouterState extends Route { prev: Route | null; depth: number }
const parse = (h: string): Route | null => { const m = /^#?([a-z][\w-]*)(?:\/(.+))?$/i.exec(h); if (!m) return null; try { return { screen: m[1]!, param: m[2] ? decodeURIComponent(m[2]) : undefined }; } catch { return { screen: m[1]! }; } };
const toHash = (r: Route): string => `#${r.screen}${r.param ? `/${encodeURIComponent(r.param)}` : ''}`;

export const useRouter = create<RouterState>()(() => ({ screen: 'titulo', prev: null, depth: 0 }));
let guard: ((to: Route) => boolean) | null = null;
/** Una pantalla puede frenar la salida (por ejemplo, la carrera en vivo). Devuelve cómo soltarla. */
export const blockLeaving = (f: (to: Route) => boolean): (() => void) => { guard = f; return () => { if (guard === f) guard = null; }; };

export const navigate = (screen: string, param?: string, o: { replace?: boolean; force?: boolean } = {}): void => {
  const cur = useRouter.getState(), to = { screen, param };
  if (cur.screen === screen && cur.param === param) return;
  if (!o.force && guard && !guard(to)) return;
  useRouter.setState({ ...to, param, prev: o.replace ? cur.prev : { screen: cur.screen, param: cur.param }, depth: cur.depth + (o.replace ? 0 : 1) });
  try { history[o.replace ? 'replaceState' : 'pushState'](null, '', toHash(to)); } catch { /* dentro de un marco sin permiso: alcanza con el estado */ }
  if (cur.screen !== screen) scrollTo(0, 0);
};
export const goBack = (fallback = 'escritorio'): void => { const { prev } = useRouter.getState(); navigate(prev?.screen ?? fallback, prev?.param); };
/** `allowed` decide si el destino vale con el estado actual (sin partida no se entra al escritorio). */
export const initRouter = (allowed: (r: Route) => Route): void => {
  const sync = (): void => {
    const cur = useRouter.getState(), r = allowed(parse(location.hash) ?? { screen: 'titulo' });
    if (r.screen === cur.screen && r.param === cur.param) return;
    if (guard && !guard(r)) { try { history.pushState(null, '', toHash(cur)); } catch { /* nada */ } return; }
    useRouter.setState({ ...r, param: r.param, prev: { screen: cur.screen, param: cur.param }, depth: Math.max(0, cur.depth - 1) });
  };
  addEventListener('popstate', sync); addEventListener('hashchange', sync); sync();
};
export const initialRoute = (): Route | null => parse(location.hash);
