/** Un correo abierto: quién escribe, qué pasa, de quién se habla y qué se puede contestar. */
import { useState } from 'react';
import type { GameState, InboxItem } from '@core/types';
import { fechaLarga } from '@core/util/dates';
import { num } from '@core/util/format';
import { cuando, hace } from '@app/milestones';
import { navigate } from '@app/router';
import { noSePudo } from '@app/advance';
import { run } from '@app/store';
import { Button, ChoiceList, cx, DocPaper, EntityLink, fallbackChoice, HelmetAvatar, Icono, mailChoices, PersonAvatar, Prose, TeamMark } from '@ui/kit';
import { icon, left, people, signed, target, thread, waiting } from './bandeja';

/** lo que dijo el motor al decidir: el correo no lo guarda, así que vale mientras dura la sesión */
const after = new Map<string, string[]>();
const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const morale = (m: number): string => (m >= 80 ? 'muy arriba' : m >= 65 ? 'bien' : m >= 50 ? 'normal' : m >= 35 ? 'bajo' : 'por el piso');
const bond = (r: number): string => (r >= 50 ? 'te banca' : r >= 15 ? 'buena' : r > -15 ? 'correcta' : r > -50 ? 'tirante' : 'rota');

/** El momento de cada piloto nombrado, en columnas: sirve para decidir a quién le toca. */
function About({ s, i }: { s: GameState; i: InboxItem }) {
  const { drivers, staff } = people(s, i), p = staff.map((id) => s.staff[id]!), d = drivers.map((id) => s.drivers[id]!);
  if (!d.length && !p.length) return null;
  const row = (id: string): string => { const r = s.season.drivers.find((x) => x.id === id); return r && r.points ? `${r.pos}.º, ${num(r.points)} pts` : r ? `${r.pos}.º, sin puntos` : 'no corre en F1'; };
  const facts: [string, (x: (typeof d)[number]) => string][] = [['Campeonato', (x) => row(x.id)], ['Ánimo', (x) => morale(x.morale)], ['Relación con vos', (x) => bond(x.relTeam)], ['Contrato', (x) => (x.contract ? `hasta ${x.contract.until}` : 'sin contrato')]];
  return (
    <section className="cor-sobre">
      <h2>De quién se habla</h2>
      {d.length > 0 && <table><thead><tr><td />{d.map((x) => <th key={x.id} scope="col"><EntityLink kind="driver" id={x.id} plain className="celda"><HelmetAvatar colors={x.helmet} seed={x.id} size={26} /><span>{x.last}</span></EntityLink></th>)}</tr></thead>
        <tbody>{facts.map(([k, f]) => <tr key={k}><th scope="row">{k}</th>{d.map((x) => <td key={x.id}>{f(x)}</td>)}</tr>)}</tbody></table>}
      {p.map((x) => <p key={x.id} className="cor-gente"><PersonAvatar name={x.name} colors={s.teams[s.playerTeam]!.colors} size={34} /><span><EntityLink kind="staff" id={x.id}>{x.name}</EntityLink><small>Ánimo {morale(x.morale)}{x.contract ? `, contrato hasta ${x.contract.until}` : ''}</small></span></p>)}
    </section>
  );
}
function Before({ s, i }: { s: GameState; i: InboxItem }) {
  const l = thread(s, i);
  return l.length ? <section className="cor-antes"><h2>Lo anterior</h2>{l.map((x) => { const c = x.choices?.find((q) => q.id === x.chosen); return <button key={x.id} type="button" onClick={() => navigate('correo', x.id)}><span>{hace(s.date, x.date)}</span><b>{x.subject}</b>{c && <small>{x.vars?._auto ? 'No contestaste y se hizo' : 'Elegiste'}: {low(c.label)}</small>}</button>; })}</section> : null;
}
function Decide({ s, i, next }: { s: GameState; i: InboxItem; next?: InboxItem }) {
  const [busy, setBusy] = useState(false), open = waiting(i), n = left(s, i), def = fallbackChoice(i), got = after.get(i.id);
  const choose = (id: string): void => {
    setBusy(true); navigate('correo', i.id, { replace: true }); // sin esto, al dejar de esperar respuesta la lista abriría otro
    const c = i.choices!.find((x) => x.id === id)!, r = run((a, g) => a.chooseInbox(g, i.id, id), { sound: 'confirm', ok: `Decidido: ${low(c.label)}` });
    if (!r.ok) noSePudo(i.id);
    if (r.ok && r.messageKey) after.set(i.id, r.messageKey.split(' · ').filter(Boolean).map((t) => t.replace(/ -(?=\d)/g, ' −')));
    setBusy(false);
  };
  if (open) return (
    <section className={cx('cor-decidir', (i.urgent || n <= 1) && 'es-ya')}>
      <header><h2>Tu respuesta</h2><p><Icono n="reloj" size={17} />{i.urgent ? 'El calendario espera a que contestes' : n <= 0 ? 'Vence hoy' : `Vence ${cuando(s.date, i.expires ?? s.date)}`}</p></header>
      <ChoiceList choices={mailChoices(s, i)} busy={busy} onChoose={choose} extra={def && i.expires ? <>{n <= 0 ? 'Si termina el día sin respuesta' : `Si ${cuando(s.date, i.expires)} termina sin respuesta`}, se hace esto: <b>{low(def.label)}</b>.</> : undefined} />
    </section>
  );
  const c = i.choices!.find((x) => x.id === i.chosen);
  return (
    <section className="cor-decidir es-hecha">
      <header><h2>{i.vars?._auto ? 'Venció sin respuesta' : 'Lo que decidiste'}</h2></header>
      <p className="cor-elegida"><Icono n={i.vars?._auto ? 'reloj' : 'tilde'} size={20} /><span><b>{c?.label}</b>{c?.hint && <small>{c.hint}</small>}</span></p>
      {!got && i.choices!.length > 1 && <p className="cor-dejaste">Dejaste pasar: {i.choices!.filter((x) => x.id !== i.chosen).map((x) => low(x.label)).join('; ')}.</p>}
      {got && <ul className="cor-cambio" aria-label="Qué cambió">{got.map((t) => <li key={t}>{t}</li>)}</ul>}
      {(got || next) && <footer>{next ? <Button kind={got ? 'primary' : 'secondary'} iconEnd="adelante" onClick={() => navigate('correo', next.id)}>Lo que sigue: {next.subject}</Button> : <p>No queda nada más por contestar.</p>}</footer>}
    </section>
  );
}

