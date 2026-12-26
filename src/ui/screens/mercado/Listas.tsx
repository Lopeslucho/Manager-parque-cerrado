/** Buscar: pilotos por situación y staff por puesto, siempre contra lo que ya tenés. */
import { useMemo, useState } from 'react';
import type { GameApi, GameState, StaffRole } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { cx, DriverCell, EmptyState, EntityLink, Modal, PersonAvatar, RangeBar, Segmented, Select, Table, useCompact, type Column } from '@ui/kit';
import { bidFor, donde, edad, lower, nombre, plantel, plural, retiring, ROL, texto } from '../pilotos/gente';
import { Contra, contraQuien, FichaPiloto, FichaStaff, Ganas, mitad, nivelStaff, venceEn, visto } from './Ficha';

type M = ReturnType<GameApi['marketDrivers']>[number];
type S = ReturnType<GameApi['marketStaff']>[number];
type Vista = 'libres' | 'grilla' | 'juveniles' | 'todos';
const TOPES = [{ value: 0, label: 'Cualquier sueldo' }, ...[5, 10, 20, 40].map((v) => ({ value: v, label: `Hasta ${dinero(v, 0)}` }))];
export function Pilotos({ s, sel }: { s: GameState; sel?: string }) {
  const [v, setV] = useState<Vista>(() => { const d = sel ? s.drivers[sel] : null; return !d ? 'libres' : d.series === 'F2' || d.series === 'F3' ? 'juveniles' : 'todos'; }), [tope, setTope] = useState(0), compact = useCompact(), y = s.year + 1;
  const all = useMemo(() => query('marketDrivers', (a) => a.marketDrivers(s), [] as M[]).filter((m) => m.driver.contract?.team !== s.playerTeam), [s, s.date, s.market.negotiations.length, s.market.scouting.length]);
  const rows = useMemo(() => all.filter(({ driver: d, askSalaryM }) => (!tope || askSalaryM <= tope) && (v === 'todos' ? true : v === 'grilla' ? s.teamOrder.some((t) => s.teams[t]!.drivers.includes(d.id)) : v === 'juveniles' ? d.series === 'F2' || d.series === 'F3' : !d.nextContract && !retiring(s, d.id) && (!d.contract || d.contract.until < y) && d.series !== 'F3' && d.series !== 'F2')), [all, v, tope, s, y]);
  const mio = contraQuien(s), mv = mio ? mitad(visto(s, mio.id).overall) : undefined, d = sel ? s.drivers[sel] : null;
  const cols: Column<M>[] = [
    { key: 'n', head: 'Piloto', slot: 'title', cell: (r) => <DriverCell id={r.driver.id} sub={donde(s, r.driver)} />, sort: (r) => r.driver.last },
    { key: 'e', head: 'Edad', align: 'r', w: 64, slot: 'detail', cell: (r) => edad(s, r.driver), sort: (r) => edad(s, r.driver) },
    { key: 'l', head: mio ? `Contra ${mio.last}` : 'Nivel', tip: mio ? `Cuántos puntos de nivel le saca o le falta para llegar a ${mio.last}, con lo que sabemos hoy.` : 'Lo que sabemos hoy.', w: 210, desc: true, slot: 'sub', cell: (r) => (mv === undefined ? <RangeBar compact range={visto(s, r.driver.id).overall} /> : <Contra r={visto(s, r.driver.id).overall} mv={mv} />), sort: (r) => mitad(visto(s, r.driver.id).overall) },
    { key: 'c', head: 'Contrato', slot: 'detail', cell: (r) => (r.driver.nextContract ? `Va a ${s.teams[r.driver.nextContract.team]?.name}` : bidFor(s, r.driver.id) ? <span className="u-ojo">Con oferta</span> : venceEn(s, r.driver)), sort: (r) => r.driver.contract?.until ?? 0 },
    { key: 'i', head: 'Interés', desc: true, slot: 'detail', cell: (r) => <Ganas v={r.interest} why={d ? undefined : texto(r.reason)} />, sort: (r) => r.interest },
    { key: 's', head: 'Pediría', align: 'r', desc: true, slot: 'value', cell: (r) => dinero(r.askSalaryM), sort: (r) => r.askSalaryM },
  ];
  return (
    <div className={cx('mer-tablero', !d && 'es-entero')}>
      <section>
        <header className="mer-barra"><Segmented size="s" label="Qué pilotos ver" value={v} onChange={setV} options={[{ value: 'libres', label: 'Libres' }, { value: 'grilla', label: 'En la grilla' }, { value: 'juveniles', label: 'F2 y F3' }, { value: 'todos', label: 'Todos' }]} /><Select label="Tope de sueldo" value={tope} options={TOPES} onChange={setTope} /></header>
        <Table label="Pilotos" rows={rows} cols={d && !compact ? cols.filter((c) => c.key !== 'e' && c.key !== 'c') : cols} rowKey={(r) => r.driver.id} selected={sel} onRow={(r) => navigate('mercado', r.driver.id, { replace: !!sel })} max={24} initialSort={{ key: 'l', dir: -1 }} empty={<EmptyState icon="buscar" title="Nadie cumple con eso">Probá con otro tope de sueldo o mirá toda la grilla.</EmptyState>} />
        <p className="mer-leyenda">La raya del medio es quien tenés hoy. Cuanto más larga la barra, menos lo conocemos: se angosta cuando un ojeador lo sigue.</p>
      </section>
      {compact ? <Modal open={!!d} onClose={() => navigate('mercado', 'pilotos')} label={d ? nombre(d) : ''}>{d && <FichaPiloto key={d.id} s={s} d={d} />}</Modal> : d && <aside className="mer-lado"><FichaPiloto key={d.id} s={s} d={d} onClose={() => navigate('mercado', 'pilotos')} /></aside>}
    </div>
  );
}

