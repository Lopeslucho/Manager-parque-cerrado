import { useState, type ReactNode } from 'react';
import type { GameState } from '@core/types';
import { attentionCount } from '@ui/screens/correo/bandeja';
import { addDays, dayOf, diffDays, fechaLarga, mesLargo, monthOf, weekday, yearOf } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { useAdvance } from '@app/advance';
import { query } from '@app/api';
import { hotkeyList, useHotkeys } from '@app/hotkeys';
import { faltan, milestones, nextRace } from '@app/milestones';
import { navigate, useRouter } from '@app/router';
import { closeGame, saveNow, useApp, useGame, useSel } from '@app/store';
import { AREAS, areaScreens, screenDef, warmScreen, type AreaId, type ScreenDef } from '@ui/screens/registry';
import { ask, Button, cx, Flag, Icono, IconButton, KeyHint, Modal, PersonAvatar, sfx, Tabs, TeamMark, Tip, toast, useCompact, useMobile } from '@ui/kit';
import { AdvanceButton, AdvancePanel } from './Advance';
import { Finder, openFinder } from './Finder';
import { Guide } from './Guide';
import { Manual, openManual } from './Manual';
import { Primeros } from './Primeros';
import { PinHere, Pins, RailNav } from './Atajos';

const go = (id: string): void => { sfx('tab'); navigate(id); };
const count = (x: ScreenDef | undefined, s: GameState): number => x?.badge?.(s) ?? 0;
const useBadge = (id: string): number => useSel((s) => count(screenDef(id), s));
const Badge = ({ id }: { id: string }) => { const n = useBadge(id); return n ? <span className="globo">{n > 99 ? '99+' : n}</span> : null; };
const useAreaBadge = (a: AreaId): number => useSel((s) => areaScreens(a).reduce((n, x) => n + count(x, s), 0));
const AreaDot = ({ a }: { a: AreaId }) => { const n = useAreaBadge(a); return n ? <span className="globo">{n > 99 ? '99+' : n}</span> : null; };

// ───────────── Riel (PC) ─────────────
function Rail({ area, screen }: { area?: AreaId; screen: string }) {
  const t = useSel((s) => { const x = s.teams[s.playerTeam]!; return { id: x.id, name: x.name, shortCode: x.shortCode, primary: x.colors.primary, secondary: x.colors.secondary, accent: x.colors.accent }; }), compact = useCompact(), solo = useSel((s) => (s.manager.unemployed ? s.manager.name : null));
  const saving = useApp((s) => s.saving), err = useApp((s) => s.saveError), dev = useApp((s) => s.dev);
  return (
    <nav className="riel" aria-label="Secciones">
      <button type="button" className="riel-equipo" onClick={() => go('escritorio')} aria-label={`${solo ?? t.name}: ir al escritorio`}>{solo ? <PersonAvatar name={solo} size={36} headset={false} /> : <TeamMark team={{ ...t, colors: t }} size={36} />}{!compact && <span className="u-corta">{solo ?? t.name}</span>}</button>
      <RailNav />
      <ul className="riel-lista u-scroll">
        {AREAS.map((a) => {
          const on = a.id === area, first = areaScreens(a.id)[0]!;
          return (
            <li key={a.id} className={cx(on && 'es-abierta')}>
              <button type="button" className="riel-area" aria-current={on && compact ? 'page' : undefined} aria-expanded={compact ? undefined : on} onPointerEnter={() => warmScreen(first.id)} onClick={() => { if (!on || screen !== first.id) go(first.id); }}>
                <Icono n={a.icon} size={21} /><span>{a.title}</span>{!on && <AreaDot a={a.id} />}
              </button>
              {on && !compact && <ul>{areaScreens(a.id).map((x) => <li key={x.id}><button type="button" aria-current={x.id === screen ? 'page' : undefined} onPointerEnter={() => warmScreen(x.id)} onClick={() => go(x.id)}><span>{x.title}</span><Badge id={x.id} /></button></li>)}</ul>}
            </li>
          );
        })}
      </ul>
      <Pins compact={compact} />
      <div className="riel-pie">
        <button type="button" onClick={openFinder}><Icono n="buscar" size={19} /><span>Buscar</span>{!compact && <KeyHint k="Ctrl+K" />}</button>
        <button type="button" onClick={() => openManual()}><Icono n="ayuda" size={19} /><span>Ayuda</span>{!compact && <KeyHint k="H" />}</button>
        <button type="button" aria-current={screen === 'opciones' ? 'page' : undefined} onClick={() => go('opciones')}><Icono n="opciones" size={19} /><span>Opciones</span></button>
        {!compact && <small className={cx(err && 'u-mal')}>{dev ? 'Partida de muestra: no se guarda' : err ? 'Sin guardar' : saving ? 'Guardando…' : 'Guardado'}</small>}
      </div>
    </nav>
  );
}

