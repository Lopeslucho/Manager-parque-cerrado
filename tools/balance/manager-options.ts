/** Partida de carrera para medir: todo delegado y resuelto por las áreas. `nt` = presupuesto del equipo propio nuevo ('' si no hay). */
import type { NewGameOptions } from '../../src/core/types';
import { defaultSettings } from '../../src/core/mgmt/defaults';
export function careerOptions(seed: number, team: string, nt = ''): NewGameOptions {
  const settings = defaultSettings(); for (const a of Object.values(settings.delegate)) { a.mode = 'resolve'; delete a.maxM; delete a.notIf; }
  const base: NewGameOptions = { mode: 'career', seed, saveName: `n${seed}`, createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'business' }, team, settings };
  return nt ? { ...base, mode: 'newTeam', newTeam: { name: 'Pampa', fullName: 'Pampa Racing F1', shortCode: 'PAM', nat: 'AR', base: { city: 'Buenos Aires', country: 'Argentina', lat: -34.6, lon: -58.4 }, colors: { primary: '#1c4ba0', secondary: '#ffffff', accent: '#f2b632', text: '#ffffff' }, livery: 'l1', pu: 'honda', budget: nt as 'solid', drivers: null, specialty: 'operations' } } : base;
}
