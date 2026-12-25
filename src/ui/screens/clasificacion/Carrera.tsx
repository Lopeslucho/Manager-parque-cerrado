/** Una carrera ya corrida: qué te pasó, por qué, y la clasificación completa. */
import { useMemo, useState } from 'react';
import type { GameState, RoundState, SessionCarResult, SessionKey } from '@core/types';
import { navigate } from '@app/router';
import { query } from '@app/api';
import { diferencia, num, tiempo, tiempoCarrera } from '@core/util/format';
import { fechaLarga } from '@core/util/dates';
import { Button, Causes, Columns, cx, DeltaValue, DriverCell, EmptyState, Flag, IconButton, Panel, PosBadge, Row, Screen, Segmented, Table, TeamDot, TrackOutline, TyreBadge, type Column } from '@ui/kit';
import { causa } from '../carrera/textos';
import { gpShort, mio, plural, raced, teamColor } from './comun';

const NOM: Partial<Record<SessionKey, string>> = { RACE: 'Carrera', SPRINT: 'Sprint', Q: 'Clasificación', SQ: 'Clasificación del sprint' };
const MOTIVO: Record<string, string> = { pace: 'el de atrás venía más rápido', badStop: 'para devolver el lugar perdido en boxes', title: 'por el campeonato', strategy: 'estaban en estrategias distintas' };
/** Lo que pidió cada muro por radio y si le hicieron caso: primero lo tuyo. */
function Ordenes({ s, r }: { s: GameState; r: RoundState }) {
  const res = r.results.RACE, l = [...(res?.orders ?? [])].sort((a, b) => Number(b.teamId === s.playerTeam) - Number(a.teamId === s.playerTeam) || a.lap - b.lap); if (!res || !l.length) return null;
  const who = (i: number): string => s.drivers[res.classification.find((c) => c.idx === i)?.driverId ?? '']?.last ?? '';
  return <Panel title="Órdenes de equipo" note="Lo que pidieron los muros por radio."><ul className="cla-ord">{l.slice(0, 8).map((o, i) => { const f = who(o.front), b = who(o.back); return <li key={i} className={cx(o.teamId === s.playerTeam && 'es-mia')}><time>V{o.lap}</time><TeamDot colors={s.teams[o.teamId]!.colors} /><p>{o.order === 'swap' ? <><b>{f}</b> {o.accepted ? (o.done ? 'dejó pasar' : 'aceptó dejar pasar') : 'se negó a dejar pasar'} a <b>{b}</b>{o.accepted && !o.done && ', pero el cambio nunca se hizo'}</> : o.order === 'hold' ? <>Mantener posiciones: <b>{f}</b> adelante, <b>{b}</b> atrás</> : <><b>{f}</b> y <b>{b}</b>, libres para pelear</>}.{o.order === 'swap' && o.reason && MOTIVO[o.reason] && <small>{MOTIVO[o.reason]![0]!.toUpperCase() + MOTIVO[o.reason]!.slice(1)}.</small>}</p></li>; })}</ul></Panel>;
}
/** Puesto de tus autos (y del ganador) en cada vuelta. */
function Vueltas({ s, cl }: { s: GameState; cl: SessionCarResult[] }) {
  const n = Math.max(...cl.map((c) => c.positions.length)), own = cl.filter((c) => c.teamId === s.playerTeam), W = 1000, H = 200, X = (k: number): number => (k / Math.max(1, n)) * W, Y = (p: number): number => 8 + ((p - 1) / (cl.length - 1 || 1)) * (H - 16), path = (c: SessionCarResult): string => [c.gridPos || cl.length, ...c.positions].map((p, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(p).toFixed(1)}`).join('');
  if (n < 3) return null;
  return <figure className="cla-vv"><svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Puesto de cada auto en cada vuelta">{cl.filter((c) => !own.includes(c)).map((c) => <path key={c.driverId} d={path(c)} style={{ stroke: teamColor(s.teams[c.teamId]!) }} />)}{own.map((c, i) => <path key={c.driverId} d={path(c)} className={cx('es-mia', i > 0 && 'es-dos')} />)}</svg><figcaption>{own.map((c, i) => <span key={c.driverId}><i className={cx('es-mia', i > 0 && 'es-dos')} />{s.drivers[c.driverId]!.last}: largó {c.gridPos ? `${c.gridPos}.º` : 'desde boxes'}, {c.status === 'finished' ? `llegó ${c.pos}.º` : `abandonó en la vuelta ${c.laps + 1}`}</span>)}</figcaption></figure>;
}
export function Carrera({ s, r }: { s: GameState; r: RoundState }) {
  const list = (['RACE', 'SPRINT', 'Q', 'SQ'] as const).filter((k) => r.results[k]), [k, setK] = useState<SessionKey>('RACE'), res = r.results[k] ?? r.results.RACE, all = raced(s).map((x) => x.r), at = all.findIndex((x) => x.round === r.round), prev = all[at - 1], next = all[at + 1], race = k === 'RACE' || k === 'SPRINT', me = mio(s);
  const why = query('explainRound', (a) => a.explainRound(s, r.round), []), cl = res?.classification ?? [], win = cl[0], mine = (r.results.RACE?.classification ?? []).filter((c) => c.teamId === me.id), stop = Math.min(...cl.flatMap((c) => c.pitTimes).filter((x) => x > 1.5)), fast = res?.fastest;
  const cols = useMemo<Column<SessionCarResult>[]>(() => [
    { key: 'pos', head: 'Pos.', w: 56, slot: 'lead', cell: (c) => <PosBadge pos={c.status === 'finished' ? c.pos : null} dnf={c.status !== 'finished'} />, sort: (c) => c.pos },
    { key: 'who', head: 'Piloto', slot: 'title', cell: (c) => <DriverCell id={c.driverId} />, sort: (c) => s.drivers[c.driverId]!.last },
    { key: 'team', head: 'Equipo', slot: 'sub', cell: (c) => <span className="cla-equipo"><TeamDot colors={s.teams[c.teamId]!.colors} /> {s.teams[c.teamId]!.name}</span> },
    ...(race ? [
      { key: 'gap', head: 'Tiempo', align: 'r' as const, slot: 'value' as const, cell: (c: SessionCarResult) => <span className="u-dato">{c.status !== 'finished' ? (c.dnfCause ? causa(c.dnfCause) : c.status === 'dsq' ? 'excluido' : c.status === 'dns' ? 'no largó' : `vuelta ${c.laps + 1}`) : c.pos === 1 ? tiempoCarrera(c.time) : c.lapsDown ? plural(c.lapsDown, 'vuelta', 'vueltas') : diferencia(c.gap)}</span> },
      { key: 'grid', head: 'Largó', align: 'r' as const, cell: (c: SessionCarResult) => (c.gridPos ? `${c.gridPos}.º` : 'boxes'), sort: (c: SessionCarResult) => c.gridPos || 99 },
      { key: 'd', head: 'Ganó', tip: 'Lugares ganados desde la largada', align: 'r' as const, cell: (c: SessionCarResult) => (c.status === 'finished' && c.gridPos ? <DeltaValue v={c.gridPos - c.pos} /> : <span className="u-3">–</span>), sort: (c: SessionCarResult) => (c.status === 'finished' ? (c.gridPos || cl.length) - c.pos : -99), desc: true },
      { key: 'tyre', head: 'Gomas', cell: (c: SessionCarResult) => <span className="cla-gomas">{c.stints.map((x, i) => <span key={i}><TyreBadge kind={x.kind} size={20} /><small className="u-dato">{x.to - x.from + 1}</small></span>)}</span> },
      { key: 'pit', head: 'Mejor parada', align: 'r' as const, cell: (c: SessionCarResult) => { const p = Math.min(...c.pitTimes.filter((x) => x > 1.5)); return Number.isFinite(p) ? <span className={cx('u-dato', p === stop && 'vt-mejor')}>{num(p, 2)}</span> : <span className="u-3">–</span>; }, sort: (c: SessionCarResult) => Math.min(...c.pitTimes.filter((x) => x > 1.5)) },
      { key: 'best', head: 'Mejor vuelta', align: 'r' as const, cell: (c: SessionCarResult) => (c.bestLap ? <span className={cx('u-dato', fast?.driverId === c.driverId && 'vt-mejor')}>{tiempo(c.bestLap)}</span> : '–'), sort: (c: SessionCarResult) => c.bestLap || 999 },
      { key: 'pts', head: 'Puntos', align: 'r' as const, cell: (c: SessionCarResult) => (c.points ? <b>{num(c.points)}</b> : <span className="u-3">0</span>), sort: (c: SessionCarResult) => c.points, desc: true },
    ] : [
      { key: 'best', head: 'Mejor vuelta', align: 'r' as const, slot: 'value' as const, cell: (c: SessionCarResult) => (c.bestLap ? <span className={cx('u-dato', c.pos === 1 && 'vt-mejor')}>{tiempo(c.bestLap)}</span> : 'sin tiempo'), sort: (c: SessionCarResult) => c.bestLap || 999 },
      ...[0, 1, 2].map((q): Column<SessionCarResult> => ({ key: `q${q}`, head: `Q${q + 1}`, align: 'r', cell: (c) => { const t = c.segmentTimes?.[q]; return t && t > 1 ? <span className="u-dato u-2">{tiempo(t)}</span> : <span className="u-3">–</span>; } })),
    ]),
  ], [s, res, race]);
  const pts = mine.reduce((a, c) => a + c.points, 0), best = [...mine].filter((c) => c.status === 'finished').sort((a, b) => a.pos - b.pos)[0];
  return (
    <Screen className="cla" title={gpShort(r)} lead={`${upperDate(r.dates[1])}. ${best ? `${s.drivers[best.driverId]!.last} llegó ${best.pos}.º y el equipo ${pts ? `sumó ${plural(pts, 'punto', 'puntos')}` : 'se fue sin puntos'}.` : mine.length ? 'Tus dos autos quedaron en el camino.' : ''}`}
      actions={<><IconButton icon="chevIzq" label={prev ? gpShort(prev) : 'No hay anterior'} disabled={!prev} onClick={() => prev && navigate('clasificacion', String(prev.round), { replace: true })} /><IconButton icon="chevDer" label={next ? gpShort(next) : 'No hay siguiente'} disabled={!next} onClick={() => next && navigate('clasificacion', String(next.round), { replace: true })} /><Button kind="ghost" icon="clasificacion" onClick={() => navigate('clasificacion', 'fechas')}>Todas las fechas</Button></>}>
      <Columns cols="minmax(0, 1.5fr) minmax(260px, 1fr)" gap={48}>
        <Panel strong title={why.length ? 'Por qué terminaste ahí' : 'Tu domingo, vuelta por vuelta'}>{why.length > 0 && <Causes items={why} />}<Vueltas s={s} cl={r.results.RACE?.classification ?? []} /></Panel>
        <div className="cla-podio"><TrackOutline id={r.circuit} size={150} />{(r.results.RACE?.classification ?? []).slice(0, 3).map((c) => <Row key={c.driverId} gap={12}><PosBadge pos={c.pos} size="l" /><DriverCell id={c.driverId} sub={s.teams[c.teamId]!.name} size={34} /></Row>)}<Row gap={8}><Flag c={r.nat} /><span className="u-2">{r.gpName}</span></Row></div>
      </Columns>
      <Panel title={NOM[k] ?? k} note={win && race && fast ? `Vuelta más rápida: ${s.drivers[fast.driverId]?.last}, ${tiempo(fast.time)}` : undefined} actions={list.length > 1 && <Segmented size="s" label="Sesión" value={k} onChange={setK} options={list.map((x) => ({ value: x, label: NOM[x]! }))} />}>
        <Table key={k} label={NOM[k] ?? k} rows={cl} cols={cols} rowKey={(c) => c.driverId} mine={(c) => c.teamId === me.id} muted={(c) => c.status !== 'finished' && c.teamId !== me.id} dense empty={<EmptyState title="No hay tiempos de esta sesión" />} />
      </Panel>
      <Ordenes s={s} r={r} />
    </Screen>
  );
}
const upperDate = (d: string): string => { const t = fechaLarga(d); return t.charAt(0).toUpperCase() + t.slice(1); };
