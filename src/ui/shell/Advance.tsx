import { Cambios } from './Cambios';
import { useEffect, useRef, useState } from 'react';
import type { SessionKey } from '@core/types';
import { diffDays, fechaCorta, fechaLarga, mesLargo, monthOf, dayOf, weekday } from '@core/util/dates';
import { advance, closeAdvance, delegateWeekend, enterWeekend, mustDecide, roundNow, stopAdvance, useAdvance, type Happened } from '@app/advance';
import { sfx } from '@app/audio';
import { useHotkeys } from '@app/hotkeys';
import { cuando, milestones, type Milestone } from '@app/milestones';
import { navigate, useRouter } from '@app/router';
import { run, useApp } from '@app/store';
import { num } from '@core/util/format';
import { Button, cx, Icono, PosBadge, useMobile, type IconName } from '@ui/kit';

const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const ICON: Record<Milestone['kind'], IconName> = { gp: 'bandera', part: 'taller', people: 'acuerdo', money: 'directorio', vote: 'politica', mail: 'correo', other: 'reloj' };

/** con el fin de semana abierto, el botón lleva a la sesión que sigue: cómo se dice entera y en la barra del celular */
const SESION: Record<SessionKey, [string, string]> = { FP1: ['Ir a la práctica 1', 'Práctica 1'], FP2: ['Ir a la práctica 2', 'Práctica 2'], FP3: ['Ir a la práctica 3', 'Práctica 3'], SQ: ['Ir a la clasificación sprint', 'Clasificar'], SPRINT: ['Ir al sprint', 'Sprint'], Q: ['Ir a la clasificación', 'Clasificar'], RACE: ['Ir a la carrera', 'Carrera'] };
/** Qué hace el botón ahora: decidir, ir al circuito o avanzar hasta el próximo hito con nombre. */
export const useNextStep = (): { mode: 'decide' | 'weekend' | 'advance'; title: string; /** para la barra del celular */ short?: string; sub: string; list: Milestone[]; go: () => void; /** sin menú de opciones al lado */ solo?: boolean } => {
  const g = useApp((s) => s.game), enFinde = useRouter((r) => r.screen === 'finde'); useApp((s) => s.rev);
  if (!g) return { mode: 'advance', title: 'Avanzar', sub: '', list: [], go: () => undefined };
  const must = mustDecide(), list = milestones(g).filter((m) => m.kind !== 'mail' && m.when !== 'year');
  const gp = roundNow(g);
  if (g.weekend && gp) {
    const w = g.weekend; if (w.stage === 'debrief' || w.stage === 'done') return enFinde ? { mode: 'weekend', solo: true, title: 'Volver a la fábrica', short: 'Volver', sub: `cierra el ${gp.gp}`, list, go: () => { run((a, s) => a.finishWeekend(s)); navigate('escritorio'); } } : { mode: 'weekend', solo: true, title: 'Ver cómo salió', short: 'Informe', sub: gp.gp, list, go: () => navigate('finde', 'informe') };
    const [title, short] = SESION[w.nextSession]; return { mode: 'weekend', title: w.liveSave ? title.replace(/^Ir (a |al )/, (_, x: string) => `Retomar ${x === 'al ' ? 'el ' : ''}`) : title, short, sub: gp.gp, list, go: () => navigate('carrera', w.nextSession) };
  }
  if (must.length) return { mode: 'decide', title: must.length === 1 ? 'Falta tu respuesta' : `Faltan ${must.length} respuestas`, sub: must[0]!.subject, list, go: () => navigate('correo', must[0]!.id) };
  if (gp) return { mode: 'weekend', title: 'Ir al circuito', sub: gp.gp, list, go: enterWeekend };
  const n = list[0];
  return { mode: 'advance', title: n ? `Avanzar ${cuando(g.date, n.date).replace(/^el /, 'al ').replace(/^mañana/, 'a mañana')}` : 'Avanzar', sub: n ? `hasta ${n.until}` : 'hasta la próxima novedad', list, go: () => void advance(n?.date ?? 'next') };
};

