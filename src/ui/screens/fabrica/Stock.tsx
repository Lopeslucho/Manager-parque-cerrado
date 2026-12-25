/** El depósito de un vistazo: qué hay montado, qué hay para cambiar y qué viene. Cada renglón abre su encargo. */
import type { GameState, PartUnit } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { cx, Icono, sfx, Tip } from '@ui/kit';
import { designOf, gpShort, lastName, mine, PART, specName, cap1 } from '../auto/comun';
import { aguanta, llegaA, sale, type Renglon } from './taller';

function Caja({ u, k, tip }: { u?: PartUnit; k: 'auto' | 'lista' | 'camino' | 'mala' | 'hueco' | 'vieja'; tip: string }) {
  const c = u?.condition ?? 0; return <Tip text={tip}><i className={cx('fab-caja', `es-${k}`, k === 'auto' && (c < 30 ? 'es-mal' : c < 45 && 'es-ojo'))} style={k === 'auto' || k === 'lista' || k === 'vieja' ? { '--v': `${c}%` } as React.CSSProperties : undefined}>{k === 'mala' && <Icono n="llave" size={13} />}{k === 'camino' && <Icono n="reloj" size={13} />}</i></Tip>;
}
export function Stock({ s, rows, sel, onPick }: { s: GameState; rows: Renglon[]; sel: string; onPick: (t: string) => void }) {
  const t = mine(s), who = t.drivers.map((d) => lastName(s, d));
  return (
    <div className="fab-stock">
      <div className="fab-cab" aria-hidden><span>Pieza</span><span>{who[0]}</span><span>{who[1]}</span><span>De repuesto</span><span>Cómo estás</span></div>
      <ul>{rows.map((r) => { const W = PART[r.type], huecos = Math.max(0, r.meta - r.listos - r.camino.length); return (
        <li key={r.type} className={cx(sel === r.type && 'es-elegida')}><button type="button" aria-pressed={sel === r.type} onClick={() => { sfx('tap'); onPick(r.type); }}>
          <span className="fab-que"><Icono n={W.icon} size={20} /><span><b>{W.name}</b><small>{r.vig ? cap1(specName(r.vig)) : 'Sin diseño'}</small></span></span>
          {r.autos.map((u, i) => { const a = u ? aguanta(u) : null; return <span key={i} className="fab-auto"><Caja u={u} k={u ? 'auto' : 'hueco'} tip={u ? `En el auto de ${who[i]}: estado ${num(u.condition)} de 100, ${num(u.km)} km` : 'Sin pieza'} /><small className={cx(a !== null && a <= 0 && 'u-mal', a === 1 && 'u-ojo')}>{!u ? 'nada' : u.condition < 30 ? 'para cambiar' : a === null ? 'sin uso' : a === 0 ? 'última' : a > 9 ? '10 o más' : `${a} ${a === 1 ? 'carrera' : 'carreras'}`}</small></span>; })}
          <span className="fab-rep">{r.box.map((u) => <Caja key={u.id} u={u} k="lista" tip={`En el box, estado ${num(u.condition)}`} />)}{r.camino.map((u) => { const g = llegaA(s, u.readyOn!); return <Caja key={u.id} u={u} k="camino" tip={`Sale el ${fechaCorta(sale(s, u.readyOn!))}${g ? `, para ${gpShort(g)}` : ''}`} />; })}{Array.from({ length: huecos }, (_, i) => <Caja key={`h${i}`} k="hueco" tip="Falta" />)}{r.malas.map((u) => <Caja key={u.id} u={u} k="mala" tip={`${u.broken ? 'Rota' : 'Gastada'}: se puede reparar`} />)}{r.viejas.slice(0, 3).map((u) => <Caja key={u.id} u={u} k="vieja" tip={`Versión vieja, ${specName(designOf(t, u.designId))}: sirve de emergencia`} />)}</span>
          <span className={cx('fab-como', r.sinMontar || r.cambiar.length ? 'es-corto' : `es-${r.tono}`)}>{r.frase}</span>
        </button></li>); })}</ul>
      <p className="fab-ley"><span><i className="fab-caja es-lista" style={{ '--v': '100%' } as React.CSSProperties} /> lista</span><span><i className="fab-caja es-camino"><Icono n="reloj" size={13} /></i> en producción</span><span><i className="fab-caja es-hueco" /> falta</span><span><i className="fab-caja es-mala"><Icono n="llave" size={13} /></i> para reparar</span><span><i className="fab-caja es-vieja" style={{ '--v': '100%' } as React.CSSProperties} /> versión vieja</span><span>Debajo de cada auto, lo que aguanta la pieza antes de estar gastada.</span></p>
    </div>
  );
}
