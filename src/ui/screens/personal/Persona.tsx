/** Una persona del plantel (o un puesto vacío): qué sostiene, quién la mira, qué dice su contrato y qué podés hacer. */
import { useState } from 'react';
import type { GameState, Staff, StaffRole } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, EntityLink, FieldStrip, Meter, Modal, Notice, Panel, PersonAvatar, Que, RangeBar, Seal } from '@ui/kit';
import { animo, animoTono, APORTE, ask, ATR_STAFF, chem, cooling, edad, flagStr, lista, negFor, PESA, plantel, quimica, RASGO, ROL, staffRange } from '../pilotos/gente';
import { area, EL, leSirve, llamado, llegan, rumores, sinEsa, sueldo, vence } from './datos';

const Franja = ({ s, r }: { s: GameState; r: StaffRole }) => { const a = area(s, r), rank = (v: number): number => 1 + a.all.filter((x) => x.v > v + 0.05).length; return <FieldStrip label="En la grilla" right={`${a.rank}.º de ${a.all.length}`} format={(v) => `${rank(v)}.º`} points={a.all.map((x) => ({ id: x.id, v: x.v, color: s.teams[x.id]!.colors.primary, name: s.teams[x.id]!.name, mine: x.id === s.playerTeam }))} />; };
function Despido({ s, p, open, onClose }: { s: GameState; p: Staff; open: boolean; onClose: () => void }) {
  const cost = query('staffReleaseCost', (a) => a.staffReleaseCost(s, p), 0), caja = s.teams[s.playerTeam]!.finance.cashM, hoy = area(s, p.role).rank, sin = sinEsa(s, p);
  return (
    <Modal open={open} onClose={onClose} title={`Desvincular a ${p.name}`} size="s" footer={<Seal id={`fuera-${p.id}`} label="Firmar la salida" note="No se puede deshacer." disabled={cost > caja + 2} why="No hay caja para la indemnización" onSeal={() => { const r = run((a, g) => a.releaseStaff(g, p.id), { ok: `${p.name} deja el equipo` }); if (r.ok) navigate('personal', p.role); return r.ok; }} />}>
      <ul className="per-costo"><li><b>{cost ? `Se pagan ${sueldo(cost)}` : 'Sale sin indemnización'}</b><span>{cost ? 'Lo que falta del año y la mitad del resto del contrato. No cuenta para el tope.' : 'No le queda contrato por delante.'}</span></li><li><b>{sin > hoy ? `${ROL[p.role]} pasa de ${hoy}.º a ${sin}.º` : `${ROL[p.role]} sigue ${hoy}.º`}</b><span>Es lo que rinde un interino hasta que llegue alguien.</span></li><li><b>Cumple seis meses de preaviso</b><span>Después puede firmar con cualquiera, y conoce tu fábrica.</span></li></ul>
    </Modal>
  );
}
export function Persona({ s, p }: { s: GameState; p: Staff }) {
  const [out, setOut] = useState(false), t = s.teams[s.playerTeam]!, m = llamado(s, p), neg = negFor(s, p.id), hold = cooling(s, p.id), rum = rumores(s, p), sirve = leSirve(s, p), hoy = area(s, p.role).rank, sin = sinEsa(s, p), d = p.engineerOf ? s.drivers[p.engineerOf] : null, since = flagStr(s, `people:since:${p.id}`), rasgos = p.traits.filter((x) => RASGO[x]), libre = p.role === 'raceEngineer' && !d;
  const renovar = (): void => { const r = run((a, g) => a.openNegotiation(g, 'staff', p.id, g.year + 1, p.role)); if (r.ok) navigate('mercado', p.id); };
  return (
    <Panel className="per-ficha">
      <header><PersonAvatar name={p.name} colors={t.colors} size={60} /><div><h2>{p.name}</h2><p><Que de="role" k={p.role}>{ROL[p.role]}</Que>, {edad(s, p)} años</p></div></header>
      {m ? <Notice tone="bad" action={<Button size="s" kind="primary" onClick={() => navigate('correo', m.id)}>Contestarle</Button>}>{m.subject}. {m.expires ? `Decide el ${fechaCorta(m.expires)}.` : ''}</Notice>
        : p.next ? <Notice tone="warn">Ya firmó con {s.teams[p.next.team]?.name}. Se va el {fechaCorta(p.next.from)}.</Notice> : null}
      <section><h3>Qué sostiene</h3><p>{APORTE[p.role]}</p><Franja s={s} r={p.role} />
        <p className="per-sin">{libre ? 'Hoy no tiene piloto a cargo.' : sin > hoy ? <>Si se va mañana, un interino deja {EL[p.role]} en el puesto <b>{sin}</b>.</> : 'Un interino rendiría parecido: acá se puede mejorar.'}{since && since > `${s.year - 1}-12-31` ? ` Empezó el ${fechaCorta(since)}: todavía se está acomodando.` : ''}</p></section>
      {d && <section><h3>Su piloto</h3><Meter value={chem(s, d.id, p.id)} tone={chem(s, d.id, p.id) < 42 ? 'warn' : 'neutral'} label={<EntityLink kind="driver" id={d.id} />} right={quimica(chem(s, d.id, p.id))} /></section>}
      <section><h3>Lo que más pesa en el puesto</h3><div>{PESA[p.role].map((k) => <RangeBar key={k} label={<Que de="attr" k={k}>{ATR_STAFF[k]}</Que>} range={staffRange(p, k)} />)}</div>{rasgos.length > 0 && <p>{rasgos.map((x) => `${RASGO[x]![0]}. ${RASGO[x]![1]}`).join(' ')}</p>}</section>
      <section><h3>Quién lo tiene en la mira</h3>
        {rum.length > 0 && <p className="u-ojo">Se comenta en el paddock que hay interés de {lista(rum)}.</p>}
        <p>{sirve.length ? <>{rum.length ? 'También le' : 'Le'} mejoraría el área a {sirve.map((x, i) => <span key={x}>{i > 0 && (i === sirve.length - 1 ? ' y a ' : ', a ')}<EntityLink kind="team" id={x} /></span>)}, y {sirve.length === 1 ? 'podría convencer' : 'podrían convencer'}. Un contrato largo encarece el pase.</> : rum.length ? 'Fuera de eso, nadie más tiene un motivo claro para llamar.' : 'Nadie tiene hoy un motivo claro para llamar.'}</p></section>
      <section><h3>Contrato</h3><Meter value={p.morale} tone={animoTono(p.morale)} label="Ánimo" right={animo(p.morale)} />
        <dl><div><dt>Hasta</dt><dd className={cx(vence(s, p) && 'u-ojo')}>{p.contract ? (vence(s, p) ? 'diciembre de este año' : `fines de ${p.contract.until}`) : 'Sin contrato'}</dd></div><div><dt>Sueldo</dt><dd>{sueldo(p.contract?.salaryM ?? 0)} al año</dd></div><div><dt>Si se va a otro equipo, cobrás</dt><dd>{sueldo(ask<number>('staffBuyout', 0, s, p))}</dd></div></dl></section>
      <footer>{!p.next && (neg ? <Button kind="primary" icon="acuerdo" onClick={() => navigate('mercado', p.id)}>Volver a la mesa</Button> : <Button kind={vence(s, p) && !m ? 'primary' : 'secondary'} icon="acuerdo" disabled={!!hold} why={hold ? `No quiere hablar hasta el ${fechaCorta(hold)}` : undefined} onClick={renovar}>{vence(s, p) ? 'Renovar' : 'Extender el contrato'}</Button>)}<Button icon="ojeador" onClick={() => navigate('mercado', `personal:${p.role}`)}>Comparar con el mercado</Button><Button kind="ghost" onClick={() => setOut(true)}>Desvincular</Button></footer>
      <Despido s={s} p={p} open={out} onClose={() => setOut(false)} />
    </Panel>
  );
}
export function Vacante({ s, r }: { s: GameState; r: StaffRole }) {
  const nx = llegan(s, r)[0], a = area(s, r), l = query('marketStaff', (x) => x.marketStaff(s, r), []).filter((x) => x.staff.team !== s.playerTeam), ya = l.filter((x) => !x.staff.team && !x.staff.next && (!x.staff.gardeningUntil || x.staff.gardeningUntil <= s.date) && x.interest > 45), lejos = l.filter((x) => x.staff.team && x.interest > 45);
  return (
    <Panel className="per-ficha">
      <header><div><h2>{ROL[r]}</h2><p>{plantel(s, s.teams[s.playerTeam]!, r).length ? 'Falta una persona' : 'Puesto vacante'}</p></div></header>
      <section><h3>Qué se resiente</h3><p>{APORTE[r]}</p><Franja s={s} r={r} /><p className="per-sin">Con un interino, el área está {a.rank}.º de {a.all.length}.</p></section>
      {nx ? <Notice>{nx.name} ya firmó y empieza el {fechaCorta(nx.next!.from)}. Los primeros cuatro meses son de adaptación.</Notice> : <section className="per-dos"><h3>Cómo cubrirlo</h3>
        <div><b>Ascender a alguien de la casa</b><p>Empieza hoy, con contrato de dos o tres años y sueldo bajo. Conoce la fábrica; el nivel es el de un equipo de tu tamaño.</p><Button onClick={() => { const x = run((q, g) => q.promoteStaff(g, r), { ok: 'Ascenso firmado' }); if (x.ok) navigate('personal', x.value.staffId); }}>Ascender hoy</Button></div>
        <div><b>Salir al mercado</b><p>{ya.length ? `Hay ${ya.length} sin contrato que ${ya.length === 1 ? 'escucharía' : 'escucharían'} y ${ya.length === 1 ? 'empezaría' : 'empezarían'} enseguida. ` : 'Libre no hay nadie que quiera venir. '}{lejos.length ? `Otros ${lejos.length} tienen equipo: cumplen un preaviso de seis meses a un año.` : ''}</p><Button kind="primary" icon="ojeador" onClick={() => navigate('mercado', `personal:${r}`)}>Ver candidatos</Button></div></section>}
    </Panel>
  );
}

