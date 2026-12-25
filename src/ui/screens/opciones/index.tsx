/** Opciones: la partida, qué resuelve tu gente, qué frena el calendario, imagen y sonido, accesibilidad y datos. */
import { useEffect, useState } from 'react';
import type { GameSettings } from '@core/types';
import { dinero } from '@core/util/format';
import { getAudio } from '@app/audio';
import { cloudAvailable, saveFile } from '@app/cloud';
import { prefersLessMotion, usePrefs } from '@app/prefs';
import { navigate } from '@app/router';
import { exportSave } from '@app/saves';
import { errorText, run, useApp, useGame } from '@app/store';
import { ask, Button, cx, DeltaValue, Icono, LinkRow, Notice, Screen, Segmented, Select, sfx, Slider, Stepper, Switch, Tabs, toast, type Opt } from '@ui/kit';
import { ONBOARDING } from '../../../content/help';
import { leaveGame } from '../../shell/Shell';
import { ORIGIN } from '../correo/bandeja';
import { LEVELS } from '../nueva/data';
import { DELEGABLE, GROUPS, incharge, modeOf, ruleOf, type AreaDef, type Mode } from './delegar';
import { outside } from '../../shell/Outside';
import './opciones.css';

type Tab = 'partida' | 'delegar' | 'avisos' | 'imagen' | 'acceso' | 'datos';
const TABS: Opt<Tab>[] = [{ value: 'partida', label: 'Partida' }, { value: 'delegar', label: 'Qué resuelve tu gente' }, { value: 'avisos', label: 'Qué frena el calendario' }, { value: 'imagen', label: 'Imagen y sonido' }, { value: 'acceso', label: 'Accesibilidad' }, { value: 'datos', label: 'Datos' }];
const ALIAS: Record<string, Tab> = { delegate: 'delegar', juego: 'partida', sonido: 'imagen', graficos: 'imagen', accesibilidad: 'acceso', guardar: 'datos' };
const save = (p: Partial<GameSettings>): void => { run((a, s) => a.updateSettings(s, p)); };

