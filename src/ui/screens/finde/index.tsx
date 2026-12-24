/** Fin de semana: qué sesión viene, cómo llegás y qué falta preparar. La sesión en vivo es #carrera/<sesión>. */
import type { SessionKey } from '@core/types';
import { api, query } from '@app/api';
import { navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { Button, Causes, cx, EmptyState, Panel, Screen } from '@ui/kit';
import { SESION } from '../carrera/textos';

export default function Finde() {
  const s = useGame(), w = s.weekend, r = s.season.rounds.find((x) => x.round === w?.round);
  if (!w || !r) return <Screen title="Fin de semana"><EmptyState icon="bandera" title="Todavía no hay carrera" action={<Button kind="primary" onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>El fin de semana se abre el jueves previo a cada fecha.</EmptyState></Screen>;
  const fin = w.stage === 'debrief' || w.stage === 'done', delegar = async (k: SessionKey): Promise<void> => { const { quickSession } = await import('@core/mgmt/api'); run((a, g) => a.applySession(g, quickSession(a.buildSession(g, k, null as never))), {}); };
  return (
    <Screen title={r.gpName} lead={fin ? 'Terminó el fin de semana.' : `Sigue ${SESION[w.nextSession].toLowerCase()}.`}>
      <ol className="lista-limpia">{w.sessions.map((k) => { const hecha = w.done.includes(k), va = w.nextSession === k && !hecha; return <li key={k} className={cx(va && 'es-ahora')} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--linea-2)' }}><b className="u-crece">{SESION[k]}</b><span className="u-2">{hecha ? r.results[k]?.classification.filter((c) => c.teamId === s.playerTeam).map((c) => `${s.drivers[c.driverId]!.last} ${c.pos}.º`).join(', ') : ''}</span>{va && <><Button onClick={() => void delegar(k)}>Que la corra tu gente</Button><Button kind="primary" onClick={() => navigate('carrera', k)}>{w.liveSave ? 'Retomar' : 'Al muro'}</Button></>}</li>; })}</ol>
      {fin && <Panel strong title="Por qué terminó así"><Causes items={query('explainRound', (a) => a.explainRound(s, w.round), [])} /><Button kind="primary" onClick={() => { run((a, g) => a.finishWeekend(g)); navigate('escritorio'); }}>Volver a la fábrica</Button></Panel>}
      {!fin && api && null}
    </Screen>
  );
}