// ───────────── Barra superior ─────────────
/** Los próximos días de un vistazo: fines de semana de carrera pintados y marcas donde madura algo. */
function DayRibbon({ days }: { days: number }) {
  const s = useGame(), start = addDays(s.date, -1), list = milestones(s), gp = s.season.rounds.filter((r) => r.status !== 'cancelled');
  return (
    <ol className="cinta" aria-label="Próximos días" style={{ gridTemplateColumns: `repeat(${days}, 1fr)` }}>
      {Array.from({ length: days }, (_, i) => {
        const d = addDays(start, i), r = gp.find((x) => d >= x.dates[0] && d <= x.dates[1]), m = list.filter((x) => x.date === d && x.kind !== 'gp'), w = weekday(d);
        const tip = [fechaLarga(d).split(' de ').slice(0, 2).join(' de '), r?.gpName, ...m.map((x) => x.title)].filter(Boolean).join('. ');
        return <Tip key={d} text={tip}><li className={cx(i === 0 && 'es-ayer', i === 1 && 'es-hoy', r && 'es-gp', (w === 0 || w === 6) && 'es-finde')}><span>{'DLMMJVS'[w]}</span><b className="u-num">{dayOf(d)}</b>{m.length > 0 && <i />}</li></Tip>;
      })}
    </ol>
  );
}
function CapGauge() {
  const s = useGame(), f = s.teams[s.playerTeam]!.finance, p = query('capProjection', (a) => a.capProjection(s), { spentM: f.capSpentM, projectedM: f.capSpentM, limitM: f.capLimitM, risk: 'ok' as const });
  const over = p.projectedM - p.limitM, tone = p.risk === 'material' || over > 0 ? 'bad' : p.risk === 'minor' || over > -p.limitM * 0.02 ? 'warn' : 'ok';
  return (
    <button type="button" className={cx('barra-dato', 'tope', `tope-${tone}`)} onClick={() => go('finanzas')} title={`Gastado ${dinero(p.spentM)} de ${dinero(p.limitM)}. Al ritmo actual cerrás en ${dinero(p.projectedM)}.`}>
      <span>Tope, cierre previsto</span><b className="u-num">{over > 0 ? `${dinero(over)} de más` : `${dinero(-over)} libres`}</b>
      <i className="tope-via" aria-hidden><i style={{ width: `${Math.min(100, (p.spentM / p.limitM) * 100)}%` }} /><em style={{ left: `${Math.min(100, (p.projectedM / p.limitM) * 100)}%` }} /></i>
    </button>
  );
}
function TopBar() {
  const s = useGame(), compact = useCompact(), r = nextRace(s), running = useAdvance((x) => x.running);
  return (
    <header className={cx('barra', running && 'es-corriendo')}>
      <button type="button" className="barra-fecha" onClick={() => go('calendario')} aria-label={`Hoy es ${fechaLarga(s.date)}`}><b className="u-num">{dayOf(s.date)}</b><span>{mesLargo(monthOf(s.date))}<small>{yearOf(s.date)}</small></span></button>
      <DayRibbon days={compact ? 8 : 15} />
      {r && <button type="button" className="barra-dato barra-gp" onClick={() => go('calendario')}><span>{diffDays(s.date, r.from) <= 0 ? 'Este fin de semana' : `Próxima, ${faltan(r.days)}`}</span><b><Flag c={r.nat} w={18} /> {r.gp.replace(/^Gran Premio (de |del )?(la |los |las )?/i, '')}</b></button>}
      {s.manager.unemployed ? <button type="button" className="barra-dato barra-solo" onClick={() => go('escritorio')}><span>Sin equipo</span><b>{s.manager.jobOffers.length ? `${s.manager.jobOffers.length === 1 ? 'Una propuesta' : `${s.manager.jobOffers.length} propuestas`}` : 'Esperando un llamado'}</b></button> : <><button type="button" className="barra-dato" onClick={() => go('finanzas')}><span>Caja</span><b className={cx('u-num', s.teams[s.playerTeam]!.finance.cashM < 0 && 'u-mal')}>{dinero(s.teams[s.playerTeam]!.finance.cashM)}</b></button>
      <CapGauge /></>}
      <IconButton icon="correo" label="Correo" badge={attentionCount(s)} onClick={() => go('correo')} sound={null} />
      <AdvanceButton />
    </header>
  );
}
function MobileTop({ title }: { title: string }) {
  const s = useGame(), r = nextRace(s), t = s.teams[s.playerTeam]!;
  return (
    <header className="barra barra-m">
      <button type="button" onClick={() => go('escritorio')} aria-label="Escritorio">{s.manager.unemployed ? <PersonAvatar name={s.manager.name} size={32} headset={false} /> : <TeamMark team={t} size={32} />}</button>
      <button type="button" className="u-crece" onClick={() => go('calendario')}><b className="u-corta">{title}</b><span className="u-corta">{dayOf(s.date)} {mesLargo(monthOf(s.date)).slice(0, 3)}{r ? `, ${r.days <= 0 ? 'hay carrera' : `${faltan(r.days)} para ${r.gp.replace(/^Gran Premio (de |del )?/i, '')}`}` : ''}</span></button>
      {!s.manager.unemployed && <button type="button" className="barra-m-caja u-num" onClick={() => go('finanzas')}>{dinero(t.finance.cashM).replace('US$ ', '')}</button>}
      <IconButton icon="correo" label="Correo" badge={attentionCount(s)} onClick={() => go('correo')} sound={null} />
    </header>
  );
}

