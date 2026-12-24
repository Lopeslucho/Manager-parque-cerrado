import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { sfx, type UiSound } from '@app/audio';
import { cx, useMobile } from './cx';
import { Icono, type IconName } from './icons';
import { Modal, Tip } from './overlay';

// ───────────── Botones ─────────────
type BtnProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 's' | 'm' | 'l'; icon?: IconName; iconEnd?: IconName; busy?: boolean; block?: boolean;
  /** si está deshabilitado, por qué: se muestra al pasar el mouse o tocar */
  why?: string; sound?: UiSound | null; submit?: boolean; ref?: Ref<HTMLButtonElement>;
};
export function Button({ kind = 'secondary', size = 'm', icon, iconEnd, busy, block, why, sound = 'tap', submit, className, children, disabled, onClick, ref, ...r }: BtnProps) {
  const off = disabled || busy, k = size === 's' ? 16 : size === 'l' ? 20 : 18;
  const b = (
    <button ref={ref} type={submit ? 'submit' : 'button'} className={cx('btn', `btn-${kind}`, size !== 'm' && `btn-${size}`, block && 'btn-bloque', busy && 'btn-ocupado', className)}
      aria-disabled={off || undefined} aria-busy={busy || undefined} {...r}
      onClick={(e) => { if (off) { e.preventDefault(); if (disabled) sfx('error'); return; } if (sound) sfx(sound); onClick?.(e); }}>
      {icon && <Icono n={icon} size={k} />}{children != null && <span className="btn-txt">{children}</span>}{iconEnd && <Icono n={iconEnd} size={k} />}
    </button>
  );
  return why && disabled ? <Tip text={why}>{b}</Tip> : b;
}
export function IconButton({ icon, label, size = 'm', active, badge, className, sound = 'tap', onClick, ...r }: Omit<BtnProps, 'kind' | 'icon' | 'children' | 'busy' | 'block' | 'why' | 'iconEnd'> & { icon: IconName; label: string; active?: boolean; badge?: number }) {
  const b = (
    <button type="button" aria-label={badge ? `${label}: ${badge}` : label} className={cx('btn-ic', size !== 'm' && `btn-ic-${size}`, active && 'es-activo', className)} onClick={(e) => { if (sound) sfx(sound); onClick?.(e); }} {...r}>
      <Icono n={icon} size={size === 's' ? 18 : 20} />{!!badge && <span className="globo">{badge > 99 ? '99+' : badge}</span>}
    </button>
  );
  return <Tip text={label}>{b}</Tip>;
}

// ───────────── Segmentado y solapas ─────────────
export interface Opt<V extends string | number = string> { value: V; label: ReactNode; icon?: IconName; sub?: ReactNode; disabled?: boolean; why?: string; lead?: ReactNode; search?: string; badge?: number }
const roving = (e: KeyboardEvent<HTMLElement>, sel: string): void => {
  const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'Home' ? -999 : e.key === 'End' ? 999 : 0;
  if (!d) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>(sel)], i = items.indexOf(document.activeElement as HTMLElement);
  const to = d === -999 ? 0 : d === 999 ? items.length - 1 : (i + d + items.length) % items.length;
  e.preventDefault(); items[to]?.focus(); items[to]?.click();
};
export function Segmented<V extends string | number>({ value, options, onChange, label, block, size = 'm' }: { value: V; options: Opt<V>[]; onChange: (v: V) => void; label: string; block?: boolean; size?: 's' | 'm' }) {
  return (
    <div className={cx('seg', block && 'seg-bloque', size === 's' && 'seg-s')} role="radiogroup" aria-label={label} onKeyDown={(e) => roving(e, '[role=radio]')}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1} aria-disabled={o.disabled || undefined} title={o.disabled ? o.why : undefined}
          onClick={() => { if (o.disabled || o.value === value) return; sfx('toggle'); onChange(o.value); }}>
          {o.icon && <Icono n={o.icon} size={17} />}<span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
export function Tabs<V extends string>({ value, options, onChange, label, className }: { value: V; options: Opt<V>[]; onChange: (v: V) => void; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = ref.current?.querySelector<HTMLElement>('[aria-selected=true]'); if (el && ref.current) ref.current.scrollLeft = Math.max(0, el.offsetLeft - ref.current.clientWidth / 2 + el.offsetWidth / 2); }, [value]);
  return (
    <div ref={ref} className={cx('solapas', className)} role="tablist" aria-label={label} onKeyDown={(e) => roving(e, '[role=tab]')}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} tabIndex={o.value === value ? 0 : -1} onClick={() => { if (o.value !== value) { sfx('tab'); onChange(o.value); } }}>
          {o.icon && <Icono n={o.icon} size={17} />}<span>{o.label}</span>{!!o.badge && <span className="globo globo-linea">{o.badge}</span>}
        </button>
      ))}
    </div>
  );
}

