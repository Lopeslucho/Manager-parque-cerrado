/** El auto como tablero: cada zona se toca y dice qué lleva montado cada piloto y en qué estado. */
import type { CSSProperties, ReactNode } from 'react';
import type { GameState, PartType } from '@core/types';
import { num } from '@core/util/format';
import { CarImage, cx, Icono, sfx, Tip, useMobile, type IconName } from '@ui/kit';
import { designOf, gainS, lastName, mine, mounted, PART, specName, usable } from './comun';

export type Zone = PartType | 'motor';
/** dónde cae cada pieza sobre el perfil (trompa a la izquierda), en % del ancho y del alto del dibujo */
const SPOT: Record<Zone, [number, number]> = { suspension: [29, 60], chassis: [43, 56], sidepods: [59, 60], motor: [70, 47], rearWing: [93, 38], frontWing: [8, 84], brakes: [19.8, 69], floor: [52, 90], gearbox: [89, 64] };
const TOP: Zone[] = ['suspension', 'chassis', 'sidepods', 'motor', 'rearWing'], BOTTOM: Zone[] = ['frontWing', 'brakes', 'floor', 'gearbox'];

const Bar = ({ v, label }: { v: number; label: string }) => <span className="aut-barra" role="img" aria-label={label}><i style={{ width: `${Math.max(3, v)}%` }} className={v < 30 ? 'es-mal' : v < 50 ? 'es-ojo' : undefined} /></span>;
function Line({ code, spec, cond, best }: { code: string; spec: string; cond: number; best?: boolean }) {
  return <span className="aut-z-fila"><b>{code}</b><span className={cx('u-corta', best && 'es-mejor')}>{spec}</span><Bar v={cond} label={`estado ${Math.round(cond)} de 100`} /><span className="u-dato">{num(cond)}</span></span>;
}
/** mejor unidad en el box que hace más rápido a alguno de los dos autos */
export function waiting(s: GameState, type: PartType): number {
  const t = mine(s), kit = s.season.rounds[s.season.current]?.circuit, on = ([0, 1] as const).map((c) => mounted(t, c, type).d);
  return t.units.filter((u) => {
    if (u.fittedTo !== undefined || !usable(s, t, u)) return false;
    const d = designOf(t, u.designId);
    return d?.type === type && !d.trackType && on.some((x) => (gainS(s, d, x, kit) ?? 0) > 0.004);
  }).length;
}

export function CarMap({ s, sel, lit, onPick }: { s: GameState; sel: Zone | null; /** peso 0-1 de cada pieza en la zona de pista elegida */ lit: Partial<Record<PartType, number>> | null; onPick: (z: Zone) => void }) {
  const t = mine(s), mobile = useMobile(), codes = t.drivers.map((id, i) => (id ? s.drivers[id]?.code : undefined) ?? `N.º ${t.cars[i as 0 | 1].number}`);
  const label = (z: Zone, i: number): ReactNode => {
    const on = sel === z, w = z !== 'motor' ? lit?.[z] : undefined;
    let icon: IconName, name: string, lines: ReactNode, wait = 0;
    if (z === 'motor') {
      icon = 'motor'; name = 'Motor';
      lines = ([0, 1] as const).map((c) => { const p = t.cars[c].puPool[t.cars[c].puActive.ICE ?? -1]; return <Line key={c} code={codes[c]!} spec={p ? `${p.index}.º del año` : 'sin motor'} cond={p ? (1 - p.wear) * 100 : 0} />; });
    } else {
      const m = ([0, 1] as const).map((c) => mounted(t, c, z)), d = gainS(s, m[0]!.d, m[1]!.d) ?? 0;
      icon = PART[z].icon; name = PART[z].name; wait = waiting(s, z);
      lines = m.map((x, c) => <Line key={c} code={codes[c]!} spec={specName(x.d)} cond={x.u?.condition ?? 0} best={Math.abs(d) > 0.004 && (c === 0 ? d > 0 : d < 0)} />);
    }
    return (
      <button key={z} type="button" className={cx('aut-zona', on && 'es-elegida', w !== undefined && w >= 0.1 && 'es-pesa')} aria-pressed={on} style={{ '--i': i } as CSSProperties} onClick={() => { sfx('tap'); onPick(z); }}>
        <span className="aut-z-cab"><Icono n={icon} size={17} /><strong className="u-corta">{name}</strong>
          {w !== undefined && w >= 0.1 ? <em className="u-dato">{num(w * 100)} %</em> : wait > 0 ? <em className="es-nueva" title="Unidades mejores esperando en el box">{wait === 1 ? '1 mejor' : `${wait} mejores`}</em> : null}</span>
        {lines}
      </button>
    );
  };
  const lines = (zs: Zone[], top: boolean): ReactNode => zs.map((z, i) => {
    const [x, y] = SPOT[z], w = 100 / zs.length, x0 = Math.max(i * w + 1.6, Math.min((i + 1) * w - 1.6, x)), hot = sel === z || (z !== 'motor' && (lit?.[z] ?? 0) >= 0.1);
    return <path key={z} d={top ? `M${x0} 0V${Math.max(2, y * 0.3)}L${x} ${y}` : `M${x0} 100V${Math.min(97, 100 - (100 - y) * 0.2)}L${x} ${y}`} className={hot ? 'es-viva' : undefined} vectorEffect="non-scaling-stroke" />;
  });
  return (
    <section className="aut-mapa" aria-label={`Piezas del ${t.chassis || t.name}`}>
      {!mobile && <div className="aut-zonas" style={{ '--n': TOP.length } as CSSProperties}>{TOP.map(label)}</div>}
      <div className="aut-foto">
        <CarImage team={t} livery={t.livery} custom={t.custom} alt={`Auto de ${t.name}: ${lastName(s, t.drivers[0])} y ${lastName(s, t.drivers[1])}`} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>{!mobile && <>{lines(TOP, true)}{lines(BOTTOM, false)}</>}</svg>
        {[...TOP, ...BOTTOM].map((z) => { const w = z !== 'motor' ? lit?.[z] ?? 0 : 0; return <Tip key={z} text={z === 'motor' ? 'Motor' : PART[z].name}><button type="button" tabIndex={-1} aria-hidden className={cx('aut-punto', sel === z && 'es-elegida', w >= 0.1 && 'es-pesa')} style={{ left: `${SPOT[z][0]}%`, top: `${SPOT[z][1]}%`, '--w': w } as CSSProperties} onClick={() => { sfx('tap'); onPick(z); }} /></Tip>; })}
      </div>
      <div className="aut-zonas" style={{ '--n': mobile ? 2 : BOTTOM.length } as CSSProperties}>{(mobile ? [...TOP, ...BOTTOM] : BOTTOM).map(label)}</div>
    </section>
  );
}
