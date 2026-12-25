/** Qué imágenes hay en una carpeta de public/img: cada una trae su index.json, así no se piden archivos que faltan. */
import { useEffect, useState } from 'react';
import { asset } from '@app/assets';

const listas = new Map<string, Promise<Set<string>>>();
const leer = (c: string): Promise<Set<string>> => {
  let p = listas.get(c); if (p) return p;
  p = fetch(asset(`img/${c}/index.json`)).then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : { files: [] })).then((x: { files?: string[] }) => new Set(x.files ?? [])).catch(() => new Set<string>());
  listas.set(c, p); return p;
};
/** null mientras carga; `si` en false no pide nada */
export function useImagenes(carpeta: string, si = true): Set<string> | null {
  const [l, set] = useState<Set<string> | null>(null);
  useEffect(() => { if (!si) return; let on = true; void leer(carpeta).then((x) => on && set(x)); return () => { on = false; }; }, [carpeta, si]);
  return l;
}
