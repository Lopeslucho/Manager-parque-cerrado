/** Lo que se ve en cada plano. */
import { useMemo, type CSSProperties } from 'react';
import type { GameState } from '@core/types';
import { asset, Car3D, cx, driverName, fechaLargaSegura, hash, HelmetAvatar, onColor, teamColorOn, useTracks } from './piezas';
import { lugar, upper, type Peli, type Plano, type Punto } from './planos';

/** Media caja de la foto de satélite, en metros (tools/geo/scene_src.py: el circuito entra con 1500 m de margen y 2500 como mínimo). */
const half = (r: number): number => Math.ceil(Math.max(r + 1500, 2500) / 50) * 50;
function length(d: string): number { const p = d.replace(/[MZ]/g, '').split('L').map((x) => x.split(/[ ,]/).map(Number) as [number, number]); let n = 0; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; n += Math.hypot(a[0] - b[0], a[1] - b[1]); } return n; }

/** El circuito visto desde arriba: foto real de satélite con el trazado encima. */
export function Aerea({ id, color, still }: { id: string; color?: string; still?: boolean }) {
  const t = useTracks().get(id), k = useMemo(() => { if (!t) return null; const r = (50 * t.lengthM) / length(t.outline); return { r, side: (r / half(r)) * 100 }; }, [t]);
  if (!t || !k) return <div className="doc-aerea" />;
  const zoom = 74 / k.side; // el trazado ocupa tres cuartos del alto
  return (
    <div className={cx('doc-aerea', still && 'es-fija')} style={{ '--z': zoom } as CSSProperties}>
      <div className="doc-foto"><img src={asset(`tracks/${id}/foto.webp`)} alt="" decoding="async" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
        <svg viewBox="0 0 100 100" style={{ width: `${k.side}%` }} role="img" aria-label={`Trazado de ${lugar(id)}`}><path className="doc-trazo-b" d={t.outline} /><path className="doc-trazo" d={t.outline} pathLength={1} style={{ stroke: color }} /></svg>
      </div>
    </div>
  );
}
const barras = (n: string): [number, number][] => { let h = hash(n), x = 0; const o: [number, number][] = []; while (x < 98) { h = (h * 16807 + 11) % 2147483647; const w = 0.7 + (h % 4) * 0.7; o.push([x, w]); x += w + 0.8 + (h % 3) * 0.6; } return o; };
/** La línea del campeonato. Grande en su plano, chica en la barra de abajo. */
export function linea(P: Punto[], teams: number, x: (d: string) => number, w: number, h: number): string {
  return P.map((p, i) => { const X = x(p.date) * w, Y = ((p.pos - 1) / Math.max(1, teams - 1)) * h; return i ? `H${X.toFixed(1)}V${Y.toFixed(1)}` : `M${X.toFixed(1)} ${Y.toFixed(1)}`; }).join('');
}
export function Imagen({ s, f, p }: { s: GameState; f: Peli; p: Plano }) {
  const t = s.teams[f.team]!, v = p.v, col = teamColorOn(t);
  if (v.k === 'pista') return (
    <><Aerea id={v.circuit} color={col} />
      {(v.cars?.length || v.podium?.length) ? <div className="doc-dato">
        <span>{lugar(v.circuit)}</span>
        {v.cars?.length ? <ul>{[...v.cars].sort((a, b) => a.pos - b.pos).map((c) => <li key={c.driverId}><b>{s.drivers[c.driverId]?.last}</b><em>{c.gridPos}.º</em><i aria-hidden /><strong>{c.status === 'finished' ? `${c.pos}.º` : 'Abandono'}</strong></li>)}</ul>
          : <ol>{v.podium!.map((id, i) => <li key={id}><em>{i + 1}.º</em><b>{s.drivers[id]?.last}</b></li>)}</ol>}
      </div> : <div className="doc-dato"><span>{lugar(v.circuit)}</span></div>}
    </>
  );
  if (v.k === 'cascos') return <div className={cx('doc-gente', v.ids.length > 1 && 'son-dos')}>{v.ids.slice(0, 2).map((id) => { const d = s.drivers[id]!; return <figure key={id}><HelmetAvatar colors={d.helmet} seed={id} size={340} /><figcaption>{driverName(d)}</figcaption></figure>; })}</div>;
  if (v.k === 'persona') return <div className="doc-pase"><i aria-hidden /><div><header style={{ background: t.colors.primary, color: onColor(t.colors.primary) }}><b>{t.name}</b><span>{f.year}</span></header><strong>{v.name}</strong><em>{upper(v.role ?? 'Equipo')}</em><svg viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden>{barras(v.name).map(([x, w], i) => <rect key={i} x={x} width={w} height="14" />)}</svg></div></div>;
  if (v.k === 'auto') return <div className="doc-auto"><Car3D team={t} orbit={[0.9, 0.2, 7]} autoRotate still /></div>;
  if (v.k === 'hoja') return (
    <div className="doc-carta" data-papel=""><p><b>{v.from}</b><time>{fechaLargaSegura(p.date)}</time></p><h3>{v.subject}</h3>
      <div aria-hidden>{[96, 88, 93, 71, 0, 90, 97, 64].map((w, i) => (w ? <i key={i} style={{ width: `${w}%`, animationDelay: `${0.5 + i * 0.16}s` }} /> : <br key={i} />))}</div>
      {v.mark && <strong><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path d="M4 13l5 5L21 5" /></svg>{v.mark}</strong>}
    </div>
  );
  return null;
}
