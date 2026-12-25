/** Trofeos torneados y placas. Todo dibujado: ninguno copia un trofeo real. */
import { useId } from 'react';
import { asset } from '@app/assets';
import { cx, Icono, useImagenes } from '@ui/kit';
import type { Pieza } from './avance';

/** Perfiles: [alto desde la base (0 a 100), medio ancho]. El último punto es el borde de arriba. */
const P: [number, number][][] = [
  [[0, 20], [6, 20], [8, 15], [13, 5], [30, 3.6], [38, 6], [46, 17], [60, 24], [78, 27], [98, 29], [100, 30]],
  [[0, 17], [9, 17], [11, 8], [20, 6.5], [46, 9.5], [72, 15], [92, 22], [100, 23]],
  [[0, 22], [5, 22], [7, 9], [16, 4], [24, 8], [27, 4], [34, 4], [42, 14], [55, 21], [70, 22], [84, 18], [100, 25]],
  [[0, 19], [11, 19], [13, 11], [18, 11], [21, 5], [54, 3.5], [60, 8], [64, 20], [80, 26], [100, 23]],
  [[0, 18], [8, 18], [10, 6], [30, 4], [38, 7], [44, 26], [50, 36], [54, 37], [100, 37]],
  [[0, 21], [7, 21], [9, 16], [26, 12], [50, 8.5], [70, 10.5], [88, 18], [100, 28]],
  [[0, 16], [8, 16], [10, 12], [14, 5], [20, 5], [30, 18], [48, 26], [64, 24], [78, 13], [86, 11], [100, 20]],
  [[0, 24], [4, 24], [6, 20], [12, 20], [14, 7], [24, 4.4], [32, 5], [37, 13], [44, 13], [47, 6], [56, 15], [74, 23], [100, 26]],
];
function lathe(p: [number, number][]): string {
  const R = p.map(([h, w]) => [50 + w, 112 - h] as [number, number]), L = p.map(([h, w]) => [50 - w, 112 - h] as [number, number]).reverse();
  // el pie es de cortes rectos; de ahí para arriba, curva suave (Catmull-Rom)
  const run = (q: [number, number][], foot: (i: number) => boolean): string => q.slice(1).map(([x, y], k) => { const i = k + 1, a = q[i - 1]!; if (foot(i)) return `L${x} ${y}`; const z = foot(i - 1) ? a : (q[i - 2] ?? a), n = foot(i + 1) ? [x, y] : (q[i + 1] ?? [x, y]); return `C${(a[0] + (x - z[0]) / 6).toFixed(1)} ${(a[1] + (y - z[1]) / 6).toFixed(1)} ${(x - (n[0]! - a[0]) / 6).toFixed(1)} ${(y - (n[1]! - a[1]) / 6).toFixed(1)} ${x} ${y}`; }).join('');
  const n = p.length - 1; return `M${R[0]!.join(' ')}${run(R, (i) => i <= 2)}L${L[0]!.join(' ')}${run(L, (i) => i > n - 2)}Z`;
}
const D = P.map(lathe);
/** pieza renderizada para cada forma (public/img/trofeos); sin ella queda el dibujo */
const FOTO = ['victoria', 'gp-1', 'vuelta-rapida', 'gp-2', 'podio', 'gp-3', 'gp-1', 'pole'], FOTO_ORO = ['pilotos', 'pilotos', 'pilotos', 'pilotos', 'constructores', 'constructores', 'constructores', 'constructores'];
export function Trofeo({ p, done, size = 92 }: { p: Pieza; done: boolean; size?: number }) {
  const id = useId(), fotos = useImagenes('trofeos', 'copa' in p), foto = 'copa' in p ? `${(p.oro ? FOTO_ORO : FOTO)[p.copa]}.webp` : '';
  if ('placa' in p) return <span className={cx('log-placa', done && 'es-ganado')} style={{ fontSize: size }} aria-hidden><i><Icono n={p.placa} size={Math.round(size * 0.42)} /></i></span>;
  const c = p.copa, prof = P[c]!, top = prof.at(-1)!, H = size * p.alto * 1.18, plate = c === 4;
  if (fotos?.has(foto)) return <img className={cx('log-foto', done && 'es-ganado')} src={asset(`img/trofeos/${foto}`)} style={{ height: H * 1.06 }} alt="" aria-hidden decoding="async" />;
  return (
    <svg className={cx('log-copa', done && 'es-ganado', p.oro && 'es-oro')} viewBox={plate ? '8 6 84 108' : '14 6 72 108'} height={H} aria-hidden>
      <defs><linearGradient id={`${id}m`} x1="0" x2="1"><stop offset="0" stopColor="var(--m1)" /><stop offset=".22" stopColor="var(--m3)" /><stop offset=".34" stopColor="var(--m4)" /><stop offset=".5" stopColor="var(--m2)" /><stop offset=".78" stopColor="var(--m1)" /><stop offset=".92" stopColor="var(--m3)" /><stop offset="1" stopColor="var(--m2)" /></linearGradient><clipPath id={`${id}c`}><path d={D[c]} /></clipPath></defs>
      <path className="log-cuerpo" d={D[c]} style={done ? { fill: `url(#${id}m)` } : undefined} />
      {done && <g clipPath={`url(#${id}c)`}><rect x="0" y={112 - prof[1]![0]} width="100" height={prof[1]![0]} fill="#16181a" /><rect x="0" y={112 - prof[1]![0] * 0.72} width="100" height={prof[1]![0] * 0.4} fill="var(--equipo)" /></g>}
      {done && <ellipse cx="50" cy="12" rx={top[1]} ry={plate ? 1.4 : 3} fill="var(--m0)" />}
      {(c === 0 || c === 2) && <path className="log-asa" d={c === 0 ? 'M22 24C6 24 10 58 34 62M78 24c16 0 12 34-12 38' : 'M29 34C14 34 16 58 33 62M71 34c15 0 13 24-4 28'} />}
    </svg>
  );
}
