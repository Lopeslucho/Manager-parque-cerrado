/** Barra del muro: dónde está la carrera, qué se pregunta este momento y quién maneja el tiempo. */
import { useState } from 'react';
import { navigate } from '@app/router';
import { SPEEDS, type Speed } from '@app/raceLoop';
import { cx, Icono, IconButton, useMobile } from '@ui/kit';
import { usePulso, useUi, useVivo } from './sesion';
import { acto, BANDERA, n1, PORQUE, reloj, segmento, SESION } from './textos';

export const abandonar = (): void => navigate('finde');
export function Barra({ teclas }: { teclas: () => void }) {
  const v = useVivo(), f = usePulso(500), movil = useMobile(), a = acto(v, f), p = Math.min(1, v.esCarrera ? Math.max(0, f.lap - 1) / Math.max(1, f.totalLaps) : 0);
  const lluvia = f.weather.rain > 0.1, iconoClima = lluvia ? 'lluvia' : f.weather.cloud > 0.6 ? 'nube' : f.weather.cloud > 0.25 ? 'nubeSol' : f.daylight < 0.3 ? 'luna' : 'sol';
  const queda = reloj(f.timeLeft || (v.sim.time < 1 ? (v.esPractica ? v.cfg.durationS ?? 3600 : (v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments : v.cfg.rules.qualiSegments)[0]?.durationS ?? 0) : 0));
  const nombreSesion = movil && v.esClasi ? segmento(v, f) : SESION[v.clave];
  const banderaMovil = (x: string): string => { const t = x.replace('Bandera ', '').replace('Safety Car virtual', 'SC virtual'); return t.charAt(0).toUpperCase() + t.slice(1); };
  return (
    <header className="car-barra">
      <IconButton icon="atras" label="Salir de la sesión" onClick={() => navigate(v.clave === 'simulacro' && !v.cfg.round ? 'escritorio' : 'finde')} />
      <div className="car-b-gp"><small>{v.gp}</small><b>{nombreSesion}</b></div>
      <div className="car-b-vuelta">{v.esCarrera ? <><small>Vuelta</small><b className="u-dato">{Math.min(Math.max(1, f.lap), f.totalLaps)}<i>/{f.totalLaps}</i></b></> : <><small>Queda</small><b className="u-dato">{queda}</b></>}</div>
      <div className="car-b-bandera" data-b={f.phase === 'finished' ? 'chequered' : f.flag}><span>{f.phase === 'finished' ? (movil ? 'Final' : 'Bandera a cuadros') : f.phase === 'pre' || f.phase === 'grid' || f.phase === 'lights' ? (movil ? 'Grilla' : 'En la grilla') : f.phase === 'formation' ? (movil ? 'Formación' : 'Vuelta de formación') : movil ? banderaMovil(BANDERA[f.flag]) : BANDERA[f.flag]}</span></div>
      <div className="car-b-acto"><b>{a.nombre}</b><span>{a.pregunta}</span></div>
      <div className="car-b-clima" title={`Viento ${Math.round(f.weather.wind)} km/h, humedad ${Math.round(f.weather.humidity)} %`}><Icono n={iconoClima} size={movil ? 16 : 20} /><span className="u-dato">{movil ? (lluvia ? `${n1(f.weather.rain)}mm` : `${Math.round(f.weather.track)}°`) : <>{Math.round(f.weather.track)}° pista<small>{lluvia ? `${n1(f.weather.rain)} mm/h` : `${Math.round(f.weather.air)}° aire`}</small></>}</span></div>
      {!movil && <Tiempo teclas={teclas} />}
      {v.esCarrera && <i className="car-b-avance" style={{ scale: `${p} 1` }} aria-hidden />}
    </header>
  );
}
export function Tiempo({ teclas }: { teclas: () => void }) {
  const v = useVivo(), L = v.loop, juega = useUi((u) => u.playing), base = useUi((u) => u.base), auto = useUi((u) => u.auto), vel = useUi((u) => u.speed), why = useUi((u) => u.why), quien = useUi((u) => u.whyCar), por = useUi((u) => u.pausedBy), fin = useUi((u) => u.finished), [menu, setMenu] = useState(false);
  const POR = { decision: 'Frenado: tenés que decidir', redFlag: 'Frenado por bandera roja', retire: 'Frenado por el abandono', penalty: 'Frenado por la sanción', lastRun: 'Frenado: última salida', hidden: 'En pausa' } as const, real = juega && auto && Math.round(vel) !== base;
  return (
    <div className="car-tiempo">
      <div className="car-tiempo-fila">
        <button type="button" className="car-play" aria-label={juega ? 'Pausa' : 'Correr'} disabled={fin} onClick={() => L.toggle()}><Icono n={juega ? 'pausa' : 'play'} size={20} /></button>
        <div className="car-vel" role="radiogroup" aria-label="Velocidad">{SPEEDS.slice(1).map((x) => <button key={x} type="button" role="radio" aria-checked={base === x} disabled={fin} className={cx(real && Math.round(vel) === x && 'es-ahora')} title={`Velocidad ${x}×`} onClick={() => (auto && !real ? L.setBase(x as Exclude<Speed, 0>) : L.setSpeed(x))}>{x}×</button>)}</div>
        <button type="button" className="car-dir" role="switch" aria-checked={auto} title="Baja la velocidad sola cuando pasa algo y después vuelve" onClick={() => L.setAuto(!auto)}><Icono n="pizarra" size={16} />Dirección</button>
        <div className="car-salto"><IconButton size="s" icon="avanzar" label="Saltar" active={menu} aria-expanded={menu} disabled={fin} onClick={() => setMenu(!menu)} /><IconButton size="s" icon="teclado" label="Teclas" onClick={teclas} />{menu && <Saltos cerrar={() => setMenu(false)} />}</div>
      </div>
      <small className="car-porque">{fin ? 'Terminó' : !juega ? (por ? POR[por] : 'En pausa') : auto ? `${PORQUE[why](quien === undefined ? '' : v.apellido(quien))}: ${vel < 1.5 ? 'tiempo real' : `${Math.round(vel)}×`}` : `A mano: ${base}×`}</small>
    </div>
  );
}
function Saltos({ cerrar }: { cerrar: () => void }) {
  const v = useVivo(), L = v.loop, ir = (f: () => Promise<boolean>) => () => { cerrar(); void f(); };
  return (
    <div className="car-menu" role="menu">
      <button type="button" role="menuitem" onClick={ir(() => L.jumpToEvent())}><b>Al próximo suceso</b><span>Frena en una decisión o en algo importante</span></button>
      {v.esCarrera && <><button type="button" role="menuitem" onClick={ir(() => L.jumpLaps(1))}><b>Una vuelta</b></button><button type="button" role="menuitem" onClick={ir(() => L.jumpLaps(5))}><b>Cinco vueltas</b><span>Se corta si hay que decidir</span></button></>}
      {v.esClasi && <button type="button" role="menuitem" onClick={ir(() => L.jump((ev, f) => f.phase === 'running' && ev.some((e) => e.data?.textKey === 'quali.start'), 'Hasta el próximo segmento'))}><b>Al próximo segmento</b><span>Se corta si un auto tuyo tiene que salir</span></button>}
      <button type="button" role="menuitem" onClick={ir(() => L.jumpToEnd())}><b>Hasta la bandera</b><span>Decide tu gente en el muro</span></button>
    </div>
  );
}
