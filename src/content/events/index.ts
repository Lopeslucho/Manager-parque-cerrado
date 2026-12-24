/** Sucesos sueltos. Los lee src/core/mgmt/world/events.ts a través de wire.ts. */
import type { EventDef } from '../types';
import { FABRICA } from './fabrica';
import { PILOTOS } from './pilotos';

export const EVENTS: EventDef[] = [...FABRICA, ...PILOTOS];
