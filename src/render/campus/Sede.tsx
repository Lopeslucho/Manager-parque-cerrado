/**
 * La sede en 3D como componente. Se importa diferido: `const Sede = lazy(() => import('@render/campus/Sede'))`.
 * Si el navegador no puede con el 3D no dibuja nada (`onFalla`) y la lista de instalaciones queda sola.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { FacilityKey } from '@core/types';
import { CAMPUS, CampusView, type CampusColors, type CampusState } from './index';
import type { Quality } from '../core/quality';

export interface SedeProps { levels: Record<FacilityKey, number>; works?: Partial<Record<FacilityKey, boolean>>; colors: CampusColors; selected: FacilityKey | null; onPick: (k: FacilityKey) => void; /** nombre visible de cada instalación */ nombres: Record<FacilityKey, string>; quality?: Quality | 'auto'; className?: string; onFalla?: () => void }
const CAJA: CSSProperties = { position: 'relative', overflow: 'hidden', blockSize: '100%', minBlockSize: 280, background: '#14181a' }, ROT: CSSProperties = { position: 'absolute', insetInlineStart: 0, insetBlockStart: 0, display: 'flex', gap: 6, alignItems: 'baseline', padding: '3px 8px', background: 'rgb(15 16 17 / .86)', color: '#eceae4', font: '620 12px/1.35 "Archivo Variable", sans-serif', whiteSpace: 'nowrap', pointerEvents: 'none', visibility: 'hidden' };

export default function Sede({ levels, works, colors, selected, onPick, nombres, quality = 'auto', className, onFalla }: SedeProps) {
  const lugar = useRef<HTMLDivElement>(null), rot = useRef<Partial<Record<FacilityKey, HTMLDivElement | null>>>({}), vista = useRef<CampusView | null>(null), [listo, setListo] = useState(false), [mal, setMal] = useState(false); const st: CampusState = { levels, works, colors, selected }, ult = useRef({ st, onPick, onFalla }); ult.current = { st, onPick, onFalla };
  useEffect(() => {
    const c = document.createElement('canvas'); c.style.cssText = 'display:block;width:100%;height:100%;cursor:grab'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'La sede del equipo en 3D. Las instalaciones también se eligen en la lista.'); lugar.current!.prepend(c); let vive = true; const falla = (): void => { if (vive) { setMal(true); ult.current.onFalla?.(); } };
    CampusView.create(c, ult.current.st, { quality }).then((v) => {
      const tirar = (): void => { const r = v.engine.renderer; v.dispose(); r.forceContextLoss(); }; if (!vive) { tirar(); return; } vista.current = v; soltar = tirar; v.set(ult.current.st); v.onPick = (k) => ult.current.onPick(k); v.engine.onLost = (p) => { if (p) falla(); };
      const o = { x: 0, y: 0, visible: false }; v.onDraw = () => { const w = c.clientWidth, van: { x: number; y: number; m: number }[] = [], sel = ult.current.st.selected; for (const k of [...CAMPUS].sort((a, b) => Number(b === sel) - Number(a === sel))) { const el = rot.current[k]; if (!el) continue; v.label(k, o); const m = el.offsetWidth / 2, x = Math.min(w - m - 6, Math.max(m + 6, o.x)), ok = o.visible && o.y > 30 && (k === sel || w > 620) && !van.some((q) => Math.abs(q.x - x) < q.m + m + 4 && Math.abs(q.y - o.y) < 26); el.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { van.push({ x, y: o.y, m }); el.style.transform = `translate(${x.toFixed(1)}px, ${o.y.toFixed(1)}px) translate(-50%, -100%)`; } } }; setListo(true);
    }).catch((e) => { console.warn('sede 3D:', e); falla(); }); let soltar = (): void => {};
    return () => { vive = false; vista.current = null; soltar(); c.remove(); setListo(false); };
  }, [quality]);
  const clave = JSON.stringify([levels, works, colors, selected]); useEffect(() => { vista.current?.set(ult.current.st); }, [clave]);
  if (mal) return null;
  return <div ref={lugar} className={className} style={{ ...CAJA, opacity: listo ? 1 : 0, transition: 'opacity 400ms ease-out' }}>{CAMPUS.map((k) => <div key={k} ref={(e) => { rot.current[k] = e; }} aria-hidden style={{ ...ROT, ...(k === selected ? { background: '#eceae4', color: '#111314' } : {}) }}><span>{nombres[k]}</span><span style={{ opacity: 0.7 }}>{levels[k]}</span></div>)}</div>;
}
