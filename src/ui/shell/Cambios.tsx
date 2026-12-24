/** Lo que se movió desde la última vez que avanzaste, con el motivo. Lo usan el resumen de los días y el escritorio. */
import type { GameState } from '@core/types';
import { changes, since } from '@app/cambios';
import { diffDays, fechaLarga } from '@core/util/dates';
import { navigate } from '@app/router';
import { cx, Icono } from '@ui/kit';

export function Cambios({ s, max = 5, title, onGo }: { s: GameState; max?: number; title?: boolean; onGo?: (to: { screen: string; id?: string }) => void }) {
  const from = since(s), l = from ? changes(s).slice(0, max) : [];
  if (!from || !l.length) return null;
  return (
    <section className="cambios">
      {title && <h2>{diffDays(from, s.date) === 1 ? 'Desde ayer' : `Desde el ${fechaLarga(from).split(' de ').slice(0, 2).join(' de ')}`}</h2>}
      <ul>{l.map((c) => <li key={c.key}><button type="button" onClick={() => (onGo ? onGo(c.link) : navigate(c.link.screen, c.link.id))}><span><b>{c.label}</b>{c.why && <small>{c.why}</small>}</span><span className="u-num cambios-de">{c.from}</span><Icono n="adelante" size={14} /><strong className={cx('u-num', c.good ? 'u-bien' : 'u-mal')}>{c.to}</strong></button></li>)}</ul>
    </section>
  );
}
