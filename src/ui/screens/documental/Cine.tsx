/** La función: pantalla completa, avanza sola, y abajo el año entero como línea de tiempo. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { music, sfx } from '@app/audio';
import type { GameState } from '@core/types';
import { fechaLarga, mesLargo } from '@core/util/dates';
import { cx, IconButton, onColor, Button, useEvent } from '@ui/kit';
import { teamColor } from '../clasificacion/comun';
import { frac, type Peli, type Plano } from './planos';
import { Imagen, linea } from './Visual';

type Toma = { id: string; s: number; x: number } & ({ k: 'apertura' } | { k: 'plano'; p: Plano } | { k: 'curva' } | { k: 'costo' } | { k: 'cierre' });
export function montaje(f: Peli): Toma[] {
  const L: Toma[] = [{ id: 'apertura', k: 'apertura', s: 5.5, x: 0 }, ...f.planos.map((p): Toma => ({ id: p.id, k: 'plano', p, s: p.s, x: frac(f, p.date) }))];
  if (f.curva.length > 2) L.push({ id: 'curva', k: 'curva', s: 9, x: 1 });
  if (f.costs.length || f.gone.length) L.push({ id: 'costo', k: 'costo', s: 8, x: 1 });
  return [...L, { id: 'cierre', k: 'cierre', s: 9, x: 1 }];
}
export const dura = (f: Peli): number => montaje(f).reduce((a, t) => a + t.s, 0);

export const camino = (f: Peli): string => {
  const p = f.curva.map((x) => x.pos), a = p[0]!, z = p.at(-1)!, lo = Math.max(...p), hi = Math.min(...p);
  if (lo === hi) return `${hi}.º todo el año`; if (z < a - 1 && z === hi) return `Del ${a}.º al ${z}.º`; if (z > a + 1 && z === lo) return `Del ${a}.º al ${z}.º, cuesta abajo`;
  return lo - hi <= 2 ? `Siempre entre el ${hi}.º y el ${lo}.º` : `Llegaron a estar ${hi}.º y cayeron hasta el ${lo}.º`;
};
function Curva({ f, big }: { f: Peli; big?: boolean }) {
  const W = 1000, H = 300, span = big ? { from: f.curva[0]!.date, to: f.trailer ? f.to : f.curva.at(-1)!.date } : f, x = (d: string): number => frac(span, d), y = (p: number): number => ((p - 1) / Math.max(1, f.teams - 1)) * H, d = linea(f.curva, f.teams, x, W, H);
  if (!big) return <svg className="doc-linea" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden><path d={d} /></svg>;
  const hi = f.curva.reduce((a, b) => (b.pos < a.pos ? b : a)), lo = f.curva.reduce((a, b) => (b.pos > a.pos ? b : a)), last = f.curva.at(-1)!, far = (a: { date: string; pos: number }): boolean => a === last || Math.abs(x(a.date) - x(last.date)) > 0.3 || a.pos !== last.pos;
  return (
    <div className="doc-curva">
      {[1, Math.ceil(f.teams / 2), f.teams].map((p) => <span key={p} className="doc-guia" style={{ top: `${(y(p) / H) * 100}%` }}>{p}.º</span>)}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Puesto en el campeonato: ${camino(f)}`}><path d={d} pathLength={1} /></svg>
      {[...new Set([hi, lo, last])].filter(far).map((p) => <span key={p.date} className={cx('doc-hito', x(p.date) > 0.86 && 'es-fin', x(p.date) < 0.08 && 'es-ini')} style={{ left: `${x(p.date) * 100}%`, top: `${(y(p.pos) / H) * 100}%` }}><b>{p.pos}.º</b>{p === last && f.curva.length > 4 ? (f.trailer ? 'hoy' : 'al final') : p.gp}</span>)}
    </div>
  );
}
function Escena({ s, f, t }: { s: GameState; f: Peli; t: Toma }) {
  const tm = s.teams[f.team]!, n0 = s.manager.career.filter((c) => c.year < f.year).length + 1;
  if (t.k === 'apertura') return <div className="doc-toma doc-apertura"><p>{f.trailer ? 'Avance' : f.reason === 'fired' ? 'Los últimos meses' : n0 > 1 ? `La temporada ${n0} de ${s.manager.name}` : `La primera temporada de ${s.manager.name}`}</p><h2><span>{tm.name}</span><b>{f.year}</b></h2></div>;
  if (t.k === 'curva') return <div className="doc-toma doc-t-curva"><h2>{camino(f)}</h2><Curva f={f} big /></div>;
  if (t.k === 'costo') return <div className="doc-toma doc-costo"><h2>Lo que costó</h2><ul>{f.costs.map((c, i) => { const [n, ...r] = c.split(' en '); return <li key={c} style={{ animationDelay: `${0.5 + i * 0.7}s` }}><b>{n}</b><span>en {r.join(' en ')}</span></li>; })}</ul>{f.gone.length > 0 && <p style={{ animationDelay: `${0.8 + f.costs.length * 0.7}s` }}>Ya no están: {f.gone.slice(0, 8).join(', ')}.</p>}</div>;
  if (t.k === 'cierre') return <div className="doc-toma doc-cierre">{f.closing.split('\n').map((l, i) => <p key={l} style={{ animationDelay: `${0.4 + i * 1.8}s` }}>{l}</p>)}</div>;
  const p = t.p, placa = p.v.k === 'placa';
  return (
    <div className={cx('doc-toma', `doc-${p.v.k}`, p.bad && 'es-malo')} style={placa ? ({ '--pc': p.bad ? '#0a0b0b' : tm.colors.primary, '--pt': p.bad ? '#f1f2ef' : onColor(tm.colors.primary) } as CSSProperties) : undefined}>
      <Imagen s={s} f={f} p={p} />
      <div className="doc-relato"><time dateTime={p.date}>{fechaLarga(p.date).replace(/ de \d{4}$/, '')}</time><h2 className={cx(p.title.length > 30 && 'es-largo')}>{p.title}</h2><p>{p.text}</p></div>
    </div>
  );
}
export function Cine({ s, f, from = 0, onClose, next }: { s: GameState; f: Peli; from?: number; onClose: () => void; next?: { label: string; run: () => void } }) {
  const T = useMemo(() => montaje(f), [f]), [i, setI] = useState(from), [on, setOn] = useState(true), [end, setEnd] = useState(false), [idle, setIdle] = useState(false), box = useRef<HTMLDialogElement>(null), clock = useRef(0), t = T[Math.min(i, T.length - 1)]!;
  const go = useEvent((n: number, manual = true): void => { if (manual) sfx('paper'); clock.current = 0; if (n >= T.length) { setEnd(true); setOn(false); return; } setEnd(false); setI(Math.max(0, n)); if (manual) setOn(true); });
  const toggle = useEvent((): void => { if (end) go(0); else setOn((x) => !x); });
  const paint = useEvent((): void => { const b = box.current; if (!b) return; const nx = T[i + 1]?.x ?? 1, k = end ? 1 : Math.min(1, clock.current / t.s), x = end ? 1 : t.x + (nx - t.x) * k ** 6; b.style.setProperty('--x', String(x)); b.style.setProperty('--k', String(k)); });
  useLayoutEffect(() => { const d = box.current; if (d && !d.open) { d.showModal(); d.focus(); } return () => { d?.close(); }; }, []);
  useEffect(() => { music(f.reason === 'fired' ? 'defeat' : f.pos === 1 ? 'podium' : 'title'); return () => { music('factory'); }; }, [f]);
  useEffect(() => {
    paint(); if (!on) return; let last = performance.now(), id = 0;
    const tick = (now: number): void => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!document.hidden) clock.current += dt; paint(); if (clock.current >= t.s) { go(i + 1, false); return; } id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [on, i, t.s, end]);
  // los mandos se van solos mientras corre
  useEffect(() => { let k = 0; const b = box.current!, wake = (): void => { setIdle(false); clearTimeout(k); k = window.setTimeout(() => setIdle(true), 2600); }; wake(); b.addEventListener('pointermove', wake); b.addEventListener('pointerdown', wake); b.addEventListener('keydown', wake); return () => { clearTimeout(k); b.removeEventListener('pointermove', wake); b.removeEventListener('pointerdown', wake); b.removeEventListener('keydown', wake); }; }, []);
  const key = (e: React.KeyboardEvent): void => { const k = e.key; if (k === ' ' && !(e.target as Element).closest('button')) toggle(); else if (k === 'ArrowRight') go(i + 1); else if (k === 'ArrowLeft') go(clock.current > 2.5 || i === 0 ? i : i - 1); else return; e.preventDefault(); };
  const tm = s.teams[f.team]!, months = Array.from({ length: 12 }, (_, m) => `${f.year}-${String(m + 1).padStart(2, '0')}-01`).filter((d) => d >= f.from && d <= f.to);
  return (
    <dialog ref={box} tabIndex={-1} className={cx('doc-cine', !on && !end && 'es-pausa', idle && on && 'es-solo', end && 'es-fin')} style={{ '--tc': teamColor(tm, '#0a0b0b', 3) } as CSSProperties} aria-label={`Documental de ${tm.name} ${f.year}`} onCancel={(e) => { e.preventDefault(); onClose(); }} onKeyDown={key}>
      <div className="doc-cuadro" onClick={toggle} aria-live="polite"><Escena key={t.id} s={s} f={f} t={t} /></div>
      <header><span><b>{tm.name} {f.year}</b>{f.trailer && ' · avance'}</span><IconButton icon="cerrar" label="Salir del documental" onClick={onClose} sound="back" /></header>
      {end && <div className="doc-fin"><Button kind="primary" icon="repetir" onClick={() => go(0)}>Verlo de nuevo</Button>{next && <Button onClick={next.run}>{next.label}</Button>}<Button onClick={onClose}>Salir</Button></div>}
      <footer>
        <div className="doc-mandos"><IconButton icon={end ? 'repetir' : on ? 'pausa' : 'play'} label={end ? 'Verlo de nuevo' : on ? 'Pausar' : 'Seguir'} onClick={toggle} /><IconButton icon="atras" label="Escena anterior" onClick={() => go(i - 1)} disabled={i === 0} /><IconButton icon="adelante" label="Escena siguiente" onClick={() => go(i + 1)} disabled={end} /></div>
        <div className="doc-tiempo">
          <Curva f={f} /><div className="doc-visto"><Curva f={f} /></div>
          <ol>{months.map((d) => <li key={d} style={{ left: `${frac(f, d) * 100}%` }}>{mesLargo(Number(d.slice(5, 7))).slice(0, 3)}</li>)}</ol>
          {T.map((x, n) => (x.k === 'plano' ? <button key={x.id} type="button" className={cx('doc-marca', n === i && 'es-on', n < i && 'es-vista')} style={{ left: `${x.x * 100}%` }} aria-label={`${fechaLarga(x.p.date)}: ${x.p.title}`} title={x.p.title} onClick={() => go(n)} /> : null))}
          <i className="doc-aguja" />
        </div>
      </footer>
    </dialog>
  );
}
