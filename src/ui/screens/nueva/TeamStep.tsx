import type { ReactNode } from 'react';
import { TEAM_BY_ID, TEAMS } from '@core/data';
import { dinero } from '@core/util/format';
import { Car3D, cx, Facts, FieldStrip, Flag, HelmetAvatar, Icono, TeamMark } from '@ui/kit';
import { CRITERIA, GRID, JOB, pilots, pressure, puOf, rankOf } from './data';

/** La parrilla de once cajones, ordenada por lo que se espera de cada equipo, más uno vacío para fundar el tuyo. */
export function TeamStep({ team, onPick, children }: { team: string; onPick: (id: string) => void; children?: ReactNode }) {
  const t = TEAM_BY_ID[team];
  return (
    <div className="nue-equipos">
      <section className="nue-parrilla"><h1>Elegí tu cajón</h1>
        <ol role="radiogroup" aria-label="Equipos" onKeyDown={(e) => { const d = { ArrowDown: 2, ArrowUp: -2, ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const all = [...GRID.map((x) => x.id), 'propio'], n = all[(all.indexOf(team) + d + all.length) % all.length]!; onPick(n); e.currentTarget.querySelector<HTMLElement>(`[data-id="${n}"]`)?.focus(); }}>
          {GRID.map((x, i) => <li key={x.id}><button type="button" role="radio" data-id={x.id} tabIndex={team === x.id ? 0 : -1} aria-checked={team === x.id} onClick={() => onPick(x.id)}><i className="u-num">{i + 1}</i><TeamMark team={x} size={34} /><span><b>{x.name}</b><small>Le piden {x.boardExpectation === 1 ? 'el título' : `${x.boardExpectation}.º`}</small></span></button></li>)}
          <li><button type="button" role="radio" data-id="propio" tabIndex={team === 'propio' ? 0 : -1} aria-checked={team === 'propio'} className="nue-propio" onClick={() => onPick('propio')}><i className="u-num">12</i><span className="nue-mas"><Icono n="sumar" size={20} /></span><span><b>Fundar el tuyo</b><small>Nombre, colores y motor</small></span></button></li>
        </ol>
      </section>
      {children ?? (t && (
        <section className="nue-ficha" key={t.id}>
          <div className="nue-nombre"><h2>{t.name}</h2><p>{JOB[t.id]}</p></div>
          <Car3D team={t} className="nue-auto" number={pilots(t.id)[0]?.number} code={pilots(t.id)[0]?.code} orbit={[Math.PI / 2 - 0.55, 0.12, 7.4]} />
          <div className="nue-datos">
            <div><p className={cx('nue-presion', `es-${pressure(t).level}`)}>{pressure(t).text}</p>
              {CRITERIA.map((c) => <FieldStrip key={c.key} label={c.name} points={TEAMS.map((o) => ({ id: o.id, v: c.of(o), color: o.colors.primary, name: o.name, mine: o.id === t.id }))} right={`${rankOf(t, c.key)}.º`} />)}</div>
            <div><ul className="nue-pilotos">{pilots(t.id).map((d) => <li key={d.id}><HelmetAvatar colors={d.helmet} seed={d.id} size={44} /><span><b>{d.first} {d.last}</b><small><Flag c={d.nat} w={16} /> nº {d.number}, contrato hasta {d.contract?.until}</small></span></li>)}</ul>
              <Facts items={[['Objetivo', t.boardExpectation === 1 ? 'ganar el título' : `${t.boardExpectation}.º o mejor`, `en 2025 terminó ${t.results2025.position === 11 ? 'sin correr' : `${t.results2025.position}.º`}`], ['Presupuesto', dinero(t.budgetM), 'por año'], ['Motor', puOf(t)?.maker.replace(/ High Performance.*| Gestione.*| Racing Corporation/, '') ?? '', puOf(t)?.worksTeam === t.id ? 'de fábrica' : 'como cliente'], ['Sede', t.base.city, t.base.country]]} /></div>
          </div>
        </section>
      ))}
    </div>
  );
}
