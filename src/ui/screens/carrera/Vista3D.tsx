/** La carrera en 3D: monta RaceView, le pasa cuadros y sucesos, y dibuja encima los nombres y el rótulo del auto en pantalla. */
import { useEffect, useRef } from 'react';
import type { SimEvent } from '@core/types';
import { raceView } from '@app/audio';
import { useGame } from '@app/store';
import { usePrefs } from '@app/prefs';
import { tiempo } from '@core/util/format';
import { cx, Icono, IconButton, Select, toast, TyreBadge, useMobile } from '@ui/kit';
import { A_BORDO, ajustesDe, calidadDe, CAMARAS, elegir, es3d, useCamara, type ABordo, type ModoCam } from './camara';
import { usePulso, useUi, useVivo, type Pintor, type Vivo } from './sesion';
import { colorDe } from './Torre';
import { n1, VOZ } from './textos';

/** Pone la cámara del 3D en lo elegido: modo, auto y vista de a bordo */
const apuntar = (v: Vivo): void => {
  const c = useCamara.getState(), w = c.view; if (!w) return; const rep = v.rep.getState().m, fijo = c.sigue ?? (rep ? rep.cars[0] ?? null : null);
  w.rig.director.pinned = fijo;
  if (c.modo === 'tv') { w.setCamera('tv'); if (fijo !== null && w.rig.target !== fijo) w.rig.director.reset(); return; }
  const auto = fijo ?? v.foco.getState().car; w.rig.onboardView = c.aBordo; w.setCamera(c.modo, auto);
};
export const camara = (modo: ModoCam): void => elegir({ modo, ...(modo === 'tv' ? { sigue: null } : {}) });
export const seguir = (v: Vivo, i: number | null): void => { useCamara.setState({ sigue: i }); if (i === null) return; if (v.esMio.has(i)) v.foco.setState({ car: i }); else if (v.foco.getState().rival !== i) v.foco.setState({ rival: i }); };

