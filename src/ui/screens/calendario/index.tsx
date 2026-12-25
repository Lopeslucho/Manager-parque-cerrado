/** Calendario: qué pide cada pista, dónde le conviene a tu auto y con qué vas a llegar. */
import { useEffect, useMemo } from 'react';
import { CIRCUIT_BY_ID, HISTORY } from '@core/data';
import type { GameState, RawCircuit } from '@core/types';
import { diffDays, fechaCorta, monthOf, rangoFechas, weekday } from '@core/util/dates';
import { num, tiempo } from '@core/util/format';
import { query } from '@app/api';
import { useHotkeys } from '@app/hotkeys';
import { milestones } from '@app/milestones';
import { goBack, navigate } from '@app/router';
import { useGame } from '@app/store';
import { Causes, cx, EntityLink, FieldStrip, Flag, Icono, LinkRow, Meter, PosBadge, Screen, Tag, TrackOutline, TyreBadge, useMobile, Que } from '@ui/kit';
import { fits, fitWord, gapWeeks, mean, pide, sameClock, schedule, weigh, type Fit, type Round } from './pista';
import './calendario.css';

const lugar = (gp: string): string => gp.replace(/^Gran Premio (de |del )?(la |los |las )?/i, '');
const DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], ord = (n: number): string => `${n}.º`;
const mine = (s: GameState, r: Round): { id: string; pos: number; out: boolean }[] => (r.results.RACE?.classification ?? []).filter((c) => c.teamId === s.playerTeam).sort((a, b) => a.pos - b.pos).map((c) => ({ id: c.driverId, pos: c.pos, out: c.status !== 'finished' }));
const Arrow = ({ t }: { t: 'up' | 'down' | 'same' }) => <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className={cx('cal-flecha', `es-${t}`)}><path d={t === 'up' ? 'M5 1 9.500 8.500H.5z' : t === 'down' ? 'M5 9 .5 1.500h9z' : 'M1 4h8v2H1z'} fill="currentColor" /></svg>;

