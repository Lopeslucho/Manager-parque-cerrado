/** Libro: cómo se llegó de la caja del 1 de enero a la de hoy, escalón por escalón. */
import { useMemo } from 'react';
import type { GameState, LedgerCat } from '@core/types';
import { navigate } from '@app/router';
import { dinero } from '@core/util/format';
import { fechaCorta } from '@core/util/dates';
import { cx, EmptyState, Panel, say } from '@ui/kit';
import { mio, plural } from '../clasificacion/comun';
import { ENTRA, entradas, RUBRO, SALE, total } from './cuentas';

const M = (v: number): string => dinero(v);
export function Libro({ s, cat }: { s: GameState; cat?: string }) {
  const f = mio(s).finance, start = s.biz?.openCash[s.playerTeam], rows = useMemo(() => {
    const E = ENTRA.map((c) => ({ c, v: total(s, c) })).filter((x) => Math.abs(x.v) > 0.05).sort((a, b) => b.v - a.v), G = SALE.map((c) => ({ c, v: total(s, c) })).filter((x) => Math.abs(x.v) > 0.05).sort((a, b) => a.v - b.v), l = [...E, ...G], open = start ?? f.cashM - l.reduce((a, x) => a + x.v, 0); let at = open;
    return { open, l: l.map((x) => { const a = at; at += x.v; return { ...x, a, b: at }; }), end: at };
  }, [s, s.date, f.ledger.length, start]);
  const max = Math.max(rows.open, ...rows.l.map((x) => Math.max(x.a, x.b)), 1), min = Math.min(0, ...rows.l.map((x) => Math.min(x.a, x.b))), X = (v: number): number => ((v - min) / (max - min)) * 100, sel = (rows.l.find((x) => x.c === cat) ?? rows.l[0])?.c as LedgerCat | undefined, list = sel ? entradas(s, sel) : [];
  const groups = useMemo(() => { const g = new Map<string, { n: number; m: number; last: string }>(); for (const e of list) { const k = say(e.noteKey ?? '', e.vars), x = g.get(k) ?? { n: 0, m: 0, last: e.date }; x.n++; x.m += e.amountM; g.set(k, x); } return [...g].sort((a, b) => Math.abs(b[1].m) - Math.abs(a[1].m)); }, [list]);
  if (!rows.l.length) return <EmptyState icon="finanzas" title="El año recién empieza">Todavía no hubo cobros ni pagos.</EmptyState>;
  return (
    <div className="fin-libro">
      <Panel strong title={`Del 1 de enero a hoy: de ${M(rows.open)} a ${M(f.cashM)}`}>
        <ol className="fin-cascada">
          <li className="es-punta"><span>Con lo que arrancaste</span><div><i style={{ left: `${X(0)}%`, width: `${X(rows.open) - X(0)}%` }} /></div><b className="u-dato">{M(rows.open)}</b></li>
          {rows.l.map((x) => <li key={x.c}><button type="button" aria-pressed={x.c === sel} onClick={() => navigate('finanzas', `libro-${x.c}`, { replace: true })}><span>{RUBRO[x.c]}</span><div><i className={cx(x.v > 0 ? 'es-mas' : 'es-menos')} style={{ left: `${X(Math.min(x.a, x.b))}%`, width: `${Math.max(0.4, Math.abs(X(x.b) - X(x.a)))}%` }} /></div><b className="u-dato">{x.v > 0 ? '+' : '−'}{M(Math.abs(x.v))}</b></button></li>)}
          <li className="es-punta"><span>Hoy en la caja</span><div><i style={{ left: `${X(0)}%`, width: `${Math.max(0, X(f.cashM) - X(0))}%` }} /></div><b className="u-dato">{M(f.cashM)}</b></li>
        </ol>
      </Panel>
      {sel && <Panel title={RUBRO[sel]} note={`${plural(list.length, 'movimiento', 'movimientos')} en ${s.year}`} className="fin-detalle">
        {groups.length > 1 && <ul className="fin-grupos">{groups.slice(0, 6).map(([k, g]) => <li key={k}><span>{k}{g.n > 1 && <small> × {g.n}</small>}</span><b className="u-dato">{M(Math.abs(g.m))}</b></li>)}</ul>}
        <ul className="fin-asientos u-scroll">{list.slice(0, 80).map((e, i) => <li key={i}><time className="u-dato">{fechaCorta(e.date)}</time><span>{say(e.noteKey ?? '', e.vars)}{e.inCap && <small>cuenta para el tope</small>}</span><b className={cx('u-dato', e.amountM > 0 && 'u-bien')}>{e.amountM > 0 ? '+' : '−'}{dinero(Math.abs(e.amountM), 2)}</b></li>)}</ul>
      </Panel>}
    </div>
  );
}
