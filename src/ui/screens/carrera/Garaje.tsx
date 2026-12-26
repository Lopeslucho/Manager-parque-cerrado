/** Paneles de cada auto en prácticas y clasificación: qué hace, qué sigue y cuándo sale. Más la solapa de puesta a punto. */
import { useEffect, useState } from 'react';
import type { CarFrame, CarSetup, RunProgram, SessionFrame, TyreSet } from '@core/types';
import { Button, cx, EmptyState, Icono, Modal, PosBadge, Segmented, Select, Stepper, Switch, TyreBadge, tyreName } from '@ui/kit';
import { recordarClasi, usePulso, useVivo, type Vivo } from './sesion';
import { certeza, Dijo, enZona, Mandos, medioDe } from './Puesta';
import { tanda } from './programa';
import { alerta, cron, gomas, n1, PROGRAMAS, reloj, segmento, vueltas } from './textos';
import { colorDe } from './Torre';

const nombreDe = (p: RunProgram | undefined): string => PROGRAMAS.find((x) => x.v === p)?.nombre ?? 'En pista';
/** juegos sin estrenar del compuesto que toca en este segmento */
const nuevos = (v: Vivo, i: number, k: 'S' | 'M'): string => { const n = v.juegos(i).filter((x) => x.kind === k && !x.used).length, q = gomas(k); return n === 0 ? `Sin ${q} nuevos` : n === 1 ? `Queda un juego nuevo de ${q}` : `Quedan ${n} juegos nuevos de ${q}`; };
const LARGO = new Set<RunProgram>(['longRun', 'tyreTest']);
export function estadoGaraje(v: Vivo, c: CarFrame, f: SessionFrame): string {
  if (c.eliminated) return 'Quedó eliminado'; if (c.status === 'retired' || c.status === 'stopped') return 'No vuelve a salir'; if (f.phase === 'finished') return 'Terminó';
  if (c.status === 'garage') return 'En el garaje'; if (c.status === 'pitExit' || c.status === 'outLap') return 'Saliendo: vuelta de calentamiento'; if (c.status === 'inLap' || c.status === 'pitEntry' || c.status === 'pitBox') return 'Volviendo a boxes';
  return v.esClasi ? `Vuelta lanzada: ${cron(c.curLapTime, 1)}` : `${nombreDe(c.program)}${c.runLapsLeft ? `, ${c.runLapsLeft === 1 ? 'queda' : 'quedan'} ${vueltas(c.runLapsLeft)}` : ''}`;
}
/** Autos que te cruzás si salís ya: el que sale tiene que buscar aire para la vuelta lanzada */
export function hueco(v: Vivo, f: SessionFrame): { n: number; texto: string } {
  const L = v.geom.lengthM, sal = v.geom.pit.exitS, seg = v.geom.pit.lengthM / 2 / (v.cfg.rules.pitSpeedKmh / 3.6) + 6, vel = L / (v.cfg.circuit.refPole * 1.1);
  const n = f.cars.filter((c) => { if (c.status !== 'track' && c.status !== 'outLap' && c.status !== 'inLap') return false; const d = (((c.s + vel * seg - sal) % L) + L) % L, t = (d > L / 2 ? d - L : d) / vel; return t > -4 && t < 7; }).length;
  return { n, texto: n === 0 ? 'Pista libre para salir' : n === 1 ? 'Sale con un auto encima' : `Sale con ${n} autos encima` };
}
/** Diferencia con el corte: positiva, adentro */
export function corteDe(v: Vivo, f: SessionFrame, i: number): { n: number; margen: number | null; pos: number } | null {
  const seg = (v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments : v.cfg.rules.qualiSegments)[f.segment]; if (!seg?.advance) return null; const b = f.order.map((x) => f.cars[x]!), yo = f.cars[i]!, borde = b[seg.advance - 1], primero = b[seg.advance], pos = f.order.indexOf(i) + 1;
  if (!(yo.bestLap > 0)) return { n: seg.advance, margen: null, pos }; const r = pos <= seg.advance ? primero : borde; return { n: seg.advance, pos, margen: r && r.bestLap > 0 ? r.bestLap - yo.bestLap : null };
}
export function PanelGaraje({ i }: { i: number }) {
  const v = useVivo(), f = usePulso(250), c = f.cars[i]!, foco = v.foco((x) => x.car === i), g = v.garaje((x) => x), q = v.apellido(i), cola = g.cola[i] ?? [], hechas = g.hechas[i] ?? [], [armar, setArmar] = useState(false), auto = v.enAutomatico(i), garaje = c.status === 'garage', al = c.bestLap > 0 || !garaje ? alerta(v, c, f, null) : null, corte = v.esClasi ? corteDe(v, f, i) : null, aire = garaje && f.phase === 'running' ? hueco(v, f) : null;
  const salida = v.cfg.circuit.refPole * 1.2 + 22, ultima = f.timeLeft - salida, listo = Math.max(0, (g.listo[i] ?? 0) - f.t), puede = garaje && f.phase === 'running' && !c.eliminated && f.flag !== 'red' && f.flag !== 'chequered';
  const lider = f.cars[f.order[0]!]!, delta = c.bestLap > 0 && lider.bestLap > 0 ? c.bestLap - lider.bestLap : null;
  return (
    <section className={cx('car-auto es-garaje', foco && 'es-foco', c.eliminated && 'es-fuera')} aria-label={`Auto de ${q}`} onPointerDown={() => { if (!foco) v.foco.setState({ car: i }); }}>
      <header><PosBadge pos={f.order.indexOf(i) + 1} mine size="l" /><div className="car-auto-q"><b className="u-corta">{q}</b>{al ? <small className="car-alerta" data-tono={al.tono}><Icono n="alerta" size={14} /><span className="u-corta">{al.texto}</span></small> : <small className="u-corta">{estadoGaraje(v, c, f)}</small>}</div>
        {garaje ? <Button size="s" kind="primary" disabled={!puede} onClick={() => setArmar(true)}>Que salga</Button> : <Button size="s" disabled={c.status === 'inLap' || c.status === 'pitEntry' || c.status === 'pitBox'} onClick={() => v.mandar({ type: 'boxNow', car: i }, `${q} vuelve a boxes`)}>Que vuelva</Button>}</header>
      <div className="car-g-tiempos"><div><small>Mejor</small><b className="u-dato">{c.bestLap > 0 ? cron(c.bestLap) : '–'}</b><span>{delta === null ? '' : delta === 0 ? 'el mejor' : `a ${n1(delta, 3)}`}</span></div>
        {corte ? <div data-tono={corte.margen === null ? '' : corte.pos <= corte.n ? 'bien' : 'mal'}><small>Corte, {corte.n}.º</small><b className="u-dato">{corte.margen === null ? 'sin tiempo' : `${corte.pos <= corte.n ? '+' : '−'}${n1(Math.abs(corte.margen), 3)}`}</b><span>{corte.margen === null ? '' : corte.pos <= corte.n ? 'adentro' : 'afuera'}</span></div> : <div><small>Última</small><b className="u-dato">{c.lastLap > 0 ? cron(c.lastLap) : '–'}</b><span>{v.esPractica && g.saber[i]?.carrera ? `ritmo de carrera ${cron(g.saber[i]!.carrera!, 1)}` : ''}</span></div>}
        <div><small>Goma</small><b className="u-dato"><TyreBadge kind={c.tyre.kind} size={18} wear={c.tyre.wear} /> {c.tyre.age} v</b><span>{garaje ? 'puesta' : `${n1(c.fuelKg, 0)} kg de nafta`}</span></div></div>
      {!garaje && <div className="car-g-sect" aria-label="Sectores de esta vuelta">{c.sectorColors.map((x, k) => <i key={k} data-c={x}><span className="u-dato">{c.sectors[k]! > 0 ? n1(c.sectors[k]!, 3) : `S${k + 1}`}</span></i>)}</div>}
      {v.esPractica ? <div className="car-prog"><div className="car-fila-tit"><small>{hechas.length + cola.length ? `Programa: ${hechas.length} de ${hechas.length + cola.length}` : 'Sin programa'}{garaje && cola.length > 0 && !auto && (g.frena[i] ? ' · frenado' : listo > 0 ? ` · sale en ${reloj(listo)}` : '')}</small>{cola.length > 0 && <button type="button" className="car-lnk" onClick={() => v.garaje.setState((x) => ({ frena: { ...x.frena, [i]: !x.frena[i] } }))}>{g.frena[i] ? 'Seguir el programa' : 'Frenar el programa'}</button>}</div>
        <ol>{hechas.slice(-1).map((t) => <li key={t.id} className={garaje ? 'es-hecha' : 'es-va'}><TyreBadge kind={t.kind} size={16} /><span className="u-corta">{nombreDe(t.program)}</span><small>{vueltas(t.laps)}</small></li>)}{cola.slice(0, garaje ? 3 : 2).map((t) => <li key={t.id}><TyreBadge kind={t.kind} size={16} /><span className="u-corta">{nombreDe(t.program)}</span><small>{vueltas(t.laps)}</small><button type="button" aria-label={`Sacar ${nombreDe(t.program)}`} onClick={() => v.garaje.setState((x) => ({ cola: { ...x.cola, [i]: x.cola[i]!.filter((y) => y.id !== t.id) } }))}><Icono n="cerrar" size={14} /></button></li>)}{cola.length > (garaje ? 3 : 2) && <li><small>y {cola.length - (garaje ? 3 : 2)} más</small></li>}</ol></div>
        : <ul className="car-g-hechos">{garaje && f.phase === 'running' && v.sim.time >= 1 && !c.eliminated && <><li><Icono n="reloj" size={15} />{ultima > 0 ? <>Última salida posible en <b className="u-dato">{reloj(ultima)}</b></> : 'Ya no da para otra vuelta'}</li><li className={cx(aire!.n > 1 && 'u-ojo')}><Icono n="parrilla" size={15} />{aire!.texto}</li></>}{f.phase === 'segmentBreak' && !c.eliminated && <li><Icono n="tilde" size={15} />Pasó. El próximo segmento arranca en {reloj(f.timeLeft)}</li>}<li><Icono n="neumatico" size={15} />{nuevos(v, i, v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments[f.segment]?.compound ?? 'S' : 'S')}</li></ul>}
      <Switch label="Lo maneja el ingeniero" checked={auto} onChange={(x) => { if (v.mandar({ type: 'autoStrategy', car: i, on: x }, x ? `${v.gente.ingenieros[(i % 2) as 0 | 1]} maneja a ${q}` : `Volvés a manejar a ${q}`) && v.esClasi) recordarClasi(x); }} />
      {armar && <ArmarSalida i={i} cerrar={() => setArmar(false)} />}
    </section>
  );
}
export function ArmarSalida({ i, cerrar }: { i: number; cerrar: () => void }) {
  const v = useVivo(), f = usePulso(300), q = v.apellido(i), [prog, setProg] = useState<RunProgram>(v.esClasi ? 'qualiSim' : 'setup'), P = PROGRAMAS.find((x) => x.v === prog)!, [laps, setLaps] = useState(P.laps), actual = v.auto(i).tyre.set;
  const sets = [...v.entries[i]!.tyreSets.filter((x) => x.id === actual && !x.returned).map((x) => ({ ...x, used: true, ageLaps: v.auto(i).tyre.age, wear: v.auto(i).tyre.wear })), ...v.juegos(i)].filter((x) => !x.reservedFor || x.reservedFor === v.cfg.kind), clase = (x: { kind: TyreSet; ageLaps: number }): string => `${x.kind}${Math.round(x.ageLaps)}`, unicos = [...new Map(sets.sort((a, b) => a.wear - b.wear).map((x) => [clase(x), x])).values()].sort((a, b) => 'SMHIW'.indexOf(a.kind) - 'SMHIW'.indexOf(b.kind) || a.wear - b.wear);
  const must = v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments[f.segment]?.compound : undefined, gastoNuevo = !!must && f.segment < 2 && v.tiempoSeg(i) > 0, [set, setSet] = useState(() => (unicos.find((x) => x.kind === (must ?? (v.esClasi ? 'S' : 'M')) && (!gastoNuevo || x.used)) ?? unicos[0])?.id ?? ''), s = unicos.find((x) => x.id === set), aire = hueco(v, f), seg = v.cfg.circuit.refPole * (laps + 2.4) + 30;
  useEffect(() => { v.loop.hold(true); return () => v.loop.hold(false); }, [v]);
  const ir = (): void => { if (!s) return; if (v.mandar({ type: 'run', car: i, program: prog, set: s.id, laps }, `${q} sale con ${tyreName(s.kind)}`)) { const t = tanda(prog, s.kind, laps); v.garaje.setState((g) => ({ hechas: { ...g.hechas, [i]: [...(g.hechas[i] ?? []), t] } })); cerrar(); } };
  return (
    <Modal open onClose={cerrar} title={`${q} a la pista`} size="m" footer={<><Button onClick={cerrar}>Que espere</Button>{v.esPractica && s && <Button onClick={() => { v.garaje.setState((g) => ({ cola: { ...g.cola, [i]: [...(g.cola[i] ?? []), tanda(prog, s.kind, laps)] } })); cerrar(); }}>Sumar al programa</Button>}<Button kind="primary" disabled={!s} onClick={ir}>Que salga ya</Button></>}>
      <div className="car-parar">
        {v.esPractica && <div><Select block label="Qué va a hacer" value={prog} options={PROGRAMAS.map((x) => ({ value: x.v, label: x.nombre, sub: x.que }))} onChange={(x) => { setProg(x); setLaps(PROGRAMAS.find((y) => y.v === x)!.laps); }} /><p className="car-nota">{P.que}</p></div>}
        <div className="car-juegos" role="radiogroup" aria-label="Juego de neumáticos">{unicos.map((g) => { const n = sets.filter((x) => clase(x) === clase(g)).length, mal = must && g.kind !== must && g.kind !== 'I' && g.kind !== 'W', no = mal || (gastoNuevo && !g.used && g.kind === must); return <button key={g.id} type="button" role="radio" aria-checked={g.id === set} disabled={!!no} title={mal ? `En ${segmento(v, f)} se corre sólo con ${gomas(must)}.` : no ? 'El reglamento da un solo juego nuevo por segmento y ya lo usaste.' : undefined} className={cx(g.id === set && 'es-si')} onClick={() => setSet(g.id)}><TyreBadge kind={g.kind} size={30} wear={g.wear} /><b>{tyreName(g.kind)}{g.compound ? ` ${g.compound}` : ''}</b><span>{g.ageLaps < 0.5 ? 'nuevo' : `con ${vueltas(Math.round(g.ageLaps))}`}{n > 1 ? ` · quedan ${n}` : ''}</span></button>; })}</div>
        <div className="car-parar-cuando"><Stepper label="Vueltas lanzadas" value={laps} min={1} max={v.esClasi ? 5 : 25} onChange={setLaps} format={(x) => (LARGO.has(prog) || !v.esClasi ? vueltas(x) : `${x} ${x === 1 ? 'intento' : 'intentos'}`)} /></div>
        <dl className="car-cuenta"><div><dt>La pista ahora</dt><dd>{aire.texto}</dd></div><div><dt>Vuelve al garaje</dt><dd>{seg > f.timeLeft + v.cfg.circuit.refPole * 1.3 ? 'No llega a completar la tanda antes del final' : `en unos ${Math.round(seg / 60)} minutos`}</dd></div></dl>
      </div>
    </Modal>
  );
}
/** Solapa de puesta a punto en prácticas */
export function SolapaPuesta() {
  const v = useVivo(), f = usePulso(600), foco = v.foco((x) => x.car), i = v.esMio.has(foco) ? foco : v.mios[0]!, g = v.garaje((x) => x), s = g.puesta[i], sab = g.saber[i], [tmp, setTmp] = useState<Partial<CarSetup>>({}), puede = f.cars[i]!.status === 'garage'; useEffect(() => setTmp({}), [i]);
  if (!s || !sab) return <EmptyState title="Sin datos de este auto" />; const ver = { ...s, ...tmp }, zona = enZona(ver, sab.setup);
  return (
    <div className="car-est u-scroll">
      <Segmented size="s" block label="Qué auto" value={i} options={v.mios.map((x) => ({ value: x, label: v.apellido(x) }))} onChange={(x) => v.foco.setState({ car: x })} />
      <section><h4 className="car-titular">{certeza(sab.setup) > 0.8 ? 'Ya saben dónde está el auto.' : certeza(sab.setup) > 0.65 ? 'La zona buena se va achicando.' : 'Todavía es a ciegas: faltan vueltas.'}</h4><p className="car-nota">{zona} de 8 mandos adentro de lo que recomienda el muro.{!puede && ' Se toca con el auto en el garaje.'}</p><Dijo quien={v.apellido(i)} claves={g.dijo[i] ?? []} /></section>
      <Mandos setup={ver} saber={sab.setup} apagado={!puede || v.enAutomatico(i)} onCambio={(k, x) => setTmp((t) => ({ ...t, [k]: x }))} onSoltar={(k, x) => { if (s[k] !== x) v.montar(i, { [k]: x }); setTmp({}); }} />
      <Button size="s" disabled={!puede} onClick={() => { v.montar(i, medioDe(sab.setup)); setTmp({}); }}>Poner todo donde dice el muro</Button>
      <section><h4>Qué se aprendió</h4><ul className="car-sabido">{([['Puesta a punto', sab.nivel], ['Desgaste de las gomas', sab.gomas], ['Datos para el túnel', sab.aero]] as const).map(([t, x]) => <li key={t}><span>{t}</span><i><i style={{ scale: `${x} 1`, background: colorDe(v, i) }} /></i><b className="u-dato">{Math.round(x * 100)} %</b></li>)}</ul></section>
    </div>
  );
}

