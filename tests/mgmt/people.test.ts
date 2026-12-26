import { describe, expect, it } from 'vitest';
import type { DriverId, GameState } from '../../src/core/types';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { newGame } from '../../src/core/mgmt/newgame';
import { allTeams, player } from '../../src/core/mgmt/common';
import { addDays, diffDays } from '../../src/core/util/dates';
import { Rng } from '../../src/core/util/rng';
import * as people from '../../src/core/mgmt/people';
import { contractIn, hasSeat, overall, superLicenceOk } from '../../src/core/mgmt/people/model';
import { sampleStop } from '../../src/core/mgmt/people/pit';
import { commitmentsWeek } from '../../src/core/mgmt/people/commitments';
import { negotiationsDay } from '../../src/core/mgmt/people/negotiation';
import { hireStaff, roleStaff, staffDay } from '../../src/core/mgmt/people/staff';
import { visibleAttrs } from '../../src/core/mgmt/people/scouting';
import { juniorsSeasonEnd, juniorsSeasonStart } from '../../src/core/mgmt/people/juniors';
import { recordOverride, wallDistrust } from '../../src/core/mgmt/people/dynamics';

const api = people.peopleApi;
const base = newGame({ mode: 'career', seed: 7, saveName: 't', createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'engineer' }, team: 'williams', settings: defaultSettings() });
const game = (): GameState => { const s = structuredClone(base); s.teams[s.playerTeam]!.finance.cashM = 200; return s; };
const seats = (s: GameState): DriverId[] => allTeams(s).flatMap(t => t.drivers).filter((x): x is string => !!x);
const reply = (s: GameState, id: string): void => { for (let i = 0; i < 5 && s.market.negotiations.find(n => n.id === id)?.replyOn; i++) { s.date = addDays(s.date, 1); negotiationsDay(s); } };
/** Un piloto con contrato que vence este año en otro equipo y con interés suficiente. */
const target = (s: GameState): DriverId => api.marketDrivers(s, {}).find(x => hasSeat(s, x.driver.id) && x.driver.contract!.until === s.year && x.driver.contract!.team !== s.playerTeam && x.interest > 40)!.driver.id;
const freeSeat = (s: GameState): void => { const t = player(s); for (const id of t.drivers) s.drivers[id!]!.contract!.until = s.year; };

describe('arranque', () => {
  it('ningún equipo queda sin gente ni sin pilotos, y las categorías menores están completas', () => {
    const s = game(); for (const t of allTeams(s)) {
      expect(new Set(t.drivers).size).toBe(2); expect(t.drivers).not.toContain(null); for (const d of t.drivers) expect(roleStaff(s, t.id, 'raceEngineer').filter(p => p.engineerOf === d)).toHaveLength(1);
      for (const role of ['technicalDirector', 'headStrategy', 'pitCrewChief', 'sportingDirector'] as const) expect(roleStaff(s, t.id, role).length).toBeGreaterThan(0);
    }
    expect(s.juniors.f2.teams.flatMap(t => t.drivers)).toHaveLength(22); expect(s.juniors.f3.teams.flatMap(t => t.drivers)).toHaveLength(30); for (const id of seats(s)) expect(superLicenceOk(s.drivers[id]!, 2026).ok).toBe(true);
  });
  it('dos partidas con la misma semilla son idénticas', () => {
    const o = { mode: 'career' as const, seed: 7, saveName: 't', createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'engineer' as const }, team: 'williams', settings: defaultSettings() }; expect(JSON.stringify(newGame(o))).toBe(JSON.stringify(base));
  });
});

