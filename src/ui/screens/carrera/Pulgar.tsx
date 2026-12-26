/** Controles móviles pensados para el pulgar en la solapa Pista: tira de posiciones y cajón de órdenes de tus dos autos. */
import { useEffect, useState } from 'react';
import type { CarFrame, SessionCommand, SessionFrame } from '@core/types';
import { Button, cx, Icono, IconButton, Modal, TyreBadge } from '@ui/kit';
import { MURO_MOVIL } from '../../../content/labels';
import { MasOrdenes } from './Auto';
import { ArmarSalida, corteDe, estadoGaraje, hueco, SolapaPuesta } from './Garaje';
import { enZona } from './Puesta';
import { recordarClasi, usePulso, useUi, useVivo, type Vivo } from './sesion';
import { alerta, BATERIAS, cron, n1, reloj, RITMOS } from './textos';
import { afuera, colorDe, dif, enBoxes } from './Torre';

function valorTira(v: Vivo, c: CarFrame, f: SessionFrame, liderIdx: number): { txt: string; tono?: 'boxes' | 'tenue' | 'tiro' } {
  if (afuera(c)) return { txt: 'Out', tono: 'tenue' };
  if (v.esCarrera) {
    if (enBoxes(c)) return { txt: 'Box', tono: 'boxes' };
    if (f.phase === 'pre' || f.phase === 'grid' || f.phase === 'lights' || f.phase === 'formation') return { txt: '' };
    if (c.idx === liderIdx) return { txt: '1.º', tono: 'tenue' };
    const g = c.gapAhead;
    return { txt: dif(g), tono: g >= 0 && g < 1 && f.phase === 'running' ? 'tiro' : undefined };
  }
  if (v.esClasi) {
    const t = v.tiempoSeg(c.idx), l = v.tiempoSeg(liderIdx);
    if (c.eliminated) return { txt: t ? cron(t, 1) : MURO_MOVIL.sinTiempo, tono: 'tenue' };
    if (!t) return { txt: c.status === 'garage' ? MURO_MOVIL.enGaraje : MURO_MOVIL.enPista, tono: 'tenue' };
    return { txt: c.idx === liderIdx || !l ? cron(t, 1) : `+${n1(t - l, 1)}` };
  }
  if (!(c.bestLap > 0)) return { txt: c.status === 'garage' ? MURO_MOVIL.enGaraje : MURO_MOVIL.enPista, tono: 'tenue' };
  const l = f.cars[liderIdx]!;
  return { txt: c.idx === liderIdx ? cron(c.bestLap, 1) : `+${n1(c.bestLap - l.bestLap, 1)}` };
}

/** Cinta horizontal deslizable con el orden en pista y salto rápido a la torre completa. */
export function TiraPosiciones({ irTorre }: { irTorre: () => void }) {
  const v = useVivo(), f = usePulso(350), foco = v.foco((x) => x), orden = v.orden, liderIdx = orden[0] ?? 0;
  const seg = v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments : v.cfg.rules.qualiSegments, corte = v.esClasi ? seg[f.segment]?.advance ?? 0 : 0;
  return (
    <div className="car-tira-wrap" aria-label="Posiciones en pista">
      <div className="car-tira-pos u-scroll">
        {orden.map((idx, k) => {
          const c = f.cars[idx]!, mio = v.esMio.has(idx), x = valorTira(v, c, f, liderIdx);
          return (
            <button
              key={idx}
              type="button"
              className={cx('car-tira-chip', mio && 'es-mio', foco.car === idx && 'es-foco', foco.rival === idx && 'es-rival', afuera(c) && 'es-fuera', c.eliminated && 'es-fuera', corte > 0 && k === corte - 1 && 'es-corte')}
              aria-pressed={foco.car === idx || foco.rival === idx}
              aria-label={`${k + 1}.º ${v.entries[idx]!.name}${x.txt ? `, ${x.txt}` : ''}`}
              onClick={() => (mio ? v.foco.setState({ car: idx }) : v.foco.setState({ rival: foco.rival === idx ? null : idx }))}
            >
              <b className="u-dato">{k + 1}</b>
              <i className="car-tira-bar" style={{ background: colorDe(v, idx) }} aria-hidden />
              <span>{v.codigo(idx)}</span>
              {(c.status !== 'garage' || v.esCarrera) && !afuera(c) && <TyreBadge kind={c.tyre.kind} size={13} />}
              {x.txt && <em className={cx('u-dato', x.tono && `es-${x.tono}`)}>{x.txt}</em>}
            </button>
          );
        })}
      </div>
      <button type="button" className="car-tira-mas" onClick={irTorre} aria-label={MURO_MOVIL.verTabla}>
        <Icono n="clasificacion" size={16} />
      </button>
    </div>
  );
}

