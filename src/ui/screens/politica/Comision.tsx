/** La Comisión de F1: el hemiciclo, tu voto y el pasillo para mover los de otros. */
import { useState } from 'react';
import type { GameState, RuleProposal, TeamId } from '@core/types';
import { bossMemory, favor, lobbyCost } from '@core/mgmt/world';
import { bossName } from '@core/mgmt/world/vars';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { fechaLarga } from '@core/util/dates';
import { num } from '@core/util/format';
import { Button, cx, EntityLink, Notice, Segmented, TeamMark } from '@ui/kit';
import { chance, cuando, mio, plural } from '../clasificacion/comun';
import { animo, asientos, conviene, LADO, lecturas, sale, type Lado } from './votos';

const de = (s: GameState, by: string): string => (by === 'fia' ? 'la FIA' : by === 'fom' ? 'la FOM' : by === s.playerTeam ? 'tu equipo' : s.teams[by]?.name ?? '');
const Llave = ({ n, v }: { n: string; v: Lado }) => <div className={cx('pol-llave', `es-${v}`)}><b>{n}</b><span>{LADO[v]}</span></div>;
/** Tus votos para mover a un equipo. */
function Pasillo({ s, p, team }: { s: GameState; p: RuleProposal; team: TeamId }) {
  const t = s.teams[team]!, me = mio(s), rel = me.relTeams[team] ?? 0, fav = favor(s, team), [e, setE] = useState(1), cost = lobbyCost(s, e), L = lecturas(s, p)[team] ?? 'unsure', mem = bossMemory(s, team).slice(0, 2), did = Math.abs(p.lobby[team] ?? 0) > 5, want = p.playerVote, [msg, setMsg] = useState<string | null>(null), ya = (want === 'yes' && L === 'yes') || (want === 'no' && L === 'no');
  const go = (): void => { const r = run((a, g) => a.lobby(g, p.id, team, e)); setMsg(r.ok ? r.messageKey ?? 'Hablaste con ellos.' : r.reason ?? null); };
  const why = !want || want === 'abstain' ? 'Primero decidí tu voto: no podés pedir apoyo para algo que no apoyás' : me.politicalCapital < cost ? `Cuesta ${cost} de capital y tenés ${Math.floor(me.politicalCapital)}` : undefined;
  return (
    <aside className="pol-pas" aria-live="polite">
      <header><TeamMark team={t} size={36} /><div><h3><EntityLink kind="team" id={team} /></h3><p>{bossName(s, team)}</p></div><strong className={`es-${L}`}>{LADO[L]}</strong></header>
      <p>{rel > 25 ? 'Se llevan bien: te van a escuchar.' : rel > -15 ? 'Trato correcto, sin más.' : rel > -45 ? 'No te tienen simpatía.' : 'No te quieren ni ver. Hablarles puede empeorar las cosas.'} {fav > 0 ? <b>Te deben {fav === 1 ? 'un favor' : `${fav} favores`}: si pedís, se cobra.</b> : fav < 0 ? `Vos les debés ${fav === -1 ? 'uno' : -fav}.` : ''}</p>
      {mem.length > 0 && <ul className="pol-mem">{mem.map((m, i) => <li key={i} className={m.delta > 0 ? 'es-yes' : 'es-no'}>{m.text}, {cuando(s.date, m.date)}</li>)}</ul>}
      {did && <p className="u-2 u-chico">Ya hablaron con ellos sobre esto. Insistir rinde cada vez menos.</p>}
      <Segmented label="Cuánto apretar" value={e} onChange={setE} block options={[{ value: 1, label: 'Un llamado' }, { value: 2, label: 'Una cena' }, { value: 3, label: 'Todo' }]} />
      <Button kind="primary" disabled={!!why} why={why} onClick={go}>{want === 'no' ? 'Pedirles que voten en contra' : 'Pedirles que voten a favor'}<small>, {cost} de capital</small></Button>
      {ya && !msg && <p className="u-2 u-chico">Ya están de tu lado: esto sólo los asegura.</p>}
      {msg && <p className="pol-msg" role="status">{msg}</p>}
    </aside>
  );
}
export function Comision({ s, p }: { s: GameState; p: RuleProposal }) {
  const me = mio(s), A = asientos(s, p), fia = animo(p.stances.fia), fom = animo(p.stances.fom), n = (l: Lado): number => A.filter((x) => x.lado === l).length, first = A.find((x) => !x.me && x.lado === 'unsure') ?? A.find((x) => !x.me)!, [sel, setSel] = useState<TeamId>(first.id), team = sel !== s.playerTeam && A.some((x) => x.id === sel) ? sel : first.id, c = conviene(p.stances[s.playerTeam] ?? 0), prom = String(s.flags[`world:prom.${p.id}`] ?? ''), [pt, pv] = prom.split(':'), now = sale(s, p, p.playerVote);
  const vota = (v: 'yes' | 'no' | 'abstain'): void => { run((a, g) => a.vote(g, p.id, v), { ok: v === 'yes' ? 'Vas a votar a favor' : v === 'no' ? 'Vas a votar en contra' : 'Te vas a abstener' }); };
  return (
    <article className="pol-com">
      <header className="pol-tema"><div><h2>{p.title}</h2><p>{p.body} Propone {de(s, p.proposer)}, para {p.effectiveYear}.</p></div><div className="pol-cuenta"><span>Que salga</span><strong>{chance(now)}</strong></div></header>
      <div className="pol-sala">
        <div className="pol-hemi">
          <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden><path d="M7 54A43 44.4 0 0 1 93 54" /><path d="M24 54A26 27 0 0 1 76 54" /></svg>
          <span className="pol-rot es-izq">En contra<b>{n('no')}</b></span><span className="pol-rot es-der">A favor<b>{n('yes')}</b></span>
          {A.map((x) => <button key={x.id} type="button" className={cx('pol-silla', `es-${x.lado}`, x.me && 'es-mia', !x.me && x.id === team && 'es-on')} style={{ left: `${x.x}%`, top: `${x.y}%` }} aria-pressed={x.id === team} disabled={x.me} onClick={() => setSel(x.id)} aria-label={`${s.teams[x.id]!.name}: ${LADO[x.lado]}`}><TeamMark team={s.teams[x.id]!} size={46} /><span>{x.me ? 'Vos' : s.teams[x.id]!.name}</span>{favor(s, x.id) > 0 && <em>te debe</em>}</button>)}
          <div className="pol-mesa"><div className="pol-pips" role="img" aria-label={`${n('yes')} votos a favor de los ${p.threshold} necesarios`}>{[...Array(p.threshold).keys()].map((i) => <i key={i} className={cx(i < n('yes') && 'es-si')} />)}</div><p>{n('yes') >= p.threshold ? <>Alcanzan los equipos: hacen falta {p.threshold}</> : <>Faltan <b>{plural(p.threshold - n('yes'), 'voto', 'votos')}</b> de {p.threshold}</>}</p><div className="pol-llaves"><Llave n="FIA" v={fia} /><Llave n="FOM" v={fom} /></div></div>
        </div>
        <Pasillo key={`${p.id}-${team}`} s={s} p={p} team={team} />
      </div>
      <div className="pol-voto">
        <div><h3>Tu voto</h3><p><b className={`es-${c[1]}`}>{c[0]}.</b> Se vota el {fechaLarga(p.votesOn)}, {cuando(s.date, p.votesOn)}.</p>{((c[1] === 'bien' && p.playerVote === 'no') || (c[1] === 'mal' && p.playerVote === 'yes')) && <p className="u-aviso">Hoy tu voto va contra lo que te conviene.</p>}{pt && s.teams[pt] && <p className="u-aviso">Le diste tu palabra a {s.teams[pt]!.name}: votar {pv === 'yes' ? 'a favor' : 'en contra'}.</p>}</div>
        <div className="pol-ops">{(['yes', 'no', 'abstain'] as const).map((v) => { const q = sale(s, p, v), rota = !!pt && v !== pv; return <button key={v} type="button" aria-pressed={p.playerVote === v} onClick={() => vota(v)}><b>{v === 'yes' ? 'A favor' : v === 'no' ? 'En contra' : 'Abstenerme'}</b><span>Que salga: {chance(q)}</span><small>{rota ? `Rompés tu palabra con ${s.teams[pt]?.name}` : v === 'abstain' ? 'Nadie te lo agradece ni te lo reprocha' : 'Lo recuerdan los que votan con vos y los que no'}</small></button>; })}</div>
      </div>
      {(fia === 'no' || fom === 'no') && <Notice>{fia === 'no' && fom === 'no' ? 'La FIA y la FOM están en contra' : `La ${fia === 'no' ? 'FIA' : 'FOM'} está en contra`}: sin {fia === 'no' && fom === 'no' ? 'ellas' : 'ella'} no sale, aunque junten todos los equipos.</Notice>}
      <p className="u-3 u-chico">Las posiciones son lo que tu gente cree. Cuanto mejor te llevás con un equipo y más oficio político tenés, menos se equivocan. Capital político: {num(me.politicalCapital)} de 100. <button type="button" className="enlace" onClick={() => navigate('agenda', 'lobby')}>Pedir una tarde de pasillo en la agenda</button></p>
    </article>
  );
}