/** Nombres sobre los autos. Se mueven en cada cuadro, así que van sin React. */
class Nombres {
  private el: HTMLElement[] = []; private o = { x: 0, y: 0, dist: 0, visible: false }; private puestos: string[] = [];
  constructor(private caja: HTMLElement, private v: Vivo) {
    v.entries.forEach((e) => { const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); d.className = cx('car3-nom', v.esMio.has(e.idx) && 'es-mio'); d.style.setProperty('--c', colorDe(v, e.idx)); s.textContent = e.code; d.append(b, s); d.style.visibility = 'hidden'; caja.append(d); this.el[e.idx] = d; });
  }
  pintar(): void {
    const { view: w, nombres, modo } = useCamara.getState(); if (!w) return; const alto = this.caja.clientHeight, ancho = this.caja.clientWidth, cam = w.engine.camera, k = alto / (2 * Math.tan((cam.fov * Math.PI) / 360)), cerca = w.rig.out.attached || modo === 'chase' || modo === 'orbit' ? w.rig.target : -1;
    const l: { i: number; x: number; y: number; d: number }[] = [];
    if (nombres) for (const e of this.v.entries) { if (e.idx === cerca || w.states[e.idx]!.mode === 2) continue; const o = w.overlay(e.idx, this.o), px = (5.5 * k) / Math.max(1, o.dist); if (!o.visible || px < 20 || px > alto * 0.9 || o.x < 20 || o.x > ancho - 20 || o.y < 16) continue; l.push({ i: e.idx, x: o.x, y: o.y - Math.min(26, 6 + px * 0.05), d: o.dist }); }
    l.sort((a, b) => a.d - b.d); const van: typeof l = []; for (const q of l) { if (van.length >= 10) break; if (!van.some((z) => Math.abs(z.x - q.x) < 62 && Math.abs(z.y - q.y) < 22)) van.push(q); }
    const si = new Set(van.map((q) => q.i)); for (const e of this.v.entries) if (!si.has(e.idx)) { const s = this.el[e.idx]!.style; if (s.visibility !== 'hidden') s.visibility = 'hidden'; }
    for (const q of van) { const d = this.el[q.i]!, p = String(this.v.puesto(q.i)); if (this.puestos[q.i] !== p) { this.puestos[q.i] = p; d.firstElementChild!.textContent = p; } d.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`; d.style.visibility = 'visible'; }
  }
}

export function Vista3D({ visible }: { visible: boolean }) {
  const v = useVivo(), caja = useRef<HTMLDivElement>(null), enc = useRef<HTMLDivElement>(null), s = useGame(), ver = useRef(visible), estado = useCamara((c) => c.estado); ver.current = visible;
  useEffect(() => {
    const lienzo = document.createElement('canvas'); lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', 'La carrera en 3D'); caja.current!.prepend(lienzo); const sobre = enc.current!;
    let vive = true, suelta: (() => void)[] = []; useCamara.setState({ estado: 'carga', carga: 0, view: null, sigue: null });
    const cae = (texto: string, tone: 'warn' | 'bad', seguir3d = false, rota = false): void => { toast(texto, { tone, ms: 9000, ...(seguir3d ? { action: { label: 'Seguir en 3D', run: () => elegir({ vista: 'ambos' }) } } : {}) }); if (seguir3d) elegir({ vista: 'circuito', insiste: true }); /* si vuelve a pedir el 3D, se le respeta */ useCamara.setState({ vista: 'circuito', estado: useCamara.getState().view && !rota ? 'lista' : 'no' }); };
    void (async () => {
      const { RaceView, optionsFor } = await import('@render/index'); if (!vive) return; const p0 = usePrefs.getState();
      const w = await RaceView.create(lienzo, optionsFor(v.cfg, v.equipos, s.drivers, { event: v.gp, quality: calidadDe(p0.quality) }), (f) => { if (vive) useCamara.setState({ carga: f }); });
      const tirar = (): void => { const r = w.engine.renderer; w.dispose(); r.forceContextLoss(); }; suelta.push(tirar); if (!vive) { tirar(); return; }
      w.setPrefs(ajustesDe(p0)); suelta.push(usePrefs.subscribe((p, a) => { w.setPrefs(ajustesDe(p)); if (p.quality !== a.quality) w.setQuality(calidadDe(p.quality)); }));
      // sucesos: se guardan y entran con el cuadro que los muestra. De un salto sólo quedan los últimos segundos.
      let cola: SimEvent[] = []; const oye = (ev: SimEvent[]): void => { cola.push(...ev); if (cola.length > 400) cola = cola.slice(-120); }; v.oyentes.add(oye); suelta.push(() => v.oyentes.delete(oye));
      const nom = new Nombres(sobre, v); let sum = 0, n = 0, malo = 0, ant = 0, tRep = -1;
      const pintor: Pintor = (p, q, a, dt, vel) => {
        const m = v.rep.getState(); if (cola.length && !m.m && ver.current) { const van = cola.filter((e) => e.t > q.t - 5); cola = []; if (van.length) w.events(van); }
        if (!ver.current || !lienzo.clientWidth) { ant = 0; return; }
        if (m.m) { if (tRep >= 0 && tRep < m.m.ev.t && m.t >= m.m.ev.t) w.events([m.m.ev]); tRep = m.t; } else tRep = -1;
        w.pintor(p, q, a, dt, vel); nom.pintar(); const r = w.rig; if (r.target !== useCamara.getState().target || r.kind !== useCamara.getState().toma) useCamara.setState({ target: r.target, toma: r.kind });
        // ¿la placa da? Se mide de verdad, con la calidad ya acomodada
        const t = performance.now(); if (ant && !document.hidden) { const d = t - ant; if (d < 2000) { sum += d; n++; } if (sum > 1000) { const ms = sum / n; useCamara.setState({ ms }); sum = n = 0; malo = ms > 125 ? malo + 1 : 0; if (malo >= 12 && !useCamara.getState().insiste) { malo = 0; cae('Esta placa no da para el 3D: volvimos al mapa. Bajando la calidad en Opciones puede andar mejor.', 'warn', true); } } } ant = t;
      };
      v.pintores.add(pintor); suelta.push(() => v.pintores.delete(pintor));
      w.onPick((i) => { if (i !== null) seguir(v, i); }); suelta.push(() => w.onPick(null));
      let corte = 0; w.engine.onLost = (perdido) => { clearTimeout(corte); if (perdido) corte = window.setTimeout(() => cae('La placa de video cortó el 3D. Seguimos con el mapa.', 'warn', false, true), 4000); }; suelta.push(() => clearTimeout(corte));
      // la dirección automática baja la velocidad por un auto: la cámara va a ese auto
      const guia = (): void => { const u = v.loop.ui.getState(); w.rig.director.propose(u.auto && u.playing && u.focus !== undefined && /^(pit|battle|lastLap|flying|action|order|decision)$/.test(u.why) ? u.focus : null, u.why); }; suelta.push(v.loop.ui.subscribe((a, b) => { if (a.focus !== b.focus || a.why !== b.why || a.playing !== b.playing) guia(); }));
      suelta.push(useCamara.subscribe((a, b) => { if (a.modo !== b.modo || a.sigue !== b.sigue) apuntar(v); else if (a.aBordo !== b.aBordo) w.setOnboard(a.aBordo); }), v.rep.subscribe((a, b) => { if (a.m !== b.m) apuntar(v); }));
      suelta.push(v.foco.subscribe((a, b) => { if (useCamara.getState().modo !== 'tv') useCamara.setState({ sigue: a.rival !== b.rival && a.rival !== null ? a.rival : a.car }); }));
      useCamara.setState({ view: w, estado: 'lista', carga: 1 }); apuntar(v); guia(); if (ver.current) raceView(w); suelta.push(() => raceView(null));
      if (import.meta.env.DEV) Object.assign(window, { vista3d: w, camara3d: elegir });
    })().catch((e) => { console.error('vista 3D:', e); if (vive) cae(e instanceof Error && /tracks\/|fetch|import/i.test(e.message) ? 'No se pudo cargar el circuito en 3D. Seguimos con el mapa.' : 'Este navegador no pudo abrir el 3D. Seguimos con el mapa.', 'bad'); });
    return () => { vive = false; for (const f of suelta.reverse()) f(); suelta = []; lienzo.remove(); sobre.replaceChildren(); useCamara.setState({ view: null, estado: 'no', carga: 0, sigue: null }); };
  }, [v]);
  useEffect(() => { const w = useCamara.getState().view; if (w) raceView(visible ? w : null); }, [visible, estado]);
  return <div ref={caja} className={cx('car3', (!visible || estado !== 'lista') && 'es-oculta')}><div ref={enc} className="car3-sobre" aria-hidden /></div>;
}

/** Avance de la carga: el mapa sigue a la vista mientras tanto */
export function Carga3D() {
  const c = useCamara((x) => x.carga); return <div className="car3-carga" role="status"><span>Armando el circuito en 3D</span><i><i style={{ scale: `${Math.max(0.03, c)} 1` }} /></i></div>;
}

/** Barra de cámaras, al pie de la imagen */
export function Camaras() {
  const v = useVivo(), { modo, aBordo, nombres, ancha, sigue } = useCamara();
  return (
    <div className="car3-barra">
      <div className="car3-cams" role="radiogroup" aria-label="Cámara">{CAMARAS.map((c) => { const si = modo === c.id || (c.id === 'onboard' && modo === 'cockpit'); return <button key={c.id} type="button" role="radio" aria-checked={si} title={`${c.que}${c.tecla ? ` (${c.tecla.toUpperCase()})` : ''}`} onClick={() => camara(c.id)}>{c.t}</button>; })}</div>
      {(modo === 'onboard' || modo === 'cockpit') && <Select label="Dónde va la cámara de a bordo" value={modo === 'cockpit' ? 'cockpit' : aBordo} options={A_BORDO} onChange={(x) => elegir(x === 'cockpit' ? { modo: 'cockpit' } : { modo: 'onboard', aBordo: x as ABordo })} />}
      {modo === 'tv' && sigue !== null && <button type="button" className="car3-suelta" onClick={() => seguir(v, null)}><Icono n="cerrar" size={14} />Soltar a {v.codigo(sigue)}</button>}
      <span className="car3-hueco" />
      <IconButton size="s" icon="ojo" label={nombres ? 'Ocultar los nombres' : 'Mostrar los nombres'} active={nombres} onClick={() => elegir({ nombres: !nombres })} />
      <IconButton size="s" icon="monitor" label={ancha ? 'Volver al muro completo (K)' : 'Agrandar la imagen (K)'} active={ancha} onClick={() => elegir({ ancha: !ancha })} />
    </div>
  );
}

const TOMA: Record<string, string> = { abordo: 'A bordo', cabina: 'Ojos del piloto', helicoptero: 'Helicóptero', boxes: 'Boxes', largada: 'Largada' };
/** Rótulo de transmisión: quién está en pantalla, contra quién corre y, a bordo, lo que hace con los pedales */
export function Rotulo() {
  const v = useVivo(), f = usePulso(250), t = useCamara((c) => c.target), toma = useCamara((c) => c.toma), modo = useCamara((c) => c.modo), rep = v.rep((r) => !!r.m), movil = useMobile(), c = f.cars[t], e = v.entries[t], salta = useUi((u) => !!u.jumping);
  if (!c || !e || salta || toma === 'largada' || (f.phase !== 'running' && v.esCarrera && modo === 'tv')) return null;
  const o = v.orden, pos = v.puesto(t), va = (d: number): void => { const n = o[(o.indexOf(t) + d + o.length) % o.length]; if (n !== undefined) seguir(v, n); }, eq = v.equipo(t), corre = c.status === 'track' && v.esCarrera, ap = v.apellido(t), nom = e.name.replace(ap, '').trim();
  const dato = c.status === 'retired' || c.status === 'stopped' ? 'Abandonó' : c.status === 'pitBox' ? (f.phase === 'running' && v.cajon.has(t) ? `Parado: ${n1(Math.max(0, f.t - v.cajon.get(t)!))} s` : 'En su cajón') : c.pitS >= 0 ? 'En la calle de boxes' : c.status === 'garage' ? 'En el garaje' : corre && pos > 1 && c.gapAhead > 0 ? `A ${n1(c.gapAhead, c.gapAhead < 10 ? 2 : 1)} s de ${v.codigo(o[pos - 2]!)}` : corre && pos === 1 ? 'Primero' : v.esCarrera ? '' : c.status === 'inLap' ? 'Vuelve a boxes' : c.status === 'outLap' ? 'Vuelta de salida' : c.curLapTime > 0 ? tiempo(c.curLapTime, 1) : 'Sin tiempo';
  return (
    <div className="car3-rot" style={{ ['--c' as string]: colorDe(v, t) }}>
      <b className="car3-rot-pos u-dato">{pos}</b>
      <div className="car3-rot-q"><small>{nom}</small><strong>{ap}</strong></div>
      <div className="car3-rot-d"><span>{eq.name}</span><span className="u-dato">{dato || (TOMA[toma] ?? '')}</span></div>
      {!rep && <span className="car3-rot-g"><TyreBadge kind={c.tyre.kind} size={20} /><small className="u-dato">{c.tyre.age} v.</small></span>}
      {!movil && (toma === 'abordo' || toma === 'cabina' || toma === 'persecucion') && <Pedales />}{/* en el celular ahí va el mapa */}
      <span className="car3-rot-m"><IconButton size="s" icon="chevIzq" label="El auto de adelante" onClick={() => va(-1)} /><IconButton size="s" icon="chevDer" label="El auto de atrás" onClick={() => va(1)} /></span>
    </div>
  );
}
function Pedales() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, [kmh, marcha, gas, freno] = ['b', 'em', '.es-gas > i', '.es-freno > i'].map((q) => el.querySelector<HTMLElement>(q)!) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    const t = setInterval(() => { const { view, target } = useCamara.getState(), s = view?.states[target]; if (!s) return; kmh.textContent = String(Math.round(s.v * 3.6)); marcha.textContent = s.v < 1 ? 'N' : String(Math.max(1, Math.round(s.gear))); gas.style.scale = `${Math.min(1, Math.max(0, s.throttle)).toFixed(2)} 1`; freno.style.scale = `${Math.min(1, Math.max(0, s.brake)).toFixed(2)} 1`; }, 80); return () => clearInterval(t);
  }, []);
  return <div ref={ref} className="car3-ped"><span><b className="u-dato">0</b><small>km/h</small></span><em className="u-dato">N</em><div><i className="es-gas"><i /></i><i className="es-freno"><i /></i></div></div>;
}

/** La última radio, como subtítulo: sólo cuando la solapa Radio no está a la vista */
export function Subtitulo({ tapada }: { tapada: boolean }) {
  const v = useVivo(), si = usePrefs((p) => p.subtitles); usePulso(250); const visto = useRef({ n: v.lineas.length, l: null as (typeof v.lineas)[number] | null, hasta: 0 }), z = visto.current, l = v.lineas;
  if (l.length > z.n) { const nuevas = l.slice(z.n).filter((x) => x.peso >= 2), m = nuevas.sort((a, b) => b.peso - a.peso)[0]; if (m) { z.l = m; z.hasta = performance.now() + 2600 + m.texto.length * 45; } } z.n = l.length;
  if (!si || !tapada || !z.l || performance.now() > z.hasta) return null; const x = z.l;
  return <div className="car3-sub" role="status"><b>{x.voz === 'piloto' && x.car !== undefined ? v.apellido(x.car) : VOZ[x.voz]}</b><span>{x.voz === 'piloto' ? `«${x.texto}»` : x.texto}</span></div>;
}

/** Contador de cuadros, si se pidió en Opciones */
export function Cuadros() {
  const v = useVivo(), si = usePrefs((p) => p.showFps), ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!si) return; let n = 0, t0 = performance.now(); const p: Pintor = () => { n++; const t = performance.now(); if (t - t0 < 500) return; const c = useCamara.getState(), s = c.view && es3d(c.vista) ? c.view.stats : null; if (ref.current) ref.current.textContent = `${Math.round((n * 1000) / (t - t0))} cuadros/s${s ? ` · ${s.width}×${s.height} · ${s.quality}` : ''}`; n = 0; t0 = t; };
    v.pintores.add(p); return () => { v.pintores.delete(p); };
  }, [v, si]);
  return si ? <span ref={ref} className="car3-fps u-dato" /> : null;
}
