/** Estrategia: el plan en vueltas, dónde caés si parás ahora, qué harían los de al lado y las preguntas al muro. */
import { useEffect, useMemo, useState } from 'react';
import type { StrategyPlan, TyreSet } from '@core/types';
import { Button, cx, Segmented, TyreBadge, TYRE_COLOR } from '@ui/kit';
import { usePulso, useVivo, type Vivo } from './sesion';
import { chance, gomas, n1, NOTA, rango, riesgo } from './textos';
import { agua, CRUCE } from './Clima';
import { fantasmaDe } from './Mapa';
import { afuera, colorDe, enBoxes } from './Torre';

/** vueltas que suele durar cada compuesto hoy: sale de los planes propios, que es lo que el muro sabe */
export function duraciones(v: Vivo): Record<TyreSet, number> {
  const N = v.cfg.laps ?? 57, base: Record<TyreSet, number> = { S: N * 0.27, M: N * 0.4, H: N * 0.55, I: N * 0.4, W: N * 0.4 }, junta: Partial<Record<TyreSet, number[]>> = {};
  for (const i of v.mios) { const p = v.plan(i); p?.stints.forEach((s, k) => { if (k < p.stints.length - 1) (junta[s.kind] ??= []).push(s.endLap - (p.stints[k - 1]?.endLap ?? 0)); }); const m = v.muro.get(i), c = v.auto(i); if (m?.tyreCliffLap) (junta[c.tyre.kind] ??= []).push(m.tyreCliffLap - c.lap + c.tyre.age); }
  for (const [k, l] of Object.entries(junta) as [TyreSet, number[]][]) base[k] = l.reduce((a, b) => a + b, 0) / l.length;
  return base;
}
/** s de margen anunciado por el motor desde los que el puesto se gana más o menos la mitad de las veces */
export const MARGEN = 0.7;
const phi = (z: number): number => 1 / (1 + Math.exp(-1.7 * z));
export interface Espera { lap: number | null; /** chance de que pare en las próximas cinco vueltas */ pronto: number }
export function espera(v: Vivo, i: number, dur: Record<TyreSet, number>): Espera {
  const f = v.cuadro, c = f.cars[i]!, N = f.totalLaps, vida = dur[c.tyre.kind], cae = c.lap + Math.max(0, vida - c.tyre.age), sd = Math.max(2, vida * 0.16);
  // si la goma llega o casi, lo normal es que estire; todos deben usar dos compuestos en seco
  const usados = new Set([c.tyre.kind, ...v.reg.paradas.filter((p) => p.car === i).map((p) => p.from)]), debe = f.wetness < 0.1 && v.clave === 'RACE' && usados.size < v.cfg.rules.mandatoryCompounds;
  if (cae >= N - 6 && !debe) return { lap: null, pronto: 0.05 };
  const lap = Math.min(N - 2, Math.round(cae)), p0 = phi((c.lap - cae) / sd), p5 = phi((c.lap + 5 - cae) / sd); return { lap, pronto: Math.min(0.97, (p5 - p0) / Math.max(0.03, 1 - p0)) };
}

