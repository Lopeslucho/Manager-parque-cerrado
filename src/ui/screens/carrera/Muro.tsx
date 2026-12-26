/** El muro: arma barra, torre, pista, tus autos y el lado derecho. Acá viven las teclas. */
import { useEffect, useState } from 'react';
import { hotkeyList, useHotkeys } from '@app/hotkeys';
import type { Speed } from '@app/raceLoop';
import { Button, cx, Icono, KeyHint, Modal, Segmented, Tabs, useMobile } from '@ui/kit';
import { Barra, Tiempo } from './Barra';
import { Torre } from './Torre';
import { PanelAuto } from './Auto';
import { PanelGaraje, SolapaPuesta } from './Garaje';
import { Parar } from './Parar';
import { Tarjeta } from './Decision';
import { Radio } from './Radio';
import { Final } from './Final';
import { Estrategia } from './Estrategia';
import { Diferencias } from './Diferencias';
import { Vueltas } from './Vueltas';
import { Clima } from './Clima';
import { Duelo } from './Duelo';
import { MapaVivo, SelectorVista } from './Mapa';
import { MandoPulgar, TiraPosiciones } from './Pulgar';
import { CAMARAS, elegir, es3d, useCamara, type VistaPista } from './camara';
import { camara, Camaras, Carga3D, Cuadros, Rotulo, Subtitulo, Vista3D } from './Vista3D';
import { usePulso, useUi, useVivo } from './sesion';
import { linea, SESION, vueltas } from './textos';

type Lado = 'radio' | 'puesta' | 'estrategia' | 'diferencias' | 'vueltas' | 'clima';
type Solapa = 'pista' | 'torre' | 'autos' | 'muro';
const VEL: Exclude<Speed, 0>[] = [1, 2, 4, 8, 16, 32];

