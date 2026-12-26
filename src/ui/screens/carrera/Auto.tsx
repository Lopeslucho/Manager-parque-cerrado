/** Panel de cada auto propio: los siete datos fijos y las órdenes con nombre. Una sola alerta, la más grave. */
import { useEffect, useState } from 'react';
import type { CarFrame, SessionCommand } from '@core/types';
import { ask, Button, cx, Icono, Modal, PosBadge, Segmented, Select, Switch, TyreBadge } from '@ui/kit';
import { usePulso, useVivo, type Vivo } from './sesion';
import { alerta, BATERIAS, gomas, LEVANTES, n1, PELEAS, RITMOS, seg, vueltas } from './textos';
import { afuera, dif, enBoxes } from './Torre';

/** cuánto cambia la diferencia por vuelta, en palabras */
function Tendencia({ v, delante, atras, soyAtras, g }: { v: Vivo; delante: number; atras: number; soyAtras: boolean; g: number }) {
  const t = v.reg.tendencia(delante, atras); if (t === null || Math.abs(t) > 9) return <small className="u-3">midiendo</small>;
  if (Math.abs(t) < 0.05) return <small>estable</small>;
  // «a tiro» es a menos de un segundo, donde se habilita el modo adelantamiento
  const acerca = t < 0, faltan = acerca && g > 1 ? Math.ceil((g - 1) / -t) : 0, cerca = faltan > 0 && faltan <= 12 && faltan < v.cuadro.totalLaps - v.cuadro.lap;
  if (cerca) return <small className={cx(soyAtras ? 'u-bien' : 'u-ojo')} title={`Se acercan ${n1(-t, 2)} s por vuelta. A este ritmo quedan a menos de un segundo en ${vueltas(faltan)}.`}>{soyAtras ? 'a tiro' : 'te tiene'} en {faltan} v</small>;
  return <small className={cx(soyAtras === acerca ? 'u-bien' : 'u-ojo')}>{soyAtras ? (acerca ? 'lo alcanzás' : 'se te va') : acerca ? 'te alcanza' : 'lo dejás'} {n1(Math.abs(t), t > -1 && t < 1 ? 2 : 1)} por v.</small>;
}
/** Batería del que pelea con vos, al lado de la tuya: en 2026 eso decide si pasa o no */
function Carga({ rival, mio, nombre }: { rival: CarFrame; mio: CarFrame; nombre: string }) {
  const d = mio.soc - rival.soc, p = (x: number): number => Math.round(x * 100);
  return <span className="car-carga-r" data-tono={d > 0.12 ? 'bien' : d < -0.12 ? 'ojo' : ''} role="img" aria-label={`Batería de ${nombre}: ${p(rival.soc)} %. La tuya: ${p(mio.soc)} %`} title={`Batería de ${nombre}: ${p(rival.soc)} %. La tuya: ${p(mio.soc)} %.${rival.overtakeMode ? ' Está en modo adelantamiento.' : ''}`}><i><i style={{ scale: `${rival.soc} 1` }} /></i>{rival.overtakeMode && <Icono n="rayo" size={12} />}</span>;
}
function Vecino({ v, c, lado }: { v: Vivo; c: CarFrame; lado: 'adelante' | 'atras' }) {
  const o = lado === 'adelante' ? v.delante(c.idx) : v.detras(c.idx), f = v.cuadro;
  if (o === null) return <div className="car-vec"><span>{lado === 'adelante' ? 'Adelante' : 'Atrás'}</span><b className="es-libre">{lado === 'adelante' ? 'Nadie' : 'Nadie'}</b></div>;
  const x = f.cars[o]!, corre = f.phase === 'running' || f.phase === 'finished' || f.phase === 'suspended', g = lado === 'adelante' ? c.gapAhead : x.gapAhead;
  return (
    <button type="button" className={cx('car-vec', corre && g >= 0 && g < 1 && 'es-tiro')} onClick={() => v.foco.setState({ car: c.idx, rival: o })} title={`Comparar con ${v.apellido(o)}`}>
      <span>{lado === 'adelante' ? 'Adelante' : 'Atrás'} · {v.codigo(o)} <TyreBadge kind={x.tyre.kind} size={14} /> {x.tyre.age}{corre && !enBoxes(x) && !afuera(x) && <Carga rival={x} mio={c} nombre={v.apellido(o)} />}</span>
      <b className="u-dato">{!corre ? 'en la grilla' : enBoxes(x) ? 'en boxes' : g < 0 ? vueltas(-g) : `${dif(g)} s`}</b>{g >= 0 && !enBoxes(x) && f.phase === 'running' && <Tendencia v={v} delante={lado === 'adelante' ? o : c.idx} atras={lado === 'adelante' ? c.idx : o} soyAtras={lado === 'adelante'} g={g} />}
    </button>
  );
}
export const aire = (v: Vivo, c: CarFrame): string => (c.inBattle ? 'Peleando' : c.gapAhead >= 0 && c.gapAhead < 1.6 && c.pos > 1 ? 'En aire sucio' : c.gapAhead >= 0 && c.gapAhead < 3.5 && c.pos > 1 ? 'Algo de aire sucio' : 'Aire limpio');
const lugar = (v: Vivo, i: number): string => { const l = v.reg.vueltas[i]!, p = l[l.length - 1]?.pos ?? v.reg.largada[i]; return p ? `${p}.º` : 'en carrera'; };
export function textoPlan(v: Vivo, i: number): string {
  const c = v.auto(i), p = v.plan(i), x = v.proxima(i), w = v.muro.get(i)?.pitWindow, faltan = p ? Math.max(0, p.stints.length - 1 - v.tramo(i)) : 0; if (!p) return 'Sin plan';
  if (c.pitPlanned) return 'Entra a boxes en esta vuelta'; if (!x) return 'Hasta el final sin parar';
  return `${w && w[1] >= c.lap && x.lap >= w[0] - 3 && x.lap <= w[1] + 3 ? `Para entre la ${Math.max(c.lap, w[0])} y la ${w[1]}` : `Para en la ${x.lap}`} por ${gomas(x.kind)}${faltan > 1 ? ` · quedan ${faltan} paradas` : ''}`;
}
/** Dónde termina según el muro: el puesto más probable y el rango en el que cae 8 de cada 10 veces. Se rehace en cada vuelta. */
function Llegada({ v, c }: { v: Vivo; c: CarFrame }) {
  const m = v.muro.get(c.idx), r = m?.finishRange, f = v.cuadro; if (!m || !r || c.lap < 2 || c.lap >= f.totalLaps || c.status === 'finished' || f.phase !== 'running') return null;
  const x = m.expectedFinish, p = v.puesto(c.idx);
  return <span className="car-llega" title={`Si sigue así, termina ${x}.º. Ocho de cada diez veces, entre ${r[0]}.º y ${r[1]}.º.`}>Llega <b className={cx('u-dato', x < p && 'u-bien', x > p && 'u-ojo')}>{x}.º</b>{r[1] > r[0] && <small className="u-dato">{r[0]} a {r[1]}</small>}</span>;
}
const Orden = <T extends string | number>({ titulo, valor, lista, poner }: { titulo: string; valor: T; lista: { v: T; nombre: string; que: string }[]; poner: (x: T, nombre: string) => void }) => (
  <div className="car-ord"><span>{titulo}</span><div role="radiogroup" aria-label={titulo}>{lista.map((o) => <button key={o.v} type="button" role="radio" aria-checked={o.v === valor} title={o.que} onClick={() => poner(o.v, o.nombre)}>{o.nombre}</button>)}</div></div>
);

