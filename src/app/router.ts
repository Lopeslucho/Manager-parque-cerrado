/** Navegación por estado con espejo en el hash: #pantalla o #pantalla/detalle. */
import { create } from 'zustand';

export interface Route { screen: string; param?: string }
interface RouterState extends Route { prev: Route | null; depth: number; /** por dónde se pasó en esta sesión y en qué punto se está */ trail: Route[]; at: number }
const parse = (h: string): Route | null => { const m = /^#?([a-z][\w-]*)(?:\/(.+))?$/i.exec(h); if (!m) return null; try { return { screen: m[1]!, param: m[2] ? decodeURIComponent(m[2]) : undefined }; } catch { return { screen: m[1]! }; } };
const toHash = (r: Route): string => `#${r.screen}${r.param ? `/${encodeURIComponent(r.param)}` : ''}`;

/** El motor nombra las pantallas en inglés: acá se traducen, con el detalle que haga falta. */
const ALIAS: Record<string, string> = {
  car: 'auto', cars: 'auto', parts: 'auto', development: 'desarrollo', nextCar: 'desarrollo/proximo', factory: 'fabrica', facilities: 'fabrica', pu: 'motor', powerUnit: 'motor', drivers: 'pilotos', market: 'mercado', staff: 'personal', academy: 'academia', pit: 'boxes',
  finance: 'finanzas', sponsors: 'patrocinadores', board: 'directorio', press: 'prensa', politics: 'politica', rivals: 'rivales', weekend: 'finde', race: 'carrera', inbox: 'correo', office: 'escritorio', notebook: 'cuaderno', commitments: 'cuaderno', voices: 'personal', career: 'historia',
  standings: 'clasificacion', history: 'historia', achievements: 'logros', calendar: 'calendario', documentary: 'documental', settings: 'opciones', agenda: 'agenda',
};
export const resolve = (screen: string, param?: string): Route => { const [s, p] = (ALIAS[screen] ?? screen).split('/'); return { screen: s!, param: param ?? p }; };

export const useRouter = create<RouterState>()(() => ({ screen: 'titulo', prev: null, depth: 0, trail: [], at: -1 }));
let guard: ((to: Route) => boolean) | null = null;
/** Una pantalla puede frenar la salida (por ejemplo, la carrera en vivo). Devuelve cómo soltarla. */
export const blockLeaving = (f: (to: Route) => boolean): (() => void) => { guard = f; return () => { if (guard === f) guard = null; }; };

const same = (a: Route | undefined, b: Route): boolean => !!a && a.screen === b.screen && a.param === b.param;
/** Agrega un paso al recorrido. Salir al menú o entrar a una partida lo empieza de nuevo. */
const track = (s: RouterState, to: Route, replace?: boolean): Pick<RouterState, 'trail' | 'at'> => {
  if (to.screen === 'titulo' || s.screen === 'titulo' || s.screen === 'nueva') return { trail: [to], at: 0 };
  const kept = s.trail.slice(0, s.at + (replace ? 0 : 1)).slice(-60); return { trail: [...kept, to], at: kept.length };
};
let pushed = true;
export const navigate = (name: string, detail?: string, o: { replace?: boolean; force?: boolean } = {}): void => {
  const cur = useRouter.getState(), to = resolve(name, detail), { screen, param } = to;
  if (cur.screen === screen && cur.param === param) return;
  if (!o.force && guard && !guard(to)) return;
  useRouter.setState({ ...to, param, prev: o.replace ? cur.prev : { screen: cur.screen, param: cur.param }, depth: cur.depth + (o.replace ? 0 : 1), ...track(cur, { screen, param }, o.replace) });
  try { history[o.replace ? 'replaceState' : 'pushState'](null, '', toHash(to)); } catch { pushed = false; /* dentro de un marco sin permiso: alcanza con el estado */ }
  if (cur.screen !== screen) scrollTo(0, 0);
};
/** Un paso atrás o adelante en el recorrido. */
export const step = (d: -1 | 1): void => {
  const cur = useRouter.getState(), to = cur.trail[cur.at + d]; if (!to) return;
  if (pushed) { history.go(d); return; }
  if (guard && !guard(to)) return;
  useRouter.setState({ screen: to.screen, param: to.param, prev: { screen: cur.screen, param: cur.param }, at: cur.at + d }); scrollTo(0, 0);
};
export const goBack = (fallback = 'escritorio'): void => { const { prev } = useRouter.getState(); navigate(prev?.screen ?? fallback, prev?.param); };
/** `allowed` decide si el destino vale con el estado actual (sin partida no se entra al escritorio). */
export const initRouter = (allowed: (r: Route) => Route): void => {
  const sync = (): void => {
    const cur = useRouter.getState(), r = allowed(parse(location.hash) ?? { screen: 'titulo' });
    if (r.screen === cur.screen && r.param === cur.param) return;
    if (guard && !guard(r)) { try { history.pushState(null, '', toHash(cur)); } catch { /* nada */ } return; }
    useRouter.setState({ ...r, param: r.param, prev: { screen: cur.screen, param: cur.param }, depth: Math.max(0, cur.depth - 1), ...(same(cur.trail[cur.at - 1], r) ? { at: cur.at - 1 } : same(cur.trail[cur.at + 1], r) ? { at: cur.at + 1 } : track(cur, { screen: r.screen, param: r.param })) });
  };
  addEventListener('popstate', sync); addEventListener('hashchange', sync); sync();
};
export const initialRoute = (): Route | null => parse(location.hash);