export function Muro() {
  const v = useVivo(), movil = useMobile(), [lado, setLado] = useState<Lado>(v.esPractica ? 'puesta' : 'radio'), [parar, setParar] = useState<number | null>(null), [solapa, setSolapa] = useState<Solapa>('pista'), fin = useUi((u) => u.finished), dec = useUi((u) => !!u.decision), rep = v.rep((r) => !!r.m), [ayuda, setAyuda] = useState(false);
  // la vista queda elegida para la próxima; el 3D se arma la primera vez que se pide y queda listo mientras dure la sesión
  const pedida = useCamara((c) => c.vista), vista: VistaPista = pedida === 'reloj' && !v.esCarrera ? 'circuito' : pedida, tres = es3d(vista), lista = useCamara((c) => c.estado === 'lista'), en3d = tres && lista, ancha = useCamara((c) => c.ancha) && en3d && !movil, [armada, setArmada] = useState(tres);
  useEffect(() => { if (tres) setArmada(true); else if (movil || useCamara.getState().estado === 'no') setArmada(false); }, [tres, movil]);
  const VISTAS: VistaPista[] = v.esCarrera ? ['circuito', 'reloj', '3d', 'ambos'] : ['circuito', '3d', 'ambos'], ponerVista = (x: VistaPista): void => elegir({ vista: x });
  const cambiaAuto = (d: number): void => { const k = v.mios.indexOf(v.foco.getState().car), n = v.mios[(k + d + v.mios.length) % v.mios.length]; if (n !== undefined) v.foco.setState({ car: n }); };
  useHotkeys([
    { k: 'espacio', label: 'Pausa o seguir', group: 'Tiempo', run: () => v.loop.toggle() }, ...VEL.map((x, i) => ({ k: String(i + 1), label: `Velocidad ${x}×`, group: 'Tiempo' as const, run: () => { const u = v.loop.ui.getState(); if (u.auto && (!u.playing || Math.round(u.speed) === u.base)) v.loop.setBase(x); else v.loop.setSpeed(x); } })),
    { k: 'a', label: 'Dirección automática', group: 'Tiempo', run: () => v.loop.setAuto(!v.loop.ui.getState().auto) }, { k: 'n', label: 'Ir al próximo suceso', group: 'Tiempo', run: () => void v.loop.jumpToEvent() },
    ...(['radio', ...(v.esCarrera ? ['estrategia', 'diferencias'] as const : []), 'vueltas', 'clima'] as const).map((x, k) => ({ k: ['r', 'p', 'g', 't', 'l'][v.esCarrera ? k : [0, 3, 4][k]!]!, label: `Muro: ${x === 'diferencias' ? 'ritmo' : x}`, group: 'Pantalla' as const, run: () => setLado(x) })),
    { k: 'm', label: 'Cambiar la vista de la pista', group: 'Pantalla', run: () => ponerVista(VISTAS[(VISTAS.indexOf(vista) + 1) % VISTAS.length]!) }, { k: 'z', label: 'Tu otro auto', group: 'Pantalla', run: () => cambiaAuto(1) }, { k: 'x', label: 'Tu otro auto', group: 'Pantalla', run: () => cambiaAuto(-1) },
    ...(en3d ? [...CAMARAS.filter((c) => c.tecla).map((c) => ({ k: c.tecla!, label: `Cámara: ${c.t.toLowerCase()}`, group: 'Pantalla' as const, run: () => camara(c.id) })), { k: 'k', label: 'Agrandar la imagen', group: 'Pantalla' as const, run: () => elegir({ ancha: !useCamara.getState().ancha }) }] : []),
    { k: '?', label: 'Ver las teclas', group: 'Pantalla', run: () => setAyuda(true) }, ...(rep ? [{ k: 'escape', label: 'Volver a la carrera', group: 'Tiempo' as const, run: () => v.cerrarRepeticion() }] : []),
    ...(v.esCarrera ? [{ k: 'b', label: 'A boxes', group: 'Pantalla' as const, run: () => { const i = v.foco.getState().car, c = v.auto(i); if (!fin && v.cuadro.phase === 'running' && c.status === 'track') setParar(i); } }] : []),
  ]);
  return (
    <div className={cx('car', movil && 'es-movil', dec && 'con-dec', ancha && 'es-ancha')} data-solapa={solapa}>
      <Barra teclas={() => setAyuda(true)} />
      {movil && solapa === 'pista' && <TiraPosiciones irTorre={() => setSolapa('torre')} />}
      <Torre />
      <main className={cx('car-pista', en3d && 'es-3d')}>
        {!en3d && <MapaVivo modo={vista === 'reloj' ? 'reloj' : 'circuito'} />}
        {armada && <Vista3D visible={tres} />}
        {tres && !lista && <Carga3D />}
        {en3d && <><Rotulo />{vista === 'ambos' && <MapaVivo mini className="car3-mapa" />}<Subtitulo tapada={ancha || lado !== 'radio' || movil} /><Camaras /></>}
        {movil && !en3d && <Subtitulo tapada />}
        <div className="car-vista"><SelectorVista value={vista} onChange={ponerVista} reloj={v.esCarrera} /></div>
        {v.esCarrera && !rep && <Duelo />}<Repeticion /><Salto /><Antes /><Cuadros />
      </main>
      {movil && solapa === 'pista' && <MandoPulgar parar={setParar} />}
      <div className="car-autos">
        {movil ? (
          <AutosMovil parar={setParar} irPuesta={() => { setLado('puesta'); setSolapa('muro'); }} />
        ) : v.mios.map((i) => (v.esCarrera ? <PanelAuto key={i} i={i} parar={setParar} /> : <PanelGaraje key={i} i={i} />))}
      </div>
      <aside className="car-lado">
        <Tarjeta />
        <Tabs label="El muro" value={lado} onChange={setLado} options={[{ value: 'radio', label: 'Radio' }, ...(v.esCarrera ? [{ value: 'estrategia' as const, label: 'Estrategia' }, { value: 'diferencias' as const, label: 'Ritmo' }] : v.esPractica ? [{ value: 'puesta' as const, label: 'Puesta a punto' }] : []), { value: 'vueltas', label: 'Vueltas' }, { value: 'clima', label: 'Clima' }]} />
        <div className="car-lado-cuerpo" key={lado}>{lado === 'radio' ? <Radio /> : lado === 'puesta' ? <SolapaPuesta /> : lado === 'estrategia' ? <Estrategia /> : lado === 'diferencias' ? <Diferencias /> : lado === 'vueltas' ? <Vueltas /> : <Clima />}</div>
      </aside>
      {movil && <Tiempo teclas={() => setAyuda(true)} />}
      {movil && <nav className="car-solapas">{([['pista', 'Pista'], ['torre', 'Tiempos'], ['autos', 'Tus autos'], ['muro', 'Muro']] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={solapa === k} onClick={() => setSolapa(k)}>{t}</button>)}</nav>}
      {parar !== null && <Parar i={parar} cerrar={() => setParar(null)} />}
      {ayuda && <Teclas cerrar={() => setAyuda(false)} />}
      {fin && <Final />}
    </div>
  );
}
const tecla = (k: string): string => ({ espacio: 'Espacio', escape: 'Esc', enter: 'Enter' })[k] ?? k.replace('ctrl+', 'Ctrl ').toUpperCase().replace('CTRL', 'Ctrl');
function Teclas({ cerrar }: { cerrar: () => void }) {
  const v = useVivo(), l = hotkeyList(); return (
    <Modal open onClose={cerrar} title="Teclas del muro" size="m"><div className="car-teclas">{([...new Set(l.map((x) => x.group))]).map((g) => <section key={g}><h3>{g}</h3><dl>{l.filter((x) => x.group === g).map((x) => <div key={x.k}><dt>{x.label}</dt><dd><KeyHint k={tecla(x.k)} /></dd></div>)}</dl></section>)}
      {v.esCarrera && <section><h3>Cuando hay que decidir</h3><dl>{([['Q', 'Primera opción'], ['W', 'Segunda opción'], ['E', 'Tercera opción'], ['Enter', 'La que recomienda el muro']] as const).map(([k, t]) => <div key={k}><dt>{t}</dt><dd><KeyHint k={k} /></dd></div>)}</dl></section>}</div></Modal>
  );
}
/** Antes de la primera luz: con qué se larga y el botón que arranca */
function Antes() {
  const v = useVivo(), f = usePulso(500), corre = useUi((u) => u.playing || !!u.jumping), t = v.sim.time; if (corre || t > 0.5 || f.phase === 'running' && t > 1) return null;
  const n = v.mios.map((i) => ({ i, c: f.cars[i]! })), sim = v.clave === 'simulacro', largan = `${n.map(({ i, c }) => `${v.apellido(i)} larga ${c.pos}.º`).join(' y ')}.`;
  return (
    <div className="car-antes">
      <div><h2>{sim ? 'Se relarga y quedan doce vueltas' : `${SESION[v.clave]} en ${v.cfg.circuit.name}`}</h2>
      <p>{sim ? `${largan} Las gomas ya están usadas y va a salir un Safety Car: ahí decidís si parás.` : v.esCarrera ? `${vueltas(f.totalLaps)}. ${largan}` : v.esClasi ? (v.mios.some((i) => v.enAutomatico(i)) ? 'Tus ingenieros eligen cuándo sale cada auto. Podés adelantarte con «Que salga», o apagar «Lo maneja el ingeniero» y decidir vos.' : 'Tenés a los dos autos en el garaje: vos decís cuándo salen.') : 'Una hora para aprender del auto y de la goma.'}</p></div>
      {v.esCarrera && !sim && <Button kind="ghost" onClick={() => void v.largar('formation')}>Ver la vuelta de formación</Button>}
      <Button kind="primary" size="l" icon="semaforo" onClick={() => { if (v.esCarrera) void v.largar(); else v.loop.play(); }}>{sim ? 'Largar' : v.esCarrera ? 'Ir a la largada' : 'Abrir la calle de boxes'}</Button>
    </div>
  );
}
function Salto() {
  const v = useVivo(), j = useUi((u) => u.jumping); if (!j) return null;
  return <div className="car-saltando" role="status"><b>{j.label}</b><i><i style={{ scale: `${j.progress} 1` }} /></i><Button size="s" onClick={() => v.loop.cancelJump()}>Parar acá</Button></div>;
}
function Repeticion() {
  const v = useVivo(), r = v.rep((x) => x); if (!r.m) return null; const fin = r.m.t0 + (r.m.n - 1) * r.m.paso;
  return (
    <div className="car-rep">
      <span className="car-rep-tit"><i />Repetición · vuelta {r.m.lap}</span><b className="u-corta">{linea(v, r.m.ev)?.texto ?? 'Momento de la carrera'}</b>
      <button type="button" aria-label={r.corre ? 'Pausa' : 'Correr'} onClick={() => v.rep.setState(r.corre ? { corre: false } : { corre: true, ...(r.t >= fin ? { t: r.m!.t0 } : {}) })}><Icono n={r.corre ? 'pausa' : 'play'} size={18} /></button>
      <input type="range" aria-label="Momento de la repetición" min={r.m.t0} max={fin} step={0.05} value={r.t} onChange={(e) => v.rep.setState({ t: Number(e.target.value), corre: false })} />
      <button type="button" onClick={() => v.rep.setState({ vel: r.vel === 0.5 ? 1 : r.vel === 1 ? 0.25 : 0.5 })}>{r.vel === 1 ? '1×' : r.vel === 0.5 ? '½×' : '¼×'}</button>
      <Button size="s" kind="primary" onClick={() => v.cerrarRepeticion()}>Volver a la carrera</Button>
    </div>
  );
}
function AutosMovil({ parar, irPuesta }: { parar: (i: number) => void; irPuesta: () => void }) {
  const v = useVivo(); usePulso(500); const focoCar = v.foco((x) => x.car), autoSel = v.esMio.has(focoCar) ? focoCar : v.mios[0]!;
  return (
    <>
      <div className="car-autos-sel">
        <Segmented block size="s" label="Tus autos" value={autoSel} options={v.mios.map((i) => ({ value: i, label: `${v.puesto(i)}.º ${v.apellido(i)}` }))} onChange={(x) => v.foco.setState({ car: x })} />
        {v.esPractica && <Button size="s" icon="llave" onClick={irPuesta}>Puesta a punto</Button>}
      </div>
      {v.esCarrera ? <PanelAuto key={autoSel} i={autoSel} parar={parar} /> : <PanelGaraje key={autoSel} i={autoSel} />}
    </>
  );
}