// ───────────── Celular ─────────────
function BottomNav({ area }: { area?: AreaId }) {
  const [more, setMore] = useState(false), A = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<AreaId, (typeof AREAS)[number]>;
  const item = (id: AreaId): ReactNode => <button type="button" aria-current={area === id ? 'page' : undefined} onClick={() => go(areaScreens(id)[0]!.id)}><Icono n={A[id].icon} size={22} /><span>{A[id].title}</span>{id !== 'hoy' && <AreaDot a={id} />}</button>;
  return (
    <>
      <nav className="nav" aria-label="Secciones">{item('hoy')}{item('auto')}{item('gente')}<AdvanceButton compact />{item('negocio')}<button type="button" aria-expanded={more} aria-current={area === 'paddock' || area === 'temporada' ? 'page' : undefined} onClick={() => { sfx('tap'); setMore(true); }}><Icono n="menu" size={22} /><span>Más</span></button></nav>
      <Modal open={more} onClose={() => setMore(false)} title="Todo el equipo">
        <Pins onGo={() => setMore(false)} />
        <div className="mapa">{AREAS.map((a) => <section key={a.id}><h3>{a.title}</h3>{areaScreens(a.id).map((x) => <button key={x.id} type="button" onClick={() => { setMore(false); go(x.id); }}><Icono n={x.icon} size={19} /><span>{x.title}</span><Badge id={x.id} /></button>)}</section>)}</div>
        <PinHere />
        <div className="fila" style={{ gap: 8, marginTop: 16 }}><Button block icon="buscar" onClick={() => { setMore(false); openFinder(); }}>Buscar</Button><Button block icon="ayuda" onClick={() => { setMore(false); openManual(); }}>Ayuda</Button><Button block icon="opciones" onClick={() => { setMore(false); go('opciones'); }}>Opciones</Button></div>
      </Modal>
    </>
  );
}