function Row({ s, r, on, now, fit }: { s: GameState; r: Round; on: boolean; now: boolean; fit: Fit | null }) {
  const res = mine(s, r), w = fit && fitWord(fit.vs), n = diffDays(s.date, r.dates[0]);
  return (
    <button type="button" id={`cal-${r.circuit}`} aria-current={on ? 'true' : undefined} className={cx('cal-fila', r.status === 'done' && 'es-hecha', r.status === 'cancelled' && 'es-baja', now && 'es-proxima')} onClick={() => navigate('calendario', r.circuit)}>
      <time dateTime={r.dates[0]}>{rangoFechas(r.dates[0], r.dates[1])}</time><Flag c={r.nat} w={22} />
      <span className="u-crece"><b>{lugar(r.gpName)}</b>{r.sprint && <small>con sprint</small>}</span>
      {r.status === 'cancelled' ? <span className="u-3">suspendida</span> : res.length ? <span className="cal-res">{res.map((c) => <PosBadge key={c.id} pos={c.out ? null : c.pos} dnf={c.out} size="s" />)}</span> : <span className={cx('cal-cae', w && `es-${w.tone}`)}>{now ? <b>{n <= 0 ? 'ahora' : n === 1 ? 'mañana' : `en ${n} días`}</b> : null}{w && <><Arrow t={w.tone} />{w.text}</>}</span>}
    </button>
  );
}
function Demand({ c }: { c: RawCircuit }) {
  const rows: [string, 'downforce' | 'powerSens' | 'brakeWear' | 'tyreWear' | 'overtaking', [string, string, string]][] = [['Carga', 'downforce', ['poca ala', 'media', 'mucha ala']], ['Motor', 'powerSens', ['pesa poco', 'normal', 'manda']], ['Frenos', 'brakeWear', ['suave', 'normal', 'los castiga']], ['Gomas', 'tyreWear', ['las cuida', 'normal', 'las gasta']], ['Pasar', 'overtaking', ['casi imposible', 'se puede', 'fácil']]];
  return <div className="cal-pide">{rows.map(([n, k, w]) => <Meter key={k} size="s" tone="neutral" label={n} value={pide(c, k)} right={w[pide(c, k) < mean(k) - 11 ? 0 : pide(c, k) <= mean(k) + 11 ? 1 : 2]} mark={{ at: mean(k), label: 'Promedio del calendario' }} />)}</div>;
}
/** Tu auto en esta pista: puesto con margen, y las dos cosas que más pesan acá. */
function Mine({ s, c, fit }: { s: GameState; c: RawCircuit; fit: Fit }) {
  const top = weigh(s, c).filter((x) => x.more > 1.04).slice(0, 3), w = fitWord(fit.vs), names = s.teams;
  return (
    <section className="cal-tuyo"><h2>{w.tone === 'up' ? 'Una pista para tu auto' : w.tone === 'down' ? 'Una pista que te cuesta' : 'Una pista pareja para vos'}</h2>
      <p>Por auto, hoy andarías {fit.lo === fit.hi ? <b>{ord(fit.pos)}</b> : <>entre el <b>{ord(fit.lo)}</b> y el <b>{ord(fit.hi)}</b></>} de {s.teamOrder.length}.{top.length > 0 && <> Acá pesan más que en otras {top.map((x, i) => <span key={x.key}>{i ? (i === top.length - 1 ? ' y ' : ', ') : ''}<Que de="area" k={x.key}>{x.name}</Que> (estás {ord(x.pos)})</span>)}.</>}</p>
      <FieldStrip lowIsGood label="Distancia al mejor" points={fit.gaps.map((g) => ({ id: g.team, v: g.s, color: names[g.team]!.colors.primary, name: names[g.team]!.name, mine: g.team === s.playerTeam }))} format={(v) => (v < 0.005 ? 'el más rápido' : `a ${num(v, 2)} s por vuelta`)} right={`a ${num(fit.gaps.find((g) => g.team === s.playerTeam)!.s, 1)} s`} />
    </section>
  );
}
function Times({ r, c }: { r: Round; c: RawCircuit }) {
  const l = schedule(r, c), same = sameClock(l);
  return (
    <section><h2>Horarios</h2>
      <table className="cal-horas"><thead><tr><th scope="col">Sesión</th><th scope="col">Allá</th>{!same && <th scope="col">Tu hora</th>}</tr></thead>
        <tbody>{l.map((x) => <tr key={x.key} className={cx(x.key === 'RACE' && 'es-carrera')}><th scope="row">{x.name}<small>{DIA[weekday(x.day)]!.toLowerCase()}</small></th><td>{x.local}</td>{!same && <td>{x.here}{x.hereDay ? <small>{x.hereDay < 0 ? 'el día antes' : 'al otro día'}</small> : null}</td>}</tr>)}</tbody></table>
    </section>
  );
}
/** Lo que llega antes de esa fecha: la razón para mirar lejos. */
function Arrive({ s, r }: { s: GameState; r: Round }) {
  const l = milestones(s).filter((m) => m.kind === 'part' && m.date <= r.dates[0] && m.date > s.date).slice(-4);
  if (r.status === 'done') return null;
  return <section><h2>Lo que puede estar para esta fecha</h2>{l.length ? l.map((m) => <LinkRow key={m.key} icon="taller" title={m.title} right={fechaCorta(m.date)} to={m.link} />) : <LinkRow icon="tunel" title="Nada nuevo en camino" sub={diffDays(s.date, r.dates[0]) > 35 ? 'Hay tiempo: una mejora chica tarda unas cinco semanas en llegar a la pista.' : 'Ya no llegás con una pieza nueva: sólo con lo que esté en el taller.'} to={{ screen: 'desarrollo' }} />}</section>;
}
function Result({ s, r }: { s: GameState; r: Round }) {
  const cars = mine(s, r), win = r.results.RACE?.classification.find((c) => c.pos === 1), why = query('explainRound', (a) => a.explainRound(s, r.round), []);
  if (!win) return null;
  return (
    <section className="cal-salio"><h2>Cómo te fue</h2>
      <div className="cal-autos">{cars.map((c) => <div key={c.id}><PosBadge pos={c.out ? null : c.pos} dnf={c.out} size="l" /><EntityLink kind="driver" id={c.id} plain>{s.drivers[c.id]?.last}</EntityLink></div>)}<p>Ganó <EntityLink kind="driver" id={win.driverId} /> con <EntityLink kind="team" id={win.teamId} />.</p></div>
      <Causes items={why} />
      <LinkRow icon="clasificacion" title="Ver la carrera completa" to={{ screen: 'clasificacion', id: String(r.round) }} />
    </section>
  );
}
function Past({ s, c }: { s: GameState; c: RawCircuit }) {
  const own = s.archive.flatMap((a) => a.rounds.filter((x) => x.circuit === c.id).map((x) => ({ year: a.year, driver: s.drivers[x.winner] ? `${s.drivers[x.winner]!.first} ${s.drivers[x.winner]!.last}` : x.winner, team: '' }))).reverse();
  const l = [...own, ...(HISTORY.gpWinners[c.id] ?? []).map((x) => ({ year: x.year, driver: x.driver, team: x.constructor }))].slice(0, 5);
  return (
    <section className="cal-antes"><h2>La pista</h2><p>{c.history}</p>
      {l.length > 0 && <><h3>Los últimos que ganaron</h3><ol>{l.map((x) => <li key={x.year}><span className="u-num">{x.year}</span><b>{x.driver}</b><small>{x.team}</small></li>)}</ol></>}
      {c.lapRecord && <p className="u-3">Récord de vuelta en carrera: {tiempo(c.lapRecord.time)}, {c.lapRecord.driver}, {c.lapRecord.year}.</p>}
    </section>
  );
}
function Detail({ s, r, fit }: { s: GameState; r: Round; fit: Fit | null }) {
  const c = CIRCUIT_BY_ID[r.circuit]!, k = c.climate.find((x) => x.month === monthOf(r.dates[1])) ?? c.climate[0], [hard, med, soft] = r.compounds, spots = c.overtakeSpots.slice(0, 3);
  return (
    <article className="cal-det">
      <header className="cal-cab">
        <div className="cal-dibujo"><TrackOutline key={r.circuit} id={r.circuit} size="100%" stroke={2} corners sectors draw label={`Trazado de ${c.shortName}`} /></div>
        <div><p className="cal-fecha">Fecha {r.round}, {rangoFechas(r.dates[0], r.dates[1])}{r.sprint && <Tag>Con sprint</Tag>}{c.night === 'night' && <Tag>De noche</Tag>}</p><h1>{r.gpName}</h1><p className="cal-bajada">{c.name}, {c.city}. {c.laps} vueltas de {num(c.lengthM / 1000, 3)} km, {c.corners} curvas.</p><Demand c={c} /></div>
      </header>
      {r.status === 'done' ? <Result s={s} r={r} /> : fit && r.status !== 'cancelled' && <Mine s={s} c={c} fit={fit} />}
      <div className="cal-dos">
        <section><h2>La carrera</h2>
          <div className="cal-gomas"><Que de="compound" k={hard} title={hard}><TyreBadge kind="H" compound={hard} size={34} label /></Que><Que de="compound" k={med} title={med}><TyreBadge kind="M" compound={med} size={34} label /></Que><Que de="compound" k={soft} title={soft}><TyreBadge kind="S" compound={soft} size={34} label /></Que></div>
          <dl className="datos"><div><dt>Lo normal</dt><dd>{c.typicalStops <= 1 ? 'una parada' : c.typicalStops < 2 ? 'una o dos paradas' : c.typicalStops === 2 ? 'dos paradas' : 'dos o tres paradas'}</dd></div><div><dt>Parar cuesta</dt><dd>{num(c.pitLossGreen, 1)} s</dd></div><div><dt>Safety Car</dt><dd>{Math.round(c.scProb * 10)} de cada 10 carreras</dd></div>{spots.length > 0 && <div><dt>Se pasa en</dt><dd>{spots.map((x) => x.replace(/^Curva/, 'curva')).join(', ')}</dd></div>}{k && <><div><dt>Lluvia</dt><dd>{k.rainProb < 0.05 ? 'casi nunca' : `${Math.max(1, Math.round(k.rainProb * 10))} de cada 10 días`}</dd></div><div><dt>Temperatura</dt><dd>{k.airMin} a {k.airMax} °C<small>el asfalto llega a {k.trackMax} °C</small></dd></div></>}</dl>
        </section>
        {r.status !== 'cancelled' && <Times r={r} c={c} />}
      </div>
      <Arrive s={s} r={r} />
      <Past s={s} c={c} />
    </article>
  );
}

