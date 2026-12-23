import type { CSSProperties, ReactNode } from 'react';
import { dinero, num, signo, tiempo } from '@core/util/format';
import { cx, useSize } from './cx';
import { Tip } from './overlay';

export function Money({ m, sign, tone, d }: { m: number; sign?: boolean; tone?: boolean; d?: number }) { return <span className={cx('u-dato', tone && (m < 0 ? 'u-mal' : m > 0 ? 'u-bien' : ''))}>{sign && m > 0 ? '+' : ''}{dinero(m, d)}</span>; }
export function LapTime({ t, dec = 3, tone }: { t: number; dec?: number; tone?: 'best' | 'pb' | 'none' }) { return <span className={cx('u-dato', tone === 'best' && 'vt-mejor', tone === 'pb' && 'vt-propia')}>{tiempo(t, dec)}</span>; }
/** Cambio con signo, flecha y color según si subir es bueno */
export function DeltaValue({ v, d = 0, unit = '', upIsGood = true, zero = 'igual' }: { v: number; d?: number; unit?: string; upIsGood?: boolean; zero?: string }) {
  const r = Number(v.toFixed(d));
  if (!r) return <span className="delta u-3">{zero}</span>;
  return <span className={cx('delta', 'u-dato', r > 0 === upIsGood ? 'u-bien' : 'u-mal')}><svg width="8" height="8" viewBox="0 0 8 8" aria-hidden><path d={r > 0 ? 'M4 0.5 7.8 7H.2z' : 'M4 7.5 .2 1h7.6z'} fill="currentColor" /></svg>{signo(r, d)}{unit && ` ${unit}`}</span>;
}
/** Barra de nivel. El relleno pasa a precaución o peligro según `warnAt`/`badAt` (si suben) o por `tone`. */
export function Meter({ value, max = 100, label, right, tone, warnAt, badAt, size = 'm', mark }: { value: number; max?: number; label?: ReactNode; right?: ReactNode; tone?: 'team' | 'ok' | 'warn' | 'bad' | 'neutral'; warnAt?: number; badAt?: number; size?: 's' | 'm'; mark?: { at: number; label: string } }) {
  const t = badAt !== undefined && value >= badAt ? 'bad' : warnAt !== undefined && value >= warnAt ? 'warn' : (tone ?? 'team');
  const p = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cx('nivel', `nivel-${t}`, size === 's' && 'nivel-s')}>
      {(label || right) && <div className="nivel-cab"><span>{label}</span><span className="u-dato">{right ?? num(value)}</span></div>}
      <div className="nivel-via" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value * 10) / 10} aria-label={typeof label === 'string' ? label : undefined}><i style={{ width: `${p}%` }} />{mark && <Tip text={mark.label}><b style={{ left: `${(mark.at / max) * 100}%` }} /></Tip>}</div>
    </div>
  );
}
/** Atributo con incertidumbre: la franja es lo que se sabe; angosta = bien ojeado. */
export function RangeBar({ range, max = 100, label, compare, compact }: { range: [number, number]; max?: number; label?: ReactNode; /** valor de referencia (por ejemplo, tu piloto) */ compare?: number; compact?: boolean }) {
  const [a, b] = range, exact = b - a < 1.5, mid = Math.round((a + b) / 2), lo = Math.max(0, (a / max) * 100), hi = Math.min(100, (b / max) * 100);
  const txt = exact ? String(mid) : `${Math.round(a)}-${Math.round(b)}`;
  return (
    <div className={cx('rango', compact && 'rango-c')} role="img" aria-label={`${typeof label === 'string' ? `${label}: ` : ''}${exact ? txt : `entre ${Math.round(a)} y ${Math.round(b)}`}`}>
      {label && <span className="rango-et">{label}</span>}
      <span className="rango-via">{exact ? <><i className="rango-lleno" style={{ width: `${hi}%` }} /></> : <><i className="rango-piso" style={{ width: `${lo}%` }} /><i className="rango-duda" style={{ left: `${lo}%`, width: `${hi - lo}%` }} /></>}{compare !== undefined && <b style={{ left: `${(compare / max) * 100}%` }} />}</span>
      <span className="rango-val u-dato">{txt}</span>
    </div>
  );
}
export function Sparkline({ values, w = 96, h = 24, tone = 'team', fill, invert }: { values: (number | null)[]; w?: number; h?: number; tone?: 'team' | 'quiet'; fill?: boolean; /** 1 arriba: para posiciones */ invert?: boolean }) {
  const v = values.map((x, i) => [i, x] as const).filter((x): x is readonly [number, number] => x[1] !== null);
  if (v.length < 2) return <span className="u-3 u-dato">–</span>;
  const ys = v.map((x) => x[1]), lo = Math.min(...ys), hi = Math.max(...ys), n = values.length - 1;
  const P = v.map(([i, y]) => { const k = hi === lo ? 0.5 : (y - lo) / (hi - lo); return [3 + (i / n) * (w - 8), 3 + (invert ? k : 1 - k) * (h - 6)] as const; }), d = P.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''), e = P[P.length - 1]!;
  return <svg className={cx('chispa', `chispa-${tone}`)} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>{fill && <path d={`${d}L${e[0]} ${h}L${P[0]![0]} ${h}Z`} className="chispa-area" />}<path d={d} fill="none" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" /><circle cx={e[0]} cy={e[1]} r="2.6" /></svg>;
}
export interface FieldPoint { id: string; v: number; color: string; name: string; mine?: boolean }
/** Toda la parrilla en un renglón: cada marca es un equipo, el tuyo con su nombre. Dice dónde estás sin tabla. */
export function FieldStrip({ points, label, format, right, lowIsGood }: { points: FieldPoint[]; label?: ReactNode; format?: (v: number) => string; right?: ReactNode; lowIsGood?: boolean }) {
  const [ref, { w }] = useSize<HTMLDivElement>(), vs = points.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), f = format ?? ((v: number) => num(v));
  const x = (v: number): number => { const k = hi === lo ? 0.5 : (v - lo) / (hi - lo); return 6 + (lowIsGood ? 1 - k : k) * (w - 12); };
  return (
    <div className="parr-linea">{label && <span className="parr-et">{label}</span>}
      <div ref={ref} className="parr-via">{w > 0 && [...points].sort((a, b) => Number(!!a.mine) - Number(!!b.mine)).map((p) => <Tip key={p.id} text={`${p.name}: ${f(p.v)}`}><i className={cx(p.mine && 'es-mio')} style={{ left: x(p.v), '--c': p.color } as CSSProperties} /></Tip>)}</div>
      {right && <span className="parr-der u-dato">{right}</span>}
    </div>
  );
}