/** Un ajuste por renglón: a la izquierda qué es, a la derecha el control. */
function Line({ title, text, children, wide }: { title: string; text?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return <div className={cx('opn-linea', wide && 'es-ancha')}><div><b>{title}</b>{text && <p>{text}</p>}</div><div className="opn-ctl">{children}</div></div>;
}

function Partida() {
  const s = useGame(), p = usePrefs(), sc = s.scenario?.status === 'active';
  return (
    <>
      <section><h2>Dificultad</h2><p className="opn-nota">Cambia qué tan bien deciden los rivales. Nunca toca el ritmo, la plata ni las chances de nadie.</p>
        <ul className="opn-niveles" role="radiogroup" aria-label="Dificultad">{LEVELS.map((l) => <li key={l.id}><button type="button" role="radio" aria-checked={s.settings.difficulty === l.id} className={cx('opc', s.settings.difficulty === l.id && 'es-elegida')} onClick={() => { if (s.settings.difficulty === l.id) return; sfx('toggle'); save({ difficulty: l.id }); toast(`Dificultad: ${l.name.toLowerCase()}. Vale desde la próxima decisión.`, { tone: 'ok', silent: true }); }}><i className="opc-punto" aria-hidden /><span className="u-crece"><b>{l.name}</b><span>{l.rivals}. {l.live}.</span></span></button></li>)}</ul>
        {sc && <p className="opn-nota">Estás en un desafío: la medalla no depende de la dificultad.</p>}
      </section>
      <section><h2>Ritmo</h2>
        <Line title="Paso de los días" text="Cuánto tarda cada día cuando avanzás el calendario."><Segmented label="Paso de los días" value={p.advanceSpeed} onChange={(v) => p.set({ advanceSpeed: v })} options={[{ value: 1, label: 'Tranquilo' }, { value: 2, label: 'Rápido' }, { value: 3, label: 'Al toque' }]} /></Line>
        <Switch label="Ayuda de tu jefa de gabinete" hint="Una frase cuando te quedás sin saber qué hacer o cuando algo no sale. No decide nada por vos." checked={s.settings.rookieHelp} onChange={(v) => { save({ rookieHelp: v }); if (v) usePrefs.getState().set({ seenTips: [] }); }} />
        <Switch label="Guía de los primeros pasos" hint="Doce pasos para conocer el equipo, arriba de cada pantalla. Al prenderla empieza de nuevo." checked={s.settings.rookieHelp && !p.guia.off && p.guia.done.length < ONBOARDING.length} onChange={(v) => { if (v && !s.settings.rookieHelp) save({ rookieHelp: true }); p.set({ guia: { done: v ? [] : p.guia.done, off: !v } }); }} />
        <Switch label="Guardar solo" hint={s.settings.autosave ? 'Se guarda después de cada cosa que hacés.' : 'Acordate de guardar con Ctrl+S antes de cerrar.'} checked={s.settings.autosave} onChange={(v) => save({ autosave: v })} />
      </section>
    </>
  );
}

function Area({ a }: { a: AreaDef }) {
  const s = useGame(), r = s.settings.delegate[a.id], m = modeOf(a, r), who = incharge(s, a), L = a.limite;
  const set = (x: Mode): void => save({ delegate: { ...s.settings.delegate, [a.id]: ruleOf(a, x) } });
  return (
    <li className={cx('opn-area', `es-${m}`)}>
      <Icono n={a.icon} size={22} />
      <div><h3>{a.title}</h3>{who && <small>{who.name}{who.level && `, ${who.level}`}</small>}<p>{m === 'yo' ? a.yo : m === 'ellos' ? a.ellos : L!.text}</p>
        {m === 'limite' && L && <div className="opn-limite"><span>Hasta</span><Stepper label={`Límite: ${a.title}`} value={r.maxM ?? L.from} min={L.min} max={L.max} step={L.step} format={(v) => dinero(v)} onChange={(v) => save({ delegate: { ...s.settings.delegate, [a.id]: { ...r, maxM: v } } })} /><span>{L.unit}</span>{L.tope && <Switch label="Salvo que ponga en riesgo el tope" checked={!!r.notIf?.includes('tope')} onChange={(v) => save({ delegate: { ...s.settings.delegate, [a.id]: { ...r, notIf: v ? ['tope'] : [] } } })} />}</div>}
      </div>
      <Segmented label={a.title} value={m} onChange={set} options={[{ value: 'yo', label: 'Decido yo' }, ...(L ? [{ value: 'limite' as Mode, label: 'Hasta un límite' }] : []), { value: 'ellos', label: 'Resuelven' }]} />
    </li>
  );
}
function Delegar() {
  const s = useGame(), n = DELEGABLE.filter((a) => modeOf(a, s.settings.delegate[a.id]) !== 'yo').length;
  const all = (f: (a: AreaDef) => Mode, ok: string): void => { save({ delegate: Object.fromEntries(DELEGABLE.map((a) => [a.id, ruleOf(a, f(a))])) as GameSettings['delegate'] }); toast(ok, { tone: 'ok' }); };
  return (
    <>
      <section className="opn-reparto"><p>{n === 0 ? 'Hoy pasa todo por vos.' : n === DELEGABLE.length ? 'Hoy tu gente resuelve todo.' : `Tu gente resuelve ${n} de ${DELEGABLE.length} áreas.`} Delegar rinde lo que rinde la persona a cargo. Lo que resuelvan te llega junto, en el parte de los lunes.</p>
        <div><Button size="s" onClick={() => all(() => 'yo', 'Todo pasa por vos')}>Todo lo decido yo</Button><Button size="s" onClick={() => all((a) => (a.limite ? 'limite' : ['pitTraining', 'scouting', 'pu'].includes(a.id) ? 'ellos' : 'yo'), 'Lo de todos los días lo resuelve tu gente')}>Que resuelvan lo de todos los días</Button></div>
      </section>
      {GROUPS.map((g) => <section key={g.id}><h2>{g.title}</h2><ul>{DELEGABLE.filter((a) => a.group === g.id).map((a) => <Area key={a.id} a={a} />)}</ul></section>)}
    </>
  );
}
function Avisos() {
  const s = useGame(), stop = s.settings.stopOn, HINT: Record<string, string> = { fabrica: 'Piezas terminadas, tests, partes de tu gente.', pilotos: 'Lo que te cuentan y lo que se enteran.', personal: 'Contratos, pases y los chicos de la academia.', plata: 'Marcas interesadas, vencimientos, ofertas.', directorio: 'Metas, reuniones, advertencias.', fia: 'Fallos, directivas, orden del día de las votaciones.', prensa: 'Lo que se publica sobre el equipo.' };
  return (
    <section><h2>Frenar cuando llega…</h2><p className="opn-nota">Lo que pide tu respuesta y lo urgente frenan siempre. El resto espera en el correo.</p>
      {ORIGIN.map((o) => { const ks = o.kinds.filter((k) => k !== 'decision'); return <Switch key={o.id} label={o.label} hint={HINT[o.id]} checked={ks.some((k) => stop[k])} onChange={(v) => save({ stopOn: { ...stop, ...Object.fromEntries(ks.map((k) => [k, v])) } })} />; })}
    </section>
  );
}
const temblor = (v: number): string => (v <= 0 ? 'quieta' : v < 0.4 ? 'poco' : v < 0.75 ? 'como en la televisión' : 'como adentro del auto');
const pct = (v: number): string => (v <= 0 ? 'nada' : `${Math.round(v * 100)} %`);
function Imagen() {
  const p = usePrefs(), quieta = prefersLessMotion(p), full = !!getAudio(), vol = (k: 'master' | 'sfx' | 'music' | 'engines' | 'radio' | 'voice' | 'ambience', label: string) => <Slider key={k} label={label} value={p[k]} min={0} max={1} step={0.05} format={pct} disabled={p.mute} onChange={(v) => p.set({ [k]: v })} onCommit={() => sfx('confirm')} />;
  return (
    <>
      <section><h2>Imagen</h2>
        <Line title="Calidad del 3D" text="En automático se ajusta a tu placa. Si el auto se mueve a los saltos, bajala."><Select label="Calidad del 3D" value={p.quality} onChange={(v) => p.set({ quality: v })} options={[{ value: 'auto', label: 'Automática' }, { value: 'low', label: 'Baja' }, { value: 'medium', label: 'Media' }, { value: 'high', label: 'Alta' }, { value: 'ultra', label: 'Ultra', sub: 'Para placas dedicadas' }]} /></Line>
        <Line title="Tope de cuadros" text="Con tope, la compu trabaja y se calienta menos. A 30 la batería rinde bastante más."><Segmented label="Tope de cuadros por segundo" value={p.fpsCap} onChange={(v) => p.set({ fpsCap: v })} options={[{ value: 0, label: 'Sin tope' }, { value: 60, label: '60' }, { value: 30, label: '30' }]} /></Line>
        <Switch label="Mostrar cuadros por segundo" hint="Un número chico en una esquina de la carrera, para elegir la calidad con datos." checked={p.showFps} onChange={(v) => p.set({ showFps: v })} />
      </section>
      <section><h2>Cámara</h2>
        {quieta && <Notice>Tenés pedido «menos movimiento», así que la cámara no tiembla ni desenfoca. Se cambia en <button type="button" className="enlace" onClick={() => navigate('opciones', 'acceso', { replace: true })}>Accesibilidad</button>.</Notice>}
        <div className="opn-volumenes"><Slider label="Temblor de cámara" value={p.cameraShake} min={0} max={1} step={0.1} format={temblor} disabled={quieta} onChange={(v) => p.set({ cameraShake: v })} /></div>
        <Switch label="Desenfoque de movimiento" hint="Lo que pasa rápido sale movido, como en la televisión. Le cuesta a la placa de video." checked={p.motionBlur && !quieta} disabled={quieta} onChange={(v) => p.set({ motionBlur: v })} />
      </section>
      <section><h2>Sonido</h2><Switch label="Silenciar todo" checked={p.mute} onChange={(v) => p.set({ mute: v })} />
        <div className="opn-volumenes">{vol('master', 'General')}{vol('sfx', 'Interfaz')}{full && <>{vol('music', 'Música')}{vol('engines', 'Motores')}{vol('radio', 'Radio')}{vol('voice', 'Voces')}{vol('ambience', 'Ambiente')}</>}</div>
        <Switch label="Subtítulos de la radio" hint="Lo que dicen los pilotos y el muro, escrito sobre la imagen. Las voces están en castellano." checked={p.subtitles} onChange={(v) => p.set({ subtitles: v })} />
      </section>
    </>
  );
}
function Acceso() {
  const p = usePrefs();
  return (
    <>
      <section><h2>Leer</h2>
        <Line title="Tamaño del texto"><Segmented label="Tamaño del texto" value={p.text} onChange={(v) => p.set({ text: v })} options={[{ value: 'normal', label: 'Normal' }, { value: 'grande', label: 'Grande' }, { value: 'enorme', label: 'Enorme' }]} /></Line>
        <Line title="Contraste" text="Fondo más negro y textos secundarios más claros."><Segmented label="Contraste" value={p.contrast} onChange={(v) => p.set({ contrast: v })} options={[{ value: 'normal', label: 'Normal' }, { value: 'alto', label: 'Alto' }]} /></Line>
        <Line title="Colores para daltonismo" text="Mejora y problema pasan a turquesa y naranja, que se distinguen con cualquier visión."><span className="opn-colores" aria-hidden><DeltaValue v={2} /><DeltaValue v={-3} /><i style={{ background: 'var(--violeta)' }} /><i style={{ background: 'var(--verde)' }} /><i style={{ background: 'var(--amarillo)' }} /><i style={{ background: 'var(--rojo)' }} /></span><Segmented label="Colores para daltonismo" value={p.colorSafe ? 'si' : 'no'} onChange={(v) => p.set({ colorSafe: v === 'si' })} options={[{ value: 'no', label: 'Normales' }, { value: 'si', label: 'Seguros' }]} /></Line>
      </section>
      <section><h2>Moverse</h2>
        <Line title="Movimiento" text="Con «menos» no hay cámaras que respiran ni números que ruedan."><Segmented label="Movimiento" value={p.motion} onChange={(v) => p.set({ motion: v })} options={[{ value: 'auto', label: 'Como el sistema' }, { value: 'menos', label: 'Menos' }]} /></Line>
        <Switch label="Firmar con un toque" hint="Los precintos se cierran con un clic y una confirmación, sin mantener apretado." checked={p.tapSeal} onChange={(v) => p.set({ tapSeal: v })} />
        <Switch label="Atajos de teclado" hint="Con «?» ves la lista. Apagalos si usás un lector de pantalla y se pisan." checked={p.hotkeys} onChange={(v) => p.set({ hotkeys: v })} />
      </section>
    </>
  );
}
function Datos() {
  const p = usePrefs(), game = useApp((s) => s.game), dev = useApp((s) => s.dev), [cloud, setCloud] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { void cloudAvailable().then(setCloud); }, []);
  const out = async (): Promise<void> => { if (!game) return; setBusy(true); try { const f = await exportSave(game); if ((await saveFile(f.filename, f.blob)) === 'ok') toast('Partida exportada', { tone: 'ok' }); } catch (e) { toast(errorText(e), { tone: 'bad' }); } setBusy(false); };
  const reset = async (): Promise<void> => { if ((await ask({ title: '¿Volver a las preferencias de fábrica?', body: 'Imagen, sonido y accesibilidad de este aparato. Tus partidas no se tocan.', options: [{ id: 'no', label: 'Dejarlas' }, { id: 'si', label: 'Volver a fábrica', kind: 'primary' }] })) === 'si') { p.reset(); toast('Preferencias de fábrica', { tone: 'ok' }); } };
  return (
    <>
      <section><h2>Partidas</h2>
        {dev && <Notice>Estás en una partida de muestra: no se guarda.</Notice>}
        <LinkRow icon="abrir" title="Partidas guardadas" sub="Abrir otra carrera, guardar una copia, traer un archivo." to={{ screen: 'cargar' }} />
        {game && <Line title="Exportar esta partida" text="Un archivo con toda la carrera, para llevarla a otra compu o tenerla a salvo."><Button icon="descargar" busy={busy} onClick={() => void out()}>Exportar</Button></Line>}
        {cloud && <Switch label="Copia en tu cuenta" hint="Además de este navegador, guarda una copia privada para seguir en otro aparato." checked={p.cloud} onChange={(v) => p.set({ cloud: v })} />}
      </section>
      <section><h2>Este aparato</h2>
        <Line title="Preferencias de fábrica" text="Imagen, sonido y accesibilidad como el primer día."><Button onClick={() => void reset()}>Volver a fábrica</Button></Line>
        <LinkRow icon="info" title="Créditos y licencias" sub="De dónde salen los datos, los mapas, las letras y las piezas. Y qué no es este juego." to={{ screen: 'creditos' }} />
      </section>
    </>
  );
}

function Opciones({ param }: { param?: string }) {
  const playing = useApp((s) => !!s.game), asked = (param && (ALIAS[param] ?? param)) as Tab | undefined, list = playing ? TABS : TABS.filter((t) => !['partida', 'delegar', 'avisos'].includes(t.value)), tab = list.some((t) => t.value === asked) ? asked! : list[0]!.value;
  return (
    <Screen title="Opciones" className="opn" actions={playing ? <Button icon="salir" onClick={() => void leaveGame()}>Salir al menú</Button> : undefined}
      tabs={<Tabs label="Opciones" value={tab} options={list} onChange={(v) => navigate('opciones', v, { replace: true })} />}>
      <div className="opn-cuerpo">{tab === 'partida' ? <Partida /> : tab === 'delegar' ? <Delegar /> : tab === 'avisos' ? <Avisos /> : tab === 'imagen' ? <Imagen /> : tab === 'acceso' ? <Acceso /> : <Datos />}</div>
    </Screen>
  );
}
export default outside(Opciones);