export function PanelAuto({ i, parar }: { i: number; parar: (i: number) => void }) {
  const v = useVivo(), f = usePulso(250), c = f.cars[i]!, e = v.entries[i]!, foco = v.foco((x) => x.car === i), cae = v.caida(i), nafta = v.nafta(i), pos = v.puesto(i), al = alerta(v, c, f, v.muro.get(i)?.tyreCliffLap || null), [mas, setMas] = useState(false), fuera = afuera(c), auto = v.enAutomatico(i);
  const m = (cmd: SessionCommand, ok: string): void => { v.mandar(cmd, ok); }, q = v.apellido(i), vida = cae ? Math.max(0, Math.min(1, c.tyre.age / Math.max(1, c.tyre.age + ((cae[0] + cae[1]) / 2 - c.lap)))) : c.tyre.wear;
  return (
    <section className={cx('car-auto', foco && 'es-foco', fuera && 'es-fuera')} aria-label={`Auto de ${q}`} onPointerDown={() => { if (!foco) v.foco.setState({ car: i }); }}>
      <header>
        <PosBadge pos={pos} mine size="l" dnf={fuera} />
        <div className="car-auto-q"><b className="u-corta">{q}</b>{al && !fuera ? <small className="car-alerta" data-tono={al.tono}><Icono n={al.tono === 'bien' ? 'rayo' : 'alerta'} size={14} /><span className="u-corta">{al.texto}</span></small> : <small className="u-corta">{fuera ? 'Abandonó' : f.phase === 'finished' || c.status === 'finished' ? 'Terminó' : `${pos < v.reg.largada[i]! ? `Ganó ${v.reg.largada[i]! - pos}` : pos > v.reg.largada[i]! ? `Perdió ${pos - v.reg.largada[i]!}` : 'Igual'} desde la largada · ${aire(v, c)}`}</small>}</div>
        {!fuera && (c.pitPlanned ? <Button size="s" className="car-box es-si" onClick={() => m({ type: 'cancelPit', car: i }, `${q} sigue en pista`)}>Cancelar la parada</Button> : <Button size="s" kind="primary" className="car-box" disabled={enBoxes(c) || f.phase !== 'running' || c.status === 'finished'} onClick={() => parar(i)}>A boxes</Button>)}
      </header>
      {fuera ? <div className="car-fuera"><b>Se terminó en la vuelta {Math.max(1, c.lap)}</b><span>Iba {lugar(v, i)}. {v.mios.some((x) => x !== i && !afuera(f.cars[x]!)) ? 'El otro auto tiene todo el muro para él.' : 'No queda ningún auto tuyo en pista.'}</span></div> : <>
      <div className="car-vecs"><Vecino v={v} c={c} lado="adelante" /><Vecino v={v} c={c} lado="atras" /></div>
      <div className="car-inst">
        <div className="car-goma"><TyreBadge kind={c.tyre.kind} size={34} wear={vida} /><div><b className="u-dato">{vueltas(c.tyre.age)}</b><small>{cae ? (cae[0] <= c.lap ? 'puede caer ya' : cae[0] > f.totalLaps ? 'llega al final' : `cae entre la ${cae[0]} y la ${cae[1]}`) : e.tyreSets.length ? 'sin medir' : ''}</small></div></div>
        <Barrita icono="bateria" titulo="Batería" valor={c.soc} texto={`${Math.round(c.soc * 100)} %`} mal={c.soc < 0.12} nota={c.overtakeMode ? 'adelantando' : c.ersKW > 40 ? 'gasta' : c.ersKW < -40 ? 'carga' : 'pareja'} />
        <Barrita titulo="Nafta" texto={`${n1(c.fuelKg)} kg`} mal={nafta < -1.5 && c.lap > 6} nota={c.lap <= 6 ? 'midiendo' : nafta < -0.4 ? `falta ${n1(-nafta)} v` : nafta > 0.8 ? `sobra ${n1(nafta)} v` : 'llega justo'} />
        <Barrita titulo="Motor" texto={`${Math.round(c.engineTemp)}°`} mal={c.engineTemp > 124} nota={c.engineTemp > 124 ? 'recalienta' : c.engineTemp > 116 ? 'caliente' : 'bien'} />
      </div>
      <p className="car-plan"><Icono n="lista" size={16} /><span className="u-corta" title={textoPlan(v, i)}>{textoPlan(v, i)}</span><Llegada v={v} c={c} /></p></>}
      {!fuera && <div className={cx('car-ords', auto && 'es-auto')}>
        <Orden titulo="Ritmo" valor={c.paceMode} lista={RITMOS} poner={(x, n) => m({ type: 'pace', car: i, mode: x }, `${q}: ritmo ${n.toLowerCase()}`)} />
        <Orden titulo="Batería" valor={c.ersMode} lista={BATERIAS} poner={(x, n) => m({ type: 'ers', car: i, mode: x }, `${q}: batería en ${n.toLowerCase()}`)} />
        <button type="button" className="car-mas" onClick={() => setMas(true)}><Icono n="ajustes" size={16} /><span>{[auto ? 'Lo maneja el ingeniero' : '', c.fight !== 'normal' ? `Pelea: ${PELEAS.find((x) => x.v === c.fight)!.nombre.toLowerCase()}` : '', c.liftCoast ? `Levante: ${LEVANTES[c.liftCoast]!.nombre.toLowerCase()}` : ''].filter(Boolean).join(' · ') || 'Pelea, levante y órdenes de equipo'}</span></button>
      </div>}
      {mas && <MasOrdenes i={i} cerrar={() => setMas(false)} />}
    </section>
  );
}
function Barrita({ titulo, texto, valor, mal, nota }: { icono?: 'bateria'; titulo: string; texto: string; valor?: number; mal?: boolean; nota: string }) {
  return <div className={cx('car-dato', mal && 'es-mal')}><small>{titulo}</small><b className="u-dato">{texto}</b>{valor !== undefined ? <i className="car-dato-barra"><i style={{ scale: `${valor} 1` }} /></i> : <span>{nota}</span>}</div>;
}
export function MasOrdenes({ i, cerrar }: { i: number; cerrar: () => void }) {
  const v = useVivo(), f = usePulso(300), c = f.cars[i]!, q = v.apellido(i), mate = v.mios.find((x) => x !== i), o = mate === undefined ? undefined : f.cars[mate], juntos = o && !afuera(o) && !afuera(c), auto = v.enAutomatico(i);
  const [ot, setOt] = useState(true), rivales = f.order.filter((x) => !v.esMio.has(x) && !afuera(f.cars[x]!) && Math.abs(f.cars[x]!.pos - c.pos) <= 4);
  useEffect(() => { v.loop.hold(true); return () => v.loop.hold(false); }, [v]);
  return (
    <Modal open onClose={cerrar} title={`Órdenes para ${q}`} size="m">
      <div className="car-mas-cuerpo">
        <section><h4>Cómo pelea</h4><Segmented block label="Cómo pelea" value={c.fight} options={PELEAS.map((x) => ({ value: x.v, label: x.nombre }))} onChange={(x) => v.mandar({ type: 'fight', car: i, mode: x }, `${q}: ${PELEAS.find((y) => y.v === x)!.nombre.toLowerCase()}`)} /><p>{PELEAS.find((x) => x.v === c.fight)!.que}</p></section>
        <section><h4>Levantar antes de frenar</h4><Segmented block label="Levantar antes de frenar" value={c.liftCoast as 0 | 1 | 2 | 3} options={LEVANTES.map((x) => ({ value: x.v, label: x.nombre }))} onChange={(x) => v.mandar({ type: 'liftCoast', car: i, level: x }, `${q}: levante ${LEVANTES[x]!.nombre.toLowerCase()}`)} /><p>{LEVANTES[c.liftCoast]!.que}</p></section>
        <Switch label="Usa el modo adelantamiento cuando puede" hint="Batería extra si está a menos de un segundo del de adelante." checked={ot} onChange={(x) => { if (v.mandar({ type: 'autoOvertake', car: i, on: x })) setOt(x); }} />
        <Switch label={`Que lo maneje ${v.gente.ingenieros[(i % 2) as 0 | 1]}`} hint="Decide paradas, ritmo y respuestas de este auto hasta que lo apagues." checked={auto} onChange={(x) => v.mandar({ type: 'autoStrategy', car: i, on: x }, x ? `${q} queda en manos del ingeniero` : `Volvés a manejar a ${q}`)} />
        {juntos && <section><h4>Entre tus dos autos</h4><div className="fila" style={{ gap: 8, flexWrap: 'wrap' }}>
          <Button size="s" onClick={() => v.mandar({ type: 'teamOrder', order: 'free' }, 'Pueden pelear entre ellos')}>Pueden pelear</Button><Button size="s" onClick={() => v.mandar({ type: 'teamOrder', order: 'hold' }, 'Mantienen posiciones')}>Mantener posiciones</Button>
          <Button size="s" onClick={() => v.mandar({ type: 'teamOrder', order: 'swap' }, 'Pedido el cambio de puestos')}>Cambiar puestos</Button></div><p>{`Cambiar puestos: ${v.apellido(c.pos < o.pos ? i : mate!)} deja pasar a ${v.apellido(c.pos < o.pos ? mate! : i)}. Puede negarse.`}</p></section>}
        {v.esCarrera && rivales.length > 0 && <section><h4>Jugarle a un rival</h4><div className="fila" style={{ gap: 8 }}><Select label="Hacer lo contrario que" placeholder="Hacer lo contrario que…" value={null as string | null} options={rivales.map((x) => ({ value: String(x), label: `${v.apellido(x)}, ${f.cars[x]!.pos}.º` }))} onChange={(x) => v.mandar({ type: 'oppose', car: i, rival: Number(x) }, `Lo contrario que ${v.apellido(Number(x))}`)} />
          <Button size="s" onClick={() => v.mandar({ type: 'dummyCall', car: i }, 'Los mecánicos salen a la calle de boxes')}>Amagar una parada</Button></div><p>Si para, seguís; si sigue, parás. El amague se usa una sola vez por carrera.</p></section>}
        <Button size="s" kind="danger" onClick={() => { void ask({ title: `¿Retirás el auto de ${q}?`, body: 'Entra a boxes y no vuelve a salir. No suma puntos.', options: [{ id: 'no', label: 'No, seguimos' }, { id: 'si', label: 'Retirar el auto', kind: 'danger' }] }).then((r) => { if (r === 'si') { v.mandar({ type: 'retire', car: i }, `${q} se retira`); cerrar(); } }); }}>Retirar el auto</Button>
      </div>
    </Modal>
  );
}
export const segundos = seg;
