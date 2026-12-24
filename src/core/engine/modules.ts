/** Módulos que usa el motor en el juego. Los reemplazos de stubs.ts quedan para pruebas de física. */
import type { EngineModules } from './internal';
import { createRaceControl } from './racecontrol';
import { createSetupModel } from './setup';
import { createBrain } from './strategy';
import { stubModules } from './stubs';
import { createWeather } from './weather';

export const defaultModules: EngineModules = { ...stubModules, weather: createWeather, control: createRaceControl, setup: createSetupModel, brain: createBrain };
