/** Constructores: de dónde viene cada uno, dónde está, cuánto paga cada puesto y dónde es probable que termines. */
import { useMemo, useState, type CSSProperties } from 'react';
import type { GameState, StandingRow } from '@core/types';
import { navigate } from '@app/router';
import { query } from '@app/api';
import { dinero, num } from '@core/util/format';
import { fechaCorta } from '@core/util/dates';
import { Button, cx, EntityLink, Flag, Panel, TeamMark, Tip, useMobile, useSize } from '@ui/kit';
import { chance, gpShort, history, lastPos, leftPoints, mio, outlook, pace, plural, reach, teamColor, togo } from './comun';

const bump = (pts: [number, number][]): string => pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = pts[i - 1]!, m = (x - a) * 0.45; return `C${(a + m).toFixed(1)} ${b} ${(x - m).toFixed(1)} ${y} ${x} ${y}`; }).join('');

export function Equipos({ s }: { s: GameState }) {
  const me = mio(s), rows = s.season.teams, mob = useMobile(), H = mob ? 30 : 44, [box, { w }] = useSize<HTMLDivElement>(), [on, setOn] = useState<string | null>(null);
  const h = useMemo(() => history(s, 'teams'), [s, s.date, rows]), o = useMemo(() => outlook(s, 'teams'), [s, s.date, rows]);
  const prize = query('prizeEstimate', (a) => a.prizeEstimate(s), []), pay = (p: number): number | null => prize[p - 1]?.amountM ?? null, mine = rows.find((r) => r.id === me.id), top = rows[0]?.points ?? 0, prob = o?.p[me.id], big = prob ? Math.max(...prob) : 1;
  const start = rows.map((r) => ({ id: r.id, p: lastPos(s, r.id) ?? rows.length })), cols = h.rounds.length + 1, X = (k: number): number => (cols < 2 ? 14 : 14 + (k * (w - (mob ? 34 : 22) - 14)) / (cols - 1)), Y = (p: number): number => (p - 0.5) * H;
  const step = w ? (w - 36) / Math.max(1, cols - 1) : 0, every = Math.max(1, Math.ceil(17 / Math.max(1, step)));
  const near = mine ? [rows[mine.pos - 2]?.id, rows[mine.pos]?.id] : [], order = [...rows].sort((a, b) => Number(a.id === me.id) - Number(b.id === me.id) || Number(a.id === on) - Number(b.id === on));
  const antes = !h.rounds.length;
  return (
    <Panel strong title={antes ? 'Con qué orden arrancan' : 'De Australia hasta hoy, puesto por puesto'} note={antes ? `Así terminaron ${s.year - 1}. Cuando se corra la primera, acá vas a ver cómo se mueve cada equipo.` : o ? `La última columna estima el final a partir de las últimas ${o.base} fechas. No sabe qué mejoras vienen: ahí está tu trabajo.` : 'Desde la tercera fecha se puede estimar dónde termina cada uno.'}>
      <div className={cx('cla-todo', antes && 'es-antes')} style={{ '--h': `${H}px` } as CSSProperties}>
        <div className="cla-hist">
          <div className="cla-fechas" aria-hidden><small style={{ left: X(0) }}>{s.year - 1}</small>{w > 0 && h.rounds.map((r, k) => (k + 1) % every === 0 && <Tip key={r.round} text={`${gpShort(r)}, ${fechaCorta(r.dates[1])}`}><button type="button" tabIndex={-1} style={{ left: X(k + 1) }} onClick={() => navigate('clasificacion', String(r.round))}><Flag c={r.nat} w={14} /></button></Tip>)}</div>
          <div ref={box} className="cla-lineas" style={{ height: H * rows.length }}>
            {w > 0 && <svg width={w} height={H * rows.length} role="img" aria-label={`Evolución del campeonato. ${me.name}: ${h.pos[me.id]?.map((p, k) => `${gpShort(h.rounds[k]!)} ${p}.º`).join(', ')}`}>
              {order.map((r) => { const t = s.teams[r.id]!, P: [number, number][] = [[X(0), Y(start.find((x) => x.id === r.id)!.p)], ...(h.pos[r.id] ?? []).map((p, k): [number, number] => [X(k + 1), Y(p)])], q = P[P.length - 1]!, own = r.id === me.id, hot = own || r.id === on || (!on && near.includes(r.id)); return (
                <g key={r.id} className={cx('cla-l', own && 'es-mia', hot && 'es-viva')} style={{ '--c': own ? 'var(--equipo-texto)' : teamColor(t) } as CSSProperties} onMouseEnter={() => setOn(r.id)} onMouseLeave={() => setOn(null)}>
                  <path d={bump(P)} className="cla-toque" /><path d={bump(P)} />{(own || r.id === on) && step > 15 && P.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={own ? 4 : 3} />)}<path d={`M${q[0]} ${q[1]}H${w}`} /></g>); })}
            </svg>}
          </div>
        </div>
        <div className="cla-tabla" role="table" aria-label="Campeonato de constructores">
          <div role="row" className="cla-cab"><span role="columnheader">Equipo</span><span role="columnheader">Puntos</span><span role="columnheader">Al de adelante</span><span role="columnheader"><Tip text={`Lo que cobrarías durante ${s.year + 1} si terminás en ese puesto. Es una estimación.`}><i tabIndex={0}>Te paga</i></Tip></span><span role="columnheader">Terminar ahí</span></div>
          {rows.map((r, i) => { const t = s.teams[r.id]!, own = r.id === me.id, p = prob?.[i] ?? 0, m = pay(i + 1); return (
            <div role="row" key={r.id} className={cx('cla-r', own && 'es-mia', r.id === on && 'es-viva')} onMouseEnter={() => setOn(r.id)} onMouseLeave={() => setOn(null)}>
              <span role="cell" className="cla-eq"><b className="u-dato">{i + 1}</b><TeamMark team={t} size={mob ? 18 : 22} /><EntityLink kind="team" id={r.id} plain>{t.name}</EntityLink></span>
              <span role="cell" className="cla-pts u-dato"><i style={{ width: `${top ? (r.points / top) * 100 : 0}%`, background: own ? 'var(--equipo-texto)' : undefined }} /><b>{num(r.points)}</b></span>
              <span role="cell" className="u-dato u-2">{!i ? 'lidera' : rows[i - 1]!.points === r.points ? 'igual' : `−${num(rows[i - 1]!.points - r.points)}`}</span>
              <span role="cell" className="u-dato">{m ? dinero(m) : '–'}</span>
              <span role="cell" className="cla-prob">{prob ? <>{p > 0.004 && <i style={{ width: `${(p / big) * 58}%` }} />}<em className={cx('u-dato', p < 0.02 && 'u-3')}>{p < 0.004 ? '' : p < 0.02 ? 'casi nada' : `${Math.round(p * 100)} %`}</em></> : <em className="u-3">–</em>}</span>
            </div>); })}
        </div>
      </div>
    </Panel>
  );
}

