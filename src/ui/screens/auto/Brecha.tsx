/** Dónde se va el tiempo: segundos por vuelta que saca o pierde cada rival en cada tipo de zona, con lo que no se sabe a la vista. */
import { useMemo, type CSSProperties } from 'react';
import type { GameState, PartType } from '@core/types';
import { num } from '@core/util/format';
import { navigate } from '@app/router';
import { Button, cx, ensureContrast, Icono, sfx, TeamMark, Tip } from '@ui/kit';
import { believed, g, mine, mounted, PACE, PART, PARTS, seg, type PaceKey, type PaceRow } from './comun';

/** cuánto aporta cada pieza a esa zona en el auto de hoy, 0-1 */
export function share(s: GameState, key: PaceKey): Partial<Record<PartType, number>> {
  const t = mine(s), v: Partial<Record<PartType, number>> = {};
  let sum = 0;
  for (const p of PARTS) { const d = mounted(t, 0, p).d ?? mounted(t, 1, p).d, st = d ? believed(d) : {}, x = PACE[key].areas.reduce((a, k) => a + Math.max(0, st[k] ?? 0), 0); v[p] = x; sum += x; }
  for (const p of PARTS) v[p] = sum ? v[p]! / sum : 0;
  return v;
}

export function Gap({ s, rows, rival, open, onOpen }: { s: GameState; rows: PaceRow[]; rival: string; open: PaceKey | null; onOpen: (k: PaceKey | null) => void }) {
  const me = s.playerTeam, R = s.teams[rival]!;
  const { list, lo, hi, ticks } = useMemo(() => {
    const l = rows.map((r) => ({ r, x: r.teams.find((t) => t.team === rival) ?? { team: rival, s: 0, err: 0 } })).sort((a, b) => b.x.s - a.x.s);
    let a = -0.05, b = 0.05;
    for (const { r, x } of l) { for (const t of r.teams) { a = Math.min(a, t.s); b = Math.max(b, t.s); } a = Math.min(a, x.s - x.err); b = Math.max(b, x.s + x.err); }
    const pad = (b - a) * 0.03, span = b - a, step = span > 1.2 ? 0.4 : span > 0.6 ? 0.2 : span > 0.3 ? 0.1 : 0.05, tk: number[] = [];
    for (let k = Math.ceil(a / step); k * step <= b; k++) tk.push(Math.round(k * step * 100) / 100);
    return { list: l, lo: a - pad, hi: b + pad, ticks: tk };
  }, [rows, rival]);
  const X = (v: number): number => ((v - lo) / (hi - lo)) * 100;
  return (
    <div className="aut-brecha">
      <div className="aut-b-eje" aria-hidden><span /><span className="aut-b-via">{ticks.map((t) => <i key={t} style={{ left: `${X(t)}%` }} className={t === 0 ? 'es-cero' : undefined}>{t === 0 ? 'Vos' : `${t > 0 ? '+' : '−'}${num(Math.abs(t), Math.abs(t) < 0.1 || Math.round(t * 100) % 10 ? 2 : 1)}`}</i>)}</span><span>s por vuelta</span></div>
      <ol>{list.map(({ r, x }) => {
        const on = open === r.key, sure = Math.abs(x.s) > x.err, pos = 1 + r.teams.filter((t) => t.team !== me && t.s > 0).length;
        const parts = on ? Object.entries(share(s, r.key)).sort((a, b) => b[1] - a[1]).filter((p) => p[1] >= 0.1).slice(0, 3) as [PartType, number][] : [];
        return (
          <li key={r.key} className={on ? 'es-abierta' : undefined}>
            <button type="button" aria-expanded={on} onClick={() => { sfx('tap'); onOpen(on ? null : r.key); }}>
              <span className="aut-b-et"><b>{PACE[r.key].name}</b><small>{pos === 1 ? 'el mejor de la parrilla' : `${pos}.º de ${r.teams.length}`}</small></span>
              <span className="aut-b-via" aria-hidden>
                {ticks.map((t) => <u key={t} style={{ left: `${X(t)}%` }} className={t === 0 ? 'es-cero' : undefined} />)}
                <i className={cx('aut-b-barra', x.s > 0 ? 'es-mal' : 'es-bien')} style={{ left: `${X(Math.min(0, x.s))}%`, width: `${X(Math.max(0, x.s)) - X(Math.min(0, x.s))}%` }} />
                <i className="aut-b-duda" style={{ left: `${X(x.s - x.err)}%`, width: `${X(x.s + x.err) - X(x.s - x.err)}%` }} />
                {r.teams.filter((t) => t.team !== me && t.team !== rival).map((t) => <s key={t.team} style={{ left: `${X(t.s)}%`, '--c': ensureContrast(s.teams[t.team]?.colors.primary ?? '#888888', '#17191b', 2.4) } as CSSProperties} />)}
                <em style={{ left: `${X(x.s)}%`, '--c': ensureContrast(R.colors.primary, '#17191b', 2.4) } as CSSProperties} />
              </span>
              <span className="aut-b-val"><b className={cx('u-dato', sure && (x.s > 0 ? 'u-mal' : 'u-bien'))}>{!sure ? 'parejos' : x.s > 0 ? `perdés ${seg(x.s)}` : `ganás ${seg(x.s)}`}</b><small className="u-dato">± {seg(x.err)}</small></span>
              <Icono n={on ? 'chevArriba' : 'chevAbajo'} size={15} className="u-3" />
            </button>
            {on && (
              <div className="aut-b-det">
                <ol className="aut-orden" aria-label={`Orden en ${PACE[r.key].name.toLowerCase()}`}>{[...r.teams.filter((t) => t.team !== me), { team: me, s: 0, err: 0 }].sort((a, b) => b.s - a.s).map((t, i) => <li key={t.team} className={cx(t.team === me && 'es-mio')}><Tip text={`${i + 1}.º ${s.teams[t.team]?.name}${t.team === me ? '' : t.s > 0 ? `, ${seg(t.s)} más rápido` : `, ${seg(t.s)} más lento`}`}><span><TeamMark team={s.teams[t.team]!} size={26} /></span></Tip></li>)}</ol>
                <p>{PACE[r.key].tip} {parts.length > 0 && <>En tu auto depende de {parts.map(([p, v], i) => <span key={p}>{i > 0 && (i === parts.length - 1 ? ' y ' : ', ')}<b>{PART[p].the}</b> ({num(v * 100)} %)</span>)}.</>}{r.key === 'straight' && ' El resto lo pone el motor.'}</p>
                <div>{parts.slice(0, 2).map(([p]) => <Button key={p} size="s" icon="tunel" onClick={() => navigate('desarrollo', `nuevo-${p}`)}>Desarrollar {PART[p].plural ? 'unos' : PART[p].fem ? 'una' : 'un'} {PART[p].name.toLowerCase()} {g(p, 'nuevo')}</Button>)}{r.key === 'straight' && <Button size="s" kind="ghost" icon="motor" onClick={() => navigate('motor')}>Ver el motor</Button>}</div>
              </div>
            )}
          </li>
        );
      })}</ol>
      <Tip text="Las marcas chicas de abajo son los otros equipos, con su color: abrí una fila para ver el orden. La franja rayada es el margen: de un rival sólo se sabe lo que se ve desde afuera."><p className="aut-b-nota" tabIndex={0}>Estimación propia, no telemetría ajena. <span className="u-3">Cómo se lee</span></p></Tip>
    </div>
  );
}
