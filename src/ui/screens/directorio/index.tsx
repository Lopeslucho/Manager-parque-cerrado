/** Directorio: ¿qué esperan de mí y qué tan firme estoy? La carta de los dueños y la escalera a la salida. */
import { useState } from 'react';
import type { Commitment, GameState, InboxItem } from '@core/types';
import { goalText, longText } from '@core/mgmt/business/board';
import { freeSlots } from '@core/mgmt/world/agenda';
import { isPending } from '@core/mgmt/common';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { dinero, num } from '@core/util/format';
import { mesLargo, monthOf } from '@core/util/dates';
import { ask as preguntar, Button, ChoiceList, cx, DocPaper, EmptyState, mailChoices, Panel, Prose, say, Screen } from '@ui/kit';
import './directorio.css';
import { cuando, lista, mio, plural } from '../clasificacion/comun';
import { Pendiente } from '../correo/Pendiente';
import { DICHO, ESTADO, neto, PEDIDO, quien } from './trato';
import { Cierre, Escalera, Pulso } from './Trato';

const TITULO: Record<string, string> = { 'Muy conformes con tu trabajo.': 'Los dueños están muy conformes', 'Conformes.': 'Los dueños están conformes', 'Atentos, sin alarma.': 'Los dueños te miran de cerca', 'Impacientes.': 'Los dueños se impacientan' };
const M = (v: number): string => dinero(v);
function Carta({ s }: { s: GameState }) {
  const t = mio(s), b = t.board, q = quien(s), v = query('boardView', (a) => a.boardView(s), null), pos = s.season.teams.find((x) => x.id === s.playerTeam)?.pos, done = s.season.rounds.some((r) => r.results.RACE), c = b.confidence, u = s.biz?.ultimatums[s.playerTeam], w = s.biz?.warnings[s.playerTeam], net = neto(v?.reasons ?? []), tl = (up: boolean): string[] => [...new Set(net.filter((r) => r.w > 0 === up).map((r) => DICHO[r.key]).filter((x): x is string => !!x))].slice(0, 2);
  const good = tl(true), bad = tl(false), own = t.finance.ownerBudgetM, gap = pos ? b.targetPos - pos : 0, long = b.longTerm.map((g) => longText(g).replace('1.º o mejor', '1.º')).filter(Boolean), first = s.manager.name.split(' ')[0];
  const nuevo = !done && !w && !u && !net.length;
  const open = nuevo ? 'Te damos la bienvenida. Arrancás con el crédito de quien recién llega; el resto se gana en la pista.' : u ? 'Esta carta no nos gusta escribirla. Los resultados no llegan y ya lo hablamos.' : w ? 'Te lo dijimos en persona y lo repetimos por escrito: así no podemos seguir mucho más.' : c >= 75 ? 'Estamos muy conformes con tu trabajo, y queríamos que quedara por escrito.' : c >= 58 ? 'Estamos conformes con cómo llevás el equipo.' : 'Seguimos de cerca lo que pasa en el equipo. Todavía no hay alarma, pero la distancia se nota.';
  const race = !done ? `Para ${s.year} te pedimos ${goalText(s, s.playerTeam)}. Es lo que corresponde a este auto y a esta gente.` : gap >= 0 ? `Te pedimos ${goalText(s, s.playerTeam)}. Hoy el equipo está ${pos}.º${gap > 0 ? ': más de lo que esperábamos' : ', donde tiene que estar'}.` : `Te pedimos ${goalText(s, s.playerTeam)}. Hoy el equipo está ${pos}.º, ${gap === -1 ? 'un puesto' : `${-gap} puestos`} por debajo.`;
  const why = [good.length ? `Valoramos ${lista(good)}.` : '', bad.length ? `Nos preocupa${bad.length > 1 ? 'n' : ''} ${lista(bad)}.` : ''].filter(Boolean).join(' '), plazo = u ? `Necesitamos ${plural(u.needPoints, 'punto', 'puntos')} en las próximas ${u.rounds} carreras. Si no llegan, vamos a buscar a otra persona.` : '';
  const text = [open, race, why, plazo, own >= 1 ? `Este año ponemos ${M(own)}. Cuidalos.` : 'Este año no ponemos plata: el equipo se paga solo.', long.length ? `Más adelante esperamos ${lista(long)}.` : ''].filter(Boolean);
  return <DocPaper kind="carta" from={q.from} to={s.manager.name} className="dir-carta" foot={<><p className="dir-firma">{q.name}</p>{q.socio && <p className="dir-socio">Con {q.socio.name}, dueño del {num(q.socio.sharePct)} % desde {q.socio.year}</p>}</>}><p className="dir-hola">{first}:</p>{text.map((x, i) => <p key={i}>{x}</p>)}<p className="dir-lugar">{mesLargo(monthOf(s.date))} de {s.year}</p></DocPaper>;
}
function Promesas({ s, list }: { s: GameState; list: Commitment[] }) {
  if (!list.length) return null;
  return <Panel title="Lo que les prometiste" actions={<Button size="s" kind="ghost" onClick={() => navigate('cuaderno', 'promesas')}>Todas tus promesas</Button>}><ul className="dir-prom">{list.map((c) => { const inv = c.metric === 'biz:constructorsPos', at = inv ? (c.progress ? Math.min(1, c.target / c.progress) : 0) : Math.min(1, c.progress / Math.max(1, c.target)); return <li key={c.id}><b>{say(c.textKey, c.vars)}</b><i><i style={{ width: `${at * 100}%` }} /></i><span>{inv ? (c.progress ? `Hoy ${num(c.progress)}.º` : 'Todavía no hay tabla') : `${num(c.progress)} de ${num(c.target)}`}, vence {cuando(s.date, c.due)}</span></li>; })}</ul></Panel>;
}
export default function Directorio() {
  const s = useGame(), [, bump] = useState(0), t = mio(s);
  if (s.manager.unemployed || !s.biz) return <Screen title="Directorio"><EmptyState icon="directorio" title="Hoy no respondés ante nadie" action={<Button kind="primary" onClick={() => navigate('historia')}>Ver tu carrera</Button>}>Cuando firmes con un equipo, sus dueños van a escribirte acá.</EmptyState></Screen>;
  const mail = s.inbox.filter((m) => m.kind === 'board' && isPending(m) && m.choices?.length), prom = s.commitments.filter((c) => c.status === 'open' && c.to.kind === 'board'), dem = (s.biz.demands ?? []).filter((d) => d.team === s.playerTeam).slice(-6).reverse(), free = freeSlots(s), met = query('agendaOptions', (a) => a.agendaOptions(s), []), can = (k: string): { ok: boolean; why?: string } => { const o = met.find((x) => x.activity === k); return { ok: !!o?.available, why: o?.reason }; }, R = can('boardMeeting'), O = can('ownerCall'), v = query('boardView', (a) => a.boardView(s), null);
  const plan = (k: 'boardMeeting' | 'ownerCall'): void => { run((a, g) => a.planAgenda(g, k), { ok: k === 'boardMeeting' ? 'Reunión anotada para esta semana' : 'Llamado anotado para esta semana' }); bump((n) => n + 1); };
  const renuncia = async (): Promise<void> => { if (await preguntar({ title: `¿Renunciar a ${t.name}?`, body: <p>Te vas hoy, sin indemnización. El equipo sigue sin vos, y vas a tener que esperar a que otro te llame.</p>, options: [{ id: 'no', label: 'Quedarme' }, { id: 'si', label: 'Renunciar', kind: 'danger' }] }) === 'si') { if (run((a, g) => a.resign(g), { ok: `Renunciaste a ${t.name}` }).ok) navigate('escritorio'); } };
  return (
    <Screen className="dir" title={v ? (!v.reasons.length && !s.biz.warnings[t.id] && !s.season.rounds.some((r) => r.results.RACE) ? 'Los dueños te dan crédito' : null) ?? TITULO[v.mood] ?? (s.biz.ultimatums[t.id] ? 'Te pusieron un plazo' : 'Te lo advirtieron: esperan una reacción') : 'Directorio'} lead={v ? `${s.biz.ultimatums[t.id] ? `${v.mood} ` : ''}Este año te piden ${goalText(s, s.playerTeam)}.` : undefined}>
      {mail.map((m) => <Pendiente key={m.id} s={s} m={m} title="Te piden algo y esperan respuesta" />)}
      <div className="dir-frente"><Carta s={s} /><Escalera s={s} /></div>
      <Panel title="Si el año termina así" strong><Cierre s={s} /></Panel>
      <Panel title="Lo que les movió la confianza"><Pulso s={s} /></Panel>
      <div className="dir-abajo">
        <Panel title="Qué podés hacer" note={free ? `Te ${free === 1 ? 'queda' : 'quedan'} ${plural(free, 'hueco', 'huecos')} esta semana.` : 'No te quedan huecos esta semana.'}><ul className="dir-acc">
          <li><div><b>Reunión de directorio</b><p>Llevás números y un plan. Vale más antes de un mal resultado que después.</p></div><Button size="s" kind="primary" disabled={!R.ok} why={R.why} onClick={() => plan('boardMeeting')}>Anotarla</Button></li>
          <li><div><b>Llamar al dueño</b><p>Sin actas. Sirve para saber cómo está antes de que te lo diga una carta.</p></div><Button size="s" disabled={!O.ok} why={O.why} onClick={() => plan('ownerCall')}>Anotarlo</Button></li>
          <li><div><b>Pedir más plata</b><p>Se puede, y se paga con confianza.</p></div><Button size="s" onClick={() => navigate('finanzas', 'plata')}>Ver cuánto</Button></li>
          <li><div><b>Renunciar</b><p>Tu contrato va hasta fin de {s.manager.contractUntil} y cobrás {M(s.manager.salaryM)} por año.</p></div><Button size="s" kind="ghost" disabled={!!s.weekend} why="Terminá el fin de semana antes" onClick={() => void renuncia()}>Renunciar</Button></li>
        </ul></Panel>
        <div className="dir-col"><Promesas s={s} list={prom} />
          {dem.length > 0 && <Panel title="Lo que te fueron pidiendo"><ul className="dir-dem">{dem.map((d) => <li key={d.id} className={ESTADO[d.status]?.[1]}><b>{(PEDIDO[d.key] ?? (() => 'Un pedido'))(d.vars)}</b><span className={cx(ESTADO[d.status]?.[1])}>{ESTADO[d.status]?.[0]}</span></li>)}</ul></Panel>}</div>
      </div>
      <p className="u-3 u-chico">Los dueños tienen carácter de juego según el tipo de propiedad: {quien(s).label.toLowerCase()}. No describe a personas reales.</p>
    </Screen>
  );
}
