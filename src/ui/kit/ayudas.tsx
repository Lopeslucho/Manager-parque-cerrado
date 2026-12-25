/** Ayuda sobre cualquier nombre del juego: atributos, rasgos, piezas, áreas, instalaciones, puestos, gomas y modos. Los textos son de `src/content/help`. */
import type { ReactNode } from 'react';
import { AREA_HELP, ATTR_HELP, COMPOUND_HELP, FACILITY_HELP, MODE_HELP, PART_HELP, ROLE_HELP, TRAIT_INFO } from '../../content/help';
import { showTip, Tip } from './overlay';

const B: Record<string, Record<string, string>> = { attr: ATTR_HELP, part: PART_HELP, facility: FACILITY_HELP, area: AREA_HELP, role: ROLE_HELP, compound: COMPOUND_HELP, trait: Object.fromEntries(Object.entries(TRAIT_INFO).map(([k, v]) => [k, v.text])), ...MODE_HELP };
/** el texto solo, para sumarlo a un globo propio: ayudaDe('paceMode', 4) */
export const ayudaDe = (de: string, k: string | number | undefined): string | null => (k === undefined ? null : (B[de]?.[k] ?? null));
/** Nombre con su explicación al pasar el mouse, con el foco o al tocarlo. `dentro`: va adentro de un botón o una fila que ya se toca. */
export function Que({ de, k, children, title, dentro }: { de: string; k: string | number; children: ReactNode; title?: string; dentro?: boolean }) {
  const t = ayudaDe(de, k); if (!t) return <>{children}</>;
  const body = <><strong>{title ?? children}</strong><span>{t}</span></>;
  return <Tip text={body} big>{dentro ? <span className="que">{children}</span> : <button type="button" className="que" onClick={(e) => showTip(e.currentTarget, body, true)}>{children}</button>}</Tip>;
}
