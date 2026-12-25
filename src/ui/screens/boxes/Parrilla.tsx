/** Cada parada del año es un punto. Una fila por equipo, del más rápido al más lento, y carrera por carrera la tuya contra el resto. */
import type { GameState } from '@core/types';
import { num } from '@core/util/format';
import { CIRCUIT_BY_ID } from '@core/data';
import { cx, Flag, TeamMark, Tip } from '@ui/kit';
import { gpShort } from '../auto/comun';
import { corridas, mediana, MALA, paradas, type Fila } from './datos';

const LO = 1.9, HI = 3.0, X = (t: number): number => Math.max(0, Math.min(100, ((t - LO) / (HI - LO)) * 100)), seg = (t: number): string => num(t, 2);
export function Parrilla({ s, rows }: { s: GameState; rows: Fila[] }) {
  return (
    <div className="box-parr">
      <div className="box-p-cab" aria-hidden><span /><div>{[2, 2.2, 2.4, 2.6, 2.8].map((t) => <small key={t} style={{ left: `${X(t)}%` }}>{num(t, 1)}</small>)}</div><span>Malas</span><span>Típica</span></div>
      <ol>{rows.map((r, i) => { const me = r.id === s.playerTeam, t = s.teams[r.id]!; return (
        <li key={r.id} className={cx(me && 'es-mio')} style={{ '--c': t.colors.primary } as React.CSSProperties}>
          <span className="box-eq"><b className="u-dato">{i + 1}</b><TeamMark team={t} size={22} /><span>{t.name}</span></span>
          <div className="box-via">{[2, 2.2, 2.4, 2.6, 2.8].map((x) => <u key={x} style={{ left: `${X(x)}%` }} />)}{r.l.filter((p) => p.t < MALA).map((p, j) => <i key={j} title={`${gpShort(p.r)}: ${seg(p.t)} s`} style={{ left: `${X(p.t)}%` }} />)}{r.tipica > 0 && <s style={{ left: `${X(r.tipica)}%` }} />}</div>
          <Tip text={r.malas ? r.l.filter((p) => p.t >= MALA).map((p) => `${gpShort(p.r)}, ${seg(p.t)} s`).join('. ') : 'Ninguna parada mala'}><span className={cx('box-malas u-dato', r.malas > 0 && 'es-si')}>{r.malas ? `${r.malas} de ${r.l.length}` : 'ninguna'}</span></Tip>
          <b className="box-tip u-dato">{r.tipica ? `${seg(r.tipica)} s` : '–'}</b>
        </li>); })}</ol>
      <p className="u-chico u-2">Cada punto es una parada en carrera, en segundos con el auto detenido. La línea marca la típica. Mala es de {num(MALA, 1)} s para arriba.</p>
    </div>
  );
}
export function Carreras({ s }: { s: GameState }) {
  const rs = corridas(s), mine = paradas(s, s.playerTeam), top = 3.1, Y = (t: number): number => Math.max(0, Math.min(100, ((top - t) / (top - LO)) * 100));
  return (
    <div className="box-carr"><div className="box-c-eje" aria-hidden>{[2, 2.4, 2.8].map((t) => <small key={t} style={{ top: `${Y(t)}%` }}>{num(t, 1)} s</small>)}</div>
      <ol>{rs.map((r) => { const l = mine.filter((p) => p.r.round === r.round), all = mediana(s.teamOrder.flatMap((id) => paradas(s, id).filter((p) => p.r.round === r.round).map((p) => p.t))); return (
        <li key={r.round}><Tip text={`${gpShort(r)}: ${l.length ? l.map((p) => `${seg(p.t)} s`).join(', ') : 'sin paradas'}. Típica de la parrilla: ${seg(all)} s`}><div className="box-c-via">{all > 0 && <s style={{ top: `${Y(all)}%` }} />}{l.map((p, i) => <i key={i} className={cx(p.t >= MALA && 'es-mala')} style={{ top: `${p.t >= MALA ? 0 : Y(p.t)}%`, marginLeft: `${(i - (l.length - 1) / 2) * 7}px` }} />)}</div></Tip><Flag c={CIRCUIT_BY_ID[r.circuit]?.nat} w={18} /></li>); })}</ol>
      <p className="u-chico u-2"><i /> tus paradas <s /> la típica de los once en esa carrera <i className="es-mala" /> parada mala</p></div>
  );
}
