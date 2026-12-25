/** El mapa en React: tamaño, gestos, capas y el fantasma de «si para ahora». El dibujo vive en dibujo.ts. */
import { useEffect, useRef, useState } from 'react';
import { cx, IconButton, Segmented, Switch, useSize } from '@ui/kit';
import { Mapa, type Capas, type Fantasma, type ModoMapa } from './dibujo';
import { useUi, useVivo, type Vivo } from './sesion';

/** Dónde vuelve si para ahora, según el muro */
export const fantasmaDe = (v: Vivo, car: number): Fantasma | null => {
  const m = v.muro.get(car), f = v.cuadro, c = f.cars[car]; if (!m || !c || !m.rejoinPos || c.status !== 'track' || !v.esCarrera || f.phase !== 'running') return null;
  const otros = f.order.filter((i) => i !== car && f.cars[i]!.status !== 'retired' && f.cars[i]!.status !== 'stopped'), k = m.rejoinPos - 1, corte = f.flag === 'sc' ? 0.55 : f.flag === 'vsc' ? 0.65 : 1;
  return { car, pos: m.rejoinPos, ahead: otros[k - 1] ?? null, gapA: m.rejoinGapAhead, behind: otros[k] ?? null, gapB: m.rejoinGapBehind, perdida: v.cfg.circuit.pitLossGreen * corte };
};
const LLAVE = 'pc-mapa-capas', TODAS: Capas = { curvas: true, zonas: true, nombres: true };
const leer = (): Capas => { try { return { ...TODAS, ...(JSON.parse(localStorage.getItem(LLAVE) ?? '{}') as Partial<Capas>) }; } catch { return TODAS; } };