describe('negociación', () => {
  it('lo que pide se acepta, y al firmar queda el contrato para el año próximo', () => {
    const s = game(); freeSeat(s); const id = target(s), r = api.openNegotiation(s, 'driver', id, 2027, 'equal'); expect(r.ok).toBe(true); if (!r.ok) return; const n = s.market.negotiations[0]!;
    expect(api.offer(s, r.value, { ...n.ask }).ok).toBe(true); expect(n.replyOn).toBeDefined(); reply(s, r.value); expect(n.status).toBe('agreed');
    expect(api.closeNegotiation(s, r.value, true).ok).toBe(true); expect(s.drivers[id]!.nextContract).toMatchObject({ team: 'williams', from: 2027, salaryM: n.ask.salaryM }); expect(s.drivers[id]!.contract!.team).not.toBe('williams'); expect(s.decisions.some(d => d.kind === 'signing')).toBe(true);
  });
  it('una oferta ridícula gasta la paciencia hasta cortar la charla', () => {
    const s = game(); freeSeat(s); const id = target(s), r = api.openNegotiation(s, 'driver', id, 2027, 'equal'); if (!r.ok) throw new Error(r.reason); const n = s.market.negotiations[0]!, p = n.patience;
    for (let i = 0; i < 6 && n.status === 'open'; i++) { api.offer(s, r.value, { salaryM: 0.2, years: 1, role: 'second' }); reply(s, r.value); } expect(n.patience).toBeLessThan(p); expect(n.status).toBe('broken'); expect(api.openNegotiation(s, 'driver', id, 2027, 'equal').ok).toBe(false);
  });
  it('la lectura previa ordena bien las ofertas y dice qué falta', () => {
    const s = game(); freeSeat(s); s.manager.skills.negotiation = 95; const id = target(s), r = api.openNegotiation(s, 'driver', id, 2027, 'equal'); if (!r.ok) throw new Error(r.reason); const n = s.market.negotiations[0]!, order = ['insult', 'far', 'close', 'likely'];
    const low = api.offerReading(s, r.value, { salaryM: 0.2, years: 1, role: 'second' }), high = api.offerReading(s, r.value, { ...n.ask }); expect(high.band).toBe('likely'); expect(order.indexOf(low.band)).toBeLessThan(order.indexOf(high.band)); expect(low.missing[0]!.key).toBe('salaryM'); expect(high.missing).toHaveLength(0); expect(api.offerReading(s, r.value, { ...n.ask })).toEqual(high);
  });
  it('sin superlicencia no hay butaca, y con dos titulares firmados tampoco', () => {
    const s = game(), kid = s.juniors.f3.teams.flatMap(t => t.drivers).find(x => !superLicenceOk(s.drivers[x]!, 2026).ok)!; expect(api.openNegotiation(s, 'driver', kid, 2026, 'equal').ok).toBe(false);
    for (const id of player(s).drivers) s.drivers[id!]!.contract!.until = 2028; const r = api.openNegotiation(s, 'driver', target(s), 2027, 'equal'); expect(r.ok).toBe(false);
  });
  it('echarse atrás después de un acuerdo cuesta palabra y rencor', () => {
    const s = game(); freeSeat(s); const id = target(s), r = api.openNegotiation(s, 'driver', id, 2027, 'equal'); if (!r.ok) throw new Error(r.reason); api.offer(s, r.value, { ...s.market.negotiations[0]!.ask }); reply(s, r.value); api.closeNegotiation(s, r.value, false);
    expect(Number(s.flags['people:wordBroken'])).toBeGreaterThan(0); expect(Number(s.flags[`people:grudge:${id}:williams`])).toBeGreaterThan(0);
  });
});

