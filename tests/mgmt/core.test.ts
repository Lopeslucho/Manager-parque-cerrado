import { describe, expect, it, vi } from 'vitest';
import type { GameState, NewGameOptions, SessionKey } from '../../src/core/types';
import { CIRCUIT_BY_ID, TEAMS } from '../../src/core/data';
import { api, breakParcFerme, quickSession, simulateWeekend } from '../../src/core/mgmt/api';
import { advance, advanceDay } from '../../src/core/mgmt/advance';
import { createSeason } from '../../src/core/mgmt/season';
import { packSave, serialize, unpackSave } from '../../src/core/mgmt/save';
import { SCENARIOS } from '../../src/core/mgmt/scenarios';
import { addDays, diffDays } from '../../src/core/util/dates';
import { findNaN, options, play } from '../../tools/balance/season-report';

vi.setConfig({ testTimeout: 300_000 }); // temporadas enteras: en una máquina cargada tardan
const career = (seed = 1, team = 'williams'): GameState => api.newGame(options(seed, team));
const own: NonNullable<NewGameOptions['newTeam']> = { name: 'Cóndor', fullName: 'Cóndor Grand Prix', shortCode: 'CON', nat: 'AR', base: { city: 'Buenos Aires', country: 'Argentina', lat: -34.6, lon: -58.4 }, colors: { primary: '#0a2a6b', secondary: '#ffffff', accent: '#f2b705', text: '#ffffff' }, livery: 'l1', pu: 'ferrari', budget: 'solid', drivers: null, specialty: 'aero' };
const toWeekend = (s: GameState): void => { for (let i = 0; i < 400 && advance(s, 60).reason !== 'weekend'; i++); };

describe('partida nueva', () => {
  it('arranca el 5 de enero de 2026 con la parrilla real', () => {
    const s = career(); expect(s.date).toBe('2026-01-05'); expect(s.teamOrder).toHaveLength(11); expect(s.season.rounds.length).toBeGreaterThanOrEqual(22); expect(findNaN(s)).toEqual([]);
    for (const id of s.teamOrder) for (const c of s.teams[id]!.cars) expect(s.drivers[c.driverId!]).toBeDefined();
    const seats = s.teamOrder.flatMap(t => s.teams[t]!.drivers); expect(new Set(seats).size).toBe(22); expect(s.teamOrder.filter(t => s.teams[t]!.isPlayer)).toEqual(['williams']);
  });
  it('cada equipo real se puede elegir', () => { for (const t of TEAMS) expect(career(3, t.id).playerTeam).toBe(t.id); });
  it('equipo propio: 24 autos, plantel completo y siete eliminados por tanda', () => {
    const s = api.newGame(options(4, 'williams', { mode: 'newTeam', newTeam: own })), t = s.teams[s.playerTeam]!; expect(s.teamOrder).toHaveLength(12); expect(t.name).toBe('Cóndor'); expect(new Set(s.teamOrder.flatMap(x => s.teams[x]!.drivers)).size).toBe(24); expect(t.staff.length).toBeGreaterThanOrEqual(10);
    toWeekend(s); expect(api.startWeekend(s).ok).toBe(true); const cfg = api.buildSession(s, 'Q', null as never); expect(cfg.entries).toHaveLength(24); expect(cfg.rules.qualiSegments.map(q => q.advance).slice(0, 2)).toEqual([17, 10]);
    simulateWeekend(s); expect(s.season.rounds[0]!.results.RACE!.classification).toHaveLength(24); expect(findNaN(s)).toEqual([]);
  });
});