// ───────────── Atajos ─────────────
function HotkeysHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const list = open ? hotkeyList() : [], groups = [...new Set(list.map((h) => h.group))];
  return <Modal open={open} onClose={onClose} title="Atajos de teclado">{groups.map((g) => <section key={g} className="atajos"><h3>{g}</h3><dl className="datos">{list.filter((h) => h.group === g).map((h) => <div key={h.k}><dt>{h.label}</dt><dd><KeyHint k={h.k.replace('ctrl', 'Ctrl').replace('alt', 'Alt').replace('espacio', 'Espacio').replace('escape', 'Esc').replace('arrowdown', '↓').replace('arrowup', '↑').replace('arrowleft', '←').replace('arrowright', '→').replace(/^(.)$/, (x) => x.toUpperCase())} /></dd></div>)}</dl></section>)}</Modal>;
}

export async function leaveGame(): Promise<void> {
  const r = await ask({ title: '¿Volver al menú?', body: 'La partida se guarda y la podés seguir cuando quieras.', options: [{ id: 'no', label: 'Seguir jugando' }, { id: 'si', label: 'Guardar y salir', kind: 'primary' }] });
  if (r === 'si') await closeGame();
}

export function Shell({ children }: { children: ReactNode }) {
  const screen = useRouter((s) => s.screen), mobile = useMobile(), compact = useCompact(), [help, setHelp] = useState(false), def = screenDef(screen), area = def?.area, tabs = compact && area ? areaScreens(area) : [];
  const badges = useSel((s) => Object.fromEntries(tabs.map((x) => [x.id, count(x, s)])));
  useHotkeys([
    { k: 'ctrl+k', label: 'Buscar', group: 'Moverse', run: openFinder, always: true }, { k: '/', label: 'Buscar', group: 'Moverse', run: openFinder },
    ...AREAS.map((a, i) => ({ k: String(i + 1), label: a.title, group: 'Moverse' as const, run: () => go(areaScreens(a.id)[0]!.id) })),
    { k: 'c', label: 'Correo', group: 'Moverse', run: () => go('correo') }, { k: 'f', label: 'Fin de semana', group: 'Moverse', run: () => go('finde') },
    { k: 'ctrl+s', label: 'Guardar', group: 'Pantalla', run: () => void saveNow().then(() => toast('Partida guardada', { tone: 'ok' })), always: true }, { k: 'h', label: 'Ayuda y glosario', group: 'Pantalla', run: () => openManual() }, { k: '?', label: 'Ver los atajos', group: 'Pantalla', run: () => setHelp(true) },
  ]);
  return (
    <div className="arm">
      <a className="saltar" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus(); }}>Ir al contenido</a>
      {mobile ? <MobileTop title={def?.title ?? ''} /> : <><Rail area={area} screen={screen} /><TopBar /></>}
      <main id="contenido" tabIndex={-1} className="arm-main">
        {tabs.length > 1 && <Tabs className="arm-solapas" label="Pantallas de esta sección" value={screen} options={tabs.map((x) => ({ value: x.id, label: x.title, badge: badges[x.id] }))} onChange={(v) => navigate(v)} />}
        <Primeros />
        {children}
      </main>
      <AdvancePanel />
      <Guide />
      {mobile && <BottomNav area={area} />}
      <Finder /><Manual /><HotkeysHelp open={help} onClose={() => setHelp(false)} />
    </div>
  );
}
