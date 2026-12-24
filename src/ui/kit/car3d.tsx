/** Auto en 3D para la interfaz. Mientras carga, o si el equipo no da, queda el dibujo o el render. */
import { useEffect, useRef, useState } from 'react';
import type { CarPreview, CarPreviewOptions, PreviewArea } from '@render/cars/preview';
import { gpu } from '@app/gpu';
import { usePrefs } from '@app/prefs';
import { CarImage, type TeamLook } from './f1';
import { cx, useSize } from './cx';

export interface Car3DProps {
  team: TeamLook; livery?: string; number?: number; code?: string; helmet?: [string, string, string]; background?: CarPreviewOptions['background']; autoRotate?: boolean; focus?: PreviewArea;
  /** cámara: ángulo, elevación (radianes) y distancia en metros */ orbit?: [number, number, number?];
  /** quieto: no se puede girar y no atrapa la rueda del mouse */ still?: boolean; custom?: boolean; className?: string; onReady?: () => void;
}
export function Car3D({ team, livery = 'real', number, code, helmet, background = 'transparent', autoRotate, focus, orbit, still, custom, className, onReady }: Car3DProps) {
  const cv = useRef<HTMLCanvasElement>(null), car = useRef<CarPreview | null>(null), [ok, setOk] = useState(false), [box, size] = useSize<HTMLDivElement>(), quality = usePrefs((p) => p.quality);
  const { primary, secondary, accent, text } = team.colors, look = { colors: { primary, secondary, accent, text } as CarPreviewOptions['colors'], livery, number, code, teamName: team.name, helmet };
  const last = useRef(look); last.current = look;
  useEffect(() => {
    const el = cv.current; let dead = false;
    if (!el || size.w < 40 || gpu() !== 'ok') return;
    void import('@render/cars/preview').then((m) => (dead ? null : m.renderCarPreview(el, { ...last.current, background, autoRotate, quality: quality === 'low' ? 'low' : quality === 'medium' ? 'medium' : 'high' }))).then((p) => {
      if (!p) return; if (dead) { p.dispose(); return; }
      car.current = p; p.update(last.current); if (orbit) p.orbit(...orbit); setOk(true); onReady?.();
    }).catch((e) => console.warn('vista 3D:', e));
    return () => { dead = true; setOk(false); car.current?.dispose(); car.current = null; };
    // El lienzo se rehace sólo si cambia la calidad; colores y tamaño se actualizan en vivo
  }, [quality, background, size.w > 40]);
  useEffect(() => { car.current?.update(last.current); }, [primary, secondary, accent, livery, number, code, team.name, helmet?.join()]);
  useEffect(() => { car.current?.resize(); }, [size.w, size.h]);
  useEffect(() => { if (focus) car.current?.focus(focus); }, [focus, ok]);
  return <div ref={box} className={cx('auto3d', ok && 'es-listo', still && 'es-quieto', className)}>{!ok && <CarImage team={team} livery={livery} custom={custom} />}<canvas ref={cv} key={`${quality}${background}`} aria-hidden /></div>;
}