describe('fin de semana', () => {
  it('respeta etapas, puntos, parque cerrado y devoluciones', () => {
    const s = career(5); toWeekend(s); expect(advanceDay(s)?.reason).toBe('weekend'); api.startWeekend(s); const w = s.weekend!, r = s.season.rounds[0]!; expect(w.sessions).toEqual(r.sprint ? ['FP1', 'SQ', 'SPRINT', 'Q', 'RACE'] : ['FP1', 'FP2', 'FP3', 'Q', 'RACE']);
    const run = (k: SessionKey): void => api.applySession(s, quickSession(api.buildSession(s, k, null as never)));
    for (const k of w.sessions.slice(0, 3)) run(k); expect(api.setSetup(s, 0, { frontWing: 61 }).ok).toBe(true); expect(s.teams.williams!.cars[0].tyreSets.filter(x => x.returned)).toHaveLength(6);
    run('Q'); expect(w.parcFerme).toBe(true); expect(api.setSetup(s, 0, { frontWing: 40 }).ok).toBe(false); expect(breakParcFerme(s, 0).ok).toBe(true); expect(api.setSetup(s, 0, { frontWing: 40 }).ok).toBe(true);
    const cfg = api.buildSession(s, 'RACE', null as never), me = cfg.entries.find(e => e.teamId === 'williams' && e.idx % 2 === 0)!; expect(me.pitLaneStart).toBe(true); expect(cfg.entries.map(e => e.gridPos).filter(Boolean).sort((a, b) => a! - b!)).toEqual(cfg.entries.filter(e => !e.pitLaneStart).map((_, i) => i + 1));
    run('RACE'); const cls = r.results.RACE!.classification; expect(cls.reduce((a, c) => a + c.points, 0)).toBe(101); expect(w.stage).toBe('debrief'); expect(w.provisional?.docs.length).toBeGreaterThan(2);
    const why = api.explainRound(s, r.round); expect(why.length).toBeGreaterThan(0); expect(why.length).toBeLessThanOrEqual(3); expect(why.every(x => x.places !== undefined || x.seconds !== undefined)).toBe(true);
    api.finishWeekend(s); expect(s.weekend).toBeNull(); expect(r.status).toBe('done'); expect(s.season.current).toBe(1); expect(s.date).toBe(r.dates[1]);
  });
  it('la distancia de carrera supera la reglamentaria', () => { const s = career(6); toWeekend(s); api.startWeekend(s); const c = api.buildSession(s, 'RACE', null as never), km = (c.laps! * c.circuit.lengthM) / 1000; expect(km).toBeGreaterThan(300); expect(km).toBeLessThan(320); });
  it('simulacro y autopsia no tocan la partida', () => {
    const s = career(7); toWeekend(s); simulateWeekend(s); const before = serialize(s), d = api.buildDrill(s, null as never); expect(d.laps).toBe(12); expect(d.drill?.forceScLap).toBeGreaterThanOrEqual(4);
    const a = api.autopsy(s, 1, 0, { pitLap: 22, set: 'H1' }, null as never); expect(a.samples).toHaveLength(12); expect(a.pos[0]).toBeLessThanOrEqual(a.likely); expect(a.pos[1]).toBeGreaterThanOrEqual(a.likely); expect(serialize(s)).toBe(before);
  });
});

