/** Rivales: ¿a quién le puedo ganar y quién se me viene encima? La parrilla por ritmo, con lo que estrena cada uno. */
import type { CSSProperties } from 'react';
import type { GameState } from '@core/types';
import { navigate } from '@app/router';
import { query } from '@app/api';
import { useGame } from '@app/store';
import { dinero } from '@core/util/format';
import { cx, EmptyState, Flag, Screen, TeamMark, Tip } from '@ui/kit';
import './rivales.css';
import { gpShort, mio, plural } from '../clasificacion/comun';
import { lista, PART } from '../auto/comun';
import { estrenos, margenS, parrilla, seg, trato } from './datos';
import { Rival } from './Rival';

function Carriles({ s }: { s: GameState }) {
  const rows = parrilla(s), up = estrenos(s), R = s.season.rounds.filter((r) => r.status !== 'cancelled'), max = Math.max(0.3, ...rows.map((r) => r.gap)), au = query('gridAudit', (a) => a.gridAudit(s), []), me = mio(s), next = R.find((r) => r.status !== 'done'), last3 = R.filter((r) => r.status === 'done').slice(-3).map((r) => r.round), hot = Math.max(...rows.map((r) => last3.reduce((a, n) => a + (up[r.id]?.[n]?.length ?? 0), 0)));
  return (
    <section className="riv-carriles" style={{ '--n': R.length } as CSSProperties}>
      <div className="riv-fila es-cab"><span>Ritmo de carrera</span><span>A cuánto del mejor</span><div className="riv-pista">{R.map((r) => <Tip key={r.round} text={gpShort(r)}><span className={cx(r === next && 'es-prox')}><Flag c={r.nat} w={16} /></span></Tip>)}</div><span>Gasto estimado</span></div>
      {rows.map((x, i) => { const t = s.teams[x.id]!, own = x.id === s.playerTeam, a = au.find((z) => z.team === x.id), many = last3.reduce((n, k) => n + (up[x.id]?.[k]?.length ?? 0), 0); return (
        <button key={x.id} type="button" className={cx('riv-fila', own && 'es-mia')} disabled={own} onClick={() => navigate('rivales', x.id)} style={{ '--c': t.colors.primary } as CSSProperties} aria-label={`${i + 1}.º ${t.name}, a ${seg(x.gap)} del mejor`}>
          <span className="riv-nom"><b>{i + 1}</b><TeamMark team={t} size={32} /><span><strong>{t.name}</strong><small>{own ? 'Tu equipo' : `${x.vs > 0.03 ? `Te saca ${seg(x.vs)}` : x.vs < -0.03 ? `Le sacás ${seg(-x.vs)}` : 'Igual que vos'}`}</small></span></span>
          <span className="riv-gap"><i style={{ width: `${(x.gap / max) * 100}%` }} /><b>{x.gap ? `+${seg(x.gap)}` : 'El mejor'}</b></span>
          <span className="riv-pista">{R.map((r) => { const l = up[x.id]?.[r.round] ?? []; return <span key={r.round} className={cx(r === next && 'es-prox')} title={l.length ? `${gpShort(r)}: ${lista(l.map((p) => PART[p].name.toLowerCase()))}` : undefined}>{l.slice(0, 4).map((_, k) => <i key={k} />)}</span>; })}</span>
          <span className="riv-gasto">{a && a.spendEstM[1] < 3 ? <>Recién empieza<small>{own ? 'gasto real' : trato(me.relTeams[x.id] ?? 0)}</small></> : a ? <>{own ? dinero(a.spendEstM[0], 0) : `${dinero(a.spendEstM[0], 0)} a ${Math.round(a.spendEstM[1])}`}<small>{own ? 'gasto real' : many === hot && hot > 1 ? 'El que más estrena' : trato(me.relTeams[x.id] ?? 0)}</small></> : null}</span>
        </button>); })}
      <p className="u-3 u-chico">Cada cuadrado es una pieza que el equipo declaró nueva esa fecha. El ritmo es una estimación con un margen de {seg(margenS(s))}: se afina a medida que se corren carreras y cuando mejora tu simulador.</p>
    </section>
  );
}
export default function Rivales({ param = '' }: { param?: string }) {
  const s = useGame();
  if (s.manager.unemployed) return <Screen title="Rivales"><EmptyState icon="rivales" title="Hoy no tenés contra quién competir">Cuando vuelvas a dirigir, acá vas a ver qué hace cada uno.</EmptyState></Screen>;
  const rows = parrilla(s), k = rows.findIndex((r) => r.id === s.playerTeam), ahead = rows[k - 1], behind = rows[k + 1], n = (id: string): string => s.teams[id]!.name, rival = s.teams[param] && param !== s.playerTeam ? param : null, ops = s.politics.intel.filter((o) => o.status === 'running'), dif = rival ? rows[k]!.gap - (rows.find((r) => r.id === rival)?.gap ?? 0) : 0;
  return (
    <Screen className="riv" title={rival ? (Math.abs(dif) < 0.005 ? `${n(rival)} anda igual que vos` : dif > 0 ? `${n(rival)} te saca ${seg(dif)} por vuelta` : `A ${n(rival)} le sacás ${seg(-dif)} por vuelta`) : ahead ? `Por ritmo, tu auto es el ${k + 1}.º` : 'Tenés el auto más rápido'} lead={rival ? `Es lo que se calcula desde afuera, con un margen de ${seg(margenS(s, rival))}. Mandar a mirar su auto lo achica.` : <>{ahead ? `Adelante está ${n(ahead.id)}, a ${seg(rows[k]!.gap - ahead.gap)}` : ''}{behind ? `${ahead ? '; atrás viene' : 'Atrás viene'} ${n(behind.id)}, a ${seg(behind.gap - rows[k]!.gap)}` : ''}.{ops.length > 0 && ` Tenés ${plural(ops.length, 'operación', 'operaciones')} en marcha.`}</>}>
      {rival && <nav className="riv-boxes" aria-label="Elegir equipo"><button type="button" onClick={() => navigate('rivales')}>Toda la parrilla</button>{rows.filter((r) => r.id !== s.playerTeam).map((r) => <button key={r.id} type="button" aria-current={r.id === rival ? 'true' : undefined} aria-label={n(r.id)} title={n(r.id)} onClick={() => navigate('rivales', r.id, { replace: true })}><TeamMark team={s.teams[r.id]!} size={34} /></button>)}</nav>}
      {rival ? <Rival key={rival} s={s} rival={rival} /> : <Carriles s={s} />}
    </Screen>
  );
}
