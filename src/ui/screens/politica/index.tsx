/** Política: ¿me alcanzan los votos? La Comisión, lo que podés proponer y el frente con los comisarios. */
import { useState } from 'react';
import { nextMeeting } from '@core/mgmt/world';
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { Button, cx, EmptyState, Panel, Screen, Tabs } from '@ui/kit';
import './politica.css';
import { chance, mio, plural } from '../clasificacion/comun';
import { espera, Pendiente } from '../correo/Pendiente';
import { sale } from './votos';
import { Comision } from './Comision';
import { Comisarios, Proponer } from './Resto';

/** los correos con decisión que son de política: defensa, apelación, directivas, favores, votos y Concordia */
const POLITICO = /^w:(defend|appeal|directive|favor|trade|vote|concorde):/;
type Tab = 'comision' | 'proponer' | 'comisarios';
export default function Politica({ param = '' }: { param?: string }) {
  const s = useGame(), P = s.politics, prop = P.proposals.find((p) => p.id === param), inv = P.investigations.find((v) => v.id === param), tab: Tab = param === 'proponer' ? 'proponer' : param === 'comisarios' || inv ? 'comisarios' : 'comision', open = P.proposals.filter((p) => p.status === 'open').sort((a, b) => a.votesOn.localeCompare(b.votesOn)), p = prop?.status === 'open' ? prop : open[0], old = P.proposals.filter((x) => x.status !== 'open'), [all, setAll] = useState(false);
  if (s.manager.unemployed) return <Screen title="Política"><EmptyState icon="politica" title="En la Comisión se sientan los equipos">Sin uno no tenés voto. Las reglas las están discutiendo otros.</EmptyState></Screen>;
  const mail = s.inbox.filter((m) => espera(m) && m.choices!.some((c) => POLITICO.test(String(c.action ?? ''))));
  const cap = mio(s).politicalCapital, lead = p ? <>{open.length === 1 ? 'Hay una propuesta en la mesa' : `Hay ${open.length} propuestas en la mesa`}. {!p.playerVote ? 'Todavía no dijiste cómo votás.' : `Vas a votar ${p.playerVote === 'yes' ? 'a favor' : p.playerVote === 'no' ? 'en contra' : 'en blanco'}.`} Tu capital político es {num(cap)}.</> : `La próxima reunión es el ${fechaCorta(nextMeeting(s))}. Tu capital político es ${num(cap)}.`;
  return (
    <Screen className="pol" title={p ? `La Comisión vota el ${fechaCorta(p.votesOn)}` : tab === 'comisarios' ? 'El frente con los comisarios' : 'Hoy no hay nada para votar'} lead={lead} tabs={<Tabs<Tab> label="Qué mirar" value={tab} onChange={(k) => navigate('politica', k === 'comision' ? undefined : k, { replace: true })} options={[{ value: 'comision', label: 'La Comisión' }, { value: 'proponer', label: 'Proponer una regla' }, { value: 'comisarios', label: 'Comisarios y directivas' }]} />}>
      {mail.map((m) => <Pendiente key={m.id} s={s} m={m} title="Esperan tu respuesta" />)}
      {tab === 'proponer' ? <Proponer s={s} /> : tab === 'comisarios' ? <Comisarios s={s} focus={inv?.id} /> : <>
        {open.length > 1 && <nav className="pol-orden" aria-label="Orden del día">{open.map((x) => <button key={x.id} type="button" aria-current={x.id === p?.id ? 'true' : undefined} onClick={() => navigate('politica', x.id, { replace: true })}><b>{x.title}</b><span>{fechaCorta(x.votesOn)}; que salga, {chance(sale(s, x, x.playerVote))}</span></button>)}</nav>}
        {p ? <Comision key={p.id} s={s} p={p} /> : <EmptyState icon="politica" title="La mesa está vacía" action={<Button kind="primary" onClick={() => navigate('politica', 'proponer')}>Proponer una regla</Button>}>La Comisión se junta el {fechaCorta(nextMeeting(s))}. Si querés cambiar algo, este es el momento de llevarlo.</EmptyState>}
        {old.length > 0 && <Panel title="Lo que ya se votó"><ul className="pol-viejas">{old.slice(0, all ? 30 : 5).map((x) => <li key={x.id} className={cx(x.id === param && 'es-on')}><i className={x.status === 'passed' ? 'es-yes' : 'es-no'} /><b>{x.title}</b><span>{x.status === 'passed' ? `Aprobada, rige en ${x.effectiveYear}` : 'Rechazada'}</span><span>{x.playerVote === 'yes' ? 'Votaste a favor' : x.playerVote === 'no' ? 'Votaste en contra' : 'No votaste'}</span><time>{fechaCorta(x.votesOn)} de {x.votesOn.slice(0, 4)}</time></li>)}</ul>{old.length > 5 && <Button size="s" kind="ghost" onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver las ${plural(Math.min(30, old.length), 'votación', 'votaciones')}`}</Button>}</Panel>}
        <p className="u-3 u-chico">El Pacto de la Concordia, que reparte los premios, vence a fin de {P.concorde.until}.</p>
      </>}
    </Screen>
  );
}
