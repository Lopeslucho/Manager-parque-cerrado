/** Líneas en el tiempo con uPlot. Un solo eje Y, nombres al final de cada línea y lectura al pasar el mouse. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { cx, useSize } from './cx';
import { ensureContrast } from './color';

export interface Series { label: string; color: string; values: (number | null)[]; /** apagada: contexto, no protagonista */ quiet?: boolean; dash?: boolean; width?: number }
export interface LineChartProps {
  x: number[]; series: Series[]; label: string; height?: number; fmtX?: (v: number) => string; fmtY?: (v: number) => string;
  /** 1 arriba: posiciones */ invertY?: boolean; range?: [number | null, number | null]; refs?: { y: number; label: string }[]; endLabels?: boolean; area?: boolean; legend?: boolean; step?: boolean;
  /** franjas verticales: Safety Car, lluvia, receso */ bands?: { from: number; to: number; label?: string; color?: string }[]; onHover?: (i: number | null) => void;
}
const css = (el: Element, v: string): string => getComputedStyle(el).getPropertyValue(v).trim();
/** color de cualquier forma (var(), nombre, rgb) a #rrggbb: el lienzo no entiende variables */
const hex = (el: Element, c: string): string => {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  const p = document.createElement('i'); p.style.color = c; el.append(p); const v = getComputedStyle(p).color; p.remove();
  const n = v.match(/^rgba?\(([^)]+)\)/)?.[1]?.split(/[\s,/]+/).slice(0, 3).map(Number);
  return n && n.length === 3 ? `#${n.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}` : '#9aa0a3';
};
export function LineChart({ x, series, label, height = 220, fmtX = String, fmtY = (v) => v.toLocaleString('es-AR', { maximumFractionDigits: 2 }), invertY, range, refs, endLabels, area, legend, step, bands, onHover }: LineChartProps) {
  const [box, size] = useSize<HTMLDivElement>(), host = useRef<HTMLDivElement>(null), plot = useRef<uPlot | null>(null);
  const [hover, setHover] = useState<{ i: number; left: number; top: number } | null>(null);
  const names = endLabels ?? (series.length > 1 && series.filter((s) => !s.quiet).length <= 4), few = series.length <= 4, showLegend = legend ?? (series.length > 1 && !names);
  const w = Math.floor(size.w);
  useEffect(() => {
    const el = host.current;
    if (!el || w < 60 || !x.length) return;
    const surface = css(el, '--fondo') || '#17191b', txt = css(el, '--txt-2'), grid = css(el, '--linea-2'), ink = css(el, '--txt'), font = `560 12px ${css(el, '--letra') || 'sans-serif'}`;
    const col = (s: Series): string => (s.quiet ? css(el, '--txt-3') : ensureContrast(hex(el, s.color), surface, 3));
    const names0 = names ? Math.min(w * 0.28, Math.max(...series.filter((s) => !s.quiet || few).map((s) => s.label.length)) * 6.8 + 18) : 10;
    const dpr = devicePixelRatio;
    const overlay = (u: uPlot): void => {
      const c = u.ctx, b = u.bbox;
      c.save(); c.font = `560 ${12 * dpr}px ${css(el, '--letra')}`; c.textBaseline = 'middle';
      for (const r of refs ?? []) { const y = u.valToPos(r.y, 'y', true); if (y < b.top || y > b.top + b.height) continue; c.strokeStyle = txt; c.lineWidth = 1.5 * dpr; c.setLineDash([6 * dpr, 4 * dpr]); c.beginPath(); c.moveTo(b.left, y); c.lineTo(b.left + b.width, y); c.stroke(); c.setLineDash([]); c.fillStyle = txt; c.textAlign = 'left'; c.fillText(r.label, b.left + 6 * dpr, y - 10 * dpr); }
      if (names) {
        const L = series.map((s, i) => { let k = s.values.length - 1; while (k >= 0 && s.values[k] == null) k--; return k < 0 || (s.quiet && !few) ? null : { s, i, x: u.valToPos(x[k]!, 'x', true), y: u.valToPos(s.values[k]!, 'y', true), ly: 0 }; }).filter((v) => v !== null).sort((p, q) => p.y - q.y);
        let prev = -1e9; for (const l of L) { l.ly = Math.max(l.y, prev + 15 * dpr); prev = l.ly; }
        const over = prev - (b.top + b.height); if (over > 0) for (const l of L) l.ly -= over;
        for (const l of L) {
          c.fillStyle = surface; c.beginPath(); c.arc(l.x, l.y, 6 * dpr, 0, 7); c.fill(); c.fillStyle = col(l.s); c.beginPath(); c.arc(l.x, l.y, 4 * dpr, 0, 7); c.fill();
          if (Math.abs(l.ly - l.y) > 3 * dpr) { c.strokeStyle = grid; c.lineWidth = dpr; c.beginPath(); c.moveTo(l.x + 6 * dpr, l.y); c.lineTo(l.x + 11 * dpr, l.ly); c.stroke(); }
          c.fillStyle = l.s.quiet ? txt : ink; c.textAlign = 'left'; c.fillText(l.s.label, l.x + 13 * dpr, l.ly);
        }
      }
      c.restore();
    };
    const under = (u: uPlot): void => { const c = u.ctx, b = u.bbox; c.save(); for (const k of bands ?? []) { const a = u.valToPos(k.from, 'x', true), z = u.valToPos(k.to, 'x', true); c.fillStyle = k.color ?? css(el, '--fondo-alto'); c.fillRect(a, b.top, Math.max(2 * dpr, z - a), b.height); if (k.label) { c.fillStyle = txt; c.font = `560 ${11 * dpr}px ${css(el, '--letra')}`; c.fillText(k.label, a + 4 * dpr, b.top + 12 * dpr); } } c.restore(); };
    const axis = { stroke: txt, font, grid: { stroke: grid, width: 1 }, ticks: { show: false } };
    const u = new uPlot({
      width: w, height, padding: [10, names0, 0, 0], legend: { show: false }, cursor: { y: false, points: { size: 9, width: 2, stroke: () => surface, fill: (_u, i) => col(series[i - 1]!) }, drag: { x: false, y: false } },
      scales: { x: { time: false }, y: { dir: invertY ? -1 : 1, range: (_u, a, b) => { const p = (b - a || Math.abs(a) || 1) * 0.08; return [range?.[0] ?? a - p, range?.[1] ?? b + p]; } } },
      axes: [{ ...axis, grid: { show: false }, size: 26, gap: 6, space: 54, values: (_u, v) => v.map((n) => (Number.isInteger(n) || !x.every(Number.isInteger) ? fmtX(n) : '')) }, { ...axis, gap: 6, space: 34, size: (_u, v) => Math.max(28, ...(v ?? []).map((t) => t.length * 7.2 + 10)), values: (_u, v) => v.map((n) => (n == null ? '' : fmtY(n))) }],
      series: [{}, ...series.map((s) => ({ stroke: col(s), width: s.width ?? (s.quiet ? 1.25 : 2), dash: s.dash ? [6, 4] : undefined, points: { show: x.length < 2 }, fill: area && series.length === 1 ? `${col(s)}1a` : undefined, spanGaps: false, paths: step ? uPlot.paths.stepped!({ align: 1 }) : undefined }))],
      hooks: { drawClear: [under], draw: [overlay], setCursor: [(c) => { const i = c.cursor.idx; onHover?.(i ?? null); setHover(i == null || (c.cursor.left ?? -1) < 0 ? null : { i, left: c.valToPos(x[i]!, 'x') + c.over.offsetLeft, top: c.over.offsetTop }); }] },
    }, [x, ...series.map((s) => s.values)] as uPlot.AlignedData, el);
    plot.current = u;
    return () => { u.destroy(); plot.current = null; };
  }, [w, height, x, series, invertY, refs, bands, names, area, step]);
  const rows = hover && series.map((s) => ({ s, v: s.values[hover.i] })).filter((r) => r.v != null).sort((a, b) => (invertY ? a.v! - b.v! : b.v! - a.v!));
  return (
    <figure className="graf" aria-label={label}>
      {showLegend && <ul className="graf-ley">{series.map((s) => <li key={s.label}><i style={{ background: s.quiet ? 'var(--linea-fuerte)' : s.color }} />{s.label}</li>)}</ul>}
      <div ref={box} className="graf-caja" style={{ height }}><div ref={host} aria-hidden />
        {hover && rows && rows.length > 0 && (
          <div className={cx('graf-lee', hover.left > w / 2 && 'es-izq')} style={{ left: hover.left, top: hover.top }}><strong>{fmtX(x[hover.i]!)}</strong>{rows.slice(0, 11).map(({ s, v }) => <span key={s.label}><i style={{ background: s.quiet ? 'var(--linea-fuerte)' : s.color }} /><span>{s.label}</span><b className="u-dato">{fmtY(v!)}</b></span>)}</div>
        )}
      </div>
      <table className="u-oculto"><caption>{label}</caption><thead><tr><th />{series.map((s) => <th key={s.label}>{s.label}</th>)}</tr></thead><tbody>{x.map((v, i) => <tr key={v}><th>{fmtX(v)}</th>{series.map((s) => <td key={s.label}>{s.values[i] == null ? '–' : fmtY(s.values[i]!)}</td>)}</tr>)}</tbody></table>
    </figure>
  );
}
export type { ReactNode };
