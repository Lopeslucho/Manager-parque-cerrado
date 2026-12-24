/** Todas las historias encadenadas. Las lee src/core/mgmt/world/storylines.ts a través de wire.ts. */
import type { StorylineDef } from '../types';
import { GARAJE } from './garaje';
import { PILOTOS } from './pilotos';
import { PODER } from './poder';
import { TECNICA } from './tecnica';

export const STORYLINES: StorylineDef[] = [...GARAJE, ...PILOTOS, ...TECNICA, ...PODER];
