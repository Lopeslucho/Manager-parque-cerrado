import { createPortal } from 'react-dom';
import { cloneElement, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { create } from 'zustand';
import { sfx } from '@app/audio';
import { cx, useEvent, useMobile } from './cx';
import { Icono, type IconName } from './icons';
import { glossary } from './text';

// ───────────── Ventana / hoja inferior ─────────────
export interface ModalProps { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; size?: 's' | 'm' | 'l' | 'xl'; /** no se cierra tocando afuera ni con Escape */ locked?: boolean; className?: string; papel?: boolean; label?: string }
export function Modal({ open, onClose, title, children, footer, size = 'm', locked, className, papel, label }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null), id = useId(), drag = useRef<{ y: number; dy: number } | null>(null);
  const close = useEvent(onClose);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
  }, [open]);
  if (!open) return null;
  const up = (): void => { const d = ref.current, g = drag.current; drag.current = null; if (!d || !g) return; d.style.transition = ''; d.style.translate = ''; if (g.dy > 110 && !locked) close(); };
  return (
    <dialog ref={ref} className={cx('ventana', `ventana-${size}`, papel && 'ventana-papel', className)} aria-labelledby={title ? id : undefined} aria-label={title ? undefined : label}
      onCancel={(e) => { e.preventDefault(); if (!locked) close(); }}
      onPointerDown={(e) => { if (e.target === ref.current && !locked) { const r = ref.current!.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } }}>
      <div className="ventana-cuerpo" data-papel={papel ? '' : undefined}>
        {(title || !locked) && (
          <header className="ventana-cab" onPointerDown={(e) => { if (e.pointerType === 'touch' && !(e.target as Element).closest('button')) { drag.current = { y: e.clientY, dy: 0 }; e.currentTarget.setPointerCapture(e.pointerId); } }}
            onPointerMove={(e) => { const g = drag.current, d = ref.current; if (!g || !d) return; g.dy = Math.max(0, e.clientY - g.y); d.style.transition = 'none'; d.style.translate = `0 ${g.dy}px`; }} onPointerUp={up} onPointerCancel={up}>
            <h2 id={id}>{title}</h2>
            {!locked && <button type="button" className="btn-ic" aria-label="Cerrar" onClick={() => { sfx('back'); close(); }}><Icono n="cerrar" /></button>}
          </header>
        )}
        <div className="ventana-dentro u-scroll">{children}</div>
        {footer && <footer className="ventana-pie">{footer}</footer>}
      </div>
    </dialog>
  );
}

// ───────────── Pregunta corta: const r = await ask({...}) ─────────────
export interface AskOption { id: string; label: string; kind?: 'primary' | 'secondary' | 'danger'; icon?: IconName }
interface Ask { title: string; body?: ReactNode; options: AskOption[]; resolve: (id: string | null) => void; key: number }
const useAsk = create<{ q: Ask[] }>()(() => ({ q: [] }));
let askKey = 0;
/** Devuelve el id elegido, o null si se cerró sin elegir. Para decisiones irreversibles del juego usá <Seal>, no esto. */
export const ask = (o: { title: string; body?: ReactNode; options: AskOption[] }): Promise<string | null> =>
  new Promise((resolve) => useAsk.setState((s) => ({ q: [...s.q, { ...o, resolve, key: ++askKey }] })));

// ───────────── Avisos ─────────────
export type Tone = 'info' | 'ok' | 'warn' | 'bad';
export interface ToastItem { id: number; text: ReactNode; tone: Tone; action?: { label: string; run: () => void }; ms: number }
const useToasts = create<{ list: ToastItem[] }>()(() => ({ list: [] }));
let toastId = 0;
export const toast = (text: ReactNode, o: { tone?: Tone; action?: ToastItem['action']; ms?: number; silent?: boolean } = {}): number => {
  const tone = o.tone ?? 'info', id = ++toastId;
  if (!o.silent) sfx(tone === 'bad' ? 'error' : 'notify');
  useToasts.setState((s) => ({ list: [...s.list.filter((t) => t.text !== text).slice(-2), { id, text, tone, action: o.action, ms: o.ms ?? (tone === 'bad' ? 7000 : 4200) }] }));
  return id;
};
export const dismissToast = (id: number): void => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) }));
const TONE_ICON: Record<Tone, IconName> = { info: 'info', ok: 'tilde', warn: 'alerta', bad: 'alerta' };
function ToastRow({ t }: { t: ToastItem }) {
  const [hold, setHold] = useState(false);
  useEffect(() => { if (hold) return; const id = setTimeout(() => dismissToast(t.id), t.ms); return () => clearTimeout(id); }, [t, hold]);
  return (
    <li className={cx('aviso', `aviso-${t.tone}`)} onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
      <Icono n={TONE_ICON[t.tone]} size={18} /><span>{t.text}</span>
      {t.action && <button type="button" className="enlace" onClick={() => { t.action!.run(); dismissToast(t.id); }}>{t.action.label}</button>}
      <button type="button" className="btn-ic btn-ic-s" aria-label="Cerrar aviso" onClick={() => dismissToast(t.id)}><Icono n="cerrar" size={16} /></button>
    </li>
  );
}

