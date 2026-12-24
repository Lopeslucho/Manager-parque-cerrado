import { createContext,  useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

export type Cls = string | false | null | undefined;
export const cx = (...c: Cls[]): string => c.filter(Boolean).join(' ');

const cache = new Map<string, MediaQueryList>();
const mql = (q: string): MediaQueryList => { let m = cache.get(q); if (!m) { m = matchMedia(q); cache.set(q, m); } return m; };
export const useMedia = (q: string): boolean => useSyncExternalStore(
  useCallback((cb) => { const m = mql(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); }, [q]),
  () => mql(q).matches,
);
/** celular: una columna, barra inferior, hojas en vez de ventanas */
export const useMobile = (): boolean => useMedia('(max-width: 759px)');
export const useCompact = (): boolean => useMedia('(max-width: 1179px)');

/** última versión de una función sin rearmar efectos */
export const useEvent = <A extends unknown[], R>(fn: (...a: A) => R): ((...a: A) => R) => {
  const ref = useRef(fn);
  useLayoutEffect(() => { ref.current = fn; });
  return useCallback((...a: A) => ref.current(...a), []);
};
export const useSize = <T extends HTMLElement>(): [React.RefObject<T | null>, { w: number; h: number }] => {
  const ref = useRef<T>(null);
  const [size, set] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => { const r = e!.contentRect; set((p) => (Math.abs(p.w - r.width) < 0.5 && Math.abs(p.h - r.height) < 0.5 ? p : { w: r.width, h: r.height })); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
};
export const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const typing = (t: EventTarget | null): boolean => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** verdadero dentro de una fila que ya es un botón: los nombres con ficha se dibujan sin botón propio */
export const InButton = createContext(false);