describe('compromisos', () => {
  it('avisa al menos tres semanas antes y, si no se cumple, queda roto y duele', () => {
    const s = game(), id = player(s).drivers[0]!, d = s.drivers[id]!; d.contract!.role = 'equal'; d.contract!.until = 2028; const c = people.makePromise(s, id, 'fp1', 2026)!; s.date = '2026-11-30'; for (let i = 0; i < 6; i++) { commitmentsWeek(s); if (c.warned) break; s.date = addDays(s.date, 7); }
    expect(c.warned).toBe(true); expect(diffDays(s.date, c.due)).toBeGreaterThanOrEqual(21); const m = d.morale, rel = d.relTeam; s.date = c.due; commitmentsWeek(s); expect(c.status).toBe('broken'); expect(d.morale).toBeLessThan(m); expect(d.relTeam).toBeLessThan(rel);
  });
  it('con una causa ajena se renegocia casi gratis', () => {
    const s = game(), id = player(s).drivers[0]!, d = s.drivers[id]!, c = people.makePromise(s, id, 'topCar', 2026, 1)!; d.injury = { until: '2026-12-01', desc: 'x', severity: 1 }; const m = d.morale; expect(people.renegotiateCommitment(s, c.id).ok).toBe(true); expect(c.status).toBe('renegotiated'); expect(m - d.morale).toBeLessThan(3); expect(s.commitments.at(-1)!.due.startsWith('2027')).toBe(true);
  });
});

describe('boxes', () => {
  it('las paradas buenas caen en 2,0-2,6 s y los errores en 4-20 s', () => {
    const s = game(), g = new Rng(3), of = (id: string): number[] => Array.from({ length: 4000 }, () => sampleStop(g, people.crewFor(s, id))).sort((a, b) => a - b), best = allTeams(s).slice().sort((a, b) => b.pit.skill - a.pit.skill), top = of(best[0]!.id), last = of(best.at(-1)!.id);
    expect(top[2000]).toBeGreaterThan(2); expect(top[2000]).toBeLessThan(2.5); expect(top[0]).toBeGreaterThanOrEqual(1.8); expect(last[2000]).toBeGreaterThan(top[2000]!); const bad = top.filter(x => x > 3.5); expect(bad.length / 4000).toBeGreaterThan(0.02); expect(bad.length / 4000).toBeLessThan(0.12); expect(Math.max(...top)).toBeLessThan(22);
  });
  it('la cuadrilla es una sola, tiene nombres, no cambia al mirarla y se renueva de a poco', () => {
    const s = game(), a = api.pitCrews(s, 'williams'); expect(a).toHaveLength(1); expect(api.pitCrews(s, 'williams')).toEqual(a); s.year = 2027; const b = api.pitCrews(s, 'williams'); for (const c of [0] as const) expect(b[c]!.people.filter((p, i) => p.name !== a[c]!.people[i]!.name).length).toBeLessThanOrEqual(1);
  });
});

describe('staff', () => {
  it('sacarle gente a un rival obliga a un receso de 6 a 12 meses y deja la vacante', () => {
    const s = game(), p = roleStaff(s, 'mercedes', 'headAero')[0]!, eff = people.staffEffect(s, 'mercedes', 'headAero'); hireStaff(s, p, 'williams', { salaryM: 3, years: 3, role: 'headAero' }); const days = diffDays(s.date, p.next!.from); expect(days).toBeGreaterThanOrEqual(180); expect(days).toBeLessThanOrEqual(366);
    expect(people.staffEffect(s, 'mercedes', 'headAero')).toBeLessThan(eff); s.date = p.next!.from; staffDay(s); expect(p.team).toBe('williams'); expect(roleStaff(s, 'williams', 'headAero')).toHaveLength(1);
  });
  it('la promoción interna sólo cubre vacantes', () => {
    const s = game(); expect(api.promoteStaff(s, 'headStrategy').ok).toBe(false); expect(api.releaseStaff(s, roleStaff(s, 'williams', 'headStrategy')[0]!.id).ok).toBe(true); expect(api.promoteStaff(s, 'headStrategy').ok).toBe(true); expect(roleStaff(s, 'williams', 'headStrategy')).toHaveLength(1);
  });
});

