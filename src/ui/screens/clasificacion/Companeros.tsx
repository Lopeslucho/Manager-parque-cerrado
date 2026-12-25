/** Compañeros: la única comparación con el mismo auto. Y la decisión que sale de ahí. */
import type { GameState, TeamId } from '@core/types';
import { num } from '@core/util/format';
import { run } from '@app/store';
import { navigate } from '@app/router';
import { ask as preguntar, Button, cx, EntityLink, HelmetAvatar, Panel, Segmented, TeamMark } from '@ui/kit';
import { gpShort, mio, plural, raced, teamColor, togo } from './comun';

interface Duelo { a: string; b: string; q: [number, number]; r: [number, number]; pts: [number, number]; gap: number | null; marks: { gp: string; q: 0 | 1 | null; r: 0 | 1 | null }[] }
const med = (l: number[]): number | null => { const x = [...l].sort((a, b) => a - b); return x.length ? x[x.length >> 1]! : null; };
export function duelo(s: GameState, team: TeamId): Duelo | null {
  const [a, b] = s.teams[team]!.drivers; if (!a || !b) return null; const o: Duelo = { a, b, q: [0, 0], r: [0, 0], pts: [0, 0], gap: null, marks: [] }, g: number[] = [];
  for (const { r } of raced(s)) {
    const Q = r.results.Q?.classification, R = r.results.RACE!.classification, qa = Q?.find((c) => c.driverId === a), qb = Q?.find((c) => c.driverId === b), ra = R.find((c) => c.driverId === a), rb = R.find((c) => c.driverId === b); if (!ra || !rb || ra.teamId !== team || rb.teamId !== team) continue;
    const q = qa && qb ? (qa.pos < qb.pos ? 0 : 1) : null, w = ra.pos < rb.pos ? 0 : 1; if (q !== null) o.q[q]++; o.r[w]++; o.pts[0] += ra.points; o.pts[1] += rb.points; o.marks.push({ gp: gpShort(r), q, r: w });
    const x = Math.min(...(qa?.segmentTimes ?? []).slice(0, Math.min(qa?.segmentTimes?.length ?? 0, qb?.segmentTimes?.length ?? 0)).slice(-1)), y = Math.min(...(qb?.segmentTimes ?? []).slice(0, Math.min(qa?.segmentTimes?.length ?? 0, qb?.segmentTimes?.length ?? 0)).slice(-1)); if (Number.isFinite(x) && Number.isFinite(y) && x > 1 && y > 1 && Math.abs(x - y) < 4) g.push(x - y);
  }
  for (const k of ['SPRINT'] as const) for (const { r } of raced(s)) for (const c of r.results[k]?.classification ?? []) { if (c.teamId !== team) continue; if (c.driverId === a) o.pts[0] += c.points; if (c.driverId === b) o.pts[1] += c.points; }
  o.gap = med(g); return o;
}
const quien = (s: GameState, id: string): string => s.drivers[id]!.last;

