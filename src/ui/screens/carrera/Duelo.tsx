/** Franja sobre el mapa con la pelea que más importa: la persecución, vuelta a vuelta, y si le alcanza la carrera. */
import { useRef } from 'react';
import { cx, TyreBadge } from '@ui/kit';
import { mejor, pasarAca, type Pelea } from './duelo';
import { usePulso, useUi, useVivo, type Vivo } from './sesion';
import { colorDe } from './Torre';
import { n1, vueltas } from './textos';

export function frase(v: Vivo, p: Pelea): { t: string; tono: 'bien' | 'ojo' | 'mal' | '' } {
  const A = v.apellido(p.atras), D = v.apellido(p.delante), mal = p.mio !== null && !p.soyAtras, cerca = v.cuadro.cars[p.atras]!.inBattle;
  const n = p.faltan ?? 0, debe = n - p.quedan + 1, tuyo = p.mio === null ? '' : 'bien';
  if (p.faltan === 0) return { t: p.quedan <= 1 ? 'Última vuelta y está a tiro' : `${A} ${cerca ? 'busca pasar' : 'está a tiro'}`, tono: mal ? 'mal' : tuyo };
  if (p.llega) return { t: p.quedan - n <= 2 ? `Llega justo: a tiro en ${vueltas(n)}` : `${A}, a tiro en ${vueltas(n)}`, tono: mal ? 'ojo' : tuyo };
  if (p.quedan <= 1) return { t: p.gap < 3 ? `${A} necesita un error` : 'Ya está definido', tono: '' };
  if (p.faltan !== null) return { t: `Así no llega: le ${debe === 1 ? 'falta una vuelta' : `faltan ${debe} vueltas`}`, tono: '' };
  return { t: p.ritmo !== null && p.ritmo > 0.04 ? `${D} se escapa` : p.ritmo === null ? `${A} persigue` : 'Distancia estable', tono: '' };
}
function Auto({ v, i }: { v: Vivo; i: number }) {
  const c = v.cuadro.cars[i]!; return <span className={cx('car-due-a', v.esMio.has(i) && 'es-mio')}><i style={{ background: colorDe(v, i) }} /><b className="u-dato">{c.pos}</b><strong>{v.codigo(i)}</strong><TyreBadge kind={c.tyre.kind} size={14} /><small className="u-dato">{c.tyre.age}</small></span>;
}
export function Duelo() {
  const v = useVivo(), f = usePulso(500), salta = useUi((u) => !!u.jumping), ant = useRef<{ delante: number; atras: number; hasta: number } | null>(null), p = salta || v.sim.finished ? null : mejor(v, f, ant.current);
  ant.current = p && { delante: p.delante, atras: p.atras, hasta: 0 }; if (!p) return null;
  const x = frase(v, p), top = Math.max(2, ...p.historia), final = p.quedan <= Math.max(5, f.totalLaps * 0.12), dif = v.auto(p.atras).tyre.age - v.auto(p.delante).tyre.age;
  return (
    <button type="button" className={cx('car-due', final && 'es-final', p.faltan === 0 && 'es-tiro')} onClick={() => v.foco.setState({ car: p.mio ?? p.atras, rival: p.mio === p.delante ? p.atras : p.delante })} title={`${v.apellido(p.atras)} persigue a ${v.apellido(p.delante)}.${Math.abs(dif) >= 3 ? ` ${v.apellido(dif < 0 ? p.atras : p.delante)} tiene goma ${Math.abs(dif)} vueltas más nueva.` : ''} Tocá para compararlos en Ritmo.`}>
      <Auto v={v} i={p.delante} />
      <span className="car-due-g"><b className="u-dato">{n1(p.gap, p.gap < 2 ? 2 : 1)} s</b><small className="u-dato">{p.ritmo === null ? 'midiendo' : Math.abs(p.ritmo) < 0.04 ? 'estable' : `${p.ritmo < 0 ? '−' : '+'}${n1(Math.abs(p.ritmo), 2)} por v.`}</small></span>
      <Auto v={v} i={p.atras} />
      <span className="car-due-h" role="img" aria-label={`Diferencia en las últimas ${p.historia.length} vueltas: ${p.historia.map((y) => n1(y)).join(', ')}`}>{p.historia.map((y, k) => <i key={k} style={{ blockSize: `${Math.max(8, (y / top) * 100)}%` }} data-tiro={y <= 1 || undefined} />)}</span>
      <span className="car-due-t"><b data-tono={x.tono}>{x.t}</b><small>{p.quedan === 1 ? 'Última vuelta' : `Quedan ${p.quedan}`} · acá {pasarAca(v.cfg.circuit.overtaking)}</small></span>
    </button>
  );
}
