/** Torre de tiempos: el orden de la pista, tocable. Cuatro lecturas de lo mismo en carrera; tiempos y corte en clasificación y prácticas. */
import { useState } from 'react';
import type { CarFrame, SessionFrame } from '@core/types';
import { cx, ensureContrast, Icono, TyreBadge, TYRE_COLOR } from '@ui/kit';
import { usePulso, useVivo, type Vivo } from './sesion';
import { cron, n1 } from './textos';

export type ModoTorre = 'intervalo' | 'lider' | 'vuelta' | 'gomas' | 'bateria';
export const enBoxes = (c: CarFrame): boolean => c.status === 'pitEntry' || c.status === 'pitBox' || c.status === 'pitExit';
export const afuera = (c: CarFrame): boolean => c.status === 'retired' || c.status === 'stopped';
/** Con dos decimales cuando está a tiro: ahí es donde la diferencia cambia lo que hacés */
export const dif = (g: number): string => (g < 0 ? `+${-g} v` : g < 1.5 ? n1(g, 2) : n1(g, 1));

export const colorDe = (v: Vivo, i: number): string => ensureContrast(v.color(i), '#17191b', 2);
const Tandas = ({ v, c }: { v: Vivo; c: CarFrame }) => {
  const p = v.reg.paradas.filter((x) => x.car === c.idx), t = [...p.map((x, k) => ({ kind: x.from, n: x.lap - (p[k - 1]?.lap ?? 0) })), { kind: c.tyre.kind, n: Math.max(0, c.lap - (p[p.length - 1]?.lap ?? 0)) }];
  return <span className="car-t-tandas">{t.map((x, k) => <i key={k} style={{ flexGrow: Math.max(3, x.n), borderColor: TYRE_COLOR[x.kind] }} title={`${x.n} v`}>{x.n > 3 ? x.n : ''}</i>)}</span>;
};
const Bateria = ({ c }: { c: CarFrame }) => (afuera(c) ? <span className="car-t-val es-tenue">Abandonó</span> : <span className="car-t-bat" data-que={c.overtakeMode ? 'pasa' : c.ersKW > 40 ? 'gasta' : c.ersKW < -40 ? 'carga' : ''} title={c.overtakeMode ? 'Modo adelantamiento' : c.ersKW > 40 ? 'Gastando' : c.ersKW < -40 ? 'Cargando' : 'Pareja'}><i><i style={{ scale: `${c.soc} 1` }} /></i>{c.overtakeMode && <Icono n="rayo" size={13} />}<b>{Math.round(c.soc * 100)}</b></span>);
function valor(v: Vivo, c: CarFrame, f: SessionFrame, modo: ModoTorre): { txt: string; clase?: string } {
  if (afuera(c)) return { txt: 'Abandonó', clase: 'es-tenue' };
  if (v.esCarrera) {
    if (enBoxes(c)) return { txt: 'Boxes', clase: 'es-boxes' };
    if (modo === 'vuelta') return c.lastLap > 0 ? { txt: cron(c.lastLap), clase: f.fastest?.idx === c.idx && Math.abs(f.fastest.time - c.lastLap) < 0.0005 ? 'es-violeta' : c.lastLap <= c.bestLap + 0.0005 ? 'es-verde' : '' } : { txt: '–', clase: 'es-tenue' };
    if (f.phase === 'pre' || f.phase === 'grid' || f.phase === 'lights' || f.phase === 'formation') return { txt: '' };
    if (v.orden[0] === c.idx) return { txt: 'Líder', clase: 'es-tenue' };
    const g = modo === 'lider' ? c.gapLeader : c.gapAhead; return { txt: dif(g), clase: modo === 'intervalo' && g >= 0 && g < 1 && f.phase === 'running' ? 'es-tiro' : '' };
  }
  if (v.esClasi) { const t = v.tiempoSeg(c.idx), l = v.tiempoSeg(f.order[0]!); return c.eliminated ? { txt: t ? cron(t) : 'Sin tiempo', clase: 'es-tenue' } : !t ? { txt: c.status === 'garage' ? 'Sin tiempo' : 'En pista', clase: 'es-tenue' } : { txt: c.idx === f.order[0] || !l ? cron(t) : `+${n1(t - l, 3)}` }; }
  if (!(c.bestLap > 0)) return { txt: c.status === 'garage' ? 'Sin tiempo' : 'En pista', clase: 'es-tenue' };
  const l = f.cars[f.order[0]!]!; return { txt: c.pos === 1 ? cron(c.bestLap) : `+${n1(c.bestLap - l.bestLap, 3)}` };
}
const Sectores = ({ c }: { c: CarFrame }) => <span className="car-t-sec" aria-hidden>{c.sectorColors.map((x, k) => <i key={k} data-c={x} />)}</span>;

