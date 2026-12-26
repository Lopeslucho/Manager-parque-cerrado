/**
 * Todo nombre propio lleva ficha: al pasar el mouse se asoma, con un clic se abre su pantalla.
 * En celular el toque abre la ficha en una hoja, con botón para ir a la pantalla.
 */
import { useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { create } from 'zustand';
import type { Driver, GameState } from '@core/types';
import { CIRCUIT_BY_ID } from '@core/data';
import { ageAt, rangoFechas } from '@core/util/dates';
import { dinero, num, tiempo } from '@core/util/format';
import { sfx } from '@app/audio';
import { query } from '@app/api';
import { useApp } from '@app/store';
import { navigate } from '@app/router';
import { cx, InButton, useMobile } from './cx';
import { countryName, Flag } from './flags';
import { HelmetAvatar, PersonAvatar, TeamMark, TrackOutline } from './f1';
import { Button } from './controls';
import { Icono } from './icons';
import { Facts } from './layout';
import { RangeBar } from './meters';
import { Modal } from './overlay';
import { label } from './text';
import { CompareLayer, openCompare, rivalOf } from './compare';

export type EntityKind = 'driver' | 'team' | 'staff' | 'circuit' | 'pu';
const ROUTE: Record<EntityKind, string> = { driver: 'pilotos', team: 'rivales', staff: 'personal', circuit: 'calendario', pu: 'motor' };
export const driverName = (d: Pick<Driver, 'first' | 'last'>): string => `${d.first} ${d.last}`;
export const openEntity = (kind: EntityKind, id: string): void => { hideCard(true); navigate(kind === 'team' && id === useApp.getState().game?.playerTeam ? 'auto' : ROUTE[kind], kind === 'team' && id === useApp.getState().game?.playerTeam ? undefined : id); };

// ───────────── Fichas ─────────────
const Head = ({ art, title, sub }: { art: ReactNode; title: ReactNode; sub: ReactNode }) => <header className="ficha-cab">{art}<div className="u-crece"><strong>{title}</strong><span>{sub}</span></div></header>;
function DriverCard({ s, id }: { s: GameState; id: string }) {
  const d = s.drivers[id];
  if (!d) return null;
  const v = query('visibleAttrs', (a) => a.visibleAttrs(s, id), null), row = s.season.drivers.find((r) => r.id === id), c = d.contract, team = c && s.teams[c.team];
  const A: [string, keyof Driver['attrs']][] = [['Clasificación', 'pace'], ['Ritmo de carrera', 'racePace'], ['Cuidado de goma', 'tyreMgmt'], ['Regularidad', 'consistency']];
  return (
    <>
      <Head art={<HelmetAvatar colors={d.helmet} seed={d.id} size={52} />} title={driverName(d)} sub={<><Flag c={d.nat} w={18} /> {ageAt(d.birth, s.date)} años{team ? ` · ${team.name}` : d.seriesTeam ? ` · ${d.series}, ${d.seriesTeam}` : d.series === 'FREE' ? ' · sin equipo' : ''}{d.number ? ` · nº ${d.number}` : ''}</>} />
      {v && <div className="ficha-atr"><RangeBar compact label="Nivel general" range={v.overall} />{A.map(([t, k]) => v.attrs[k] && <RangeBar key={k} compact label={t} range={v.attrs[k]!} />)}</div>}
      <Facts items={[...(row && row.perRound.length ? [['Campeonato', `${row.pos}.º, ${num(row.points)} puntos`] as [ReactNode, ReactNode]] : []), ...(c ? [['Contrato', `hasta ${c.until}`, dinero(c.salaryM) + ' por año'] as [ReactNode, ReactNode, ReactNode]] : []), ['En Fórmula 1', `${d.career.wins} ${d.career.wins === 1 ? 'victoria' : 'victorias'}`, `${d.career.podiums} podios en ${d.career.starts} carreras`], ...(team?.isPlayer ? [['Ánimo', `${Math.round(d.morale)} de 100`] as [ReactNode, ReactNode]] : [])]} />
    </>
  );
}
function TeamCard({ s, id }: { s: GameState; id: string }) {
  const t = s.teams[id];
  if (!t) return null;
  const row = s.season.teams.find((r) => r.id === id), rk = query('ranking', (a) => a.ranking(s), []), me = rk.findIndex((r) => r.team === id), rel = s.teams[s.playerTeam]!.relTeams[id];
  return (
    <>
      <Head art={<TeamMark team={t} size={52} />} title={t.name} sub={<><Flag c={t.nat} w={18} /> {t.base.city} · motor {s.puMakers[t.pu.pu]?.name ?? t.pu.pu}</>} />
      <Facts items={[...(row && row.perRound.length ? [['Constructores', <span key="p">{row.pos}.º, {num(row.points)} puntos</span>] as [ReactNode, ReactNode]] : []), ...(me >= 0 ? [['Auto', `${me + 1}.º más rápido`, rk[me]!.paceGapS > 0.005 ? `a ${num(rk[me]!.paceGapS, 2)} s por vuelta del mejor` : 'la referencia'] as [ReactNode, ReactNode, ReactNode]] : []), ...t.drivers.map((x, i) => [i ? '' : 'Pilotos', x && s.drivers[x] ? driverName(s.drivers[x]!) : 'butaca libre'] as [ReactNode, ReactNode]), ...(rel !== undefined && !t.isPlayer ? [['Relación con vos', rel > 25 ? 'buena' : rel < -25 ? 'mala' : 'neutra'] as [ReactNode, ReactNode]] : [])]} />
    </>
  );
}
function StaffCard({ s, id }: { s: GameState; id: string }) {
  const p = s.staff[id];
  if (!p) return null;
  const t = p.team ? s.teams[p.team] : undefined;
  return <><Head art={<PersonAvatar name={p.name} colors={t?.colors} size={52} />} title={p.name} sub={<><Flag c={p.nat} w={18} /> {label('staffRole', p.role)}{t ? ` · ${t.name}` : ' · libre'}</>} /><Facts items={[...(p.contract ? [['Contrato', `hasta ${p.contract.until}`, dinero(p.contract.salaryM) + ' por año'] as [ReactNode, ReactNode, ReactNode]] : []), ...(p.gardeningUntil ? [['Preaviso obligatorio', `hasta ${p.gardeningUntil}`] as [ReactNode, ReactNode]] : []), ...(t?.isPlayer ? [['Ánimo', `${Math.round(p.morale)} de 100`] as [ReactNode, ReactNode]] : [])]} /></>;
}
function CircuitCard({ s, id }: { s: GameState; id: string }) {
  const c = CIRCUIT_BY_ID[id], r = s.season.rounds.find((x) => x.circuit === id);
  if (!c) return null;
  return (
    <>
      <Head art={<TrackOutline id={id} size={64} stroke={4} />} title={c.name} sub={<><Flag c={c.nat} w={18} /> {c.city}, {countryName(c.nat)}{r ? ` · ${rangoFechas(r.dates[0], r.dates[1])}` : ''}</>} />
      <Facts items={[['Vuelta', `${num(c.lengthM / 1000, 3)} km`, `${c.laps} vueltas, ${c.corners} curvas`], ['Pole de referencia', tiempo(c.refPole)], ['Paradas habituales', num(c.typicalStops, c.typicalStops % 1 ? 1 : 0), `parar cuesta ${num(c.pitLossGreen, 1)} s`], ['Safety Car', `${Math.round(c.scProb * 10)} de cada 10`]]} />
    </>
  );
}
function PuCard({ s, id }: { s: GameState; id: string }) {
  const p = s.puMakers[id];
  return p ? <><Head art={<span className="ficha-ico"><Icono n="motor" size={30} /></span>} title={p.name} sub={<><Flag c={p.nat} w={18} /> {p.maker}</>} /><Facts items={[['Equipos', p.customers.map((t) => s.teams[t]?.name ?? t).join(', ')], ['Costo como cliente', dinero(p.costM), 'por temporada']]} /></> : null;
}
export function EntityCard({ kind, id }: { kind: EntityKind; id: string }) {
  const s = useApp((x) => x.game);
  if (!s) return null;
  return <div className="ficha">{kind === 'driver' ? <DriverCard s={s} id={id} /> : kind === 'team' ? <TeamCard s={s} id={id} /> : kind === 'staff' ? <StaffCard s={s} id={id} /> : kind === 'circuit' ? <CircuitCard s={s} id={id} /> : <PuCard s={s} id={id} />}</div>;
}

/** Al pie de la ficha: ponerlo al lado de uno de los tuyos. */
function CompareWith({ kind, id }: { kind: EntityKind; id: string }) {
  const s = useApp((x) => x.game), other = s && (kind === 'driver' || kind === 'team') ? rivalOf(s, kind, id) : null;
  if (!s || !other || (kind !== 'driver' && kind !== 'team')) return null;
  return <Button size="s" icon="cambiar" onClick={() => { hideCard(true); openCompare(kind, id, other); }}>Comparar con {kind === 'driver' ? s.drivers[other]?.last : s.teams[other]?.name}</Button>;
}

// ───────────── Capa flotante única ─────────────
interface CardState { at: DOMRect | null; kind: EntityKind; id: string; sheet: boolean }
const useCard = create<CardState>()(() => ({ at: null, kind: 'driver', id: '', sheet: false }));
let timer = 0;
const showCard = (el: Element, kind: EntityKind, id: string, delay: number): void => { clearTimeout(timer); timer = window.setTimeout(() => { if (el.isConnected) useCard.setState({ at: el.getBoundingClientRect(), kind, id, sheet: false }); }, delay); };
function hideCard(now = false): void { clearTimeout(timer); if (now) useCard.setState({ at: null, sheet: false }); else timer = window.setTimeout(() => useCard.setState({ at: null }), 140); }
/** Va una sola vez, en App. */
export function EntityLayer() {
  const { at, kind, id, sheet } = useCard(), ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!at || sheet) { if (el.matches(':popover-open')) el.hidePopover(); return; }
    if (!el.matches(':popover-open')) el.showPopover();
    const w = el.offsetWidth, h = el.offsetHeight, below = at.bottom + 8 + h < innerHeight - 8;
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, at.left - 12))}px`; el.style.top = `${below ? at.bottom + 8 : Math.max(8, at.top - h - 8)}px`;
  }, [at, kind, id, sheet]);
  useEffect(() => { const f = (e: Event): void => { if (!useCard.getState().sheet && !(e.target instanceof Node && ref.current?.contains(e.target))) hideCard(true); }; addEventListener('scroll', f, true); return () => removeEventListener('scroll', f, true); }, []);
  return (
    <>
      <div ref={ref} popover="manual" className="flotante ficha-caja" onPointerEnter={() => clearTimeout(timer)} onPointerLeave={() => hideCard()}>{at && !sheet && <><EntityCard kind={kind} id={id} /><CompareWith kind={kind} id={id} /></>}</div>
      <Modal open={sheet} onClose={() => hideCard(true)} label="Ficha" footer={<Button kind="primary" block onClick={() => openEntity(kind, id)}>Ver ficha completa</Button>}>{sheet && <><EntityCard kind={kind} id={id} /><CompareWith kind={kind} id={id} /></>}</Modal>
      <CompareLayer />
    </>
  );
}
/** Nombre con ficha. `children` reemplaza el texto (por ejemplo, avatar + nombre). */
export function EntityLink({ kind, id, children, className, plain }: { kind: EntityKind; id: string; children?: ReactNode; className?: string; /** sin subrayado: dentro de tablas y títulos */ plain?: boolean }) {
  const s = useApp((x) => x.game), mobile = useMobile(), inside = useContext(InButton);
  const text = children ?? (!s ? id : kind === 'driver' ? (s.drivers[id] ? driverName(s.drivers[id]!) : id) : kind === 'team' ? (s.teams[id]?.name ?? id) : kind === 'staff' ? (s.staff[id]?.name ?? id) : kind === 'circuit' ? (CIRCUIT_BY_ID[id]?.shortName ?? id) : (s.puMakers[id]?.name ?? id));
  if (inside) return <span className={className}>{text}</span>;
  return (
    <button type="button" className={cx('entidad', plain && 'entidad-lisa', className)} aria-haspopup={mobile ? 'dialog' : undefined}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') showCard(e.currentTarget, kind, id, 280); }} onPointerLeave={() => hideCard()}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) showCard(e.currentTarget, kind, id, 200); }} onBlur={() => hideCard()}
      onClick={(e) => { e.stopPropagation(); sfx('tap'); if (mobile) useCard.setState({ kind, id, sheet: true, at: null }); else openEntity(kind, id); }}>{text}</button>
  );
}
/** Casco o marca + nombre, listo para celdas de tabla. */
/** `sinLink`: en tablas donde tocar la fila elige, el nombre no se lleva el clic */
export function DriverCell({ id, sub, size = 26, sinLink }: { id: string; sub?: ReactNode; size?: number; sinLink?: boolean }) {
  const s = useApp((x) => x.game), d = s?.drivers[id], body = <>{d && <HelmetAvatar colors={d.helmet} seed={d.id} size={size} />}<span><span>{d ? driverName(d) : id}</span>{sub && <small>{sub}</small>}</span></>;
  return sinLink ? <span className="celda">{body}</span> : <EntityLink kind="driver" id={id} plain className="celda">{body}</EntityLink>;
}
export function TeamCell({ id, sub, size = 24 }: { id: string; sub?: ReactNode; size?: number }) {
  const t = useApp((x) => x.game)?.teams[id];
  return <EntityLink kind="team" id={id} plain className="celda">{t && <TeamMark team={t} size={size} />}<span><span>{t?.name ?? id}</span>{sub && <small>{sub}</small>}</span></EntityLink>;
}
