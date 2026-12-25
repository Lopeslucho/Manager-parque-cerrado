/** Sucesos sueltos. Los lee src/core/mgmt/world/events.ts a través de wire.ts. */
import type { EventDef } from '../types';
import { ACADEMIA } from './academia';
import { AFICION } from './aficion';
import { CAMINOS } from './caminos';
import { DINERO } from './dinero';
import { FABRICA } from './fabrica';
import { FIA_Y_RIVALES } from './fia';
import { GENTE } from './gente';
import { PILOTOS } from './pilotos';

export const EVENTS: EventDef[] = [...FABRICA, ...PILOTOS, ...GENTE, ...CAMINOS, ...DINERO, ...FIA_Y_RIVALES, ...AFICION, ...ACADEMIA];
