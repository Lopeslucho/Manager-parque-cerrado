/** Conseguir plata: a quién pedirle, cuánto cuesta y qué te deja debiendo. */
import { useMemo, useState } from 'react';
import type { GameState } from '@core/types';
import { loanCapacityM, loanRate } from '@core/mgmt/business/loans';
import { askOwner } from '@core/mgmt/business/board';
import { repayLoan } from '@core/mgmt/business';
import { slotFree } from '@core/mgmt/business/sponsors';
import { SLOTS } from '@core/mgmt/business/config';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { dinero, num } from '@core/util/format';
import { addDays, fechaCorta } from '@core/util/dates';
import { ask as preguntar, Button, Facts, Notice, Panel, Seal, Segmented, Slider } from '@ui/kit';
import { chance, flagS, mio, odds, plural } from '../clasificacion/comun';
import { flujo } from './cuentas';

const M = (v: number): string => dinero(v);
function Banco({ s }: { s: GameState }) {
  const id = s.playerTeam, f = mio(s).finance, max = Math.floor(loanCapacityM(s, id)), [m, setM] = useState(Math.max(1, Math.min(max, 20))), [y, setY] = useState(3), v = Math.min(m, max), l = f.loan, tot = v + (l?.principalM ?? 0), rate = loanRate(s, id, tot, y), i = rate / 1200, n = y * 12, cuota = (tot * i) / (1 - (1 + i) ** -n), [pay, setPay] = useState(5), top = l ? Math.floor(Math.min(l.principalM, Math.max(0, f.cashM)) * 10) / 10 : 0;
  return (
    <Panel title="El banco" note={max >= 1 ? `Te presta hasta ${M(max)} por lo que ingresás y por el nombre del equipo.` : 'Hoy no te presta más: la deuda ya es alta para lo que ingresás.'}>
      {l && <div className="fin-debe"><p>Debés <b>{M(l.principalM)}</b> al {num(l.ratePct, 1)} % anual. Pagás {M(l.monthlyM)} por mes hasta {fechaCorta(l.until)} de {l.until.slice(0, 4)}.</p>{top >= 1 && <div><Slider label="Cancelar antes" min={1} max={top} step={0.5} value={Math.min(pay, top)} onChange={setPay} format={M} /><Button size="s" onClick={() => run((_a, g) => repayLoan(g, g.playerTeam, Math.min(pay, top)), { ok: `Cancelaste ${M(Math.min(pay, top))}` })}>Pagar {M(Math.min(pay, top))} ahora</Button></div>}</div>}
      {max >= 1 && <>
        <Slider label={l ? 'Pedir además' : 'Cuánto'} min={1} max={max} step={1} value={v} onChange={setM} format={M} />
        <Segmented label="Plazo" value={y} onChange={setY} options={[1, 2, 3, 4, 6].map((k) => ({ value: k, label: k === 1 ? '1 año' : `${k} años` }))} block />
        <Facts items={[['Tasa anual', `${num(rate, 1)} %`, l ? 'se renegocia toda la deuda junta' : undefined], ['Cuota por mes', M(cuota)], ['Terminás devolviendo', M(cuota * n), `${M(cuota * n - tot)} de intereses`]]} />
        <Seal id={`prestamo-${s.date}-${v}-${y}`} label={`Mantené para pedir ${M(v)}`} note={`La plata entra hoy. La cuota empieza el mes que viene y no se negocia.`} onSeal={() => run((a, g) => a.takeLoan(g, v, y), { ok: `Entraron ${M(v)}` }).ok} />
      </>}
    </Panel>
  );
}
function Duenos({ s }: { s: GameState }) {
  const id = s.playerTeam, o = s.biz?.owners[id], t = mio(s), [m, setM] = useState(10), asked = o && o.askedYear === s.year ? o.askedM : 0, on = flagS(s, `biz.askedOn.${id}`), wait = asked > 0 && on ? addDays(on, 60) : '', closed = !!wait && wait > s.date, max = Math.max(10, Math.round((o?.commitM ?? 40) * 0.8));
  const p = useMemo(() => (closed ? 0 : odds(s, (x) => askOwner(x, id, m).ok, 40)), [s, s.date, m, closed, t.board.confidence]);
  const cost = useMemo(() => { for (let k = 1; k < 30; k++) { const g = { ...s, rng: k * 104729, teams: { ...s.teams, [id]: { ...t, board: { ...t.board, history: [...t.board.history] }, finance: { ...t.finance, ledger: [...t.finance.ledger] } } }, biz: structuredClone(s.biz), flags: { ...s.flags }, decisions: [...s.decisions] }; if (askOwner(g, id, m).ok) return t.board.confidence - g.teams[id]!.board.confidence; } return null; }, [s, s.date, m, closed]);
  const go = async (): Promise<void> => { if (await preguntar({ title: `¿Pedirle ${M(m)} a ${o?.name ?? 'los dueños'}?`, body: <p>Si dicen que no, igual queda la mala impresión. Si dicen que sí, no vas a poder volver a pedir por dos meses.</p>, options: [{ id: 'si', label: `Pedir ${M(m)}`, kind: 'primary' }, { id: 'no', label: 'Ahora no' }] }) === 'si') run((a, g) => a.askOwner(g, m), { ok: `Los dueños pusieron ${M(m)}` }); };
  if (!o) return null;
  return (
    <Panel title="Los dueños" note={`${o.name}. Este año ya ponen ${M(t.finance.ownerBudgetM)}${asked ? ` y te dieron ${M(asked)} extra` : ''}.`}>
      {closed ? <Notice>Ya pediste hace poco. Van a escucharte de nuevo a partir del {fechaCorta(wait)}.</Notice> : <>
        <Slider label="Cuánto pedir" min={1} max={max} step={1} value={m} onChange={setM} format={M} />
        <Facts items={[['Que digan que sí', chance(p), p < 0.15 ? 'es más de lo que piensan poner' : undefined], ['Si dicen que sí', cost ? `−${num(cost, 0)} de confianza` : '–', 'no hay que devolverla'], ['Si dicen que no', '−3 de confianza']]} />
        <Button onClick={() => void go()}>Pedirles {M(m)}</Button>
      </>}
      <p className="u-3 u-chico">Confían en vos {num(t.board.confidence)} sobre 100. <button type="button" className="enlace" onClick={() => navigate('directorio')}>Ver qué esperan</button></p>
    </Panel>
  );
}
export function Plata({ s }: { s: GameState }) {
  const f = useMemo(() => flujo(s), [s, s.date, mio(s).finance.ledger.length, mio(s).finance.loan?.principalM]), slots = SLOTS.filter((_x, i) => slotFree(mio(s), i, s.year, s.year)).length;
  const need = f.low ? Math.max(0, 8 - f.low.lo) : 0;
  return <>
    <p className="fin-frase">{need > 1 ? <>Para no quedar en cero ni en el peor caso te faltan <b>{M(need)}</b> antes de fin de año.</> : <>Hoy no te hace falta: aun en el peor caso el mes más flaco cierra con <b>{M(f.low?.lo ?? 0)}</b>. Pedir igual cuesta.</>}</p>
    <div className="fin-dos"><Banco s={s} /><Duenos s={s} /></div>
    <Panel title="Sin pedirle a nadie"><ul className="fin-otras">
      <li><div><b>{slots > 0 ? `${plural(slots, 'espacio libre', 'espacios libres')} en el auto` : 'El auto está todo vendido'}</b><p>Una marca nueva es plata todos los años y no hay que devolverla.</p></div><Button size="s" onClick={() => navigate('patrocinadores')}>Ver los espacios</Button></li>
      <li><div><b>Recortar una partida</b><p>El efecto se ve al instante y se puede deshacer.</p></div><Button size="s" onClick={() => navigate('finanzas', 'presupuesto')}>Ir al presupuesto</Button></li>
    </ul></Panel>
  </>;
}
