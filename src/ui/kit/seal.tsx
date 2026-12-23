/**
 * El precinto: la firma del juego. Confirma lo que no tiene vuelta atrás.
 * Se cierra manteniendo apretado o deslizando la etiqueta hacia la cabeza: el fleje pasa diente por diente.
 * Con teclado: mantener Enter o Espacio. Con «precinto de un toque» (Opciones) alcanza un clic.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { fechaCorta } from '@core/util/dates';
import { sfx } from '@app/audio';
import { usePrefs } from '@app/prefs';
import { cx, hash, useEvent, useMobile } from './cx';
import { Icono } from './icons';
import { toast } from './overlay';

const DIENTES = 24, MANTENER_MS = 950;
/** número de precinto estable para una misma decisión */
export const sealSerial = (key: string, year?: number): string => `${String(year ?? 26).slice(-2)}-${String(1000 + (hash(key) % 9000))}`;

export interface SealProps {
  /** lo que va a pasar, con verbo: «Firmar contrato», «Homologar el alerón» */
  label: string;
  /** consecuencia en una línea: «Queda cerrado hasta 2028» */
  note?: ReactNode;
  /** se llama cuando el precinto cierra; devolver false lo rechaza y vuelve a abrirse */
  onSeal: () => void | boolean | Promise<void | boolean>;
  /** clave para el número de precinto; por defecto, el texto */
  id?: string; year?: number; disabled?: boolean; why?: string; doneLabel?: string;
}
export function Seal({ label, note, onSeal, id, year, disabled, why, doneLabel = 'Precintado' }: SealProps) {
  const box = useRef<HTMLDivElement>(null), [state, setState] = useState<'open' | 'moving' | 'closed'>('open');
  const s = useRef({ p: 0, tooth: 0, mode: 'idle' as 'idle' | 'hold' | 'drag' | 'back' | 'auto', x0: 0, p0: 0, travel: 1, raf: 0, last: 0, locked: false });
  const tap = usePrefs((x) => x.tapSeal), mobile = useMobile();
  const serial = sealSerial(id ?? label, year);

  const paint = (): void => { box.current?.style.setProperty('--k', String(s.current.p)); };
  const setP = (p: number): void => {
    const c = s.current, t = Math.floor(p * DIENTES);
    if (t > c.tooth && c.mode !== 'back') { sfx('sealTick'); if (c.mode !== 'auto') navigator.vibrate?.(3); }
    c.tooth = t; c.p = p; paint();
  };
  const lock = useEvent(() => {
    const c = s.current;
    if (c.locked) return;
    c.locked = true; c.mode = 'idle'; cancelAnimationFrame(c.raf); c.p = 1; paint();
    setState('closed'); sfx('sealLock'); navigator.vibrate?.([12, 24, 30]);
    setTimeout(async () => {
      let ok: void | boolean = true;
      try { ok = await onSeal(); } catch (e) { console.error(e); ok = false; toast('No se pudo cerrar. Probá de nuevo.', { tone: 'bad' }); }
      if (ok === false && box.current) { c.locked = false; setState('open'); release(); }
    }, 620);
  });
  const tick = useEvent((t: number) => {
    const c = s.current, dt = Math.min(48, t - c.last); c.last = t;
    if (c.mode === 'hold' || c.mode === 'auto') { setP(Math.min(1, c.p + dt / (c.mode === 'auto' ? 520 : MANTENER_MS))); if (c.p >= 1) { lock(); return; } } else if (c.mode === 'back') { setP(Math.max(0, c.p - dt / 260)); if (c.p <= 0) { c.mode = 'idle'; setState('open'); return; } } else return;
    c.raf = requestAnimationFrame(tick);
  });
  const run = (mode: 'hold' | 'back' | 'auto'): void => { const c = s.current; cancelAnimationFrame(c.raf); c.mode = mode; c.last = performance.now(); c.raf = requestAnimationFrame(tick); };
  const release = useEvent(() => { const c = s.current; if (c.locked || c.mode === 'auto') return; if (c.p > 0.02) sfx('sealRelease'); run('back'); });
  const start = (): void => { setState('moving'); run(tap ? 'auto' : 'hold'); };
  const blocked = (): boolean => { if (!disabled) return s.current.locked; sfx('error'); if (why) toast(why, { tone: 'warn', silent: true }); return true; };
  useEffect(() => () => cancelAnimationFrame(s.current.raf), []);

  return (
    <div className={cx('precinto', disabled && 'es-off')} data-estado={state}>
      <div ref={box} className="precinto-via" role="button" tabIndex={0} aria-disabled={disabled || undefined}
        aria-label={state === 'closed' ? `${label}: ${doneLabel}` : `${label}. ${tap ? 'Tocá para confirmar' : 'Mantené apretado para confirmar'}`}
        style={{ '--k': 0 } as CSSProperties}
        onPointerDown={(e) => {
          if (e.button || blocked()) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const c = s.current, tag = e.currentTarget.querySelector<HTMLElement>('.precinto-et')!;
          c.travel = Math.max(40, e.currentTarget.clientWidth - tag.offsetWidth - 58); c.x0 = e.clientX; c.p0 = c.p; start();
        }}
        onPointerMove={(e) => {
          const c = s.current;
          if (c.locked || (c.mode !== 'hold' && c.mode !== 'drag') || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const dx = e.clientX - c.x0;
          if (c.mode === 'hold') { if (Math.abs(dx) < 10) return; cancelAnimationFrame(c.raf); c.mode = 'drag'; c.p0 = c.p; c.x0 = e.clientX; return; }
          setP(Math.min(1, Math.max(0, c.p0 + dx / c.travel)));
          if (c.p >= 0.985) lock();
        }}
        onPointerUp={release} onPointerCancel={release} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); if (!blocked()) start(); } else if (e.key === ' ') e.preventDefault(); }}
        onKeyUp={(e) => { if (e.key === 'Enter' || e.key === ' ') release(); }} onBlur={() => { if (s.current.mode === 'hold') release(); }}>
        <span className="precinto-fleje" aria-hidden />
        <span className="precinto-et">
          <i className="precinto-ojal" aria-hidden />
          <span className="precinto-txt"><b>{state === 'closed' ? doneLabel : label}</b><small className="u-num">Nº {serial}</small></span>
        </span>
        <span className="precinto-cabeza" aria-hidden><Icono n={state === 'closed' ? 'tilde' : 'candado'} size={18} /></span>
      </div>
      <p className="precinto-nota">
        {note && <span>{note} </span>}
        <span className="u-3">{disabled ? why : state === 'closed' ? '' : tap ? 'Un toque lo cierra.' : mobile ? 'Mantené apretado o deslizá.' : 'Mantené apretado o arrastrá la etiqueta.'}</span>
      </p>
    </div>
  );
}

/** Precinto ya cerrado, para mostrar que algo quedó firme (contrato firmado, pieza homologada, auto en parque cerrado). */
export function SealTag({ id, serial, date, text = 'Precintado', small }: { id?: string; serial?: string; date?: string; text?: string; small?: boolean }) {
  return (
    <span className={cx('precinto-chapa', small && 'precinto-chapa-s')}>
      <i className="precinto-ojal" aria-hidden /><span><b>{text}</b>{!small && <small className="u-num">Nº {serial ?? sealSerial(id ?? text, date ? Number(date.slice(0, 4)) : undefined)}{date && ` · ${fechaCorta(date)}`}</small>}</span>
    </span>
  );
}
