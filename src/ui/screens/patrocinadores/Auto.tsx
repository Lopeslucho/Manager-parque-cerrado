/** El auto como tablero: cada superficie con su marca, lo que paga y el humor que trae. */
import type { CSSProperties } from 'react';
import type { GameState, SponsorDeal } from '@core/types';
import { dinero } from '@core/util/format';
import { CarDrawing, cx, useMobile } from '@ui/kit';
import { mio } from '../clasificacion/comun';
import { colores, humor, marca, SLOTS, vigente } from './marcas';

/** Dónde va cada cartel (centro, en unidades del dibujo) y qué punto señala. Los que no están en el auto van en la tira de abajo. */
const LUGAR: Record<number, { x: number; up: boolean; to: [number, number] }> = { 9: { x: 104, up: true, to: [478, 150] }, 6: { x: 322, up: true, to: [462, 118] }, 8: { x: 540, up: true, to: [536, 106] }, 3: { x: 758, up: true, to: [742, 120] }, 2: { x: 1010, up: true, to: [1038, 80] }, 4: { x: 104, up: false, to: [112, 246] }, 5: { x: 322, up: false, to: [352, 190] }, 0: { x: 540, up: false, to: [470, 229] }, 1: { x: 758, up: false, to: [712, 232] } };
const FUERA = [7, 10, 11, 12, 13, 14];
/** Calcos sobre el dibujo: x, y, ancho, alto, giro. */
const CALCO: Record<number, [number, number, number, number, number]> = { 0: [436, 216, 230, 28, -1], 1: [718, 212, 220, 40, -3], 2: [1038, 140, 88, 34, 0], 3: [748, 138, 168, 30, 14], 4: [113, 226, 150, 18, 2], 5: [354, 178, 108, 20, -8], 6: [486, 107, 40, 8, -8], 8: [540, 113, 26, 8, 4], 9: [478, 152, 18, 10, 0] };
const M = (v: number): string => dinero(v);

function Cartel({ s, slot, d, on, onPick, style }: { s: GameState; slot: number; d?: SponsorDeal; on: boolean; onPick: () => void; style?: CSSProperties }) {
  const next = mio(s).finance.deals.find((x) => x.slot === slot && x.from > s.year), of = mio(s).finance.offers.filter((o) => o.slot === slot).length, h = d ? humor(d.satisfaction) : null, last = d && d.until === s.year && !next;
  return (
    <button type="button" className={cx('pat-cartel', on && 'es-on', !d && 'es-libre')} style={style} aria-pressed={on} onClick={onPick}>
      <small>{SLOTS[slot]!.name}</small>
      <b>{d && <i style={{ background: colores(d.sponsorId)[0] }} />}{d ? marca(d.sponsorId) : next ? marca(next.sponsorId) : 'Libre'}</b>
      <span>{of > 0 ? <em className="u-aviso">{of === 1 ? 'Hay una oferta' : `Hay ${of} ofertas`}</em> : d ? <>{M(d.annualM)}{last ? <em className="u-aviso">, vence este año</em> : `, hasta ${d.until}`}</> : next ? `Desde ${next.from}` : 'Nadie paga por este lugar'}</span>
      {d && h && <i className={cx('pat-hum', `es-${h[1]}`)} aria-label={h[0]}><i style={{ width: `${d.satisfaction}%` }} /></i>}
    </button>
  );
}
export function Auto({ s, sel, onPick }: { s: GameState; sel: number; onPick: (n: number) => void }) {
  const t = mio(s), mob = useMobile(), T = 118, H = 276 + T * 2, title = vigente(s, 0), Q = (slot: number, style?: CSSProperties) => <Cartel key={slot} s={s} slot={slot} d={vigente(s, slot)} on={sel === slot} onPick={() => onPick(slot)} style={style} />;
  return (
    <section className="pat-auto" aria-label="Espacios del auto">
      <p className="pat-nombre">{title ? <>{t.name} <span>con {marca(title.sponsorId)}</span></> : <>{t.name} <span>sin marca principal</span></>}</p>
      <div className="pat-lienzo">
        <CarDrawing colors={t.colors} livery={t.livery} />
        <svg viewBox={`0 ${-T} 1120 ${H}`} aria-hidden className="pat-capa">
          {Object.entries(CALCO).map(([k, [x, y, w, h, r]]) => { const n = Number(k), d = vigente(s, n); if (!d) return <rect key={k} x={x - w / 2} y={y - h / 2} width={w} height={h} transform={`rotate(${r} ${x} ${y})`} className={cx('pat-hueco', sel === n && 'es-on')} />; const [a, b] = colores(d.sponsorId), nm = marca(d.sponsorId), fs = Math.min(h * 0.72, (w - 10) / (nm.length * 0.56)); return <g key={k} transform={`rotate(${r} ${x} ${y})`} className={cx('pat-calco', sel === n && 'es-on')}><rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill={a} rx="1.5" />{h > 12 && <text x={x} y={y + fs * 0.35} textAnchor="middle" fill={b} style={{ fontSize: fs }}>{nm}</text>}</g>; })}
          {!mob && Object.entries(LUGAR).map(([k, l]) => <g key={k} className={cx('pat-guia', sel === Number(k) && 'es-on')}><path d={l.up ? `M${l.x} ${-T + 80}V${-T + 96}L${l.to[0]} ${l.to[1]}` : `M${l.x} ${276 + T - 80}V${276 + T - 96}L${l.to[0]} ${l.to[1]}`} /><circle cx={l.to[0]} cy={l.to[1]} r="3.5" /></g>)}
        </svg>
        {!mob && Object.entries(LUGAR).map(([k, l]) => Q(Number(k), { left: `${(l.x / 1120) * 100}%`, ...(l.up ? { top: 0 } : { bottom: 0 }) }))}
      </div>
      <div className="pat-tira">{(mob ? SLOTS.map((_x, i) => i) : FUERA).map((k) => Q(k))}</div>
    </section>
  );
}