export function AdvanceButton({ compact }: { compact?: boolean }) {
  const step = useNextStep(), running = useAdvance((s) => s.running), date = useApp((s) => s.game?.date), [menu, setMenu] = useState(false), pop = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  const press = (): void => { if (running) { stopAdvance(); return; } sfx(step.mode === 'advance' ? 'confirm' : 'tap'); step.go(); };
  useHotkeys([{ k: 'espacio', label: 'Avanzar o frenar', group: 'Tiempo', run: press }, { k: 'd', label: 'Avanzar un día', group: 'Tiempo', run: () => { if (!running && step.mode === 'advance') void advance('day'); } }]);
  useEffect(() => { const el = pop.current; if (!el) return; if (menu) { const r = btn.current!.getBoundingClientRect(); el.style.cssText = `right:${innerWidth - r.right}px;top:${r.bottom + 4}px`; el.showPopover(); el.querySelector('button')?.focus(); } }, [menu]);
  if (compact) {
    return <button type="button" className={cx('nav-avanzar', running && 'es-corriendo', step.mode === 'decide' && 'es-frenado')} onClick={press} aria-label={running ? 'Frenar' : `${step.title} ${step.sub}`}><Icono n={running ? 'pausa' : step.mode === 'decide' ? 'correo' : step.mode === 'weekend' ? 'bandera' : 'avanzar'} size={22} /><span>{running ? 'Frenar' : step.mode === 'decide' ? 'Decidir' : step.mode === 'weekend' ? step.short ?? 'Al circuito' : 'Avanzar'}</span></button>;
  }
  return (
    <div className={cx('avz', `avz-${step.mode}`, running && 'es-corriendo')}>
      <button type="button" className="avz-btn" onClick={press} title="Barra espaciadora"><span className="u-crece"><b>{running ? 'Frenar' : step.title}</b><small>{running ? 'termina el día y para' : step.sub}</small></span><Icono n={running ? 'pausa' : step.mode === 'decide' ? 'correo' : step.mode === 'weekend' ? 'bandera' : 'avanzar'} size={24} /></button>
      {step.mode !== 'decide' && !step.solo && !running && <button ref={btn} type="button" className="avz-mas" aria-label={step.mode === 'weekend' ? 'Más opciones' : 'Elegir hasta cuándo avanzar'} aria-expanded={menu} onClick={() => { sfx('tap'); setMenu((v) => !v); }}><Icono n="chevAbajo" size={18} /></button>}
      {menu && date && (
        <div ref={pop} popover="auto" className="flotante avz-menu" onToggle={(e) => { if (e.newState === 'closed') setMenu(false); }}>
          {step.mode === 'weekend' ? <>{step.short && <button type="button" onClick={() => { setMenu(false); step.go(); }}><Icono n="bandera" size={18} /><span className="u-crece">{step.title}</span></button>}<button type="button" onClick={() => { setMenu(false); enterWeekend(); }}><Icono n="lista" size={18} /><span className="u-crece">{step.short ? 'Ver el fin de semana' : 'Ir al circuito'}</span></button><button type="button" onClick={() => { setMenu(false); void delegateWeekend(); }}><Icono n="gente" size={18} /><span className="u-crece">Que lo corra tu gente</span></button><p>Tu gente decide todo el fin de semana y vos ves el resultado.</p></> : <>
          <button type="button" onClick={() => { setMenu(false); void advance('day'); }}><Icono n="reloj" size={18} /><span className="u-crece">Un día</span><small>D</small></button>
          {step.list.slice(0, 7).map((m) => <button key={m.key} type="button" onClick={() => { setMenu(false); void advance(m.date); }}><Icono n={ICON[m.kind]} size={18} /><span className="u-crece">Hasta {m.until}</span><small>{cuando(date, m.date).replace(/^el /, '')}</small></button>)}
          <p>Frena antes si algo necesita tu respuesta.</p></>}
        </div>
      )}
    </div>
  );
}

