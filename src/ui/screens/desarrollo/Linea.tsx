/** Línea de tiempo: cada proyecto contra las carreras que quedan. */
import { useMemo, type CSSProperties } from 'react';
import type { DevProject, GameState } from '@core/types';
import { addDays, diffDays, fechaCorta, mesLargo } from '@core/util/dates';
import { num } from '@core/util/format';
import { query } from '@app/api';
import { cx, Flag, Icono, Panel, Tag, Tip, useMobile } from '@ui/kit';
import { CIRCUIT_BY_ID } from '@core/data';
import { AMBITION, BLOCKED, gpShort, PART, projectTitle, roundFor, seg, STAGE, STAGE_ORDER, upcoming } from '../auto/comun';

export function Steps({ p }: { p: DevProject }) {
  const at = p.stage === 'done' ? 5 : STAGE_ORDER.indexOf(p.stage);
  return <span className="des-pasos" role="img" aria-label={`Etapa: ${STAGE[p.stage]}`}>{STAGE_ORDER.map((x, i) => <i key={x} className={cx(i < at && 'es-hecho', i === at && 'es-aca')} />)}</span>;
}
export function Timeline({ s, projects, sel, onPick }: { s: GameState; projects: DevProject[]; sel?: string; onPick: (id: string) => void }) {
  const mobile = useMobile();
  const { from, span, races, months } = useMemo(() => {
    const first = projects.reduce((a, p) => (p.startedOn < a ? p.startedOn : a), addDays(s.date, -14)), last = projects.reduce((a, p) => (p.forYear === s.year && p.eta > a ? p.eta : a), addDays(s.date, 75));
    const lo = first < addDays(s.date, -75) ? addDays(s.date, -75) : first, end = addDays(last, 18), hi = end > `${s.year}-12-20` ? `${s.year}-12-20` : end, n = Math.max(40, diffDays(lo, hi));
    const ms: string[] = []; for (let d = lo; d <= hi; d = addDays(d, 1)) if (d.endsWith('-01')) ms.push(d);
    return { from: lo, span: n, races: s.season.rounds.filter((r) => r.dates[0] >= lo && r.dates[0] <= hi && r.status !== 'cancelled'), months: ms };
  }, [s.date, s.season.rounds, projects.map((p) => p.eta + p.id).join()]);
  const X = (d: string): number => Math.max(0, Math.min(100, (diffDays(from, d) / span) * 100)), next = upcoming(s)[0], v = query('atrView', (a) => a.atrView(s), null);
  let lastX = -99;
  return (
    <Panel title="En marcha">
      <div className="des-linea">
        <div className="des-l-cab" aria-hidden><span /><div className="des-l-via">
          {months.map((m) => <small key={m} className="des-mes" style={{ left: `${X(m)}%`, ['--x' as string]: `${X(m)}%` }}>{mesLargo(Number(m.slice(5, 7)))}</small>)}
          {races.map((r) => { const x = X(r.dates[0]), show = x - lastX > (mobile ? 9 : 4.2); if (show) lastX = x; return show ? <Tip key={r.round} text={`${gpShort(r)}, ${fechaCorta(r.dates[0])}`}><span className={cx('des-gp', r.round === next?.round && 'es-prox', r.dates[0] < s.date && 'es-ido')} style={{ left: `${x}%` }}><Flag c={CIRCUIT_BY_ID[r.circuit]?.nat} w={16} /></span></Tip> : null; })}
        </div></div>
        <ul>{projects.map((p) => {
          const o = query('projectOutlook', (a) => a.projectOutlook(s, p.id), null), r = p.forYear === s.year ? roundFor(s, p.eta) : null, a = X(p.startedOn), now = X(s.date), z = X(p.eta);
          return (
            <li key={p.id} className={cx(sel === p.id && 'es-elegida')}>
              <button type="button" aria-pressed={sel === p.id} onClick={() => onPick(p.id)}>
                <span className="des-l-que"><Icono n={PART[p.type].icon} size={19} /><span className="u-crece"><b className="u-corta">{projectTitle(p)}</b><small>{AMBITION[p.ambition].name}{p.forYear > s.year ? ` para ${p.forYear}` : ''}. {STAGE[p.stage]}{p.stage === 'manufacture' ? '' : `, ${num((p.workDone / Math.max(1, p.workTotal)) * 100)} %`}</small></span></span>
                <span className="des-l-via">
                  {races.map((q) => <u key={q.round} style={{ left: `${X(q.dates[0])}%` }} className={cx(q.round === r?.round && 'es-llega')} />)}
                  <i className="es-hecho" style={{ left: `${a}%`, width: `${Math.max(0, now - a)}%` }} /><i className={cx('es-falta', p.blocked && 'es-freno')} style={{ left: `${now}%`, width: `${Math.max(0.6, z - now)}%` }} />
                  {r && <em style={{ left: `${X(r.dates[0])}%` }} />}
                  <s style={{ left: `${now}%` }} />
                </span>
                <span className="des-l-fin">{p.blocked ? <Tag tone="bad">{p.blocked === 'shutdown' ? 'en pausa' : 'frenado'}</Tag> : <b>{p.forYear > s.year ? `Auto ${p.forYear}` : r ? gpShort(r) : 'No llega este año'}</b>}<small className="u-dato">{o ? `${seg(Math.max(0, o.loS))} a ${seg(o.hiS)}` : fechaCorta(p.eta)}</small></span>
              </button>
              {p.blocked && <p className="des-l-freno">{BLOCKED[p.blocked]}</p>}
            </li>
          );
        })}</ul>
        {v && <p className="u-chico u-2 des-l-pie"><span><i className="es-hecho" /> hecho</span><span><i className="es-falta" /> lo que falta</span><span><em /> carrera a la que llega</span><span>A la derecha, lo que se espera ganar por vuelta.</span></p>}
      </div>
    </Panel>
  );
}
