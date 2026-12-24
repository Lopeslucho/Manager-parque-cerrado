/** Piezas para contar el porqué y para decidir. */
import { useState, type ReactNode } from 'react';
import type { Choice, Explanation, HorizonItem } from '@core/types';
import { num } from '@core/util/format';
import { navigate } from '@app/router';
import { sfx } from '@app/audio';
import { Button } from './controls';
import { cx } from './cx';
import { Icono, type IconName } from './icons';
import { say } from './text';

const amount = (e: Explanation): string => {
  const p = Math.round(e.places ?? 0);
  return p ? `${p > 0 ? '+' : '−'}${Math.abs(p)} ${Math.abs(p) === 1 ? 'puesto' : 'puestos'}` : e.seconds !== undefined && Math.abs(e.seconds) >= 0.05 ? `${e.seconds > 0 ? '+' : '−'}${num(Math.abs(e.seconds), Math.abs(e.seconds) < 10 ? 1 : 0)} s` : '';
};
const good = (e: Explanation): boolean => (e.places !== undefined ? e.places > 0 : e.seconds !== undefined ? e.seconds < 0 : e.weight > 0);
/** Por qué pasó: tres causas como máximo, en segundos o puestos, y cada una lleva a donde se arregla. */
export function Causes({ items, max = 3, title }: { items: Explanation[]; max?: number; title?: ReactNode }) {
  const list = [...items].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, max), top = Math.max(1e-6, ...list.map((e) => Math.abs(e.weight)));
  if (!list.length) return null;
  return (
    <div className="causas">
      {title && <h3>{title}</h3>}
      <ol>{list.map((e, i) => {
        const body = <><i className="causa-peso" aria-hidden><i style={{ height: `${Math.max(12, (Math.abs(e.weight) / top) * 100)}%` }} className={good(e) ? 'es-bien' : 'es-mal'} /></i><span className="u-crece">{say(e.key, e.vars)}</span>{amount(e) && <b className={cx('u-dato', good(e) ? 'u-bien' : 'u-mal')}>{amount(e)}</b>}{e.link && <Icono n="chevDer" size={16} className="u-3" />}</>;
        return <li key={e.key + i}>{e.link ? <button type="button" onClick={() => { sfx('tap'); navigate(e.link!.screen, e.link!.id); }}>{body}</button> : <div>{body}</div>}</li>;
      })}</ol>
    </div>
  );
}

/** Opciones de una decisión: qué se gana, qué se pierde y a quién le molesta. Sin verde ni rojo: no hay botón bueno. Un clic elige, el segundo confirma (o usá `seal` y poné el precinto). */
export function ChoiceList({ choices, onChoose, busy, action = 'Decidir', extra, chosen }: { choices: (Choice & { gains?: string; loses?: string })[]; onChoose: (id: string) => void; busy?: boolean; action?: string; /** algo al lado del botón: «si no contestás, el jueves…» */ extra?: ReactNode; /** ya decidido: sólo muestra */ chosen?: string }) {
  const [pick, setPick] = useState<string | null>(null), cur = chosen ?? pick;
  return (
    <div className={cx('opcs', chosen && 'es-hecha')}>
      <ul role="radiogroup" aria-label="Opciones">{choices.map((c) => (
        <li key={c.id}><button type="button" role="radio" aria-checked={cur === c.id} disabled={!!chosen && chosen !== c.id} className={cx('opc', cur === c.id && 'es-elegida')} onClick={() => { if (chosen) return; sfx('tap'); setPick(c.id); }}>
          <i className="opc-punto" aria-hidden /><span className="u-crece"><b>{c.label}</b>{c.hint && <span>{c.hint}</span>}{(c.gains || c.loses) && <span className="opc-quien">{c.gains && <span>Gana: {c.gains}</span>}{c.loses && <span>Pierde: {c.loses}</span>}</span>}</span>
        </button></li>
      ))}</ul>
      {!chosen && <footer><Button kind="primary" busy={busy} disabled={!pick} why="Elegí una opción primero" sound="confirm" onClick={() => pick && onChoose(pick)}>{action}</Button>{extra && <p>{extra}</p>}</footer>}
    </div>
  );
}

/** Renglón que lleva a algún lado: la unidad básica de las listas del juego. */
export function LinkRow({ icon, art, title, sub, right, to, onClick, tone, strong }: { icon?: IconName; art?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; to?: HorizonItem['link']; onClick?: () => void; tone?: 'warn' | 'bad'; strong?: boolean }) {
  const body = <>{art ?? (icon && <Icono n={icon} size={20} className={tone === 'bad' ? 'u-mal' : tone === 'warn' ? 'u-ojo' : 'u-3'} />)}<span className="u-crece"><b>{title}</b>{sub && <small>{sub}</small>}</span>{right && <span className="renglon-der">{right}</span>}{(to || onClick) && <Icono n="chevDer" size={16} className="u-3" />}</>;
  return to || onClick ? <button type="button" className={cx('renglon', strong && 'es-fuerte')} onClick={() => { sfx('tap'); if (onClick) onClick(); else navigate(to!.screen, to!.id); }}>{body}</button> : <div className={cx('renglon', strong && 'es-fuerte')}>{body}</div>;
}