describe('calendario y paso del tiempo', () => {
  it('tests: dos tandas de tres días en 2026 y una sola de cuatro desde 2027', () => {
    const s = career(8), dias = (y: number): string[] => createSeason(s, y, s.season.rounds.map(r => ({ ...r, dates: r.dates.map(d => d.replace('2026', String(y))) as typeof r.dates }))).testing.days.map(d => d.date);
    expect(dias(2026)).toHaveLength(6); const d = dias(2027), first = s.season.rounds[0]!.dates[0].replace('2026', '2027');
    expect(d).toHaveLength(4); expect(diffDays(d[0]!, d[3]!)).toBe(3); expect(d[0]! >= '2027-02-01').toBe(true); expect(diffDays(d[3]!, first)).toBeGreaterThanOrEqual(7);
  });
  it('una temporada completa: calendario siguiente, receso, tests y archivo', () => {
    const s = career(8); let shut = 0, tests = 0, prev = ''; const cal: string[] = [];
    while (s.year === 2026) { const x = advance(s, 1); if (x.reason === 'weekend') simulateWeekend(s); if (x.reason === 'testing') tests++; if (s.season.phase === 'summerBreak' && s.date !== prev) shut++; prev = s.date; if (typeof s.flags['core:nextCal'] === 'string' && !cal.length) cal.push(s.date); }
    expect(tests).toBe(2); expect(shut).toBeGreaterThanOrEqual(13); expect(shut).toBeLessThanOrEqual(14); expect(cal[0]!.slice(5) >= '09-15' && cal[0]!.slice(5) <= '09-20').toBe(true); expect(s.archive).toHaveLength(1); expect(s.archive[0]!.rounds.length).toBe(24); expect(s.season.year).toBe(2027); expect(s.season.rounds.every(r => r.dates[0].startsWith('2027'))).toBe(true); expect(findNaN(s)).toEqual([]);
    for (const id of s.teamOrder) expect(s.teams[id]!.history.at(-1)!.year).toBe(2026);
  });
  it('misma semilla, misma historia; guardar y cargar no la cambia', () => {
    const a = career(9), b = career(9); expect(serialize(a)).toBe(serialize(b));
    toWeekend(a); toWeekend(b); simulateWeekend(a); simulateWeekend(b); expect(serialize(a)).toBe(serialize(b));
    const c = unpackSave(packSave(a)); for (const s of [a, c]) { toWeekend(s); simulateWeekend(s); } expect(c.season.drivers.map(d => `${d.id}${d.points}`)).toEqual(a.season.drivers.map(d => `${d.id}${d.points}`));
  });
  it('sin equipo el campeonato sigue solo', () => { const s = career(10); advance(s, 5); expect(api.resign(s).ok).toBe(true); expect(s.manager.unemployed).toBe(true); for (let i = 0; i < 200; i++) advanceDay(s); expect(s.season.current).toBeGreaterThan(6); expect(s.teams.williams!.isPlayer).toBe(false); });
  it('los calendarios generados no se pisan', () => {
    const s = career(11); play(s, 2030); const l = s.season.rounds; l.forEach((r, i) => { expect(CIRCUIT_BY_ID[r.circuit]).toBeDefined(); if (i) expect(diffDays(l[i - 1]!.dates[1], r.dates[0])).toBeGreaterThanOrEqual(4); expect(addDays(r.dates[0], 2)).toBe(r.dates[1]); }); expect(new Set(l.map(r => r.circuit)).size).toBe(l.length); expect(l.length).toBeGreaterThanOrEqual(22);
  });
});

describe('desafíos', () => {
  it('todos arrancan, corren y se resuelven o siguen activos', () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(10); expect(new Set(SCENARIOS.map(x => x.id)).size).toBe(SCENARIOS.length);
    for (const d of SCENARIOS) { const s = api.newGame(options(12, d.team, { mode: 'scenario', scenarioId: d.id })); expect(s.playerTeam).toBe(d.team); expect(s.scenario!.goals.every(g => Number.isFinite(g.progress))).toBe(true); toWeekend(s); simulateWeekend(s); expect(findNaN(s)).toEqual([]); }
    // el de plazo más corto se juega hasta el veredicto
    const s = api.newGame(options(12, 'racingbulls', { mode: 'scenario', scenarioId: 'ano-del-diluvio' })); play(s, 2027); expect(s.scenario!.status).not.toBe('active');
  });
  it('Buenos Aires está en el calendario 2027 del desafío', () => { const s = api.newGame(options(13, 'alpine', { mode: 'scenario', scenarioId: 'buenos-aires' })); play(s, 2028); expect(s.archive[1]!.rounds.some(r => r.circuit === 'buenos-aires')).toBe(true); expect(s.season.rounds.some(r => r.circuit === 'buenos-aires')).toBe(true); });
});
