/** Módulo hoja: funciones que se completan al cargar otros archivos, para que los ganchos no armen ciclos de importación. */
import type { Actors } from '../../../content/types';
import type { GameState } from '../../types';

/** Se completan desde storylines.ts y press.ts al cargarse. */
export const late: { startStory: ((s: GameState, id: string, a?: Actors) => boolean) | null; endStory: ((s: GameState, id: string) => void) | null; openPress: ((s: GameState, ctx: 'crisis') => boolean) | null } = { startStory: null, endStory: null, openPress: null };