const STOP: Partial<Record<string, string>> = { decision: 'Hay algo que decidir', negotiation: 'Contestaron una negociación', press: 'Te espera la prensa', testing: 'Terminó el test', seasonEnd: 'Terminó la temporada', fired: 'Te quedaste sin equipo', scenario: 'El desafío cambió', news: 'Hay una noticia importante', weekend: 'Llegó el fin de semana' };
const GO: Partial<Record<string, { screen: string; text: string }>> = { decision: { screen: 'correo', text: 'Leer y decidir' }, negotiation: { screen: 'mercado', text: 'Ver la negociación' }, press: { screen: 'prensa', text: 'Atender a la prensa' }, news: { screen: 'prensa', text: 'Leer la noticia' }, seasonEnd: { screen: 'documental', text: 'Ver el año' }, testing: { screen: 'auto', text: 'Ver el auto' } };
const Item = ({ i, onGo }: { i: Happened; onGo: () => void }) => <li><button type="button" onClick={onGo}><Icono n={i.kind === 'news' ? 'prensa' : i.urgent ? 'alerta' : 'correo'} size={17} className={i.urgent ? 'u-ojo' : 'u-3'} /><span className="u-crece"><span>{i.title}</span><small>{i.from ? `${i.from}, ` : ''}{fechaCorta(i.date)}</small></span></button></li>;
/** Los días pasan a la vista: fecha grande que gira y, debajo, lo que va llegando. Al frenar queda como resumen. */
export function AdvancePanel() {
  const { running, open, from, date, items, stop, racing, raced } = useAdvance(), game = useApp((s) => s.game), mobile = useMobile(), screen = useRouter((s) => s.screen), ref = useRef<HTMLElement>(null);
  const days = from && date ? diffDays(from, date) : 0;
  useHotkeys(open && !running ? [{ k: 'escape', label: 'Cerrar el resumen', group: 'Tiempo', run: () => closeAdvance() }] : []);
  useEffect(() => { if (open && !running && stop) ref.current?.focus(); }, [open, running, stop]);
  useEffect(() => { if (open && raced) ref.current?.focus(); }, [open, raced]);
  // el resumen es de esa pantalla: si te vas a otra, no la tapa
  const donde = useRef(screen); useEffect(() => { donde.current = useRouter.getState().screen; }, [open, running, racing]);
  useEffect(() => { if (open && !running && !racing && screen !== donde.current) closeAdvance(); }, [screen]);
  if (!open || !date) return null;
  if (racing || raced) return (
    <aside ref={ref} tabIndex={-1} className={cx('dias', racing && 'es-corriendo')} aria-label="Fin de semana" aria-live="polite">
      <header><div className="u-crece"><b>{racing ?? raced!.gp}</b><span>{racing ? 'Tu gente está en el muro' : 'Así salió con tu gente en el muro'}</span></div>{!racing && <button type="button" className="btn-ic" aria-label="Cerrar" onClick={() => closeAdvance()}><Icono n="cerrar" /></button>}</header>
      <div className="dias-regla" aria-hidden><i /></div>
      {raced && <ul className="dias-autos">{raced.cars.map((c) => <li key={c.driver}><PosBadge pos={c.out ? null : c.pos} dnf={c.out} size="l" /><span><b>{game?.drivers[c.driver]?.last ?? c.driver}</b><small>{c.out ? 'abandonó' : `largó ${c.grid}.º`}{c.points ? `, ${num(c.points)} ${c.points === 1 ? 'punto' : 'puntos'}` : ''}</small></span></li>)}</ul>}
      {raced && <footer><Button kind="primary" onClick={() => closeAdvance({ screen: 'escritorio' })}>Ver qué pasó</Button><Button onClick={() => closeAdvance({ screen: 'clasificacion' })}>Campeonato</Button></footer>}
    </aside>
  );
  const gp = stop?.reason === 'weekend' ? roundNow(game) : null;
  const top = [...items].sort((a, b) => Number(b.urgent ?? 0) - Number(a.urgent ?? 0)), go = stop && GO[stop.reason], first = top.find((i) => i.urgent);
  return (
    <aside ref={ref} tabIndex={-1} className={cx('dias', running && 'es-corriendo')} aria-label="Paso de los días" aria-live="polite">
      <header>
        <div key={date} className="dias-num u-exp">{dayOf(date)}</div>
        <div className="u-crece"><b>{DIA[weekday(date)]}</b><span>{mesLargo(monthOf(date))}</span></div>
        {running ? <Button size="s" icon="pausa" onClick={stopAdvance}>Frenar</Button> : <button type="button" className="btn-ic" aria-label="Cerrar" onClick={() => closeAdvance()}><Icono n="cerrar" /></button>}
      </header>
      <div className="dias-regla" aria-hidden><i style={{ translate: `${-((days % 7) * 14)}px 0` }} /></div>
      {!running && <p className="dias-por"><b>{gp ? `${gp.gp}: el equipo ya está en el circuito` : stop?.ref && first ? STOP[stop.reason] ?? 'Listo' : (stop && STOP[stop.reason]) ?? (items.length ? 'Esto pasó en el camino' : 'Días tranquilos: no pasó nada que necesite tu atención')}</b>{days > 1 && <span> {days} días, desde el {fechaLarga(from).split(' de ').slice(0, 2).join(' de ')}.</span>}</p>}
      {top.length > 0 && <ul>{(mobile || running ? top.slice(-5) : top.slice(0, 8)).map((i) => <Item key={i.kind + i.id} i={i} onGo={() => closeAdvance(i.link)} />)}{!running && top.length > 8 && <li className="u-3">y {top.length - 8} más en el correo y la prensa</li>}</ul>}
      {!running && game && <Cambios s={game} max={mobile ? 2 : 3} onGo={closeAdvance} />}
      {!running && (
        <footer>
          {gp ? <><Button kind="primary" icon="bandera" onClick={enterWeekend}>Ir al circuito</Button><Button onClick={() => void delegateWeekend()}>Que lo corra tu gente</Button></> : go && screen !== go.screen ? <Button kind="primary" onClick={() => closeAdvance({ screen: go.screen, id: stop?.reason === 'decision' ? (stop.ref ?? first?.id) : undefined })}>{go.text}</Button> : <Button kind="primary" onClick={() => closeAdvance()}>Seguir</Button>}
          {stop?.reason === 'dayLimit' && <Button icon="avanzar" onClick={() => void advance('next')}>Avanzar</Button>}
        </footer>
      )}
    </aside>
  );
}
