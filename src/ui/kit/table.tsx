import { InButton } from './cx';
import { useMemo, useState, type ReactNode } from 'react';
import { sfx } from '@app/audio';
import { cx, useMobile } from './cx';
import { Icono } from './icons';
import { EmptyState } from './layout';
import { Tip } from './overlay';

export interface Column<T> {
  key: string; head: ReactNode; /** explicación del encabezado al pasar el mouse */ tip?: string;
  cell: (r: T, i: number) => ReactNode; /** valor para ordenar; sin esto la columna no ordena */ sort?: (r: T) => number | string | null | undefined;
  /** el primer clic ordena de mayor a menor (puntos, sueldos) */ desc?: boolean;
  align?: 'l' | 'r' | 'c'; w?: number | string;
  /** lugar en el celular: posición a la izquierda, título, segundo renglón, valor a la derecha, u oculto. Por defecto va al detalle que se despliega. */
  slot?: 'lead' | 'title' | 'sub' | 'value' | 'detail' | 'none';
}
export interface TableProps<T> {
  rows: readonly T[]; cols: Column<T>[]; rowKey: (r: T) => string; onRow?: (r: T) => void; selected?: string | null; mine?: (r: T) => boolean; muted?: (r: T) => boolean;
  initialSort?: { key: string; dir: 1 | -1 }; label: string; empty?: ReactNode; /** filas más bajas para tablas de tiempos */ dense?: boolean; /** corte visual antes de la fila i (por ejemplo, eliminados en Q1) */ cutBefore?: number[]; max?: number;
}
export function Table<T>({ rows, cols, rowKey, onRow, selected, mine, muted, initialSort, label, empty, dense, cutBefore, max }: TableProps<T>) {
  const mobile = useMobile(), [sort, setSort] = useState(initialSort ?? null), [open, setOpen] = useState<string | null>(null), [all, setAll] = useState(false);
  const sorted = useMemo(() => {
    const c = sort && cols.find((x) => x.key === sort.key);
    if (!c?.sort) return rows;
    return [...rows].sort((a, b) => {
      const x = c.sort!(a), y = c.sort!(b);
      if (x == null) return y == null ? 0 : 1;
      if (y == null) return -1;
      return (typeof x === 'string' || typeof y === 'string' ? String(x).localeCompare(String(y), 'es') : x - y) * sort!.dir;
    });
  }, [rows, cols, sort]);
  if (!rows.length) return <>{empty ?? <EmptyState title="No hay nada para mostrar" />}</>;
  const shown = max && !all ? sorted.slice(0, max) : sorted;
  const more = max && sorted.length > max && !all && <button type="button" className="enlace tabla-mas" onClick={() => setAll(true)}>Ver los {sorted.length}</button>;
  const toggle = (c: Column<T>): void => { sfx('tap'); setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 1 ? -1 : 1 } : { key: c.key, dir: c.desc ? -1 : 1 })); };
  if (mobile) {
    const by = (s: Column<T>['slot']): Column<T>[] => cols.filter((c) => c.slot === s), title = by('title')[0] ?? cols[0]!, lead = by('lead'), sub = by('sub'), value = by('value'), rest = cols.filter((c) => c !== title && (!c.slot || c.slot === 'detail'));
    const sortable = cols.filter((c) => c.sort);
    return (
      <div className="tabla-m">
        {sortable.length > 1 && rows.length > 6 && (
          <label className="tabla-m-orden">Ordenar por <select value={sort?.key ?? ''} onChange={(e) => { const c = cols.find((x) => x.key === e.target.value); setSort(c ? { key: c.key, dir: c.desc ? -1 : 1 } : null); }}>{!sort && <option value="">orden original</option>}{sortable.map((c) => <option key={c.key} value={c.key}>{c.tip && typeof c.head !== 'string' ? c.tip : typeof c.head === 'string' ? c.head : c.key}</option>)}</select></label>
        )}
        <ul aria-label={label}>{shown.map((r, i) => {
          const k = rowKey(r), exp = open === k;
          return (
            <li key={k} className={cx(mine?.(r) && 'es-mio', muted?.(r) && 'es-apagado', cutBefore?.includes(i) && 'con-corte')}>
              <button type="button" aria-expanded={onRow ? undefined : exp} aria-current={selected === k || undefined} onClick={() => { sfx('tap'); if (onRow) onRow(r); else setOpen(exp ? null : k); }}>
                <InButton value>{lead.length > 0 && <span className="tm-guia">{lead.map((c) => <span key={c.key}>{c.cell(r, i)}</span>)}</span>}
                <span className="u-crece"><span className="tm-tit">{title.cell(r, i)}</span>{sub.length > 0 && <span className="tm-sub">{sub.map((c) => <span key={c.key}>{c.cell(r, i)}</span>)}</span>}</span>
                {value.length > 0 && <span className="tm-val">{value.map((c) => <span key={c.key}>{c.cell(r, i)}</span>)}</span>}
                {onRow ? <Icono n="chevDer" size={16} className="u-3" /> : rest.length > 0 && <Icono n={exp ? 'chevArriba' : 'chevAbajo'} size={16} className="u-3" />}</InButton>
              </button>
              {exp && rest.length > 0 && <dl className="datos tm-det">{rest.map((c) => <div key={c.key}><dt>{c.tip ?? c.head}</dt><dd>{c.cell(r, i)}</dd></div>)}</dl>}
            </li>
          );
        })}</ul>{more}
      </div>
    );
  }
  return (
    <div className="tabla-caja u-scroll">
      <table className={cx('tabla', dense && 'tabla-densa', onRow && 'tabla-toca')}>
        <caption className="u-oculto">{label}</caption>
        <thead><tr>{cols.filter((c) => c.slot !== 'none').map((c) => {
          const on = sort?.key === c.key, inner = c.sort ? <button type="button" onClick={() => toggle(c)}>{c.head}<Icono n={on ? (sort!.dir === 1 ? 'chevArriba' : 'chevAbajo') : 'ordenar'} size={13} className={on ? undefined : 'orden-nada'} /></button> : <span tabIndex={c.tip ? 0 : undefined}>{c.head}</span>;
          return <th key={c.key} scope="col" className={`al-${c.align ?? 'l'}`} style={{ width: c.w }} aria-sort={on ? (sort!.dir === 1 ? 'ascending' : 'descending') : undefined}>{c.tip ? <Tip text={c.tip}>{inner}</Tip> : inner}</th>;
        })}</tr></thead>
        <tbody>{shown.map((r, i) => {
          const k = rowKey(r);
          return (
            <tr key={k} className={cx(mine?.(r) && 'es-mio', muted?.(r) && 'es-apagado', cutBefore?.includes(i) && 'con-corte')} aria-selected={selected === undefined ? undefined : selected === k} tabIndex={onRow ? 0 : undefined}
              onClick={onRow ? (e) => { if ((e.target as Element).closest('button, a, input')) return; sfx('tap'); onRow(r); } : undefined}
              onKeyDown={onRow ? (e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter') { e.preventDefault(); onRow(r); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ((e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling) as HTMLElement | null)?.focus(); }
              } : undefined}>
              {cols.filter((c) => c.slot !== 'none').map((c) => <td key={c.key} className={`al-${c.align ?? 'l'}`}>{c.cell(r, i)}</td>)}
            </tr>
          );
        })}</tbody>
      </table>{more}
    </div>
  );
}
