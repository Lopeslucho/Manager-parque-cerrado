/** Foto del lugar detrás del título de cada pantalla (public/img/ambientes). Sólo pide las que figuran en index.json. */
import { useState } from 'react';
import { asset } from '@app/assets';
import { useImagenes } from './indice';

/** clase de la pantalla → ambiente */
const LUGAR: Record<string, string> = { esc: 'oficina-dia', fab: 'nave', des: 'tunel', dir: 'directorio', pat: 'directorio', pre: 'prensa', box: 'garaje', per: 'cfd', fin: 'muro', pil: 'simulador', aca: 'simulador', mot: 'montaje', cla: 'muro', age: 'oficina-tarde', cua: 'oficina-noche' };
/** a qué altura de la foto está lo que importa (el recorte es una franja) */
const ALTO: Record<string, number> = { tunel: 84, nave: 62, directorio: 52, oficina: 58, montaje: 66, garaje: 66, simulador: 48, prensa: 66, muro: 56, cfd: 55 };

/** la oficina sigue el reloj de quien juega */
const momento = (): string => { const h = new Date().getHours(); return h >= 20 || h < 7 ? 'oficina-noche' : h >= 17 ? 'oficina-tarde' : 'oficina-dia'; };

export function Ambiente({ clase, lugar }: { clase?: string; lugar?: string }) {
  const n0 = lugar ?? LUGAR[clase?.split(' ')[0] ?? ''], hay = useImagenes('ambientes', !!n0), n = n0 === 'oficina-dia' && hay?.has(`${momento()}.webp`) ? momento() : n0, [ok, setOk] = useState<string | null>(null), [mal, setMal] = useState<string | null>(null);
  if (!n || n === mal || !hay?.has(`${n}.webp`)) return null;
  return <div className={ok === n ? 'ambiente es-listo' : 'ambiente'} aria-hidden><img key={n} src={asset(`img/ambientes/${n}.webp`)} alt="" decoding="async" style={{ objectPosition: `50% ${ALTO[n.split('-')[0]!] ?? 56}%` }} onLoad={() => setOk(n)} onError={() => setMal(n)} /></div>;
}
