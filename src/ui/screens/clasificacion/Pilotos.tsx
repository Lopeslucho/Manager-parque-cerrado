/** Pilotos: quién pelea el título y dónde están los tuyos. */
import { useMemo } from 'react';
import type { GameState, StandingRow } from '@core/types';
import { num } from '@core/util/format';
import { cx, DriverCell, LineChart, Panel, PosBadge, Table, TeamDot, type Column } from '@ui/kit';
import { chance, gpShort, history, leftPoints, lista, mio, outlook, raced, teamColor } from './comun';

/** Las últimas fechas en miniatura: puesto de llegada, o la marca de abandono. */
export function Racha({ s, id, n = 5 }: { s: GameState; id: string; n?: number }) {
  return <span className="cla-racha">{raced(s).slice(-n).map(({ r }) => { const c = r.results.RACE!.classification.find((x) => x.driverId === id); return <i key={r.round} className={cx('u-dato', c && c.status === 'finished' && (c.pos <= 3 ? 'es-podio' : c.points > 0 && 'es-punto'))} title={`${gpShort(r)}: ${!c ? 'no corrió' : c.status === 'finished' ? `${c.pos}.º` : 'abandonó'}`}>{!c ? '·' : c.status === 'finished' ? c.pos : 'Ab'}</i>; })}</span>;
}
export function Pilotos({ s }: { s: GameState }) {
  const me = mio(s), rows = s.season.drivers, lead = rows[0], left = leftPoints(s, 'drivers'), o = useMemo(() => outlook(s, 'drivers'), [s, s.date, rows]), h = useMemo(() => history(s, 'drivers'), [s, s.date, rows]);
  const own = rows.filter((r) => me.drivers.includes(r.id)), alive = lead ? rows.filter((r) => r.points + left >= lead.points) : [], title = o ? rows.filter((r) => (o.p[r.id]?.[0] ?? 0) > 0.03) : [];
  const show = [...new Set([...rows.slice(0, 3).map((r) => r.id), ...(own[0] ? [own[0].id] : [])])], x = useMemo(() => h.rounds.map((_, k) => k + 1), [h]);
  const series = useMemo(() => show.map((id) => { const d = s.drivers[id]!, t = s.teams[d.contract?.team ?? ''], mia = me.drivers.includes(id); return { label: d.last, color: mia ? 'var(--equipo-texto)' : t ? teamColor(t) : 'var(--txt-2)', values: h.pts[id]!.map((p, k) => p - Math.max(...rows.map((r) => h.pts[r.id]![k]!))), width: mia ? 3 : 2 }; }), [h, show.join()]);
  const cols = useMemo<Column<StandingRow>[]>(() => [
    { key: 'pos', head: 'Pos.', w: 56, slot: 'lead', cell: (r) => <PosBadge pos={r.pos} />, sort: (r) => r.pos },
    { key: 'who', head: 'Piloto', slot: 'title', cell: (r) => <DriverCell id={r.id} />, sort: (r) => s.drivers[r.id]!.last },
    { key: 'team', head: 'Equipo', slot: 'sub', cell: (r) => { const t = s.teams[s.drivers[r.id]!.contract?.team ?? '']; return t ? <span className="cla-equipo"><TeamDot colors={t.colors} /> {t.name}</span> : '–'; } },
    { key: 'pts', head: 'Puntos', align: 'r', slot: 'value', cell: (r) => <b>{num(r.points)}</b>, sort: (r) => r.points, desc: true },
    { key: 'gap', head: 'Del líder', align: 'r', cell: (r) => (r.pos === 1 ? '–' : `−${num((lead?.points ?? 0) - r.points)}`), sort: (r) => -r.points },
    { key: 'w', head: 'Ganó', tip: 'Carreras ganadas', align: 'r', cell: (r) => r.wins || <span className="u-3">0</span>, sort: (r) => r.wins, desc: true },
    { key: 'p', head: 'Podios', align: 'r', cell: (r) => r.podiums || <span className="u-3">0</span>, sort: (r) => r.podiums, desc: true },
    { key: 'q', head: 'Poles', align: 'r', cell: (r) => r.poles || <span className="u-3">0</span>, sort: (r) => r.poles, desc: true },
    { key: 'last', head: 'Últimas cinco', cell: (r) => <Racha s={s} id={r.id} /> },
    { key: 'title', head: 'Campeón', tip: 'Si lo que falta se parece a las últimas fechas', cell: (r) => { const p = o?.p[r.id]?.[0] ?? 0; return !o ? <span className="u-3">–</span> : r.points + left < (lead?.points ?? 0) ? <span className="u-3">ya no puede</span> : p < 0.005 ? <span className="u-3">casi imposible</span> : chance(p); }, sort: (r) => o?.p[r.id]?.[0] ?? 0, desc: true },
  ], [s, rows, o, left]);
  const names = title.map((r) => s.drivers[r.id]!.last);
  return <>
    <Panel strong title={!lead?.points ? 'Todavía no se corrió' : alive.length === 1 ? `${s.drivers[lead.id]!.last} ya es campeón` : names.length > 1 ? `El título lo pelean ${lista(names)}` : `${names[0] ?? s.drivers[lead.id]!.last} va camino al título`} note={lead?.points ? `Por matemática pura todavía pueden ${alive.length}. Quedan ${left} puntos por piloto.` : undefined}>
      {x.length > 1 && <LineChart label="Distancia al líder del campeonato después de cada fecha" x={x} series={series} height={230} fmtX={(v) => gpShort(h.rounds[v - 1] ?? h.rounds[0]!)} fmtY={(v) => (v === 0 ? 'líder' : `−${num(-v)}`)} range={[null, 0]} />}
    </Panel>
    <Panel title="Todos los pilotos"><Table label="Campeonato de pilotos" rows={rows} cols={cols} rowKey={(r) => r.id} mine={(r) => me.drivers.includes(r.id)} dense /></Panel>
  </>;
}
