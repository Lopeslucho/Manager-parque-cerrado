/** Un juvenil elegido: qué le falta, cuánto promete y los pasos que podés dar hoy. */
import { useState } from 'react';
import type { Driver, GameState } from '@core/types';
import { dinero } from '@core/util/format';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, EntityLink, Flag, HelmetAvatar, Meter, Modal, Panel, RangeBar, Segmented } from '@ui/kit';
import { ask, animo, animoTono, edad, flagNum, juniorTeam, negFor, plural, promesa, promesaCon } from '../pilotos/gente';
import { Cita, Salio } from '../pilotos/Cita';
import { libres, mitad, visto } from '../mercado/Ficha';
import { campania, donde, escalon, esYa, META, novato, paso, pruebas, puntos, reserva, siTermina } from './datos';

type K = 'F2' | 'F3';
/** Dónde corre: los equipos de la categoría, ordenados por cómo les va este año, con lo que cobran */
function Butacas({ s, d, open, onClose }: { s: GameState; d: Driver; open: boolean; onClose: () => void }) {
  const c = campania(s, d), [k, setK] = useState<K>(d.series === 'F2' || (d.series === 'F3' && (c?.pos ?? 99) <= 8) ? 'F2' : 'F3'), j = k === 'F2' ? s.juniors.f2 : s.juniors.f3, ya = esYa(s, k), res = reserva(s, d), caja = s.teams[s.playerTeam]!.finance.cashM, left = j.rounds.filter((r) => !r.done).length / Math.max(1, j.rounds.length);
  const rows = j.teams.map((t) => ({ id: t.id, pts: t.drivers.reduce((a, x) => a + (j.standings.find((y) => y.id === x)?.points ?? 0), 0), price: ask<number>('seatPrice', 0, s, k, t.id) * (ya ? left * 1.1 : 1), who: t.drivers })).sort((a, b) => b.pts - a.pts || b.price - a.price);
  return (
    <Modal open={open} onClose={onClose} title={`Dónde corre ${d.last} en ${ya ? s.year : s.year + 1}`} size="l">
      <div className="aca-but"><Segmented label="Categoría" value={k} onChange={setK} options={[{ value: 'F2', label: 'Fórmula 2' }, { value: 'F3', label: 'Fórmula 3' }]} /><p className="u-2">{ya ? 'Empieza en la próxima fecha y se paga ahora, sólo por lo que falta del campeonato.' : `Se reserva hoy y se paga el 1 de enero. Con los de arriba se gana antes; piden más plata y eligen a quién suben.`}</p>
        <ul>{rows.map((r, i) => { const el = res?.k === k && res.team === r.id, corre = d.series === k && d.seriesTeam === r.id; return <li key={r.id} className={cx(el && 'es-elegida')}><b className="u-dato">{i + 1}.º</b><span><b>{juniorTeam(r.id)}</b><small>{r.who.map((x) => s.drivers[x]?.last).filter(Boolean).join(', ') || 'Sin pilotos confirmados'}</small></span><em className="u-dato">{dinero(r.price)}</em>{el ? <span className="u-bien">Reservada</span> : <Button size="s" disabled={r.price > caja || (ya && corre)} why={ya && corre ? 'Ya corre ahí' : 'No alcanza la caja'} onClick={() => { if (run((a, g) => a.placeJunior(g, d.id, k, r.id), { ok: ya ? `${d.last} corre con ${juniorTeam(r.id)} desde la próxima` : `Butaca reservada en ${juniorTeam(r.id)}` }).ok) onClose(); }}>{ya ? 'Comprar' : corre ? 'Que siga' : 'Reservar'}</Button>}</li>; })}</ul></div>
    </Modal>
  );
}
function Viernes({ s, d }: { s: GameState; d: Driver }) {
  const e = novato(s, d), t = s.teams[s.playerTeam]!, w = s.weekend, hoy = w && w.stage !== 'done' && !w.done.includes('FP1'), en = ([0, 1] as const).find((c) => s.flags[`core:fp1:${t.id}:${c}`] === d.id), faltan = ask<number>('rookieFP1Pending', 0, s, t.id), por = Math.ceil(s.regs.mandatoryRookieFP1 / 2), otro = ([0, 1] as const).map((c) => s.flags[`core:fp1:${t.id}:${c}`]).find((x) => typeof x === 'string');
  return <li><div><b>Una primera práctica en tu F1</b><p>{!e.ok ? `${e.reason}.` : en !== undefined ? `Sale este viernes en el auto de ${s.drivers[t.drivers[en]!]?.last}.` : `Suma un punto de superlicencia y te dice cómo es arriba del auto. ${faltan ? `El reglamento pide ${por} por auto en el año: te faltan ${faltan}.` : 'Ya cumpliste las que pide el reglamento.'}${hoy ? '' : ' Se elige al empezar el fin de semana.'}`}</p></div>
    {e.ok && hoy && (en !== undefined ? <Button size="s" onClick={() => run((a, g) => a.setRookieFP1(g, null, en), { ok: 'El viernes salen los titulares' })}>Quitar del viernes</Button> : <span className="aca-dos">{([0, 1] as const).map((c) => <Button key={c} size="s" onClick={() => run((a, g) => a.setRookieFP1(g, d.id, c), { ok: `${d.last} hace la primera práctica${otro ? ', en lugar del otro novato' : ''}` })}>Por {s.drivers[t.drivers[c]!]?.last}</Button>)}</span>)}</li>;
}
export function Juvenil({ s, d }: { s: GameState; d: Driver }) {
  const [but, setBut] = useState(false), [out, setOut] = useState(false), t = s.teams[s.playerTeam]!, v = visto(s, d.id), p = puntos(s, d), q = siTermina(s, d), x = paso(s, d), res = reserva(s, d), pro = promesaCon(s, d.id), mes = flagNum(s, `people:tpc:${d.id}`), dias = pruebas(s), cost = dinero(0.25), listo = escalon(s, d) === 'listo', neg = negFor(s, d.id), f2 = d.series === 'F2' ? 'F2' : 'F3';
  const ref = t.drivers.map((i) => s.drivers[i!]).filter((y): y is Driver => !!y).map((y) => ({ y, n: mitad(visto(s, y.id).overall) })).sort((a, b) => a.n - b.n)[0], corre = d.contract?.role !== 'reserve', salida = Math.round((d.contract?.salaryM ?? 0.1) * 50) / 100;
  const hay = libres(s, s.year + 1) > 0, subir = (): void => { const r = run((a, g) => a.openNegotiation(g, 'driver', d.id, g.year + 1, hay ? 'equal' : 'reserve')); if (r.ok) navigate('mercado', d.id); };
  return (
    <Panel className="aca-ficha">
      <header><HelmetAvatar colors={d.helmet} seed={d.id} size={64} /><div><h2>{d.first} {d.last} <Flag c={d.nat} w={22} /></h2><p>{edad(s, d)} años. {donde(s, d)}. Contrato hasta {d.contract?.until ?? s.year}.</p></div></header>
      <section className="aca-toca"><small>El paso que le toca</small><h3>{x.t}</h3><p>{x.d}</p></section>
      <section><Meter value={Math.min(p, META)} max={META} tone="team" mark={q ? { at: Math.min(META, p + q), label: 'Si el campeonato terminara hoy' } : undefined} label="Superlicencia" right={p >= META ? `${p} puntos: ya la tiene` : `${p} de ${META}${q ? `, ${p + q} si termina así` : ''}`} /></section>
      <section><RangeBar label="Nivel hoy" range={v.overall} compare={ref?.n} /><RangeBar label="Techo" range={v.potential} compare={ref?.n} /><p className="u-chico u-2">La marca es {ref?.y.last}, el titular más flojo de los tuyos. {v.potential[1] - v.potential[0] > 7 ? 'La duda sobre el techo se achica viéndolo de cerca: pruebas y visitas.' : ''}</p></section>
      <section><Meter value={d.morale} tone={animoTono(d.morale)} label="Ánimo" right={animo(d.morale)} />{pro.length > 0 && <ul className="aca-prom">{pro.map((c) => <li key={c.id}>Le prometiste: {promesa(c).toLowerCase()}.</li>)}</ul>}</section>
      <section><h3>Lo que podés hacer</h3><ul className="aca-pasos">
        {listo && <li><div><b>{hay ? 'Ofrecerle una butaca' : 'Ofrecerle ser reserva'}</b><p>{hay ? `Tenés lugar en ${s.year + 1}. Es el paso que espera.` : `Los dos autos de ${s.year + 1} tienen dueño. Como reserva sigue cerca; para subirlo hay que liberar una butaca.`}</p></div><Button size="s" kind="primary" icon="acuerdo" onClick={() => (neg ? navigate('mercado', d.id) : subir())}>{neg ? 'Volver a la mesa' : 'Negociar'}</Button></li>}
        {corre && <li><div><b>{res ? `Butaca reservada: ${res.k} con ${juniorTeam(res.team)}` : esYa(s, f2) ? 'Comprarle una butaca mejor' : `Dónde corre en ${s.year + 1}`}</b><p>{res ? 'Se paga el 1 de enero. Podés cambiarla hasta entonces.' : esYa(s, f2) ? 'La temporada va por la primera mitad: el cambio es ya.' : 'Si no reservás, corre donde consiga lugar.'}</p></div><Button size="s" kind={listo || res ? 'secondary' : 'primary'} onClick={() => setBut(true)}>{res ? 'Cambiar' : 'Elegir'}</Button></li>}
        <li><div><b>Un día con el auto de hace dos años</b><p>Cuatrocientos kilómetros por {cost}: aprende, y ustedes ven cuánto vale. Usaron {plural(dias, 'día', 'días')} de 20 en el año.</p></div><Button size="s" disabled={dias >= 20 || mes >= 4 || !!d.injury} why={dias >= 20 ? 'Se terminaron los días de prueba del año' : mes >= 4 ? 'Ya sumó bastantes kilómetros este mes' : 'Está con una lesión'} onClick={() => run((a, g) => a.tpcTest(g, d.id), { ok: `${d.last}, un día de pista más` })}>Probar</Button></li>
        <Viernes s={s} d={d} />
        <li><div><b>Ir de visita</b><p>Una visita tuya pesa: mejora la relación y te deja una idea más clara.</p></div><Cita s={s} act="academyVisit" target={d.id} label="Anotar visita" ok={`Visita a ${d.last}: anotada`} size="s" /></li></ul><Salio s={s} act="academyVisit" target={d.id} que="La última visita" /></section>
      <footer><EntityLink kind="driver" id={d.id}>Ver su ficha completa</EntityLink>{corre && <Button size="s" kind="ghost" onClick={() => setOut(true)}>Terminar el vínculo</Button>}</footer>
      <Butacas s={s} d={d} open={but} onClose={() => setBut(false)} />
      <Modal open={out} onClose={() => setOut(false)} title={`Soltar a ${d.first} ${d.last}`} size="s" footer={<><Button onClick={() => setOut(false)}>Que siga</Button><Button kind="danger" onClick={() => { if (run((a, g) => a.releaseAcademy(g, d.id), { ok: `${d.last} deja la academia` }).ok) { setOut(false); navigate('academia'); } }}>Terminar el vínculo</Button></>}><ul className="per-costo aca-sale"><li><b>Queda libre hoy</b><span>Cualquier equipo le puede hacer una oferta, y no se va a olvidar de cómo terminó.</span></li><li><b>Se pagan {dinero(salida)}</b><span>La mitad de la beca de este año.</span></li><li><b>Se libera un lugar</b><span>Los demás juveniles también lo van a leer: les baja un poco el ánimo.</span></li></ul></Modal>
    </Panel>
  );
}
