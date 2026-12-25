/** Todos los campeones en una cinta: cada columna es un año; las rachas se leen como bloques. */
import { useState, type CSSProperties } from 'react';
import type { GameState } from '@core/types';
import { navigate } from '@app/router';
import { cx, EntityLink, IconButton, Segmented, useMobile } from '@ui/kit';
import { onColor } from '@ui/kit/color';
import { gpShort, plural } from '../clasificacion/comun';
import { num } from '@core/util/format';
import { anios, colorDe, rachas } from './anios';

const ap = (n: string): string => n.split(' ').slice(1).join(' ').replace(/^(da|de|van) /i, '') || n;
export function Campeones({ s, year }: { s: GameState; year?: number }) {
  const L = anios(s), at = L.findIndex((a) => a.year === year), i = at >= 0 ? at : L.length - 1, a = L[i]!, [who, setWho] = useState<'pilotos' | 'equipos'>('pilotos'), mobile = useMobile(), rows = a[who], max = Math.max(1, ...rows.map((r) => r.points)), go = (k: number): void => navigate('historia', String(L[k]!.year), { replace: true }), R = rachas(L, 'piloto'), E = rachas(L, 'equipo');
  const t = R.find((r) => i >= r.from && i < r.from + r.n)!, nth = i - t.from + 1, total = L.slice(0, i + 1).filter((x) => x.piloto === a.piloto).length;
  const Cinta = ({ l, k }: { l: typeof R; k: 'piloto' | 'equipo' }) => <div className="his-cinta">{l.map((r) => { const c = k === 'equipo' && r.name ? colorDe(s, r.name) : r.color; return r.name ? <button key={r.from} type="button" style={{ gridColumn: `${r.from + 1} / span ${r.n}`, '--c': c, '--o': onColor(c) } as CSSProperties} className={cx(i >= r.from && i < r.from + r.n && 'es-on')} onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); go(r.from + Math.min(r.n - 1, Math.floor(((e.clientX - b.left) / b.width) * r.n))); }} title={`${r.name}, ${L[r.from]!.year}${r.n > 1 ? ` a ${L[r.from + r.n - 1]!.year}` : ''}`}>{r.n * (mobile ? 0 : 14.8) > (k === 'piloto' ? ap(r.name) : r.name).length * 6.3 + 8 ? (k === 'piloto' ? ap(r.name) : r.name) : ''}</button> : <span key={r.from} style={{ gridColumn: `${r.from + 1} / span ${r.n}` }} />; })}</div>;
  return (
    <div className="his-camp" style={{ '--n': L.length } as CSSProperties}>
      <section className="his-linea" aria-label="Campeones año por año">
        <h2>Campeones de pilotos</h2><Cinta l={R} k="piloto" /><h2>Campeones de constructores</h2><Cinta l={E} k="equipo" />
        <div className="his-regla" aria-hidden>{L.map((x, k) => (x.year % 10 === 0 ? <span key={x.year} style={{ gridColumn: `${k + 1} / span 4` }}>{x.year}</span> : null))}<i style={{ gridColumn: `${i + 1}`, gridRow: 1 }} /></div>
        {L.some((x) => x.tuyo) && <div className="his-tuyo" style={{ gridTemplateColumns: `repeat(${L.length}, minmax(0, 1fr))` }}><span style={{ gridColumn: `${L.findIndex((x) => x.tuyo) + 1} / -1` }} title="Los años de tu partida" /></div>}
      </section>
      <section className="his-anio">
        <div className="his-quien" style={{ '--c': a.color } as CSSProperties}>
          <nav><IconButton icon="chevIzq" label="Año anterior" disabled={i <= 0} onClick={() => go(i - 1)} /><strong>{a.year}</strong><IconButton icon="chevDer" label="Año siguiente" disabled={i >= L.length - 1} onClick={() => go(i + 1)} /></nav>
          <h2>{a.piloto}</h2><p>Campeón con {a.marca}{nth > 1 ? `, ${nth}.º año seguido` : ''}{total > 1 ? `. Ya eran ${total} títulos` : '. Su primer título'}. {a.equipo ? (a.equipo === a.marca ? 'El de constructores también fue para ellos.' : `El de constructores fue para ${a.equipo}.`) : 'Todavía no había campeonato de constructores.'} Se corrieron {plural(a.races, 'carrera', 'carreras')}.</p>
          {a.mio && <p className="his-mio">Vos dirigías {s.teams[a.mio.team]?.name}: terminaron {a.mio.pos}.º.</p>}
        </div>
        <div className="his-tabla"><Segmented label="Campeonato" size="s" value={who} onChange={setWho} options={[{ value: 'pilotos', label: 'Pilotos' }, { value: 'equipos', label: 'Constructores' }]} />
          {rows.length ? <ol>{rows.map((r, k) => <li key={r.name}><b>{k + 1}</b><span>{who === 'pilotos' && r.id && s.drivers[r.id] ? <EntityLink kind="driver" id={r.id} /> : r.name}{r.sub && <small>{r.sub}</small>}</span><i><u style={{ width: `${(r.points / max) * 100}%`, background: colorDe(s, who === 'equipos' ? r.name : r.sub ?? '') }} /></i><em>{num(r.points, r.points % 1 ? 1 : 0)}</em><em className="u-2">{r.wins ? plural(r.wins, 'victoria', 'victorias') : ''}</em></li>)}</ol> : <p className="u-2">Ese año no hubo campeonato de constructores: empezó en 1958.</p>}
          {a.carreras && <details><summary>Quién ganó cada carrera</summary><ul className="his-gps">{a.carreras.map((c, k) => <li key={k}><span>{gpShort({ gpName: c.gp, circuit: c.circuit } as Parameters<typeof gpShort>[0])}</span><b>{c.ganador}</b></li>)}</ul></details>}</div>
      </section>
    </div>
  );
}