function ModalPuesta({ cerrar }: { cerrar: () => void }) {
  const v = useVivo();
  useEffect(() => { v.loop.hold(true); return () => v.loop.hold(false); }, [v]);
  return (
    <Modal open onClose={cerrar} title={MURO_MOVIL.puesta} size="m">
      <SolapaPuesta />
    </Modal>
  );
}

/** Cajón plegable con selector de tus dos autos y las órdenes principales al alcance del pulgar. */
export function MandoPulgar({ parar }: { parar: (i: number) => void }) {
  const v = useVivo(), f = usePulso(250), foco = v.foco((x) => x.car), corre = useUi((u) => u.playing || !!u.jumping);
  const g = v.garaje((x) => x), [abierto, setAbierto] = useState(true), [mas, setMas] = useState(false), [armar, setArmar] = useState(false), [puesta, setPuesta] = useState(false);
  // Mientras está la placa inicial "Antes de largar", no robamos altura al mapa
  if (!corre && v.sim.time <= 0.5 && !(f.phase === 'running' && v.sim.time > 1)) return null;

  const i = v.esMio.has(foco) ? foco : v.mios[0]!, c = f.cars[i]!, q = v.apellido(i), otro = v.mios.find((x) => x !== i);
  const fuera = afuera(c), auto = v.enAutomatico(i), m = (cmd: SessionCommand, ok: string): void => { v.mandar(cmd, ok); };
  const al = v.esCarrera ? alerta(v, c, f, v.muro.get(i)?.tyreCliffLap || null) : c.bestLap > 0 || c.status !== 'garage' ? alerta(v, c, f, null) : null;
  const adelante = v.esCarrera ? v.delante(i) : null, atras = v.esCarrera ? v.detras(i) : null;
  const corte = v.esClasi ? corteDe(v, f, i) : null, garaje = c.status === 'garage';
  const puedeSalir = garaje && f.phase === 'running' && !c.eliminated && f.flag !== 'red' && f.flag !== 'chequered';
  const aire = !v.esCarrera && garaje && f.phase === 'running' ? hueco(v, f) : null;
  const salida = v.cfg.circuit.refPole * 1.2 + 22, ultima = f.timeLeft - salida;
  const cola = g.cola[i] ?? [], sab = g.saber[i], put = g.puesta[i], zona = sab && put ? enZona(put, sab.setup) : null;
  const compSeg = v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments[f.segment]?.compound ?? 'S' : 'S';
  const blandosNuevos = v.esClasi ? v.juegos(i).filter((x) => x.kind === compSeg && !x.used).length : 0;

  return (
    <section className={cx('car-pulgar', !abierto && 'es-plegado')} aria-label={`Órdenes para ${q}`}>
      <div className="car-pulgar-cab">
        <div className="car-pulgar-autos" role="tablist" aria-label="Tus autos">
          {v.mios.map((idx) => {
            const x = f.cars[idx]!, xFuera = afuera(x), xPos = v.puesto(idx), xAl = v.esCarrera ? alerta(v, x, f, v.muro.get(idx)?.tyreCliffLap || null) : null;
            const extra = xFuera ? 'Out' : v.esCarrera ? `${Math.round(x.soc * 100)}%` : x.bestLap > 0 ? cron(x.bestLap, 1) : x.status === 'garage' ? MURO_MOVIL.enGaraje : MURO_MOVIL.enPista;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={idx === i}
                className={cx('car-pulgar-tab', idx === i && 'es-activo', xFuera && 'es-fuera')}
                onClick={() => v.foco.setState({ car: idx })}
              >
                <b className="u-dato">{xFuera ? '–' : `${xPos}.º`}</b>
                <span className="u-corta">{v.codigo(idx)}</span>
                {!xFuera && <TyreBadge kind={x.tyre.kind} size={15} />}
                <em className="u-dato">{extra}</em>
                {x.pitPlanned && <i className="car-pulgar-dot es-bien" title="Parada pedida" aria-label="Parada pedida" />}
                {!x.pitPlanned && xAl && <i className={cx('car-pulgar-dot', xAl.tono === 'mal' ? 'es-mal' : xAl.tono === 'ojo' ? 'es-ojo' : 'es-bien')} title={xAl.texto} aria-label={xAl.texto} />}
              </button>
            );
          })}
        </div>
        <IconButton
          size="s"
          icon={abierto ? 'chevAbajo' : 'chevArriba'}
          label={abierto ? MURO_MOVIL.achicarMandos : MURO_MOVIL.abrirMandos}
          aria-expanded={abierto}
          onClick={() => setAbierto((x) => !x)}
        />
      </div>

      {abierto && (
        <div className="car-pulgar-cuerpo">
          {fuera || c.eliminated ? (
            <div className="car-pulgar-fuera">
              <span className="u-corta">{q}: {fuera ? `abandonó (V${Math.max(1, c.lap)})` : 'eliminado'}</span>
              {otro !== undefined && !afuera(f.cars[otro]!) && !f.cars[otro]!.eliminated && (
                <Button size="s" onClick={() => v.foco.setState({ car: otro })}>{MURO_MOVIL.verOtro}</Button>
              )}
            </div>
          ) : v.esCarrera ? (
            <>
              <div className="car-pulgar-fila">
                <div className="car-pulgar-info">
                  {al ? (
                    <span className={cx('car-pulgar-al', `es-${al.tono}`)}>
                      <Icono n={al.tono === 'bien' ? 'rayo' : 'alerta'} size={14} />
                      <span className="u-corta">{al.texto}</span>
                    </span>
                  ) : (
                    <div className="car-pulgar-gaps">
                      {adelante !== null && (
                        <button type="button" onClick={() => v.foco.setState((s) => ({ rival: s.rival === adelante ? null : adelante }))}>
                          <small>{MURO_MOVIL.adelante}</small>
                          <b className="u-dato">{v.codigo(adelante)} {enBoxes(f.cars[adelante]!) ? 'Box' : c.gapAhead >= 0 ? `${dif(c.gapAhead)}s` : ''}</b>
                        </button>
                      )}
                      {atras !== null && (
                        <button type="button" onClick={() => v.foco.setState((s) => ({ rival: s.rival === atras ? null : atras }))}>
                          <small>{MURO_MOVIL.atras}</small>
                          <b className="u-dato">{v.codigo(atras)} {enBoxes(f.cars[atras]!) ? 'Box' : f.cars[atras]!.gapAhead >= 0 ? `${dif(f.cars[atras]!.gapAhead)}s` : ''}</b>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="car-pulgar-acc">
                  {c.pitPlanned ? (
                    <Button size="s" onClick={() => m({ type: 'cancelPit', car: i }, `${q} sigue en pista`)}>{MURO_MOVIL.cancelar}</Button>
                  ) : (
                    <Button size="s" kind="primary" disabled={enBoxes(c) || f.phase !== 'running' || c.status === 'finished'} onClick={() => parar(i)}>{MURO_MOVIL.boxes}</Button>
                  )}
                  <Button size="s" icon="ajustes" onClick={() => setMas(true)} aria-label={MURO_MOVIL.ordenes}>{MURO_MOVIL.ordenes}</Button>
                </div>
              </div>
              <div className={cx('car-pulgar-ords', auto && 'es-auto')}>
                <div className="car-pulgar-grp" role="radiogroup" aria-label="Ritmo">
                  {RITMOS.map((o) => (
                    <button key={o.v} type="button" role="radio" aria-checked={c.paceMode === o.v} onClick={() => m({ type: 'pace', car: i, mode: o.v }, `${q}: ritmo ${o.nombre.toLowerCase()}`)}>
                      {o.nombre}
                    </button>
                  ))}
                </div>
                <div className="car-pulgar-grp" role="radiogroup" aria-label="Batería">
                  {BATERIAS.map((o) => (
                    <button key={o.v} type="button" role="radio" aria-checked={c.ersMode === o.v} onClick={() => m({ type: 'ers', car: i, mode: o.v }, `${q}: batería en ${o.nombre.toLowerCase()}`)}>
                      {o.nombre}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="car-pulgar-fila">
                <div className="car-pulgar-info es-col">
                  <b className="u-corta">{estadoGaraje(v, c, f)}</b>
                  <small className={cx('u-dato', corte && corte.margen !== null && (corte.pos <= corte.n ? 'u-bien' : 'u-mal'))}>
                    {v.esClasi && corte
                      ? `${MURO_MOVIL.corte} ${corte.n}.º: ${corte.margen === null ? 'sin t.' : `${corte.pos <= corte.n ? '+' : '−'}${n1(Math.abs(corte.margen), 3)}`}${aire ? ` · ${aire.n === 0 ? 'libre' : `${aire.n} encima`}` : ''}${garaje && f.phase === 'running' && ultima > 0 ? ` · últ. ${reloj(ultima)}` : ''}`
                      : `${c.bestLap > 0 ? cron(c.bestLap) : MURO_MOVIL.sinTiempo}${zona !== null ? ` · ${zona}/8 ${MURO_MOVIL.enZona}` : ''}${sab ? ` · ${Math.round(sab.nivel * 100)}%` : ''}`}
                  </small>
                </div>
                <div className="car-pulgar-acc">
                  {garaje ? (
                    <Button size="s" kind="primary" disabled={!puedeSalir} onClick={() => setArmar(true)}>{MURO_MOVIL.salir}</Button>
                  ) : (
                    <Button size="s" disabled={c.status === 'inLap' || c.status === 'pitEntry' || c.status === 'pitBox'} onClick={() => m({ type: 'boxNow', car: i }, `${q} vuelve a boxes`)}>{MURO_MOVIL.volver}</Button>
                  )}
                </div>
              </div>
              <div className="car-pulgar-tools">
                {v.esPractica ? (
                  <>
                    <Button size="s" icon="llave" onClick={() => setPuesta(true)}>{MURO_MOVIL.puesta}{zona !== null ? ` (${zona}/8)` : ''}</Button>
                    {cola.length > 0 && (
                      <Button size="s" onClick={() => v.garaje.setState((x) => ({ frena: { ...x.frena, [i]: !x.frena[i] } }))}>
                        {g.frena[i] ? MURO_MOVIL.seguirProg : MURO_MOVIL.frenarProg}
                      </Button>
                    )}
                  </>
                ) : (
                  <span className="car-pulgar-gomas u-dato">
                    <TyreBadge kind={compSeg} size={15} /> {blandosNuevos} nuevo{blandosNuevos === 1 ? '' : 's'}
                  </span>
                )}
                <button
                  type="button"
                  className={cx('car-pulgar-ing', auto && 'es-si')}
                  aria-pressed={auto}
                  onClick={() => {
                    if (v.mandar({ type: 'autoStrategy', car: i, on: !auto }, !auto ? `${v.gente.ingenieros[(i % 2) as 0 | 1]} maneja a ${q}` : `Volvés a manejar a ${q}`) && v.esClasi) {
                      recordarClasi(!auto);
                    }
                  }}
                >
                  <Icono n="pizarra" size={14} />
                  <span>{MURO_MOVIL.ingeniero}</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {mas && <MasOrdenes i={i} cerrar={() => setMas(false)} />}
      {armar && <ArmarSalida i={i} cerrar={() => setArmar(false)} />}
      {puesta && <ModalPuesta cerrar={() => setPuesta(false)} />}
    </section>
  );
}
