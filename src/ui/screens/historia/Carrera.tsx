/** Tu paso por la Fórmula 1: dónde estuviste, qué aprendiste y si la suerte te acompañó. */
import type { CSSProperties } from 'react';
import { managerLevel, PERKS, SKILL_LABEL } from '@core/mgmt/world';
import { sceneOf } from '@core/mgmt/world/documentary';
import type { GameState } from '@core/types';
import { navigate } from '@app/router';
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { cx, EmptyState, Panel, TeamMark, Tip } from '@ui/kit';
import { onColor } from '@ui/kit/color';
import { plural } from '../clasificacion/comun';

const FIN: Record<string, string> = { contractEnd: 'Se terminó el contrato', fired: 'Te echaron', sacked: 'Te echaron', resigned: 'Renunciaste', moved: 'Te fuiste a otro equipo' };
function Suerte({ s }: { s: GameState }) {
  const B = [...s.odds.buckets].filter((b) => b.shown > 0).sort((a, b) => a.p - b.p), n = B.reduce((a, b) => a + b.shown, 0), esp = B.reduce((a, b) => a + b.p * b.shown, 0), hit = B.reduce((a, b) => a + b.hit, 0), sd = Math.sqrt(B.reduce((a, b) => a + b.p * (1 - b.p) * b.shown, 0)), z = sd ? (hit - esp) / sd : 0;
  return <Panel title="¿Tuviste suerte?" note="Cada vez que el juego te muestra una chance, anota si salió. Si es honesto, los puntos caen cerca de la diagonal.">{n < 8 ? <p className="u-2">Todavía hay pocas para decir algo: {n ? `van ${n}` : 'ninguna'}. Se juntan solas mientras jugás.</p> : <div className="his-suerte"><svg viewBox="0 0 100 100" role="img" aria-label={`De ${n} chances salieron ${hit}; lo esperable eran ${Math.round(esp)}`}><path d="M0 100L100 0" />{B.map((b) => <circle key={b.p} cx={b.p * 100} cy={100 - (b.hit / b.shown) * 100} r={Math.min(6, 1.6 + Math.sqrt(b.shown) * 0.7)}><title>{`Cuando te dijimos ${Math.round(b.p * 100)} %, salió ${b.hit} de ${b.shown}`}</title></circle>)}</svg><div><p><b>{Math.abs(z) < 1 ? 'Ni buena ni mala.' : z > 2 ? 'Mucha.' : z > 0 ? 'Un poco.' : z < -2 ? 'Muy mala.' : 'Un poco mala.'}</b> De {n} veces que te mostramos una chance, salió {hit}. Lo esperable eran {Math.round(esp)}.</p><small>Abajo, lo que te dijimos. Al costado, lo que pasó.</small></div></div>}</Panel>;
}
export function Carrera({ s }: { s: GameState }) {
  const m = s.manager, C = m.career, cur = m.unemployed || !s.season.rounds.some((r) => !!r.results.RACE) || s.archive.some((a) => a.year === s.year) ? null : s.season.teams.find((t) => t.id === s.playerTeam), N = s.teamOrder.length, rows = [...C.map((c) => ({ ...c, now: false })), ...(cur ? [{ year: s.year, team: s.playerTeam, pos: cur.pos, wins: cur.wins, podiums: cur.podiums, reason: undefined, now: true }] : [])], T = rows.reduce((a, r) => ({ w: a.w + r.wins, p: a.p + r.podiums }), { w: 0, p: 0 }), tit = C.filter((c) => c.pos === 1).length, hot = s.moments.map(sceneOf).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.weight - a.weight).slice(0, 7).sort((a, b) => b.date.localeCompare(a.date)), h = 210, y = (p: number): number => 14 + ((p - 1) / (N - 1)) * (h - 28);
  return (
    <div className="his-yo">
      <header><h2>{tit ? `${m.name}, ${plural(tit, 'título', 'títulos')} de constructores.` : T.w ? `${m.name}, ${plural(T.w, 'victoria', 'victorias')} como jefe.` : T.p ? `${m.name}, ${plural(T.p, 'podio', 'podios')} como jefe.` : `${m.name}. La historia está por escribirse.`}</h2><p>Tu nombre vale {num(m.reputation)} de 100 en el paddock.{m.unemployed ? ' Hoy estás sin equipo.' : ''} Nivel {managerLevel(m)} de oficio.</p></header>
      {rows.length ? <div className="his-camino" style={{ '--n': Math.max(rows.length, 4), height: h + 74 } as CSSProperties}>{[1, Math.ceil(N / 2), N].map((p) => <span key={p} className="his-guia" style={{ top: y(p) }}>{p}.º</span>)}
        {rows.map((r, i) => <div key={r.year} className={cx('his-paso', r.now && 'es-ahora')}><i style={{ top: y(r.pos), height: h - y(r.pos), background: s.teams[r.team]?.colors.primary }} /><Tip text={`${r.year}, ${s.teams[r.team]?.name}: ${r.pos}.º, ${plural(r.wins, 'victoria', 'victorias')}, ${plural(r.podiums, 'podio', 'podios')}`}><button type="button" style={{ top: y(r.pos), color: onColor(s.teams[r.team]?.colors.primary ?? '#333333') }} onClick={() => navigate('historia', r.now ? 'campeones' : String(r.year))} aria-label={`${r.year}: ${r.pos}.º`}><b>{r.pos}.º</b></button></Tip><span style={{ top: h }}>{s.teams[r.team] && <TeamMark team={s.teams[r.team]!} size={22} />}<b>{r.year}</b><small>{r.now ? 'En curso' : r.reason && i === rows.length - 1 ? FIN[r.reason] ?? 'Se terminó' : r.wins ? plural(r.wins, 'victoria', 'victorias') : r.podiums ? plural(r.podiums, 'podio', 'podios') : 'Sin podios'}</small></span></div>)}</div> : <EmptyState icon="historia" title="Acá empieza todo">Al terminar la primera temporada, queda escrita.</EmptyState>}
      <div className="his-dos">
        <Panel strong title="Tu oficio" note="Crece con lo que hacés: cada marca es algo nuevo que aprendés."><ul className="his-oficio">{(Object.keys(SKILL_LABEL) as (keyof typeof SKILL_LABEL)[]).map((k) => { const v = m.skills[k] ?? 0, P = PERKS.filter((p) => p.skill === k), next = P.find((p) => !m.perks.includes(p.id)); return <li key={k}><span>{SKILL_LABEL[k]}</span><div><i><u style={{ width: `${v}%` }} />{P.map((p) => <Tip key={p.id} text={<><b>{p.title}</b><br />{p.desc}</>}><button type="button" className={cx(m.perks.includes(p.id) && 'es-si')} style={{ left: `${p.at}%` }} aria-label={`${p.title}: ${p.desc}`} /></Tip>)}</i><small>{next ? <>Con {next.at}: <b>{next.title}</b>. {next.desc}</> : 'Ya aprendiste todo lo que se puede acá.'}</small></div><em>{Math.floor(v)}</em></li>; })}</ul></Panel>
        <div className="his-col"><Panel title="Lo que se va a recordar">{hot.length ? <ul className="his-mom">{hot.map((x, i) => <li key={i}><time>{fechaCorta(x.date)} de {x.date.slice(0, 4)}</time>{x.title !== 'Una escena' && <b>{x.title}</b>}<span>{x.text}</span></li>)}</ul> : <p className="u-2">Todavía nada que contarle a los nietos.</p>}</Panel><Suerte s={s} /></div>
      </div>
    </div>
  );
}
