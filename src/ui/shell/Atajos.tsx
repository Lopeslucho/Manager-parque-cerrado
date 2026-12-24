/** Volver, adelante y pantallas fijadas: lo que mirás siempre, a un clic, y nunca perderte después de seguir un nombre. */
import { CIRCUIT_BY_ID } from '@core/data';
import type { GameState } from '@core/types';
import { useHotkeys } from '@app/hotkeys';
import { usePrefs } from '@app/prefs';
import { navigate, step, useRouter, type Route } from '@app/router';
import { useSel } from '@app/store';
import { cx, Icono, sfx, toast, type IconName } from '@ui/kit';
import { screenDef } from '../screens/registry';

const MAX = 6;
/** Sólo se fija el detalle si nombra algo que dura: una persona, un equipo, una pista. Un correo no. */
function detail(s: GameState, param: string | undefined): string | null {
  if (!param) return null;
  const d = s.drivers[param]; if (d) return d.last;
  return s.teams[param]?.name ?? s.staff[param]?.name ?? CIRCUIT_BY_ID[param]?.shortName ?? s.puMakers[param]?.name ?? null;
}
const same = (a: Route, b: Route): boolean => a.screen === b.screen && (a.param ?? '') === (b.param ?? '');
const usePins = (): { route: Route; title: string; icon: IconName }[] => {
  const pins = usePrefs((p) => p.pins);
  return useSel((s) => pins.map((r) => { const def = screenDef(r.screen), name = detail(s, r.param); return { route: r, icon: def?.icon ?? 'estrella', title: name ?? def?.title ?? '' }; }).filter((x, i) => x.title && (!pins[i]!.param || detail(s, pins[i]!.param))), (a, b) => a.length === b.length && a.every((x, i) => x.title === b[i]!.title && same(x.route, b[i]!.route)));
};
/** Lo que se está mirando, listo para fijar. */
function useHere(): { route: Route; pinned: boolean; toggle: () => void } {
  const screen = useRouter((r) => r.screen), param = useRouter((r) => r.param), name = useSel((s) => detail(s, param)), pins = usePrefs((p) => p.pins), route: Route = name ? { screen, param } : { screen }, pinned = pins.some((x) => same(x, route));
  return { route, pinned, toggle: () => {
    sfx('toggle'); const { set } = usePrefs.getState(), title = name ?? screenDef(screen)?.title ?? '';
    if (pinned) { set({ pins: pins.filter((x) => !same(x, route)) }); toast(`${title} ya no está fijada`, { silent: true }); }
    else if (pins.length >= MAX) toast(`Ya tenés ${MAX} pantallas fijadas. Soltá una para sumar otra.`, { tone: 'warn' });
    else { set({ pins: [...pins, route] }); toast(`${title} quedó fijada`, { tone: 'ok', silent: true }); }
  } };
}
export function RailNav() {
  const back = useRouter((r) => r.at > 0), next = useRouter((r) => r.at < r.trail.length - 1), h = useHere();
  useHotkeys([{ k: 'alt+arrowleft', label: 'Volver', group: 'Moverse', run: () => step(-1) }, { k: 'alt+arrowright', label: 'Adelante', group: 'Moverse', run: () => step(1) }, { k: 'p', label: 'Fijar esta pantalla', group: 'Pantalla', run: h.toggle }]);
  return (
    <div className="riel-nav">
      <button type="button" aria-label="Volver" title="Volver (Alt ←)" disabled={!back} onClick={() => { sfx('back'); step(-1); }}><Icono n="atras" size={18} /></button>
      <button type="button" aria-label="Adelante" title="Adelante (Alt →)" disabled={!next} onClick={() => { sfx('tab'); step(1); }}><Icono n="adelante" size={18} /></button>
      <button type="button" aria-pressed={h.pinned} aria-label={h.pinned ? 'Soltar esta pantalla' : 'Fijar esta pantalla'} title={h.pinned ? 'Soltar esta pantalla (P)' : 'Fijar esta pantalla (P)'} className={cx(h.pinned && 'es-fija')} onClick={h.toggle}><Icono n="fijar" size={18} /></button>
    </div>
  );
}
export function Pins({ compact, onGo }: { compact?: boolean; onGo?: () => void }) {
  const l = usePins(), screen = useRouter((r) => r.screen), param = useRouter((r) => r.param);
  if (!l.length) return null;
  return <section className="fijadas" aria-label="Fijadas">{!compact && <h3>Fijadas</h3>}<ul>{l.map((x) => <li key={`${x.route.screen}/${x.route.param ?? ''}`}><button type="button" aria-current={same(x.route, { screen, param }) ? 'page' : undefined} title={compact ? x.title : undefined} onClick={() => { sfx('tab'); onGo?.(); navigate(x.route.screen, x.route.param); }}><Icono n={x.icon} size={17} /><span className="u-corta">{x.title}</span></button></li>)}</ul></section>;
}
export const PinHere = (): React.JSX.Element => { const h = useHere(); return <button type="button" className={cx('fijar-aca', h.pinned && 'es-fija')} aria-pressed={h.pinned} onClick={h.toggle}><Icono n="fijar" size={18} />{h.pinned ? 'Soltar esta pantalla' : 'Fijar esta pantalla'}</button>; };
