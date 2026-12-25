/** Título: el auto guardado en parque cerrado, de noche, y el nombre del juego detrás. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { TEAM_BY_ID } from '@core/data';
import { fechaLarga } from '@core/util/dates';
import { asset } from '@app/assets';
import { music } from '@app/audio';
import { prefersLessMotion } from '@app/prefs';
import { navigate } from '@app/router';
import { listSaves, type SaveMeta } from '@app/saves';
import { errorText, openSaved } from '@app/store';
import { Button, Car3D, cx, Icono, sealSerial, themeVars, toast, useImagenes, type IconName } from '@ui/kit';
import { warmScreen } from '../registry';
import './titulo.css';

/** Sin partidas guardadas: un equipo que no existe, con los colores del juego */
const PROPIO = { id: 'parque', name: 'Parque Cerrado', shortCode: 'PC', colors: { primary: '#e9e4d6', secondary: '#c8391f', accent: '#17191b', text: '#17191b' } };
const LINKS: [string, string, IconName][] = [['nueva', 'Nueva partida', 'sumar'], ['desafios', 'Desafíos', 'cronometro'], ['cargar', 'Partidas guardadas', 'abrir'], ['opciones', 'Opciones', 'opciones'], ['creditos', 'Créditos', 'info']];

export default function Titulo() {
  const [last, setLast] = useState<SaveMeta | null | undefined>(undefined), [busy, setBusy] = useState(false), [car, setCar] = useState(false), [lugar, setLugar] = useState(false), foto = useImagenes('ambientes')?.has('titulo.webp'), scene = useRef<HTMLDivElement>(null);
  useEffect(() => { music('title'); void listSaves().then((l) => setLast(l[0] ?? null)).catch(() => setLast(null)); }, []);
  // La cámara respira con el mouse: el auto y las letras se separan apenas
  useEffect(() => {
    if (prefersLessMotion()) return;
    const f = (e: PointerEvent): void => { scene.current?.style.setProperty('--mx', String(e.clientX / innerWidth - 0.5)); scene.current?.style.setProperty('--my', String(e.clientY / innerHeight - 0.5)); };
    addEventListener('pointermove', f, { passive: true }); return () => removeEventListener('pointermove', f);
  }, []);
  const go = async (): Promise<void> => { if (!last) return; setBusy(true); try { await openSaved(last); } catch (e) { toast(errorText(e), { tone: 'bad' }); setBusy(false); } };
  const team = last ? { id: last.team, name: last.teamName, shortCode: last.shortCode, colors: last.colors } : PROPIO, serial = sealSerial(last?.gameId ?? 'parque', 26);
  return (
    <main className="tit" style={(last ? themeVars(last.colors) : undefined) as CSSProperties}>
      <div ref={scene} className={cx('tit-escena', last !== undefined && 'es-lista', car && 'con-auto', lugar && 'con-foto')}>
        {foto && <img className="tit-foto" src={asset('img/ambientes/titulo.webp')} alt="" decoding="async" onLoad={() => setLugar(true)} />}<div className="tit-luz" aria-hidden /><div className="tit-piso" aria-hidden><i /><i /><i /></div>
        <h1 aria-label="Parque Cerrado"><span aria-hidden><i>Parque</i></span><span aria-hidden><i>Cerrado</i></span></h1>
        {last !== undefined && <div className="tit-auto" aria-hidden><div className="tit-caja"><Car3D team={team} livery={last && TEAM_BY_ID[last.team] ? 'real' : last?.livery ?? 'flecha'} custom={!last} number={26} code="PC" orbit={[Math.PI / 2 - 0.5, 0.075, 8.1]} still onReady={() => setCar(true)} /><div className="tit-precinto"><i /><span><b>Precintado</b>Nº {serial}</span></div></div></div>}
      </div>
      <nav className="tit-menu" aria-label="Menú principal">
        {last && <button type="button" className="tit-seguir" onClick={() => void go()} disabled={busy}><span><b>{busy ? 'Abriendo el garaje' : 'Continuar'}</b><small>{last.teamName}, {fechaLarga(last.date).replace(/^\S+ /, '')}{last.pos ? `. Vas ${last.pos}.º` : ''}</small></span><Icono n="avanzar" size={26} /></button>}
        <ul>{LINKS.map(([id, t, ic], i) => <li key={id}>{!last && i === 0 ? <Button kind="primary" size="l" iconEnd="adelante" onClick={() => navigate(id)}>{t}</Button> : <button type="button" onPointerEnter={() => warmScreen(id)} onClick={() => navigate(id)}><Icono n={ic} size={19} />{t}</button>}</li>)}</ul>
        <p>Juego de aficionados, gratuito y sin relación con la Fórmula 1, la FIA, los equipos ni sus marcas.</p>
      </nav>
    </main>
  );
}
