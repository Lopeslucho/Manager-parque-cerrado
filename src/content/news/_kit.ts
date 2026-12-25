/**
 * Formato de las noticias: una por renglón, `medio ~ título ~ cuerpo`. Cada medio escribe a su manera (ver outlets.ts).
 * Las variables de cada clave están en INDICE-PRENSA.md. Si falta una, ese renglón se descarta.
 */
import type { Outlet } from '../outlets';

export interface Variante { medio: Outlet; titulo: string; cuerpo: string }
export interface Noticia { tono: number; grande: boolean; animo: string; variantes: Variante[] }
export type Banco = Record<string, Noticia>;
/** tono -1 a 1; `animo` elige las reacciones de la gente (reacciones.ts); un tono con `!` va en grande */
export const N = (tono: number, animo: string, texto: string, grande = false): Noticia => ({
  tono, grande, animo, variantes: texto.trim().split('\n').map(l => { const [medio = '', titulo = '', cuerpo = ''] = l.split(' ~ ').map(x => x.trim()); return { medio: medio as Outlet, titulo, cuerpo }; }),
});