export default function Calendario({ param }: { param?: string }) {
  const s = useGame(), mobile = useMobile(), rounds = s.season.rounds, next = rounds.find((r) => r.status === 'future' || r.status === 'live'), cur = rounds.find((r) => r.circuit === param) ?? (mobile ? undefined : next ?? rounds.at(-1));
  const fit = useMemo(() => fits(s), [s.date, s.playerTeam]), left = rounds.filter((r) => r.status === 'future'), good = left.filter((r) => { const f = fit(r.circuit); return f && fitWord(f.vs).tone === 'up'; });
  useEffect(() => { scrollTo(0, 0); if (cur && !mobile) document.getElementById(`cal-${cur.circuit}`)?.scrollIntoView({ block: 'nearest' }); }, [cur?.circuit]);
  const step = (d: number): void => { const i = rounds.findIndex((r) => r === cur), to = rounds[Math.min(rounds.length - 1, Math.max(0, i + d))]; if (to) navigate('calendario', to.circuit, { replace: true }); };
  useHotkeys([{ k: 'arrowdown', label: 'Fecha siguiente', group: 'Pantalla', run: () => step(1) }, { k: 'arrowup', label: 'Fecha anterior', group: 'Pantalla', run: () => step(-1) }]);
  if (mobile && cur) return <Screen className="cal-uno"><button type="button" className="cal-volver" onClick={() => goBack('calendario')}><Icono n="atras" size={18} />Volver</button><Detail s={s} r={cur} fit={fit(cur.circuit)} /></Screen>;
  return (
    <Screen flush className="cal">
      <div className="cal-lista">
        <header><h1>Temporada {s.year}</h1><p>{left.length ? <>{left.length === 1 ? 'Queda una fecha' : `Quedan ${left.length} fechas`}.{good.length > 0 && <> A tu auto le {good.length === 1 ? 'cae' : 'caen'} mejor {good.slice(0, 3).map((r) => lugar(r.gpName)).join(', ').replace(/, ([^,]*)$/, ' y $1')}.</>}</> : 'La temporada ya se corrió entera.'}</p></header>
        <ol className="cal-filas">{rounds.map((r, i) => { const b = rounds[i - 1], g = b ? gapWeeks(b, r) : 0; return <li key={r.round} className={cx(g === 1 && 'es-seguida')}>{g >= 3 && <p className="cal-receso">{monthOf(b!.dates[1]) === 7 && monthOf(r.dates[1]) === 8 ? 'Receso de verano' : 'Descanso'}, {g - 1} fines de semana sin carrera</p>}<Row s={s} r={r} on={r === cur} now={r === next} fit={r.status === 'future' || r.status === 'live' ? fit(r.circuit) : null} /></li>; })}</ol>
      </div>
      <div className="cal-panel">{cur && <Detail key={cur.circuit} s={s} r={cur} fit={fit(cur.circuit)} />}</div>
    </Screen>
  );
}
