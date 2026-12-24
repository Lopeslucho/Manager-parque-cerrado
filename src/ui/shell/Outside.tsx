/** Marco de las pantallas que se abren sin partida (guardadas, opciones, desafíos, créditos): sólo el nombre del juego y cómo volver. */
import type { ComponentType, ReactNode } from 'react';
import { useHotkeys } from '@app/hotkeys';
import { navigate } from '@app/router';
import { useApp } from '@app/store';
import { Icono, sfx } from '@ui/kit';

function Frame({ children, playing }: { children: ReactNode; playing: boolean }) {
  const back = (): void => { sfx('back'); navigate(playing ? 'escritorio' : 'titulo'); };
  useHotkeys([{ k: 'escape', label: 'Volver', group: 'Moverse', run: back }]);
  return (
    <div className="fuera">
      <header><button type="button" onClick={back}><Icono n="atras" size={18} /><span>{playing ? 'Volver al juego' : 'Menú'}</span></button><b aria-hidden>Parque Cerrado</b></header>
      <main id="contenido">{children}</main>
    </div>
  );
}
/** Envuelve una pantalla que también se abre sin partida. Con partida abierta ya la enmarca el riel, salvo las que van a pantalla entera (`full`). */
export const outside = <P extends object>(C: ComponentType<P>, full = false): ComponentType<P> => function Afuera(p: P) {
  const playing = useApp((s) => !!s.game);
  return playing && !full ? <C {...p} /> : <Frame playing={playing}><C {...p} /></Frame>;
};
