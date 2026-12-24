import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/core/types';
import { advance } from '../../src/core/mgmt/advance';
import { allTeams, player } from '../../src/core/mgmt/common';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { newGame } from '../../src/core/mgmt/newgame';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { hasSeat, isRaceRole, superLicenceOk } from '../../src/core/mgmt/people/model';
import { peopleApi, sessionDriver } from '../../src/core/mgmt/people';

/** Una temporada entera con el jugador mirando: las reglas del mercado y las butacas tienen que sostenerse solas. */
describe('un año completo de mercado', () => {
  const s: GameState = newGame({ mode: 'career', seed: 11, saveName: 't', createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'engineer' }, team: 'haas', settings: defaultSettings() });
  const signed = new Map(allTeams(s).filter(t => !t.isPlayer).flatMap(t => t.drivers.map(d => [d!, { team: t.id, until: s.drivers[d!]!.contract!.until }] as const))), problems: string[] = [];
  let guard = 0; while (s.year === 2026 && guard++ < 900) {
    const x = advance(s, 1); if (x.reason === 'weekend') simulateWeekend(s);
    for (const t of allTeams(s)) { if (t.drivers.includes(null) || t.cars.some(c => !c.driverId)) problems.push(`${s.date} ${t.id} sin piloto`); if (t.cars[0].driverId === t.cars[1].driverId) problems.push(`${s.date} ${t.id} repetido`); }
    const cars = allTeams(s).flatMap(t => t.cars.map(c => c.driverId)); if (new Set(cars).size !== cars.length) problems.push(`${s.date} piloto en dos autos`);
    for (const n of s.market.negotiations) if (!Number.isFinite(n.patience) || !Number.isFinite(n.mood)) problems.push('NaN');
  }
  it('nunca hubo una butaca vacía ni un piloto en dos autos', () => { expect(problems.slice(0, 5)).toEqual([]); });
  it('los 22 titulares de 2027 tienen contrato vigente, superlicencia y equipo coherente', () => {
    expect(s.year).toBe(2027); for (const t of allTeams(s)) for (const id of t.drivers) { const d = s.drivers[id!]!; expect(d.contract?.team, d.id).toBe(t.id); expect(isRaceRole(d.contract!.role)).toBe(true); expect(d.contract!.until).toBeGreaterThanOrEqual(2027); expect(superLicenceOk(d, 2027).ok, d.id).toBe(true); }
  });
  it('quien tenía contrato para 2027 sigue en su equipo, salvo que se haya pagado la salida, usado una cláusula o retirado', () => {
    for (const [id, c] of signed) { if (c.until < 2027) continue; const d = s.drivers[id]!; if (d.contract?.team === c.team || d.series === 'RETIRED') continue; expect(s.market.transferLog.some(m => m.who === id && ['sign', 'release', 'loan', 'retire', 'swap'].includes(m.kind)), id).toBe(true); }
  });
  it('F2 y F3 corrieron todo, y la moral se mueve pero no se va a los extremos', () => {
    expect(s.drivers[String(s.flags['people:champ:F2:2026'])]).toBeDefined(); expect(s.juniors.year).toBe(2027); const m = allTeams(s).flatMap(t => t.drivers).map(d => s.drivers[d!]!.morale); expect(Math.max(...m)).toBeLessThan(100); expect(Math.min(...m)).toBeGreaterThan(5); expect(Math.max(...m) - Math.min(...m)).toBeGreaterThan(8);
  });
  it('la moral sola nunca vale más de 0,15 s por vuelta', () => {
    const id = player(s).drivers[0]!, d = s.drivers[id]!, was = d.morale, at = (v: number): number => { d.morale = v; const a = sessionDriver(s, id, 'RACE').attrs; return a.racePace * 0.6 + a.tyreMgmt * 0.12 + a.consistency * 0.14 + a.energyMgmt * 0.14; }, mid = at(62); expect(Math.abs(at(100) - mid) * 0.065).toBeLessThanOrEqual(0.15); expect(Math.abs(at(0) - mid) * 0.065).toBeLessThanOrEqual(0.15); d.morale = was;
  });
  it('el mercado del jugador ofrece opciones reales', () => { const l = peopleApi.marketDrivers(s, { free: true }); expect(l.length).toBeGreaterThan(8); expect(l.every(x => x.askSalaryM > 0 && x.interest >= 0 && x.interest <= 100)).toBe(true); expect(l.some(x => !hasSeat(s, x.driver.id))).toBe(true); });
}, 120000);
