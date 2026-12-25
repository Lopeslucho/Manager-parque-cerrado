/** La escalera hacia la F1: cada juvenil en su escalón, con lo que junta para la superlicencia. Y el plan año por año. */
import type { Driver, GameState } from '@core/types';
import { cx, HelmetAvatar, sfx } from '@ui/kit';
import { edad } from '../pilotos/gente';
import { camino, campania, escalon, ESCALON, META, puntos, siTermina } from './datos';

function Tarjeta({ s, d, sel, onPick }: { s: GameState; d: Driver; sel: boolean; onPick: () => void }) {
  const c = campania(s, d), p = puntos(s, d), q = siTermina(s, d), w = (n: number): string => `${Math.min(100, (n / META) * 100)}%`;
  return (
    <button type="button" aria-pressed={sel} className={cx('aca-tarj', sel && 'es-elegida')} onClick={() => { sfx('tap'); onPick(); }}>
      <HelmetAvatar colors={d.helmet} seed={d.id} size={38} /><span><b>{d.first} {d.last}</b><small>{edad(s, d)} años{c ? `. ${c.pos}.º en ${d.series}` : d.contract?.role === 'reserve' ? '. Reserva' : ''}</small></span>
      <span className="aca-sl" title={`${p} puntos de superlicencia${q ? `; ${p + q} si termina así` : ''}`}><i><u style={{ width: w(p) }} />{q > 0 && <s style={{ left: w(p), width: `calc(${w(Math.min(META, p + q))} - ${w(p)})` }} />}</i><em className="u-dato">{p >= META ? 'Superlicencia' : `${p}${q ? ` + ${q}` : ''} de ${META}`}</em></span>
    </button>
  );
}
export function Escalera({ s, l, sel, onPick }: { s: GameState; l: Driver[]; sel?: string; onPick: (id: string) => void }) {
  return <ol className="aca-escalera">{ESCALON.map((e, i) => { const q = l.filter((d) => escalon(s, d) === e.id); return <li key={e.id} style={{ '--i': i } as React.CSSProperties}><header><h3>{e.n}</h3><small>{e.sub}</small></header>{q.length ? q.map((d) => <Tarjeta key={d.id} s={s} d={d} sel={d.id === sel} onPick={() => onPick(d.id)} />) : <p>{e.vacio}</p>}</li>; })}</ol>;
}
export function Camino({ s, l, sel, onPick }: { s: GameState; l: Driver[]; sel?: string; onPick: (id: string) => void }) {
  const ys = [0, 1, 2, 3].map((i) => s.year + i);
  return (
    <div className="aca-camino"><div className="aca-c-cab" aria-hidden><span />{ys.map((y) => <b key={y}>{y}</b>)}</div>
      <ul>{l.map((d) => <li key={d.id} className={cx(d.id === sel && 'es-elegida')}><button type="button" onClick={() => { sfx('tap'); onPick(d.id); }}><span className="aca-c-quien"><HelmetAvatar colors={d.helmet} seed={d.id} size={26} /><b>{d.last}</b></span>{camino(s, d).map((p) => <span key={p.year} className={cx('aca-paso', `es-${p.k}`, !p.cierto && 'es-idea')}><b>{p.t}</b><small>{p.sub}</small>{p.vence && <em>vence su contrato</em>}</span>)}</button></li>)}</ul>
      <p className="u-chico u-2">Con relleno, lo que está firmado o reservado. Con borde, el paso que hoy parece lógico: cambia con los resultados.</p></div>
  );
}