// ───────────── Ayuda al pasar el mouse ─────────────
interface TipState { at: DOMRect | null; body: ReactNode; big?: boolean }
const useTip = create<TipState>()(() => ({ at: null, body: null }));
let tipTimer = 0;
export const showTip = (el: Element, body: ReactNode, big = false, delay = 0): void => { clearTimeout(tipTimer); tipTimer = window.setTimeout(() => { if (el.isConnected) useTip.setState({ at: el.getBoundingClientRect(), body, big }); }, delay); };
export const hideTip = (): void => { clearTimeout(tipTimer); if (useTip.getState().at) useTip.setState({ at: null }); };
/** Envuelve un solo elemento. Texto corto y útil: nunca repite lo que ya dice la pantalla. */
export function Tip({ text, children, big }: { text: ReactNode; children: ReactElement; big?: boolean }) {
  // si el texto cambia o el elemento se va con el globo abierto, el globo se cierra: nadie más lo haría
  const mine = useRef(false), sig = typeof text === 'string' ? text : text == null ? '' : '·';
  useEffect(() => () => { if (mine.current) { mine.current = false; hideTip(); } }, [sig]);
  if (!isValidElement(children) || text == null || text === '') return children;
  const p = children.props as Record<string, ((e: never) => void) | undefined>;
  return cloneElement(children as ReactElement<Record<string, unknown>>, {
    onPointerEnter: (e: React.PointerEvent) => { p.onPointerEnter?.(e as never); if (e.pointerType === 'mouse') { mine.current = true; showTip(e.currentTarget, text, big, 320); } },
    onPointerLeave: (e: React.PointerEvent) => { p.onPointerLeave?.(e as never); mine.current = false; hideTip(); },
    onPointerDown: (e: React.PointerEvent) => { p.onPointerDown?.(e as never); hideTip(); },
    onFocus: (e: React.FocusEvent) => { p.onFocus?.(e as never); if (e.currentTarget.matches(':focus-visible')) { mine.current = true; showTip(e.currentTarget, text, big, 120); } },
    onBlur: (e: React.FocusEvent) => { p.onBlur?.(e as never); mine.current = false; hideTip(); },
  });
}
function TipLayer() {
  const { at, body, big } = useTip(), ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!at) { if (el.matches(':popover-open')) el.hidePopover(); return; }
    if (!el.matches(':popover-open')) el.showPopover();
    const w = el.offsetWidth, h = el.offsetHeight, up = at.top - h - 8 > 4;
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, at.left + at.width / 2 - w / 2))}px`;
    el.style.top = `${up ? at.top - h - 8 : Math.min(innerHeight - h - 8, at.bottom + 8)}px`;
  }, [at, body]);
  useEffect(() => { const f = (): void => hideTip(); addEventListener('scroll', f, true); addEventListener('pointerdown', f, true); return () => { removeEventListener('scroll', f, true); removeEventListener('pointerdown', f, true); }; }, []);
  return <div ref={ref} popover="manual" role="tooltip" className={cx('flotante', 'ayudita', big && 'ayudita-grande')}>{at ? body : null}</div>;
}

/** Término del glosario: subrayado punteado (o sólo un signo) que abre su explicación. */
export function Ayuda({ termino, children }: { termino: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false), g = glossary(termino), mobile = useMobile();
  if (!g) { if (import.meta.env.DEV) console.warn(`glosario: falta «${termino}»`); return <>{children ?? null}</>; }
  const body = <><strong>{g.title}</strong><span>{g.text}</span></>;
  return (
    <>
      <Tip text={mobile ? null : body} big>
        <button type="button" className={children ? 'termino' : 'btn-ayuda'} aria-label={children ? undefined : `Qué es ${g.title}`} onClick={() => { sfx('tap'); setOpen(true); }}>{children ?? <Icono n="ayuda" size={16} />}</button>
      </Tip>
      {open && createPortal(<Modal open onClose={() => setOpen(false)} title={g.title} size="s"><p className="u-medida">{g.long ?? g.text}</p></Modal>, document.body)}
    </>
  );
}

// ───────────── Anfitrión: va una sola vez, en App ─────────────
export function OverlayHost() {
  const q = useAsk((s) => s.q[0]), list = useToasts((s) => s.list), box = useRef<HTMLUListElement>(null);
  const done = (id: string | null): void => { q?.resolve(id); useAsk.setState((s) => ({ q: s.q.slice(1) })); };
  // Vuelve a subir los avisos a la capa superior por si se abrió una ventana después
  useLayoutEffect(() => { const el = box.current; if (!el) return; if (el.matches(':popover-open')) el.hidePopover(); if (list.length) el.showPopover(); }, [list]);
  return (
    <>
      {q && (
        <Modal key={q.key} open onClose={() => done(null)} title={q.title} size="s"
          footer={q.options.map((o) => <button key={o.id} type="button" autoFocus={o.kind === 'primary'} className={cx('btn', `btn-${o.kind ?? 'secondary'}`)} onClick={() => { sfx('tap'); done(o.id); }}>{o.icon && <Icono n={o.icon} size={18} />}<span className="btn-txt">{o.label}</span></button>)}>
          {typeof q.body === 'string' ? <p>{q.body}</p> : q.body}
        </Modal>
      )}
      <ul ref={box} popover="manual" className="avisos" role="status" aria-live="polite">{list.map((t) => <ToastRow key={t.id} t={t} />)}</ul>
      <TipLayer />
    </>
  );
}
