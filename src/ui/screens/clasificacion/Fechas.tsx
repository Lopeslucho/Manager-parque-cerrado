/** Fecha por fecha: todo el año en una grilla. Se lee de un golpe quién suma siempre y quién se cayó. */
import { useMemo, useState } from 'react';
import type { GameState, SessionCarResult } from '@core/types';
import { navigate } from '@app/router';
import { num } from '@core/util/format';
import { fechaCorta } from '@core/util/dates';
import { cx, EntityLink, Flag, Panel, Segmented, TeamDot, Tip } from '@ui/kit';
import { gpShort, mio, raced } from './comun';

type Modo = 'llega' | 'larga' | 'puntos';
export function Fechas({ s }: { s: GameState }) {
  const [m, setM] = useState<Modo>('llega'), me = mio(s), R = s.season.rounds, done = raced(s).length;
  const by = useMemo(() => R.map((r) => new Map<string, SessionCarResult>((r.results.RACE?.classification ?? []).map((c) => [c.driverId, c]))), [s, s.date]);
  const cell = (id: string, i: number): { t: string; k: string; tip: string } | null => {
    const r = R[i]!, c = by[i]!.get(id), pts = s.season.drivers.find((x) => x.id === id)?.perRound[i] ?? 0, sp = r.results.SPRINT?.classification.find((x) => x.driverId === id); if (!r.results.RACE) return null; if (!c) return { t: '', k: 'no', tip: `${gpShort(r)}: no corrió` };
    const out = c.status !== 'finished', tip = `${gpShort(r)}: largó ${c.gridPos || 'desde boxes'}${c.gridPos ? '.º' : ''}, ${out ? 'abandonó' : `llegó ${c.pos}.º`}${sp ? `, sprint ${sp.pos}.º` : ''}. ${num(pts)} puntos`;
    if (m === 'puntos') return { t: pts ? num(pts) : '0', k: pts >= 25 ? 'p1' : pts >= 15 ? 'p3' : pts ? 'pt' : 'z', tip };
    if (m === 'larga') return { t: c.gridPos ? String(c.gridPos) : 'Bx', k: c.gridPos === 1 ? 'p1' : c.gridPos && c.gridPos <= 3 ? 'p3' : c.gridPos && c.gridPos <= 10 ? 'pt' : 'z', tip };
    return { t: c.status === 'dsq' ? 'Ex' : out ? 'Ab' : String(c.pos), k: out ? 'ab' : c.pos === 1 ? 'p1' : c.pos <= 3 ? 'p3' : c.points > 0 ? 'pt' : 'z', tip };
  };
  return (
    <Panel strong title={done ? `${done} de ${R.filter((r) => r.status !== 'cancelled').length} fechas corridas` : 'Todavía no se corrió'} note="Tocá una bandera para abrir la carrera." actions={<Segmented size="s" label="Qué mostrar" value={m} onChange={setM} options={[{ value: 'llega', label: 'Llegada' }, { value: 'larga', label: 'Largada' }, { value: 'puntos', label: 'Puntos' }]} />}>
      <div className="cla-matriz u-scroll"><table>
        <caption className="u-oculto">Resultados por piloto y por fecha</caption>
        <thead><tr><th scope="col">Piloto</th>{R.map((r) => <th key={r.round} scope="col" className={cx(!r.results.RACE && 'es-falta', r.sprint && 'es-sprint')}><Tip text={`${gpShort(r)}, ${fechaCorta(r.dates[1])}${r.sprint ? '. Con sprint' : ''}`}><button type="button" aria-label={gpShort(r)} aria-disabled={!r.results.RACE || undefined} onClick={() => (r.results.RACE ? navigate('clasificacion', String(r.round)) : navigate('calendario', String(r.round)))}><Flag c={r.nat} w={18} /></button></Tip></th>)}<th scope="col">Total</th></tr></thead>
        <tbody>{s.season.drivers.map((row) => { const d = s.drivers[row.id]!, t = s.teams[d.contract?.team ?? '']; return (
          <tr key={row.id} className={cx(me.drivers.includes(row.id) && 'es-mia')}><th scope="row"><span><b className="u-dato u-3">{row.pos}</b>{t && <TeamDot colors={t.colors} />}<EntityLink kind="driver" id={row.id} plain>{d.last}</EntityLink></span></th>
            {R.map((r, i) => { const c = cell(row.id, i); return <td key={r.round} className={cx('u-dato', c && `k-${c.k}`)} title={c?.tip}>{c?.t}</td>; })}<td className="u-dato es-total">{num(row.points)}</td></tr>); })}</tbody>
      </table></div>
      <ul className="cla-claves"><li><i className="k-p1">1</i>{m === 'puntos' ? '25 o más' : 'Primero'}</li><li><i className="k-p3">3</i>{m === 'puntos' ? '15 o más' : 'Entre los tres'}</li><li><i className="k-pt">8</i>{m === 'larga' ? 'Entre los diez' : 'Sumó'}</li><li><i className="k-z">14</i>{m === 'larga' ? 'Del 11.º para atrás' : 'Sin puntos'}</li>{m === 'llega' && <li><i className="k-ab">Ab</i>Abandono</li>}<li><i className="es-spr" />Fin de semana con sprint</li></ul>
    </Panel>
  );
}
