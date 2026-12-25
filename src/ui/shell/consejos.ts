/** Qué te diría tu jefa de gabinete: una frase cuando te quedás quieto o cuando insistís con algo que no sale. */
import type { GameState } from '@core/types';
import { cuando } from '@app/milestones';
import { SCREEN_TIPS } from '../../content/help';
import { attention } from '../screens/escritorio/attention';

export interface Advice { /** no se repite */ key: string; text: string; go?: { screen: string; id?: string; label: string } }

/** Dónde se arregla lo que no te dejan hacer. Gana la primera que coincide. */
const FIX: [RegExp, string, string, string][] = [
  [/capital político/i, 'agenda', 'Ver la agenda', 'Eso se junta con llamadas y reuniones, y lleva semanas.'],
  [/hueco|agenda/i, 'agenda', 'Ver la agenda', 'La semana no da para más. Sacá algo o esperá al lunes.'],
  [/túnel|corridas/i, 'desarrollo', 'Ir a desarrollo', 'Hay que liberar horas de otro proyecto.'],
  [/caja|fondos|\bprima\b|administración|préstamo/i, 'finanzas', 'Ver las finanzas', 'Es plata, y la plata no aparece por insistir.'],
  [/sede|fábrica|ingenieros|obra/i, 'fabrica', 'Ir a la fábrica', 'El límite es la fábrica, no vos.'],
  [/negociaci|contrato|titulares|butaca/i, 'mercado', 'Ir al mercado', 'Primero hay que cerrar lo que está abierto.'],
  [/repuesto|rota|elemento/i, 'fabrica', 'Ir a la fábrica', 'Falta la pieza, no la decisión.'],
];
export function stuck(reason: string, screen: string): Advice {
  const f = FIX.find(([re]) => re.test(reason)), key = `fallo:${reason.slice(0, 40)}`;
  if (!f) return { key, text: 'Ya probaste dos veces y la respuesta es la misma. Hoy no sale: seguí con otra cosa y volvemos.' };
  return { key, text: f[3], go: f[1] === screen ? undefined : { screen: f[1], label: f[2] } };
}
const lower = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
export function idle(s: GameState, screen: string, param: string | undefined, seen: string[]): Advice | null {
  const a = attention(s).find((x) => x.weight >= 55 && x.to && !(x.to.screen === screen && (!x.to.id || x.to.id === param)) && !(screen === 'escritorio' && x.mail) && !seen.includes(`punto:${x.key}`));
  // en el correo, con la decisión adelante, lo útil es saber cuánto tiempo queda
  const open = screen === 'correo' ? s.inbox.find((i) => i.id === param && i.choices?.length && !i.chosen) : undefined;
  if (open) return seen.includes(`punto:${open.id}`) ? null : { key: `punto:${open.id}`, text: open.expires && open.expires > s.date ? `Con «${open.subject}» tenés tiempo hasta ${cuando(s.date, open.expires)}. Si querés pensarlo, avanzá y volvés: no se va a ningún lado.` : `«${open.subject}» es para hoy. Las dos listas de abajo de cada opción dicen quién gana y quién pierde.` };
  if (a?.to) return { key: `punto:${a.key}`, text: a.mail ? `Antes de seguir, hay algo esperándote: «${a.title}».` : `Yo miraría esto primero: ${lower(a.title)}. ${a.why}`, go: { screen: a.to.screen, id: a.to.id, label: 'Llevame' } };
  // los tres consejos de cada pantalla, uno por visita larga y ninguno dos veces
  const n = (SCREEN_TIPS[screen] ?? []).findIndex((_, i) => !seen.includes(`pantalla:${screen}${i ? `:${i}` : ''}`)); if (n < 0) return null;
  return { key: `pantalla:${screen}${n ? `:${n}` : ''}`, text: SCREEN_TIPS[screen]![n]! };
}