export function MapaVivo({ modo = 'circuito', mini, className, siPara = true }: { modo?: ModoMapa; mini?: boolean; className?: string; /** mostrar dónde volvería */ siPara?: boolean }) {
  const v = useVivo(), [caja, { w, h }] = useSize<HTMLDivElement>(), a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), mapa = useRef<Mapa | null>(null);
  const [capas, setCapas] = useState(leer), [sigue, setSigue] = useState(false), [cerca, setCerca] = useState(false), [menu, setMenu] = useState(false), dec = useUi((u) => u.decision);
  useEffect(() => {
    const m = new Mapa(a.current!, b.current!, v); m.miniatura = !!mini; mapa.current = m;
    const p = (x: Parameters<Mapa['pintar']>[0], y: Parameters<Mapa['pintar']>[1], k: number): void => m.pintar(x, y, k); v.pintores.add(p);
    const un = v.foco.subscribe(() => m.tocar()); let vive = true; void document.fonts?.ready.then(() => { if (vive) m.tocar(); });
    return () => { vive = false; v.pintores.delete(p); un(); mapa.current = null; };
  }, [v, mini]);
  useEffect(() => { mapa.current?.tamano(Math.floor(w), Math.floor(h)); }, [w, h, v, mini]);
  useEffect(() => { const m = mapa.current; if (m) { m.modo = modo; m.tocar(); } }, [modo, v, mini]);
  useEffect(() => { const m = mapa.current; if (m) { m.capas = capas; m.tocar(); } try { localStorage.setItem(LLAVE, JSON.stringify(capas)); } catch { /* sin espacio */ } }, [capas, v, mini]);
  useEffect(() => {
    const poner = (): void => { const m = mapa.current; if (!m) return; m.fantasma = (siPara || modo === 'reloj') && (v.proxima(v.foco.getState().car) || v.cuadro.flag === 'sc' || v.cuadro.flag === 'vsc') ? fantasmaDe(v, v.foco.getState().car) : null; m.tocar(); };
    poner(); const t = setInterval(poner, 500); return () => clearInterval(t);
  }, [v, siPara, modo]);
  // mecha: el tramo que falta hasta la entrada de boxes, sólo en decisiones que vencen ahí
  useEffect(() => { const m = mapa.current; if (!m) return; const k = String(dec?.event.data?.kind ?? ''); m.mecha = dec && dec.event.car !== undefined && !/^(red|grid|heat|swap|swapBack)$/.test(k) ? dec.event.car : null; m.tocar(); }, [dec, v, mini]);
  // gestos: arrastrar, rueda, dos dedos, tocar un auto
  useEffect(() => {
    const el = b.current; if (!el || mini) return; const dedos = new Map<number, [number, number]>(); let movio = 0, sep = 0;
    const pos = (e: PointerEvent | WheelEvent): [number, number] => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const abajo = (e: PointerEvent): void => { dedos.set(e.pointerId, pos(e)); movio = 0; sep = 0; el.setPointerCapture(e.pointerId); };
    const mueve = (e: PointerEvent): void => {
      const m = mapa.current, d = dedos.get(e.pointerId), p = pos(e); if (!m) return;
      if (!d) { el.style.cursor = m.buscar(p[0], p[1]) !== null ? 'pointer' : m.acercado ? 'grab' : 'default'; return; }
      dedos.set(e.pointerId, p);
      if (dedos.size === 2) { const [q, r] = [...dedos.values()] as [[number, number], [number, number]], s = Math.hypot(q[0] - r[0], q[1] - r[1]); if (sep) m.zoom(s / sep, (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); sep = s; movio = 99; setCerca(m.acercado); return; }
      const dx = p[0] - d[0], dy = p[1] - d[1]; movio += Math.abs(dx) + Math.abs(dy); if (movio > 5 && (m.acercado || e.pointerType === 'mouse')) { m.mover(dx, dy); setCerca(true); setSigue(false); }
    };
    const arriba = (e: PointerEvent): void => {
      const m = mapa.current; if (dedos.has(e.pointerId) && movio <= 5 && m) { const p = pos(e), i = m.buscar(p[0], p[1], 22); if (i !== null) { if (v.esMio.has(i)) v.foco.setState({ car: i }); else v.foco.setState((f) => ({ rival: f.rival === i ? null : i })); } }
      dedos.delete(e.pointerId);
    };
    const rueda = (e: WheelEvent): void => { e.preventDefault(); const m = mapa.current, p = pos(e); if (m) { m.zoom(Math.exp(-e.deltaY * 0.0016), p[0], p[1]); setCerca(m.acercado); } };
    el.addEventListener('pointerdown', abajo); el.addEventListener('pointermove', mueve); el.addEventListener('pointerup', arriba); el.addEventListener('pointercancel', arriba); el.addEventListener('wheel', rueda, { passive: false });
    return () => { el.removeEventListener('pointerdown', abajo); el.removeEventListener('pointermove', mueve); el.removeEventListener('pointerup', arriba); el.removeEventListener('pointercancel', arriba); el.removeEventListener('wheel', rueda); };
  }, [v, mini]);
  const zoom = (k: number): void => { const m = mapa.current; if (m) { m.zoom(k); setCerca(m.acercado); } };
  return (
    <div ref={caja} className={cx('car-mapa', mini && 'es-mini', className)}>
      <canvas ref={a} aria-hidden /><canvas ref={b} role="img" aria-label={modo === 'reloj' ? 'Reloj de diferencias: separación en segundos entre los autos' : 'Mapa del circuito con la posición de los autos'} />
      {!mini && modo === 'circuito' && (
        <div className="car-mapa-botones">
          <IconButton size="s" icon="sumar" label="Acercar" onClick={() => zoom(1.5)} />
          <IconButton size="s" icon="menos" label="Alejar" disabled={!cerca} onClick={() => zoom(1 / 1.5)} />
          <IconButton size="s" icon="ojo" label={sigue ? 'Dejar de seguir al auto' : 'Seguir al auto elegido'} active={sigue} onClick={() => { const n = !sigue; mapa.current?.ponerSeguir(n); setSigue(n); setCerca(n); }} />
          <IconButton size="s" icon="opciones" label="Qué se ve en el mapa" active={menu} aria-expanded={menu} onClick={() => setMenu(!menu)} />
          {cerca && !sigue && <button type="button" className="car-mapa-todo" onClick={() => { mapa.current?.encuadrar(); setCerca(false); }}>Ver todo</button>}
          {menu && <div className="car-mapa-menu"><Switch label="Nombres de los autos" checked={capas.nombres} onChange={(x) => setCapas({ ...capas, nombres: x })} /><Switch label="Números de curva" checked={capas.curvas} onChange={(x) => setCapas({ ...capas, curvas: x })} /><Switch label="Zonas de adelantamiento" checked={capas.zonas} onChange={(x) => setCapas({ ...capas, zonas: x })} /></div>}
        </div>
      )}
    </div>
  );
}
export type VistaPista = ModoMapa | '3d' | 'ambos';
export const SelectorVista = ({ value, onChange, con3d }: { value: VistaPista; onChange: (v: VistaPista) => void; con3d: boolean }) => (
  <Segmented size="s" label="Cómo ver la pista" value={value} onChange={onChange} options={[{ value: 'circuito', label: 'Circuito' }, { value: 'reloj', label: 'Diferencias' }, ...(con3d ? [{ value: '3d' as const, label: '3D' }, { value: 'ambos' as const, label: '3D y mapa' }] : [])]} />
);