export function Lectura({ s, i, next }: { s: GameState; i: InboxItem; next?: InboxItem }) {
  const t = s.teams[s.playerTeam]!, to = target(i), paper = i.kind === 'fia' || i.kind === 'board';
  const go = to && <Button iconEnd="adelante" onClick={() => navigate(to.screen, to.id)}>{to.label}</Button>;
  return (
    <article className="cor-carta" aria-label={i.subject}>
      <div className="cor-texto">
        {paper
          ? <DocPaper kind={i.kind === 'fia' ? 'fia' : 'carta'} from={i.from} to={<>Jefatura de {t.name}</>} date={i.date} title={i.subject}><Prose text={i.body} /></DocPaper>
          : <><header className="cor-cab">
              <span className="cor-foto">{signed(s, i) ? <PersonAvatar name={i.from} colors={t.colors} size={44} /> : i.from.startsWith('Tu ') ? <TeamMark team={t} size={44} /> : <Icono n={icon(i)} size={24} />}</span>
              <p><b>{i.from}</b>{!i.from.toLowerCase().includes(i.fromRole.toLowerCase()) && <span>{i.fromRole}</span>}</p><time dateTime={i.date}>{fechaLarga(i.date).replace(` de ${s.year}`, '')}</time>
            </header><h1>{i.subject}</h1><Prose text={i.body} /></>}
        {i.choices?.length ? <Decide key={i.id} s={s} i={i} next={next} /> : null}
        {go && <div className="cor-ir">{go}</div>}
      </div>
      <aside className="cor-lado"><About s={s} i={i} /><Before s={s} i={i} /></aside>
    </article>
  );
}