// ───────────── Campos ─────────────
export function Field({ label, hint, error, children, id, inline }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode | ((id: string) => ReactNode); id?: string; inline?: boolean }) {
  const auto = useId(), k = id ?? auto;
  return (
    <div className={cx('campo', inline && 'campo-linea')}>
      <div className="campo-cab"><label htmlFor={k}>{label}</label>{hint && !error && <p className="campo-nota">{hint}</p>}</div>
      <div className="campo-ctl">{typeof children === 'function' ? children(k) : children}{error && <p className="campo-error" role="alert">{error}</p>}</div>
    </div>
  );
}
export function TextInput({ value, onChange, className, ...r }: { value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  return <input className={cx('entrada', className)} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" spellCheck={false} {...r} />;
}
export function ColorInput({ value, onChange, label, swatches }: { value: string; onChange: (v: string) => void; label: string; swatches?: string[] }) {
  return (
    <div className="color">
      <label className="color-muestra" style={{ background: value }}><span className="u-oculto">{label}</span><input type="color" value={value} onChange={(e) => onChange(e.target.value)} /></label>
      <input className="entrada u-dato" value={value} aria-label={`${label}, código`} maxLength={7} spellCheck={false} onChange={(e) => { const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`; if (/^#[0-9a-f]{0,6}$/i.test(v)) onChange(v); }} />
      {swatches && <div className="color-lista">{swatches.map((c) => <button key={c} type="button" aria-label={`Usar ${c}`} aria-pressed={c === value} style={{ background: c }} onClick={() => { sfx('tap'); onChange(c); }} />)}</div>}
    </div>
  );
}
export function Slider({ value, min = 0, max = 100, step = 1, onChange, onCommit, label, format = String, marks, ghost, disabled, bare }: {
  value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; onCommit?: (v: number) => void; label: string; format?: (v: number) => ReactNode;
  marks?: { at: number; label?: string }[]; /** franja sugerida o conocida */ ghost?: [number, number]; disabled?: boolean; /** sin nombre ni valor a la vista: ya los muestra la pantalla */ bare?: boolean;
}) {
  const p = (v: number): number => ((v - min) / (max - min)) * 100;
  return (
    <div className={cx('desliz', disabled && 'es-off')} style={{ '--p': `${p(value)}%` } as CSSProperties}>
      {!bare && <div className="desliz-cab"><span>{label}</span><output className="u-dato">{format(value)}</output></div>}
      <div className="desliz-via">
        {ghost && <i className="desliz-franja" style={{ left: `${p(ghost[0])}%`, width: `${p(ghost[1]) - p(ghost[0])}%` }} />}
        {marks?.map((m) => <i key={m.at} className="desliz-marca" style={{ left: `${p(m.at)}%` }}>{m.label && <span>{m.label}</span>}</i>)}
        <input type="range" min={min} max={max} step={step} value={value} aria-label={label} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={(e) => onCommit?.(Number(e.currentTarget.value))} onKeyUp={(e) => onCommit?.(Number(e.currentTarget.value))} />
      </div>
    </div>
  );
}
export function Stepper({ value, min = 0, max = 99, step = 1, onChange, label, format }: { value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; label: string; format?: (v: number) => ReactNode }) {
  const go = (d: number): void => { const v = Math.min(max, Math.max(min, Math.round((value + d * step) * 1e6) / 1e6)); if (v !== value) { sfx('tap'); onChange(v); } };
  return (
    <div className="paso" role="group" aria-label={label}>
      <button type="button" aria-label="Menos" disabled={value <= min} onClick={() => go(-1)}><Icono n="menos" size={18} /></button>
      <output className="u-dato" aria-live="polite">{format ? format(value) : value}</output>
      <button type="button" aria-label="Más" disabled={value >= max} onClick={() => go(1)}><Icono n="sumar" size={18} /></button>
    </div>
  );
}
export function Switch({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; disabled?: boolean }) {
  return (
    <label className={cx('llave', disabled && 'es-off')}>
      <span className="llave-txt"><span>{label}</span>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => { sfx('toggle'); onChange(e.target.checked); }} /><i aria-hidden />
    </label>
  );
}

// ───────────── Selector: lista flotante en PC, hoja en celular ─────────────
export function Select<V extends string | number>({ value, options, onChange, label, placeholder = 'Elegí una opción', block, disabled }: { value: V | null; options: Opt<V>[]; onChange: (v: V) => void; label: string; placeholder?: string; block?: boolean; disabled?: boolean }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), mobile = useMobile();
  const btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null), id = useId();
  const cur = options.find((o) => o.value === value), many = options.length > 12;
  const shown = q ? options.filter((o) => `${o.search ?? ''} ${typeof o.label === 'string' ? o.label : ''}`.toLocaleLowerCase('es').includes(q.toLocaleLowerCase('es'))) : options;
  const close = (): void => { setOpen(false); setQ(''); btn.current?.focus(); };
  const choose = (o: Opt<V>): void => { if (o.disabled) { sfx('error'); return; } sfx('tap'); onChange(o.value); close(); };
  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || mobile || !el || !btn.current) return;
    el.showPopover();
    const place = (): void => {
      const r = btn.current!.getBoundingClientRect(), below = innerHeight - r.bottom - 12, up = below < 240 && r.top > below, h = Math.min(420, up ? r.top - 12 : below);
      el.style.cssText = `left:${Math.min(r.left, innerWidth - Math.max(r.width, 240) - 8)}px;min-width:${Math.max(r.width, 200)}px;max-height:${h}px;${up ? `bottom:${innerHeight - r.top + 4}px;top:auto` : `top:${r.bottom + 4}px`}`;
    };
    place();
    (el.querySelector<HTMLElement>('input') ?? el.querySelector<HTMLElement>('[aria-selected=true]') ?? el.querySelector<HTMLElement>('[role=option]'))?.focus();
    el.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
    addEventListener('scroll', place, true); addEventListener('resize', place);
    return () => { removeEventListener('scroll', place, true); removeEventListener('resize', place); };
  }, [open, mobile]);
  const list = (
    <div role="listbox" aria-label={label} id={id} className="lista-op" onKeyDown={(e) => {
      const it = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=option]')], i = it.indexOf(document.activeElement as HTMLElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); it[Math.min(it.length - 1, i + 1)]?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); it[Math.max(0, i - 1)]?.focus(); }
    }}>
      {shown.map((o) => (
        <button key={o.value} type="button" role="option" aria-selected={o.value === value} aria-disabled={o.disabled || undefined} onClick={() => choose(o)}>
          {o.lead}{o.icon && <Icono n={o.icon} size={18} />}<span className="u-crece"><span>{o.label}</span>{(o.disabled && o.why ? o.why : o.sub) && <small>{o.disabled && o.why ? o.why : o.sub}</small>}</span>{o.value === value && <Icono n="tilde" size={18} />}
        </button>
      ))}
      {!shown.length && <p className="lista-nada">Nada coincide con «{q}».</p>}
    </div>
  );
  const search = many && <input className="entrada" placeholder="Buscar" aria-label="Buscar en la lista" value={q} onChange={(e) => setQ(e.target.value)} />;
  return (
    <>
      <button ref={btn} type="button" className={cx('selec', block && 'selec-bloque')} aria-haspopup="listbox" aria-expanded={open} aria-label={label} disabled={disabled} onClick={() => { sfx('tap'); setOpen((v) => !v); }}>
        {cur?.lead}{cur?.icon && <Icono n={cur.icon} size={18} />}<span className="u-corta">{cur ? cur.label : <span className="u-3">{placeholder}</span>}</span><Icono n="chevAbajo" size={16} />
      </button>
      {open && !mobile && <div ref={pop} popover="auto" className="flotante lista-caja" onToggle={(e) => { if (e.newState === 'closed') { setOpen(false); setQ(''); } }}>{search}{list}</div>}
      {mobile && <Modal open={open} onClose={close} title={label}>{search}{list}</Modal>}
    </>
  );
}

/** Tecla dibujada, para atajos */
export function KeyHint({ k }: { k: string }) {
  return <span className="teclas" aria-hidden>{k.split('+').map((x) => <kbd key={x}>{x}</kbd>)}</span>;
}
/** Valor que cuenta hasta el número nuevo cuando cambia */
export function useTween(v: number, ms = 420): number {
  const [n, set] = useState(v), from = useRef(v);
  useEffect(() => {
    const a = from.current;
    if (a === v || document.documentElement.dataset.quieto !== undefined) { from.current = v; set(v); return; }
    let id = 0; const t0 = performance.now();
    const f = (t: number): void => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3, x = a + (v - a) * e; from.current = x; set(x); if (k < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [v, ms]);
  return n;
}