const PUESTOS = (Object.keys(ROL) as StaffRole[]).filter((r) => r !== 'teamPrincipal');
export function Personal({ s, sel, rol }: { s: GameState; sel?: string; rol?: string }) {
  const t = s.teams[s.playerTeam]!, p = sel ? s.staff[sel] : null, vacante = PUESTOS.find((r) => (r !== 'headPU' || t.pu.works) && !plantel(s, t, r).length), [r, setR] = useState<StaffRole>((rol && rol in ROL ? rol : p && p.role !== 'teamPrincipal' ? p.role : (vacante ?? 'technicalDirector')) as StaffRole), compact = useCompact();
  const hoy = plantel(s, t, r), ref = hoy.length ? Math.min(...hoy.map((x) => mitad(nivelStaff(x)))) : undefined, rows = useMemo(() => query('marketStaff', (a) => a.marketStaff(s, r), [] as S[]).filter((m) => m.staff.team !== s.playerTeam), [s, s.date, r, s.market.negotiations.length]);
  const cols: Column<S>[] = [
    { key: 'n', head: 'Nombre', slot: 'title', cell: (m) => <EntityLink kind="staff" id={m.staff.id} plain className="celda"><PersonAvatar name={m.staff.name} colors={m.staff.team ? s.teams[m.staff.team]?.colors : undefined} size={26} /><span><span>{m.staff.name}</span><small>{m.staff.team ? s.teams[m.staff.team]?.name : 'Libre'}</small></span></EntityLink>, sort: (m) => m.staff.name },
    { key: 'l', head: hoy.length ? 'Contra quien tenés' : 'Nivel para el puesto', desc: true, w: 210, slot: 'sub', tip: hoy.length ? 'Cuánto más o menos hace por el equipo que quien ocupa hoy el puesto.' : 'Hoy el puesto está vacante.', cell: (m) => (ref === undefined ? <RangeBar compact range={nivelStaff(m.staff)} /> : <Contra r={nivelStaff(m.staff)} mv={ref} />), sort: (m) => mitad(nivelStaff(m.staff)) },
    { key: 'c', head: 'Contrato', slot: 'detail', cell: (m) => (m.staff.next ? `Va a ${s.teams[m.staff.next.team]?.name}` : m.staff.gardeningUntil && m.staff.gardeningUntil > s.date ? `Con preaviso hasta ${fechaCorta(m.staff.gardeningUntil)}` : m.staff.team && m.staff.contract ? `Hasta ${m.staff.contract.until}` : 'Libre'), sort: (m) => m.staff.contract?.until ?? 0 },
    { key: 'i', head: 'Interés', desc: true, slot: 'detail', cell: (m) => <Ganas v={m.interest} />, sort: (m) => m.interest },
    { key: 's', head: 'Pediría', align: 'r', desc: true, slot: 'value', cell: (m) => dinero(m.askSalaryM), sort: (m) => m.askSalaryM },
  ];
  const ya = rows.filter((m) => !m.staff.team && !m.staff.next && !(m.staff.gardeningUntil && m.staff.gardeningUntil > s.date)).length;
  return (
    <div className={cx('mer-tablero', !p && 'es-entero')}>
      <section>
        <header className="mer-barra"><Select label="Puesto" value={r} onChange={(x) => { setR(x); navigate('mercado', `personal:${x}`, { replace: true }); }} options={PUESTOS.map((x) => { const k = plantel(s, t, x).length; return { value: x, label: ROL[x], sub: k ? undefined : x === 'headPU' && !t.pu.works ? 'Sólo con motor propio' : 'Vacante' }; })} />
          <p>{hoy.length ? <>Hoy en ese puesto: {hoy.map((h, i) => <span key={h.id}>{i ? ' y ' : ''}<EntityLink kind="staff" id={h.id} /></span>)}.</> : 'Hoy ese puesto lo cubre un interino.'}</p></header>
        <Table label={`Gente para ${lower(ROL[r])}`} rows={rows} cols={p && !compact ? cols.filter((c) => c.key !== 'c') : cols} rowKey={(m) => m.staff.id} selected={sel} onRow={(m) => navigate('mercado', m.staff.id, { replace: !!sel })} max={24} initialSort={{ key: 'l', dir: -1 }} empty={<EmptyState icon="buscar" title="Nadie disponible para ese puesto">El mercado de técnicos se renueva todos los meses.</EmptyState>} />
        <p className="mer-leyenda">Quien viene de otro equipo cumple un preaviso obligatorio antes de sumarse. {ya ? `${plural(ya, 'persona está libre y puede', 'personas están libres y pueden')} arrancar ya.` : 'Hoy no hay nadie libre para este puesto.'}</p>
      </section>
      {compact ? <Modal open={!!p} onClose={() => navigate('mercado', `personal:${r}`)} label={p?.name ?? ''}>{p && <FichaStaff key={p.id} s={s} p={p} />}</Modal> : p && <aside className="mer-lado"><FichaStaff key={p.id} s={s} p={p} onClose={() => navigate('mercado', `personal:${r}`)} /></aside>}
    </div>
  );
}
