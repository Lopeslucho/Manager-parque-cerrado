/** Los doce primeros pasos. Una franja arriba del contenido: lo corre, nunca lo tapa. Se saltea con un toque y se retoma desde Ayuda. */
import { useEffect, useState } from 'react';
import type { GameState } from '@core/types';
import { usePrefs } from '@app/prefs';
import { navigate, useRouter } from '@app/router';
import { useSel } from '@app/store';
import { Button, cx, Icono, IconButton, PersonAvatar, sfx, toast, useMobile } from '@ui/kit';
import { VOICE_NAMES } from '../../content/cast';
import { ONBOARDING } from '../../content/help';

const N = ONBOARDING.length, raced = (s: GameState): boolean => s.season.year > 2026 || s.season.rounds.some((r) => r.results.RACE), ran = (s: GameState, k: 'FP1' | 'Q' | 'RACE'): boolean => s.season.rounds.some((r) => r.results[k]);
/** lo que se cumple solo porque ya lo hiciste; lo demás se cumple mirándolo */
const HECHO: Record<string, (s: GameState) => boolean> = {
  proyecto: (s) => s.teams[s.playerTeam]!.projects.some((p) => p.stage !== 'done'), agenda: (s) => s.agenda.log.length + s.agenda.planned.length > 0, correo: (s) => s.inbox.some((m) => m.chosen), avanzar: (s) => s.date > `${s.season.year}-01-12`,
  practica: (s) => ran(s, 'FP1'), plan: (s) => ran(s, 'Q'), carrera: (s) => ran(s, 'RACE'), informe: (s) => s.season.year > 2026 || s.season.rounds.filter((r) => r.results.RACE).length > 1, // si no la cerró, la guía no se queda todo el año
};
/** los que recién se pueden hacer cuando llega la fecha */
const ESPERA: Record<string, (s: GameState) => string | null> = {
  practica: (s) => (s.weekend ? null : 'Sigue en la primera práctica. Mientras tanto, armá la pretemporada a tu manera.'), plan: (s) => (s.weekend ? null : 'Sigue antes de la clasificación, cuando se arma el plan.'), carrera: (s) => (s.weekend ? null : 'Sigue el domingo de la carrera.'), informe: (s) => (raced(s) ? null : 'Falta el último paso: el informe, después de la bandera.'),
};
export function Primeros() {
  const { guia, set } = usePrefs(), on = useSel((s) => s.settings.rookieHelp && s.mode !== 'scenario' && !s.manager.unemployed), screen = useRouter((r) => r.screen), [elegida, setCorta] = useState<boolean | null>(null), mobile = useMobile();
  const auto = useSel((s) => ONBOARDING.filter((p) => HECHO[p.id]?.(s)).map((p) => p.id).join()), late = useSel(raced), who = useSel((s) => s.voices?.find((v) => v.role === 'cabinet')?.name ?? VOICE_NAMES.cabinet[0]!);
  const live = on && !guia.off && (guia.done.length > 0 || !late), mark = (id: string): void => { const g = usePrefs.getState().guia; if (!g.done.includes(id)) set({ guia: { ...g, done: [...g.done, id] } }); };
  useEffect(() => { if (live) for (const id of auto.split(',')) if (id) mark(id); }, [auto, live]);
  const p = ONBOARDING.find((x) => !guia.done.includes(x.id)), wait = useSel((s) => (p ? (ESPERA[p.id]?.(s) ?? null) : null)), here = !!p && p.screen === screen && p.id !== 'avanzar', n = guia.done.length;
  if (!live || !p || screen === 'opciones') return null;
  const off = (): void => { set({ guia: { ...guia, off: true } }); toast('Guía salteada. La retomás cuando quieras desde Ayuda.'); }, next = (): void => { sfx('tab'); mark(p.id); if (n + 1 >= N) toast('Listo, ya viste todo. Lo demás se aprende perdiendo.', { tone: 'ok' }); };
  // en el celular ocupa un tercio de la pantalla: fuera del escritorio y de la pantalla del paso queda en una línea
  const corta = elegida ?? (mobile && !here && screen !== 'escritorio'), thin = corta || !!wait;
  return (
    <aside className={cx('primeros', thin && 'es-corta')} aria-label="Primeros pasos">
      {!thin && <PersonAvatar name={who} size={44} headset={false} />}
      <div className="u-crece">
        <p className="primeros-n"><span className="primeros-via" aria-hidden>{ONBOARDING.map((x) => <i key={x.id} className={cx(guia.done.includes(x.id) && 'es-ya', x === p && 'es-va')} />)}</span>Paso {ONBOARDING.indexOf(p) + 1} de {N}{thin && <b>{wait ?? p.title}</b>}</p>
        {!thin && <><h2>{p.title}</h2><p>{p.text}</p></>}
      </div>
      <div className="primeros-acc">
        {!thin && (here ? <Button kind="primary" size="s" onClick={next}>{n + 1 >= N ? 'Terminar' : 'Entendido, sigo'}</Button> : p.id === 'avanzar' ? null : <Button kind="primary" size="s" onClick={() => navigate(p.screen)}>{p.label}</Button>)}
        {!thin && <button type="button" onClick={off}>Saltear la guía</button>}
      </div>
      {wait ? <IconButton icon="cerrar" size="s" label="Saltear la guía" onClick={off} /> : <button type="button" className="btn-ic btn-ic-s" aria-expanded={!corta} aria-label={corta ? 'Mostrar el paso' : 'Achicar la guía'} onClick={() => setCorta(!corta)}><Icono n={corta ? 'abajo' : 'arriba'} size={18} /></button>}
    </aside>
  );
}