const nota = (v: number): string => num(v, 1);
/** El de adelante y el de atrás: a qué ritmo suma cada uno y en qué fecha se cruzan. */
function Vecino({ s, me, r, up }: { s: GameState; me: StandingRow; r: StandingRow; up: boolean }) {
  const t = s.teams[r.id]!, gap = Math.abs(r.points - me.points), a = pace(s, 'teams', me.id), b = pace(s, 'teams', r.id), d = up ? a - b : b - a, left = togo(s), n = d > 0.05 ? Math.ceil((gap + 0.5) / d) : Infinity, at = left[n - 1], max = Math.max(a, b, 1);
  return (
    <article className="cla-vec">
      <header><TeamMark team={t} size={30} /><div className="u-crece"><h3><EntityLink kind="team" id={r.id} plain>{t.name}</EntityLink></h3><p>{up ? `Adelante, a ${plural(gap, 'punto', 'puntos')}` : `Atrás, a ${plural(gap, 'punto', 'puntos')}`}</p></div></header>
      <dl className="cla-ritmo">{[[mio(s).name, a, true], [t.name, b, false]].map(([k, v, own]) => <div key={String(k)}><dt>{k}</dt><dd><i style={{ width: `${(Number(v) / max) * 100}%`, background: own ? 'var(--equipo-texto)' : teamColor(t) }} /></dd><dd className="u-dato">{nota(Number(v))}</dd></div>)}</dl>
      <p className="u-2">{!left.length ? 'Ya no quedan fechas.' : at ? (up ? <>A este ritmo los pasás en <b>{gpShort(at)}</b>, dentro de {plural(n, 'fecha', 'fechas')}.</> : <>A este ritmo te pasan en <b>{gpShort(at)}</b>, dentro de {plural(n, 'fecha', 'fechas')}.</>) : up ? (d > 0.05 ? <>Les sacás {nota(d)} por fecha: no alcanza en las {left.length} que quedan.</> : d < -0.05 ? <>Te sacan {nota(-d)} más por fecha: hoy se alejan.</> : <>Suman lo mismo que vos: la distancia no se mueve.</>) : d > 0.05 ? <>Te descuentan {nota(d)} por fecha: no les alcanza en las {left.length} que quedan.</> : d < -0.05 ? <>Les sacás {nota(-d)} por fecha: hoy se quedan.</> : <>Suman lo mismo que vos: la distancia no se mueve.</>}</p>
      <Button size="s" onClick={() => navigate('rivales', r.id)}>Ver qué están haciendo</Button>
    </article>
  );
}
export function EnJuego({ s }: { s: GameState }) {
  const me = mio(s), rows = s.season.teams, r = rows.find((x) => x.id === me.id), o = useMemo(() => outlook(s, 'teams'), [s, s.date, rows]), prize = query('prizeEstimate', (a) => a.prizeEstimate(s), []); if (!r) return null;
  const left = togo(s), [hi, lo] = reach(s, 'teams', me.id), pts = leftPoints(s, 'teams'), pr = o?.p[me.id], up = pr ? pr.slice(0, r.pos - 1).reduce((a, b) => a + b, 0) : null, down = pr ? pr.slice(r.pos).reduce((a, b) => a + b, 0) : null, m = (p: number): number => prize[p - 1]?.amountM ?? 0, goal = me.board.targetPos, ok = pr ? pr.slice(0, goal).reduce((a, b) => a + b, 0) : null;
  const ahead = rows[r.pos - 2], behind = rows[r.pos];
  return (
    <div className="cla-juego">
      <Panel title="Lo que todavía se puede" note={left.length ? `${plural(left.length, 'fecha', 'fechas')} y ${pts} puntos por equipo` : 'La temporada terminó'}>
        <ul className="cla-frases">
          <li><b>{hi === lo ? `Terminás ${hi}.º` : `Entre el ${hi}.º y el ${lo}.º`}</b><span>{hi === lo ? 'Las cuentas ya no dan para otra cosa.' : hi === 1 ? 'Las cuentas todavía te dejan ser campeón.' : `Del ${hi - 1}.º para arriba ya no te alcanza ni ganando todo.`}</span></li>
          {ok !== null && <li><b>{ok >= 0.5 ? 'Cumplís' : 'No cumplís'}, {chance(ok >= 0.5 ? ok : 1 - ok)}</b><span>El directorio pidió terminar {goal}.º o mejor.</span></li>}
          {prize.length > 0 && r.pos > 1 && <li><b>{dinero(m(r.pos - 1) - m(r.pos))} por subir uno</b><span>{up !== null ? `Terminar más arriba que hoy: ${chance(up)}. ` : ''}Pagan durante {s.year + 1}.</span></li>}
          {prize.length > 0 && r.pos < rows.length && <li><b>{dinero(m(r.pos) - m(r.pos + 1))} por bajar uno</b><span>{down !== null ? `Terminar más abajo que hoy: ${chance(down)}.` : ''}</span></li>}
        </ul>
      </Panel>
      {!s.season.rounds.some((x) => x.results.RACE) ? null : <Panel title="Contra quién corrés" note="Puntos por fecha en las últimas cinco">
        <div className="cla-vecinos">{ahead && <Vecino s={s} me={r} r={ahead} up />}{behind && <Vecino s={s} me={r} r={behind} up={false} />}</div>
      </Panel>}
    </div>
  );
}