function Tira({ v, i, plan, chica }: { v: Vivo; i: number; plan: StrategyPlan; chica?: boolean }) {
  const f = v.cuadro, c = f.cars[i]!, N = f.totalLaps, w = v.muro.get(i)?.pitWindow, cae = v.caida(i), x = (l: number): string => `${Math.max(0, Math.min(100, (l / N) * 100))}%`;
  const hechas = chica ? [] : v.reg.paradas.filter((p) => p.car === i), q = v.tramo(i), prox = v.proxima(i);
  // lo hecho sale de las paradas de verdad; lo que falta, del plan
  const tandas = chica ? plan.stints.map((s) => ({ kind: s.kind, fin: s.endLap })) : [...hechas.map((p) => ({ kind: p.from, fin: p.lap })), { kind: c.tyre.kind, fin: prox?.lap ?? N }, ...(prox ? plan.stints.slice(q + 1).map((s) => ({ kind: s.kind, fin: s.endLap })) : [])]; tandas[tandas.length - 1]!.fin = N;
  return (
    <div className={cx('car-tira', chica && 'es-chica')} role="img" aria-label={tandas.map((s) => `${gomas(s.kind)} hasta la vuelta ${s.fin}`).join(', ')}>
      {tandas.map((s, k) => { const a = k ? tandas[k - 1]!.fin : 0, b = s.fin, kind = s.kind; return <i key={k} style={{ left: x(a), width: `calc(${x(b - a)} - 2px)`, background: TYRE_COLOR[kind] }} className={cx(!chica && b <= c.lap && 'es-hecha')}><span>{kind}{!chica && b - a > N * 0.1 ? ` ${b - a}` : ''}</span></i>; })}
      {!chica && w && w[1] > c.lap && <em style={{ left: x(Math.max(c.lap, w[0])), width: `calc(${x(w[1] - Math.max(c.lap, w[0]))})` }} title="Ventana de parada" />}
      {!chica && cae && cae[0] < N && <u style={{ left: x(cae[0]), width: x(Math.min(N, cae[1]) - cae[0]) }} title="Acá se cae la goma" />}
      {!chica && <b style={{ left: x(c.lap - 1) }} />}
    </div>
  );
}
/** Quién queda adelante y atrás si entra ahora: una regla en segundos, con vos en el medio */
function Regreso({ v, i }: { v: Vivo; i: number }) {
  const f = v.cuadro, m = fantasmaDe(v, i), c = f.cars[i]!; if (!m) return <p className="u-2 car-nota">{enBoxes(c) ? 'Está en boxes.' : 'Se calcula con el auto en pista y la carrera en marcha.'}</p>;
  const R = 12, lug = v.orden.indexOf(i);
  // medido con el paso de cada auto por el mismo punto: sirve también entre rezagados
  const cerca = f.cars.filter((o) => o.idx !== i && !afuera(o) && !enBoxes(o)).map((o) => { const g = v.orden.indexOf(o.idx) > lug ? v.reg.brecha(i, o.idx) : ((x) => (x === null ? null : -x))(v.reg.brecha(o.idx, i)); return { o, d: g === null ? NaN : g - m.perdida }; }).filter((x) => Math.abs(x.d) <= R).sort((a, b) => a.d - b.d);
  return (
    <div className="car-regreso">
      <p>Vuelve <b>{m.pos}.º</b>{m.ahead !== null && <>, {n1(m.gapA)} s detrás de {v.apellido(m.ahead)}</>}{m.behind !== null && <> y {n1(m.gapB)} s delante de {v.apellido(m.behind)}</>}. La parada cuesta {n1(m.perdida)} s.</p>
      <div className="car-regla">{[-10, -5, 0, 5, 10].map((s) => <span key={s} style={{ left: `${50 + (s / R) * 50}%` }}>{s === 0 ? '' : `${Math.abs(s)} s`}</span>)}
        {cerca.slice(0, 8).map(({ o, d }, k) => <i key={o.idx} style={{ left: `${50 + (d / R) * 50}%`, '--k': k % 2 } as React.CSSProperties}><u style={{ background: colorDe(v, o.idx) }} />{v.codigo(o.idx)}</i>)}<b style={{ left: '50%' }}>{v.codigo(i)}</b></div>
      <div className="car-regla-pie"><span>Adelante</span><span>Atrás</span></div>
    </div>
  );
}
/** Ganar o perder el puesto en boxes: quién sale adelante si uno para primero y el otro contesta a la vuelta siguiente */
function Antes({ v, i }: { v: Vivo; i: number }) {
  const a = v.antes.get(i), c = v.auto(i); if (!v.proxima(i) || enBoxes(c)) return null;
  // medido en 24 carreras: con más de 0,7 s de margen anunciado se gana el puesto la mitad de las veces; con menos, una de cada cinco. Por eso no se muestran segundos.
  const fila = (g: number): { t: string; tono: '' | 'ojo' } => (g > MARGEN ? { t: 'Puede salir: mitad y mitad', tono: 'ojo' } : { t: 'Difícil que alcance', tono: '' });
  const A = a?.ataque && fila(a.ataque.gain), D = a?.defensa && fila(a.defensa.gain);
  return (
    <section><h4>El que para primero</h4>{!A && !D ? <p className="car-nota">Nadie a menos de 6 segundos: podés parar cuando le convenga a tu goma.</p> : <ul className="car-antes-l">
      {A && <li><span>Si parás antes que {v.apellido(a!.ataque!.rival)}</span><b data-tono={A.tono ? 'bien' : ''}>{A.t}</b></li>}
      {D && <li><span>Si {v.apellido(a!.defensa!.rival)} para antes que vos</span><b data-tono={D.tono}>{D.t}</b></li>}</ul>}</section>
  );
}
interface Cuenta { que: string; r: ReturnType<Vivo['sim']['whatIf']> }
function YSi({ v, i }: { v: Vivo; i: number }) {
  const [hechas, setHechas] = useState<Cuenta[]>([]), [ocupado, setOcupado] = useState(''), c = v.auto(i), x = v.proxima(i), juego = x?.set ?? v.juegos(i).find((y) => y.kind === 'H' || y.kind === 'M')?.id ?? v.juegos(i)[0]?.id, d = v.delante(i), a = v.detras(i);
  const preg: { que: string; q: Parameters<Vivo['sim']['whatIf']>[1] }[] = [
    ...(juego && c.lap < v.cuadro.totalLaps - 2 ? [{ que: 'Paramos ahora', q: { type: 'pitNow' as const, set: juego } }, { que: `Aguantamos hasta la ${Math.min(v.cuadro.totalLaps - 2, c.lap + 6)}`, q: { type: 'pitOnLap' as const, lap: Math.min(v.cuadro.totalLaps - 2, c.lap + 6), set: juego } }] : []),
    { que: c.paceMode < 5 ? 'Va a fondo' : 'Cuida la goma', q: { type: 'pace', mode: c.paceMode < 5 ? 5 : 2 } }, ...(a !== null && c.pos < 22 ? [{ que: `Deja pasar a ${v.apellido(a)}`, q: { type: 'letPass' as const } }] : []),
  ]; void d;
  const pedir = (que: string, q: Parameters<Vivo['sim']['whatIf']>[1]): void => { setOcupado(que); setTimeout(() => { try { const r = v.sim.whatIf(i, q); setHechas((h) => [{ que, r }, ...h.filter((y) => y.que !== que)].slice(0, 4)); } catch (e) { console.error('cuenta:', e); } setOcupado(''); }, 30); };
  useEffect(() => setHechas([]), [i]);
  return (
    <section><h4>¿Y si…?</h4><div className="car-ysi">{preg.map((p) => <Button key={p.que} size="s" busy={ocupado === p.que} onClick={() => pedir(p.que, p.q)}>{p.que}</Button>)}</div>
      {hechas.length > 0 && <ul className="car-ysi-r">{hechas.map((h) => <li key={h.que}><span>{h.que}</span><b>{rango(h.r.pos)}</b><small>{riesgo(h.r.risk)}{h.r.noteKey && NOTA[h.r.noteKey] ? `. ${NOTA[h.r.noteKey]}` : ''}</small></li>)}</ul>}
    </section>
  );
}
export function Estrategia() {
  const v = useVivo(), f = usePulso(600), foco = v.foco((x) => x.car), i = v.esMio.has(foco) ? foco : v.mios[0]!, c = f.cars[i]!, plan = v.plan(i), lap = c.lap;
  const otras = useMemo(() => { try { return v.sim.strategies(i).slice(0, 5); } catch { return []; } }, [v, i, lap, c.stops]), dur = duraciones(v), mejor = Math.min(...otras.map((p) => p.expectedTime ?? Infinity));
  const vecinos = v.orden.filter((x) => x !== i && !afuera(f.cars[x]!) && Math.abs(v.puesto(x) - v.puesto(i)) <= 4);
  const mojada = f.wetness >= CRUCE.I;
  const misma = (p: StrategyPlan): boolean => !!plan && p.stints.length === plan.stints.length && p.stints.every((s, k) => s.kind === plan.stints[k]!.kind && Math.abs(s.endLap - plan.stints[k]!.endLap) <= 1);
  return (
    <div className="car-est u-scroll">
      <Segmented size="s" block label="Qué auto" value={i} options={v.mios.map((x) => ({ value: x, label: v.apellido(x) }))} onChange={(x) => v.foco.setState({ car: x })} />
      {afuera(c) ? <p className="car-nota">{v.apellido(i)} ya no corre.</p> : <>
        <section>{plan ? <><Tira v={v} i={i} plan={plan} /><div className="car-tira-pie"><span>Vuelta 1</span><span className="es-ventana">Ventana</span><span className="es-caida">Se cae</span><span>{f.totalLaps}</span></div></> : <p className="car-nota">Todavía no hay plan.</p>}</section>
        <section><h4>Si para ahora</h4><Regreso v={v} i={i} /></section>
        {mojada ? <p className="car-nota">La pista está {agua(f.wetness)}. Manda el cielo: estos planes cambian si cambia el pronóstico.</p> : <Antes v={v} i={i} />}
        <section><h4>Otros planes</h4><ul className="car-planes">{otras.map((p) => { const es = misma(p), d = (p.expectedTime ?? 0) - mejor; return <li key={p.id} className={cx(es && 'es-si')}><div><Tira v={v} i={i} plan={p} chica /><small>{p.stints.slice(0, -1).filter((_, k) => k >= c.stops).map((s) => s.endLap).join(' y ') ? `Para en la ${p.stints.slice(c.stops, -1).map((s) => s.endLap).join(' y la ')}` : 'Sin más paradas'} · {d < 0.5 ? 'el más rápido' : `+${n1(d, 0)} s`}{p.risk !== undefined ? ` · ${riesgo(p.risk)}` : ''}</small></div>{es ? <span className="car-va">Es este</span> : <Button size="s" onClick={() => v.mandar({ type: 'plan', car: i, plan: p }, `Plan nuevo para ${v.apellido(i)}`)}>Usar</Button>}</li>; })}{!otras.length && <li><small>El muro no tiene otro plan que cierre.</small></li>}</ul></section>
        <YSi v={v} i={i} />
        <section><h4>Los de al lado</h4><table className="car-tabla"><thead><tr><th colSpan={3}>Ahora</th><th>Para</th><th /><th>Llega</th></tr></thead><tbody>{vecinos.map((x) => { const o = f.cars[x]!, e = espera(v, x, dur); return <tr key={x}><td className="u-dato">{v.puesto(x)}</td><td><i className="car-raya" style={{ background: colorDe(v, x) }} />{v.codigo(x)}</td><td><TyreBadge kind={o.tyre.kind} size={16} /> <span className="u-dato">{o.tyre.age}</span></td><td>{enBoxes(o) ? 'está parando' : mojada ? 'según el agua' : e.lap === null ? 'llega al final' : `cerca de la ${e.lap}`}</td><td className="u-2">{!mojada && !enBoxes(o) && e.lap !== null && e.pronto > 0.25 ? `${chance(e.pronto)} en 5 v` : ''}</td><td className="u-dato">{v.muro.get(i)?.field?.[x] ? `${v.muro.get(i)!.field![x]}.º` : ''}</td></tr>; })}</tbody></table><p className="car-nota">Cuenta del muro por la edad de la goma y el ritmo que muestran. Ellos saben lo suyo; vos no.</p></section>
      </>}
    </div>
  );
}
