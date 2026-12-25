import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { fechaLarga } from '@core/util/dates';
import { Ambiente } from './ambiente';
import { cx } from './cx';
import { Icono, type IconName } from './icons';
import { SealTag } from './seal';

/** Marco de toda pantalla: título, una frase que resume la situación y acciones a la derecha. */
export function Screen({ title, lead, actions, tabs, children, wide, flush, className }: { title?: ReactNode; lead?: ReactNode; actions?: ReactNode; tabs?: ReactNode; children: ReactNode; wide?: boolean; /** sin márgenes: listas a sangre */ flush?: boolean; className?: string }) {
  return (
    <div className={cx('pant', wide && 'pant-ancha', flush && 'pant-sangre', className)}>
      {!flush && title && <Ambiente clase={className} />}
      {(title || actions) && <header className="pant-cab"><div className="pant-tit">{title && <h1>{title}</h1>}{lead && <p className="pant-bajada">{lead}</p>}</div>{actions && <div className="pant-acc">{actions}</div>}</header>}
      {tabs}
      {children}
    </div>
  );
}
/** Sección con filete arriba. No es una tarjeta: el contenido respira sobre el asfalto. `tono="hondo"` la hunde cuando hay que separar de verdad. */
export function Panel({ title, note, actions, children, tone, strong, className, as: As = 'section', ...r }: { title?: ReactNode; note?: ReactNode; actions?: ReactNode; children?: ReactNode; tone?: 'hondo' | 'alto'; /** filete grueso: lo más importante de la pantalla */ strong?: boolean; as?: 'section' | 'article' | 'aside' | 'div' } & Omit<HTMLAttributes<HTMLElement>, 'title'>) {
  return (
    <As className={cx('panel', tone && `panel-${tone}`, strong && 'panel-fuerte', className)} {...r}>
      {(title || actions) && <header className="panel-cab"><div className="u-crece">{title && <h2>{title}</h2>}{note && <p>{note}</p>}</div>{actions && <div className="panel-acc">{actions}</div>}</header>}
      {children}
    </As>
  );
}
/** Columnas que pasan a una sola en celular. `cols` es un grid-template-columns. */
export function Columns({ cols, children, gap, className, rule }: { cols: string; children: ReactNode; gap?: number; className?: string; /** línea vertical entre columnas */ rule?: boolean }) {
  return <div className={cx('cols', rule && 'cols-linea', className)} style={{ '--cols': cols, '--gap': gap === undefined ? undefined : `${gap}px` } as CSSProperties}>{children}</div>;
}
export function Stack({ children, gap = 16, className }: { children: ReactNode; gap?: number; className?: string }) { return <div className={cx('pila', className)} style={{ gap }}>{children}</div>; }
export function Row({ children, gap = 12, wrap, className, between }: { children: ReactNode; gap?: number; wrap?: boolean; className?: string; between?: boolean }) { return <div className={cx('fila', wrap && 'fila-corta', between && 'fila-extremos', className)} style={{ gap }}>{children}</div>; }

/** Pares dato-valor en renglones con filete. Para fichas y condiciones de contrato. */
export function Facts({ items, cols = 1 }: { items: [ReactNode, ReactNode, ReactNode?][]; cols?: 1 | 2 | 3 }) {
  return <dl className={cx('datos', cols > 1 && `datos-${cols}`)}>{items.map(([k, v, n], i) => <div key={i}><dt>{k}</dt><dd className="u-num">{v}{n && <small>{n}</small>}</dd></div>)}</dl>;
}
/** Número grande con su nombre: sólo donde se decide algo. */
export function Figure({ label, value, note, tone }: { label: ReactNode; value: ReactNode; note?: ReactNode; tone?: 'ok' | 'bad' | 'warn' }) {
  return <div className={cx('cifra', tone && `cifra-${tone}`)}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>;
}
export function EmptyState({ icon, title, children, action }: { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="vacio">{icon && <Icono n={icon} size={28} />}<h3>{title}</h3>{children && <p>{children}</p>}{action}</div>;
}
export function Notice({ tone = 'info', children, action }: { tone?: 'info' | 'warn' | 'bad' | 'ok'; children: ReactNode; action?: ReactNode }) {
  return <div className={cx('nota', `nota-${tone}`)}><Icono n={tone === 'ok' ? 'tilde' : tone === 'info' ? 'info' : 'alerta'} size={18} /><div className="u-crece">{children}</div>{action}</div>;
}
export function Tag({ children, tone, icon }: { children: ReactNode; tone?: 'ok' | 'warn' | 'bad' | 'info' | 'team'; icon?: IconName }) { return <span className={cx('marca', tone && `marca-${tone}`)}>{icon && <Icono n={icon} size={14} />}{children}</span>; }

/**
 * Hoja de papel: decisiones de los comisarios, contratos, informes del directorio.
 * Dentro de la hoja todos los componentes del kit cambian solos a tinta sobre papel.
 */
export function DocPaper({ kind = 'carta', number, from, to, date, title, children, sealed, sealText, foot, className }: {
  kind?: 'fia' | 'contrato' | 'informe' | 'carta'; number?: string | number; from?: ReactNode; to?: ReactNode; date?: string; title?: ReactNode; children: ReactNode; /** clave del precinto si ya está firmado */ sealed?: string; sealText?: string; foot?: ReactNode; className?: string;
}) {
  return (
    <article className={cx('hoja', `hoja-${kind}`, className)} data-papel="">
      {sealed && <div className="hoja-precinto"><SealTag id={sealed} date={date} text={sealText ?? 'Firmado'} /></div>}
      {(from || to || date || number != null) && (
        <dl className="hoja-cab">
          {from && <div><dt>De</dt><dd>{from}</dd></div>}{number != null && <div><dt>Documento</dt><dd className="u-num">{number}</dd></div>}
          {to && <div><dt>Para</dt><dd>{to}</dd></div>}{date && <div><dt>Fecha</dt><dd>{fechaLarga(date)}</dd></div>}
        </dl>
      )}
      {title && <h2 className="hoja-tit">{title}</h2>}
      <div className="hoja-cuerpo">{children}</div>
      {foot && <footer className="hoja-pie">{foot}</footer>}
    </article>
  );
}
/** Texto con párrafos: separa por línea en blanco o salto */
export function Prose({ text }: { text: string }) {
  const out: ReactNode[] = []; let items: string[] = [];
  const flush = (): void => { if (items.length) { const l = items; items = []; out.push(<ul key={out.length}>{l.map((t, i) => <li key={i}>{t}</li>)}</ul>); } };
  for (const p of text.split(/\n+/)) { const t = p.trim(); if (!t) continue; if (/^[•·-]\s+/.test(t)) items.push(t.replace(/^[•·-]\s+/, '')); else { flush(); out.push(<p key={out.length}>{t}</p>); } }
  flush(); return <div className="prosa">{out}</div>;
}
