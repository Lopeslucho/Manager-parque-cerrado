/** La escalera de los récords: a quién tiene adelante cada uno de los que todavía corren. */
import { useMemo, useState, type CSSProperties } from 'react';
import { circuitWinners, driverRanking, recordHolder, teamRanking } from '@core/mgmt/api';
import { CIRCUIT_BY_ID, HISTORY, type RecordKey } from '@core/data';
import type { CircuitId, GameState } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { num, tiempo } from '@core/util/format';
import { Button, cx, EntityLink, Flag, Panel, Segmented, Select } from '@ui/kit';
import { plural } from '../clasificacion/comun';

const QUE: Record<string, [string, string, string]> = { wins: ['Victorias', 'victoria', 'victorias'], podiums: ['Podios', 'podio', 'podios'], poles: ['Poles', 'pole', 'poles'], titles: ['Títulos', 'título', 'títulos'], fastestLaps: ['Vueltas rápidas', 'vuelta rápida', 'vueltas rápidas'], points: ['Puntos', 'punto', 'puntos'], starts: ['Largadas', 'largada', 'largadas'] };
export function Records({ s }: { s: GameState }) {
  const [k, setK] = useState<RecordKey>('wins'), [who, setWho] = useState<'d' | 't'>('d'), [cir, setCir] = useState<CircuitId>(s.season.rounds[s.season.current]?.circuit ?? s.season.rounds[0]?.circuit ?? 'monaco'), [cu, setCu] = useState(() => diffDays('2026-01-01', s.date) % HISTORY.curiosities.length);
  const all = useMemo(() => (who === 'd' ? driverRanking(s, k, 400) : teamRanking(s, k, 60)), [s, s.date, k, who]), mine = who === 'd' ? (s.manager.unemployed ? [] : s.teams[s.playerTeam]!.drivers.filter(Boolean) as string[]) : s.manager.unemployed ? [] : [s.playerTeam], show = all.filter((r, i) => i < 15 || (r.id && mine.includes(r.id))), top = all[0]?.value ?? 1, W = QUE[k]!;
  const caza = all.filter((r) => r.active && r.id).map((r) => ({ r, up: [...all].reverse().find((x) => x.value > r.value && x.pos < r.pos) })).filter((x) => x.up && x.up.value - x.r.value <= Math.max(3, top * 0.12)).sort((a, b) => Number(mine.includes(b.r.id!)) - Number(mine.includes(a.r.id!)) || a.r.pos - b.r.pos).slice(0, 7);
  const prop = Object.entries(s.records).filter(([, v]) => v.date).sort((a, b) => b[1].date.localeCompare(a[1].date)), nice = (q: string, v: number): [string, string] | null => { const [t, id] = q.split(':') as [string, string | undefined], c = id ? CIRCUIT_BY_ID[id]?.shortName ?? id : ''; return t === 'lap' ? [`Récord de vuelta en ${c}`, tiempo(v)] : t === 'pitstop' ? ['Parada más rápida', `${num(v, 2)} s`] : t === 'youngest' ? ['Ganador más joven', `${Math.floor(v / 365.25)} años`] : t === 'oldest' ? ['Ganador de más edad', `${Math.floor(v / 365.25)} años`] : t === 'winFrom' ? ['Victoria desde más atrás', `largó ${v}.º`] : q === 'season:wins' ? ['Más victorias en un año', String(v)] : q === 'season:points' ? ['Más puntos en un año', num(v)] : null; }, own = prop.map(([q, v]) => ({ q, v, t: nice(q, v.value) })).filter((x) => x.t).slice(0, 8), G = circuitWinners(s, cir).slice(0, 12), C = HISTORY.curiosities[cu]!;
  return (
    <div className="his-rec">
      <div className="his-filtros"><Segmented label="De quién" value={who} onChange={setWho} options={[{ value: 'd', label: 'Pilotos' }, { value: 't', label: 'Equipos' }]} /><Segmented label="Qué récord" value={k} onChange={setK} options={(Object.keys(QUE) as RecordKey[]).map((x) => ({ value: x, label: QUE[x]![0] }))} /></div>
      <div className="his-dos">
        <ol className="his-esc">{show.map((r, i) => { const me = !!r.id && mine.includes(r.id), gap = i > 0 && r.pos - show[i - 1]!.pos > 1; return <li key={`${r.name}${r.pos}`} className={cx(r.active && 'es-activo', me && 'es-mio', gap && 'es-salto')}><b>{r.pos}</b><Flag c={r.nat} w={18} /><span>{r.id && (who === 'd' ? s.drivers[r.id] : s.teams[r.id]) ? <EntityLink kind={who === 'd' ? 'driver' : 'team'} id={r.id} /> : r.name}</span><i><u style={{ width: `${(r.value / top) * 100}%` } as CSSProperties} /></i><em>{num(r.value, r.value % 1 ? 1 : 0)}</em></li>; })}</ol>
        <div className="his-col">
          <Panel strong title="A punto de pasar a alguien">{caza.length ? <ul className="his-caza">{caza.map(({ r, up }) => <li key={r.id} className={cx(mine.includes(r.id!) && 'es-mio')}><p>A <b>{who === 'd' ? s.drivers[r.id!]?.last ?? r.name : r.name}</b> le {up!.value - r.value + 1 <= 1 ? 'falta' : 'faltan'} {plural(Math.floor(up!.value - r.value) + 1, W[1], W[2])} para pasar a {up!.name}.</p><small>Quedaría {Math.max(1, up!.pos)}.º en la historia</small></li>)}</ul> : <p className="u-2">Nadie tiene a otro al alcance en esta lista.</p>}</Panel>
          <Panel title="Caídos en tu partida" note="Marcas que se rompieron desde que empezaste.">{own.length ? <ul className="his-rotos">{own.map((x) => <li key={x.q}><span>{x.t![0]}</span><b>{x.t![1]}</b><small>{recordHolder(s, x.v.holder)}, {fechaCorta(x.v.date)} de {x.v.date.slice(0, 4)}</small></li>)}</ul> : <p className="u-2">Todavía ninguno.</p>}</Panel>
        </div>
      </div>
      <div className="his-dos">
        <Panel title="Quién ganó en" actions={<Select label="Circuito" value={cir} onChange={setCir} options={s.season.rounds.map((r) => ({ value: r.circuit, label: CIRCUIT_BY_ID[r.circuit]?.shortName ?? r.circuit }))} />}>{G.length ? <ul className="his-gan">{G.map((g, i) => <li key={`${g.year}${i}`}><b>{g.year}</b><span>{g.driver}</span><em>{g.constructor}</em></li>)}</ul> : <p className="u-2">Nunca se corrió acá. El primer ganador va a ser de tu época.</p>}</Panel>
        <Panel title={C.title} note={C.note} actions={<Button size="s" kind="ghost" onClick={() => setCu((cu + 1) % HISTORY.curiosities.length)}>Otro dato</Button>}><ol className="his-cur">{C.top.map((x, i) => <li key={i}><b>{typeof x.value === 'number' ? num(x.value, x.value % 1 ? 3 : 0) : String(x.value)}{C.unit ? ` ${C.unit}` : ''}</b><span>{x.name}{x.detail && <small>{x.detail}</small>}</span></li>)}</ol></Panel>
      </div>
    </div>
  );
}