export function Torre() {
  const v = useVivo(), f = usePulso(350), foco = v.foco((x) => x), [modo, setModo] = useState<ModoTorre>('intervalo'), orden = v.orden, n = orden.length;
  const seg = v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments : v.cfg.rules.qualiSegments, corte = v.esClasi ? seg[f.segment]?.advance ?? 0 : 0;
  const lecturas: [ModoTorre, string][] = [['intervalo', 'Intervalo'], ['lider', 'Al líder'], ['vuelta', 'Vuelta'], ['gomas', 'Gomas'], ['bateria', 'Batería']];
  return (
    <section className="car-torre" aria-label="Orden en pista">
      {v.esCarrera ? <div className="car-t-cab" role="radiogroup" aria-label="Qué muestra la torre">{lecturas.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={modo === k} onClick={() => setModo(k)}>{t}</button>)}</div>
        : <div className="car-t-cab es-fija"><span>{v.esClasi ? (corte ? `Pasan ${corte}` : 'Por la pole') : 'Mejores vueltas'}</span></div>}
      <ol style={{ '--n': n } as React.CSSProperties}>
        {f.cars.map((c) => {
          const k = orden.indexOf(c.idx), mio = v.esMio.has(c.idx), x = valor(v, c, f, modo), pelea = v.esCarrera && modo === 'intervalo' && c.pos > 1 && c.gapAhead >= 0 && c.gapAhead < 1 && !afuera(c) && !enBoxes(c) && f.phase === 'running' && f.flag === 'green';
          return (
            <li key={c.idx} style={{ translate: `0 ${k * 100}%` }} className={cx(afuera(c) && 'es-fuera', c.eliminated && 'es-fuera', pelea && 'es-pelea', corte > 0 && k === corte - 1 && 'es-corte')}>
              <button type="button" className={cx(mio && 'es-mio', foco.car === c.idx && 'es-foco', foco.rival === c.idx && 'es-rival')} aria-pressed={foco.car === c.idx || foco.rival === c.idx} onClick={() => (mio ? v.foco.setState({ car: c.idx }) : v.foco.setState({ rival: foco.rival === c.idx ? null : c.idx }))}
                aria-label={`${k + 1}.º ${v.entries[c.idx]!.name}, ${modo === 'bateria' && !afuera(c) && v.esCarrera ? `batería ${Math.round(c.soc * 100)} %` : x.txt}${mio ? ', auto tuyo' : ''}`}>
                <b className="car-t-pos">{k + 1}</b><i className="car-t-raya" style={{ background: colorDe(v, c.idx) }} /><span className="car-t-cod">{v.codigo(c.idx)}</span>
                {c.penaltyS > 0 && v.esCarrera && <em className="car-t-pena">+{c.penaltyS}</em>}
                {f.fastest?.idx === c.idx && v.esCarrera && <span className="car-t-rapida" title="Vuelta rápida"><Icono n="cronometro" size={13} /></span>}
                {modo === 'gomas' && v.esCarrera ? <Tandas v={v} c={c} /> : modo === 'bateria' && v.esCarrera ? <Bateria c={c} /> : <>
                  {!v.esCarrera && <Sectores c={c} />}
                  <span className={cx('car-t-val', x.clase)}>{x.txt}</span>
                  {c.status !== 'garage' || v.esCarrera ? <span className="car-t-goma"><TyreBadge kind={c.tyre.kind} size={17} /><small>{c.tyre.age}</small></span> : <span className="car-t-goma es-tenue">–</span>}
                </>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
