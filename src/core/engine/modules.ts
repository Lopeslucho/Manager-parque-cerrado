/** Módulos que usa el motor en el juego. Los reemplazos de stubs.ts quedan para pruebas de física. */
import type { EngineModules } from './internal';
import { createPlanner } from './planner';
import { createRaceControl } from './racecontrol';
import { createSetupModel } from './setup';
import { createBrain } from './strategy';
import { createWeather } from './weather';

export const defaultModules: EngineModules = { weather: createWeather, control: createRaceControl, setup: createSetupModel, brain: createBrain, planner: createPlanner };
