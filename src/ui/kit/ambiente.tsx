/** Foto del lugar detrás del título de cada pantalla (public/img/ambientes). Sólo pide las que figuran en index.json. */
import { useEffect, useState } from 'react';
import { asset } from '@app/assets';

/** clase de la pantalla → ambiente */
const LUGAR: Record<string, string> = { esc: 'oficina-dia', fab: 'nave', des: 'tunel', dir: 'directorio', pat: 'directorio', pre: 'prensa', box: 'garaje', per: 'cfd', fin: 'muro', pil: 'simulador', aca: 'simulador', mot: 'montaje', cla: 'muro', age: 'oficina-tarde', cua: 'oficina-noche' };
let lista: Promise<Set<string>> | null = null;
const cuales = (): Promise<Set<string>> => (lista ??= fetch(asset('img/ambientes/index.json')).then((r) => (r.ok ? r.json() : { files: [] })).then((x: { files?: string[] }) => new Set(x.files ?? [])).catch(() => new Set<string>()));

export function Ambiente({ clase, lugar }: { clase?: string; lugar?: string }) {
  const f = `${lugar ?? LUGAR[clase?.split(' ')[0] ?? ''] ?? ''}.webp`, [hay, setHay] = useState(false), [lista_, setLista] = useState(false);
  useEffect(() => { let on = true; setHay(false); setLista(false); void cuales().then((s) => on && setHay(s.has(f))); return () => { on = false; }; }, [f]);
  return hay ? <div className={lista_ ? 'ambiente es-listo' : 'ambiente'} aria-hidden><img src={asset(`img/ambientes/${f}`)} alt="" decoding="async" onLoad={() => setLista(true)} onError={() => setHay(false)} /></div> : null;
}
