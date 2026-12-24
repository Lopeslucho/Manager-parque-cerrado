/** Marco de las pantallas que se abren sin partida (guardadas, opciones, desafíos, créditos): sólo el nombre del juego y cómo volver. */
import type { ReactNode } from 'react';
import { useHotkeys } from '@app/hotkeys';
import { navigate } from '@app/router';
import { Icono, sfx } from '@ui/kit';

export function Outside({ children, playing }: { children: ReactNode; playing: boolean }) {
  const back = (): void => { sfx('back'); navigate(playing ? 'escritorio' : 'titulo'); };
  useHotkeys([{ k: 'escape', label: 'Volver', group: 'Moverse', run: back }]);
  return (
    <div className="fuera">
      <header><button type="button" onClick={back}><Icono n="atras" size={18} /><span>{playing ? 'Volver al juego' : 'Menú'}</span></button><b aria-hidden>Parque Cerrado</b></header>
      <main id="contenido">{children}</main>
    </div>
  );
}