describe('información imperfecta', () => {
  it('el rango se achica al ojear, contiene el valor real y el propio se conoce casi exacto', () => {
    const s = game(), id = s.juniors.f3.teams[0]!.drivers[0]!, d = s.drivers[id]!; d.academy = undefined; d.contract = undefined; d.scouted = 0.1; const w = (): number => { const v = visibleAttrs(s, id).overall; expect(v[0]).toBeLessThanOrEqual(Math.ceil(overall(d))); expect(v[1]).toBeGreaterThanOrEqual(Math.floor(overall(d))); return v[1] - v[0]; }; const a = w(); d.scouted = 0.85; expect(w()).toBeLessThan(a);
    const own = visibleAttrs(s, player(s).drivers[0]!).attrs.pace!; expect(own[1] - own[0]).toBeLessThanOrEqual(2);
  });
});

describe('convivencia y muro', () => {
  const rules = { pitPriority: 'ahead', swapBackAfterBadStop: true, racing: 'noContact', newParts: 'ahead' } as const;
  it('firmar en pretemporada es gratis; cambiar con el año empezado, no', () => {
    const s = game(), t = player(s), id = t.drivers[0]!; for (const x of t.drivers) s.drivers[x!]!.contract!.role = 'equal'; expect(api.setHouseRules(s, { ...rules, pitPriority: 'first' }).ok).toBe(false); const m = s.drivers[id]!.morale; expect(api.setHouseRules(s, rules).ok).toBe(true); expect(s.drivers[id]!.morale).toBeGreaterThanOrEqual(m);
    s.season.rounds[0]!.status = 'done'; const m2 = s.drivers[id]!.morale; expect(api.setHouseRules(s, { ...rules, racing: 'free' }).ok).toBe(true); expect(s.drivers[id]!.morale).toBeLessThan(m2);
  });
  it('romper reglas calienta el duelo más que no tenerlas', () => {
    const s = game(), t = player(s), [a, b] = t.drivers as [string, string]; delete t.houseRules; const none = people.duelHeat(s, t.id); api.setHouseRules(s, rules); expect(people.duelHeat(s, t.id)).toBeLessThan(none); people.breakRule(s, t.id, 'pitPriority', a, t.id); people.breakRule(s, t.id, 'pitPriority', b, t.id); expect(people.duelHeat(s, t.id)).toBeGreaterThan(none);
  });
  it('tres desautorizaciones fallidas en seis degradan los consejos', () => { const s = game(); expect(wallDistrust(s, 'williams')).toBe(0); recordOverride(s, true, 1); for (let i = 2; i < 5; i++) recordOverride(s, false, i); expect(wallDistrust(s, 'williams')).toBeGreaterThan(0.05); });
  it('el tablero tiene 22 butacas y coincide con los contratos', () => {
    const s = game(), l = api.seatBoard(s, 2027); expect(l).toHaveLength(22); for (const r of l) if (r.status === 'confirmed') expect(contractIn(s.drivers[r.driver!]!, 2027)!.team).toBe(r.team); expect(api.seatBoard(s, 2026).every(r => r.status === 'confirmed')).toBe(true);
  });
});

describe('F2 y F3', () => {
  it('el campeón suma 40 puntos, no vuelve, y las grillas del año siguiente quedan completas', () => {
    const s = game(); juniorsSeasonEnd(s); const c = s.drivers[s.juniors.f2.standings[0]!.id]!; expect(c.superLicence.find(x => x.year === 2026 && x.points >= 40)).toBeDefined(); expect(s.juniors.f2.rounds.every(r => r.done && r.results)).toBe(true); const tot = s.juniors.f2.standings.reduce((a, x) => a + x.points, 0); expect(tot).toBe(s.juniors.f2.teams.reduce((a, x) => a + x.points, 0));
    s.year = 2027; s.date = '2027-01-01'; juniorsSeasonStart(s); const f2 = s.juniors.f2.teams.flatMap(t => t.drivers), f3 = s.juniors.f3.teams.flatMap(t => t.drivers); expect(f2).toHaveLength(22); expect(f3).toHaveLength(30); expect(new Set([...f2, ...f3]).size).toBe(52); expect(f2).not.toContain(c.id); expect([...f2, ...f3].some(x => s.drivers[x]!.nat === 'AR')).toBe(true);
  });
});