function EnCasa({ s }: { s: GameState }) {
  const t = mio(s), d = duelo(s, t.id), [a, b] = t.drivers, first = t.drivers.find((x) => x && s.drivers[x]!.contract?.role === 'first') ?? null; if (!a || !b) return null;
  const value = first === a ? 'a' : first === b ? 'b' : 'eq';
  const set = async (v: string): Promise<void> => {
    if (v === value) return; const id = v === 'a' ? a : v === 'b' ? b : null, other = id === a ? b : a, was = first;
    const body = id ? <><p>En la pista y en boxes va a tener prioridad. {quien(s, other)} pasa a segundo piloto{s.drivers[other]!.wants.roleFirst ? ' y no lo va a tomar bien: vino para ser primero' : s.drivers[other]!.traits.includes('teamPlayer') ? '; juega para el equipo, pero lo va a sentir' : ' y le va a doler'}.</p>{was && was !== id && <p>{quien(s, was)} pierde el lugar que ya tenía. Si se lo prometiste, es una promesa rota.</p>}</> : <p>Los dos pasan a pelear en igualdad.{was ? ` ${quien(s, was)} pierde la prioridad que tenía; ${quien(s, was === a ? b : a)} lo va a agradecer.` : ''}</p>;
    if (await preguntar({ title: id ? `¿Darle la prioridad a ${quien(s, id)}?` : '¿Que peleen en igualdad?', body, options: [{ id: 'si', label: id ? `Respaldar a ${quien(s, id)}` : 'Que peleen', kind: 'primary' }, { id: 'no', label: 'Dejarlo como está' }] }) !== 'si') return;
    run((x, g) => x.setDriverStatus(g, id), { ok: id ? `${quien(s, id)} es tu primer piloto` : 'Pelean en igualdad' });
  };
  const log = [a, b].map((id) => ({ id, e: [...s.drivers[id]!.moraleLog].reverse().find((m) => m.date === s.date && /status/i.test(m.reasonKey)) })).filter((x) => x.e);
  const w = d ? (d.pts[0] + d.pts[1] ? d.pts[0] / (d.pts[0] + d.pts[1]) : 0.5) : 0.5, ahead = d ? (d.pts[0] >= d.pts[1] ? 0 : 1) : 0;
  return (
    <Panel strong title={!d?.marks.length ? 'Tus dos pilotos' : d.pts[0] === d.pts[1] ? `${quien(s, a)} y ${quien(s, b)} sumaron lo mismo` : `${quien(s, ahead ? b : a)} le gana el año a ${quien(s, ahead ? a : b)}`} note={d?.gap != null ? `En clasificación los separa ${num(Math.abs(d.gap), 3)} s, a favor de ${quien(s, d.gap < 0 ? a : b)} (mitad de las veces más, mitad menos)` : undefined}>
      <div className="cla-casa">
        {[a, b].map((id, k) => { const p = s.drivers[id]!; return <div key={id} className={cx('cla-lado', k > 0 && 'es-der')}><HelmetAvatar colors={p.helmet} size={56} seed={id} number={p.number} /><div><h3><EntityLink kind="driver" id={id} plain>{p.last}</EntityLink></h3><p className="u-2">{p.contract?.role === 'first' ? 'Primer piloto' : p.contract?.role === 'second' ? 'Segundo piloto' : 'En igualdad'}</p></div><strong className="u-dato">{num(d?.pts[k] ?? 0)}</strong></div>; })}
      </div>
      <div className="cla-balanza" role="img" aria-label={`Puntos: ${d?.pts.join(' a ')}`}><i style={{ width: `${w * 100}%` }} /></div>
      {d && d.marks.length > 0 && <div className="cla-fichas">{([['Clasificación', 'q', d.q], ['Carrera', 'r', d.r]] as const).map(([n, k, t0]) => <div key={k}><b className="u-dato">{t0[0]}</b><ol aria-label={n}>{d.marks.map((m, i) => <li key={i} title={`${m.gp}: ${m[k] === null ? 'sin comparación' : quien(s, m[k] ? b : a)}`} className={cx(m[k] === 0 && 'es-a', m[k] === 1 && 'es-b')} />)}{Array.from({ length: togo(s).length }, (_, i) => <li key={`f${i}`} aria-hidden />)}</ol><b className="u-dato">{t0[1]}</b><span>{n}</span></div>)}</div>}
      <div className="cla-orden"><div><h3>¿A quién respaldás?</h3><p className="u-2">Manda en la estrategia y en quién deja pasar a quién. Cambiarlo a mitad de año se paga en ánimo.</p></div>
        <Segmented label="A quién respaldás" value={value} onChange={(v) => void set(v)} options={[{ value: 'a', label: quien(s, a) }, { value: 'eq', label: 'En igualdad' }, { value: 'b', label: quien(s, b) }]} /></div>
      {log.length > 0 && <p className="cla-eco">{log.map(({ id, e }) => `${quien(s, id)}: ánimo ${e!.delta > 0 ? '+' : ''}${num(e!.delta)}`).join('. ')}. <button type="button" className="enlace" onClick={() => navigate('pilotos')}>Hablar con ellos</button></p>}
    </Panel>
  );
}
export function Companeros({ s }: { s: GameState }) {
  const list = s.season.teams.filter((r) => r.id !== s.playerTeam).map((r) => ({ t: s.teams[r.id]!, d: duelo(s, r.id) })).filter((x) => x.d && x.d.marks.length);
  return <>
    <EnCasa s={s} />
    <Panel title="En los demás boxes" note="Puntos de cada uno en el centro. A los costados, quién largó adelante más veces.">
      {list.length ? <ul className="cla-duelos">{list.map(({ t, d }) => { const tot = d!.pts[0] + d!.pts[1], w = tot ? d!.pts[0] / tot : 0.5, c = teamColor(t); return (
        <li key={t.id}><TeamMark team={t} size={24} /><span className="cla-n1"><EntityLink kind="driver" id={d!.a} plain>{quien(s, d!.a)}</EntityLink></span><small className="u-dato" title="Clasificaciones ganadas">{d!.q[0]}</small>
          <span className="cla-via"><b className="u-dato">{num(d!.pts[0])}</b><i><u style={{ width: `${w * 100}%`, background: c }} /></i><b className="u-dato">{num(d!.pts[1])}</b></span>
          <small className="u-dato" title="Clasificaciones ganadas">{d!.q[1]}</small><span className="cla-n2"><EntityLink kind="driver" id={d!.b} plain>{quien(s, d!.b)}</EntityLink></span></li>); })}</ul> : <p className="u-2">Se compara desde la primera carrera. {plural(s.season.rounds.length, 'fecha', 'fechas')} este año.</p>}
    </Panel>
  </>;
}
