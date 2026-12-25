/** Los dos titulares frente a frente. Cada cabecera elige de quién se habla abajo. */
import type { Driver, GameState } from '@core/types';
import { num } from '@core/util/format';
import { navigate } from '@app/router';
import { cx, HelmetAvatar, Icono, sfx } from '@ui/kit';
import { animo, duelo, ROL_PILOTO } from './gente';
import { necesita, tranquilo } from './necesita';

function Cabeza({ s, d, on, side }: { s: GameState; d: Driver | undefined; on: boolean; side: 'izq' | 'der' }) {
  if (!d) return <button type="button" className={cx('pil-cab', `es-${side}`)} onClick={() => navigate('mercado', 'butacas')}><span className="pil-hueco"><Icono n="casco" size={34} /></span><span><strong>Butaca vacía</strong><small>Buscar un titular</small></span></button>;
  const n = necesita(s, d)[0], out = d.injury ? 'Lesionado' : null;
  return (
    <button type="button" className={cx('pil-cab', `es-${side}`, on && 'es-elegido')} aria-pressed={on} onClick={() => { sfx('tap'); navigate('pilotos', d.id); }}>
      <HelmetAvatar colors={d.helmet} seed={d.id} number={d.number} size={92} />
      <span><strong className="u-exp">{d.last}</strong><small>{ROL_PILOTO[d.contract?.role ?? ''] ?? 'Titular'}. {out ?? `Ánimo: ${animo(d.morale).toLowerCase()}`}</small>
        <em className={cx(n?.tone === 'bad' && 'u-mal', n?.tone === 'warn' && 'u-ojo')}>{n ? n.t : tranquilo(d)}</em></span>
    </button>
  );
}
function Renglon({ n, a, b, ta, tb, low }: { n: string; a: number | null; b: number | null; ta?: string; tb?: string; /** menos es mejor */ low?: boolean }) {
  const x = a ?? 0, y = b ?? 0, tot = low ? 0 : x + y, wa = a === null || b === null || x === y ? 0 : (low ? x < y : x > y) ? 1 : -1;
  const wd = (v: number): string => (low ? '0%' : `${tot ? Math.max(1.5, (v / tot) * 100) : 0}%`);
  return (
    <li className={cx(low && 'es-dato')}><b className={cx('u-dato', wa > 0 && 'es-gana')}>{a === null ? '–' : (ta ?? num(a))}</b>
      <span><small>{n}</small>{!low && <i aria-hidden><u className={cx(wa > 0 && 'es-gana')} style={{ width: wd(x) }} /><u className={cx(wa < 0 && 'es-gana')} style={{ width: wd(y) }} /></i>}</span>
      <b className={cx('u-dato', wa < 0 && 'es-gana')}>{b === null ? '–' : (tb ?? num(b))}</b></li>
  );
}
export function Duelo({ s, a, b, sel }: { s: GameState; a?: Driver; b?: Driver; sel: string }) {
  const x = a && b ? duelo(s, a.id, b.id) : null, y = a && b ? duelo(s, b.id, a.id) : null, o = (v: number | null): string | undefined => (v === null ? undefined : `${num(v)}.º`), av = (v: number | null): string | undefined => (v === null ? undefined : `${num(v, 1)}.º`);
  const fast = x && x.gap !== null && Math.abs(x.gap) >= 0.005 ? (x.gap < 0 ? a! : b!) : null;
  return (
    <section className="pil-duelo">
      <Cabeza s={s} d={a} on={a?.id === sel} side="izq" />
      <div className="pil-cara">
        {x && y && x.n > 0 ? <><ul>
          <Renglon n="Clasificación" a={x.q[0]} b={x.q[1]} /><Renglon n="Carrera" a={x.r[0]} b={x.r[1]} /><Renglon n="Puntos" a={x.points} b={y.points} /><Renglon n="Mejor llegada" a={x.best} b={y.best} ta={o(x.best)} tb={o(y.best)} low /><Renglon n="Llegada promedio" a={x.avg} b={y.avg} ta={av(x.avg)} tb={av(y.avg)} low />
        </ul><p>{fast ? <><b>{fast.last}</b> es {num(Math.abs(x.gap!), 2)} s más rápido los sábados.</> : 'Los sábados están empatados.'}</p></>
          : <p className="pil-nada">{a && b ? 'Todavía no corrieron juntos este año. Acá va a estar el mano a mano desde la primera clasificación.' : 'Falta uno de los dos.'}</p>}
      </div>
      <Cabeza s={s} d={b} on={b?.id === sel} side="der" />
    </section>
  );
}
