import '../../src/core/mgmt/subsystems';
import { beforeAll, describe, expect, it } from 'vitest';
import type { GameState, NewGameOptions, SessionResult } from '../../src/core/types';
import { addLedger } from '../../src/core/mgmt/common';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { newGame } from '../../src/core/mgmt/newgame';
import { businessApi, canSpend, handleBusinessAction, onAgenda, salaryBudget, subsystem, techBudget } from '../../src/core/mgmt/business';
import { answerCap, capLimitM, capVerdicts, deductPoints, fileReports } from '../../src/core/mgmt/business/cap';
import { boardAfterRound, checkTrust, expectedPos, relativeResult } from '../../src/core/mgmt/business/board';
import { jobMarket, takeJob } from '../../src/core/mgmt/business/career';
import { crisisWeek, planOptions } from '../../src/core/mgmt/business/crisis';
import { entryFeeM } from '../../src/core/mgmt/business/config';
import { conflict, counter, makeOffer, sign } from '../../src/core/mgmt/business/sponsors';
import { bills, payroll, sponsorQuarter } from '../../src/core/mgmt/business/money';
import { bookPrizes, payInstalments, poolM, positionShare } from '../../src/core/mgmt/business/prizes';
import { projectedCapM } from '../../src/core/mgmt/business/flows';
import { salesWeek } from '../../src/core/mgmt/business/sale';
import { biz } from '../../src/core/mgmt/business/state';
import { addDays } from '../../src/core/util/dates';

export const opts = (team = 'haas', seed = 7, over: Partial<NewGameOptions> = {}): NewGameOptions => ({ mode: 'career', seed, saveName: 't', createdOn: '2026-01-05', manager: { name: 'Prueba', nat: 'AR', avatar: 'a1', background: 'business' }, team, settings: defaultSettings(), ...over });
let base: GameState; const fresh = (): GameState => structuredClone(base);
beforeAll(() => { base = newGame(opts()); });
const cash = (s: GameState, t = 'haas'): number => s.teams[t]!.finance.cashM;
/** Simula una carrera terminada con el orden dado de equipos (dos autos seguidos por equipo). */
function race(s: GameState, order: string[]): void {
  const r = s.season.rounds.find(x => x.status === 'future')!; r.status = 'done'; s.season.current++; s.date = r.dates[1]; let pos = 1; const pts = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
  const classification = order.flatMap(t => ([0, 1] as const).map(c => ({ driverId: s.teams[t]!.drivers[c]!, teamId: t, pos: pos++, points: pts[pos - 2] ?? 0, status: 'finished', overtakes: 0, pitTimes: [] })));
  r.results.RACE = { classification } as unknown as SessionResult;
  for (const t of order) { let row = s.season.teams.find(x => x.id === t); if (!row) { row = { id: t, points: 0, wins: 0, podiums: 0, poles: 0, positions: [], perRound: [], pos: 0 }; s.season.teams.push(row); } row.points += classification.filter(c => c.teamId === t).reduce((a, c) => a + c.points, 0); }
  s.season.teams.sort((a, b) => b.points - a.points).forEach((x, i) => { x.pos = i + 1; });
}

describe('arranque', () => {
  it('todos los equipos tienen dueño, contratos, presupuesto, metas y tope', () => {
    for (const id of base.teamOrder) {
      const t = base.teams[id]!, b = biz(base); expect(b.owners[id]!.name.length).toBeGreaterThan(2); expect(t.finance.deals.length).toBeGreaterThan(5); expect(t.finance.budgetPlan.development).toBeGreaterThan(0);
      expect(t.board.targetPos).toBeGreaterThanOrEqual(1); expect(t.board.longTerm.length).toBeGreaterThan(0); expect(t.finance.capLimitM).toBeCloseTo(capLimitM(base, id));
      expect(new Set(t.finance.deals.map(d => d.slot)).size).toBe(t.finance.deals.length);
    }
  });
  it('un equipo que no corrió en 2025 no cobra premios en 2026', () => { expect(biz(base).prizes.cadillac).toBeUndefined(); expect(biz(base).prizes.haas!.totalM).toBeGreaterThan(50); });
  it('es determinista con la misma semilla', () => { const a = newGame(opts('haas', 21)), b = newGame(opts('haas', 21)); expect(a.biz).toEqual(b.biz); expect(a.teams.haas!.finance).toEqual(b.teams.haas!.finance); });
  it('manda metas y presupuesto al jugador', () => { expect(base.inbox.some(m => m.kind === 'board' && m.choices?.length)).toBe(true); expect(base.commitments.some(c => c.metric === 'biz:constructorsPos')).toBe(true); });
});

describe('premios', () => {
  it('la columna por posición reparte todo y premia al primero más del doble que al último', () => { for (const n of [10, 11, 12]) { const a = Array.from({ length: n }, (_, i) => positionShare(i + 1, n)); expect(a.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 6); expect(a[0]! / a[n - 1]!).toBeCloseTo(14 / 6, 3); } });
  it('se cobra en diez cuotas que suman el total', () => { const s = fresh(), p0 = biz(s).prizes.haas!.totalM; let got = 0; for (let m = 1; m <= 12; m++) { const c = cash(s); payInstalments(s, m); got += cash(s) - c; } expect(got).toBeCloseTo(p0, 4); });
  it('el reparto total coincide con el fondo salvo la parte de los nuevos', () => { const s = fresh(); bookPrizes(s, 2027, s.teamOrder); const tot = s.teamOrder.reduce((a, id) => a + biz(s).prizes[id]!.totalM, 0); expect(tot).toBeGreaterThan(poolM(2027) * 0.99); expect(tot).toBeLessThan(poolM(2027) * 1.005); expect(poolM(2027) / poolM(2026)).toBeCloseTo(1.06, 6); });
  it('la inscripción sigue la tabla de la FIA', () => { expect(entryFeeM(2027, 100, false)).toBeCloseTo(0.730060 + 0.73, 4); expect(entryFeeM(2027, 800, true)).toBeCloseTo(0.730060 + 800 * 8760 / 1e6, 4); });
});

describe('pagos y tope', () => {
  it('sueldos de pilotos, tres mejores pagos y motor no cuentan para el tope', () => {
    const s = fresh(), t = s.teams.haas!; payroll(s); bills(s); const l = t.finance.ledger, out = l.filter(e => e.amountM < 0), cap = -out.filter(e => e.inCap).reduce((a, e) => a + e.amountM, 0);
    expect(out.some(e => e.cat === 'salDrivers')).toBe(true); expect(out.filter(e => ['salDrivers', 'pu', 'marketing'].includes(e.cat)).every(e => !e.inCap)).toBe(true); expect(cap).toBeGreaterThan(2); expect(cap).toBeLessThan(-out.reduce((a, e) => a + e.amountM, 0));
  });
  it('los patrocinadores pagan por trimestre', () => { const s = fresh(), c = cash(s), y = s.teams.haas!.finance.deals.reduce((a, d) => a + d.annualM, 0); sponsorQuarter(s); expect(cash(s) - c).toBeCloseTo(y / 4, 4); });
  it('más de seis sprints o 24 carreras suben el límite', () => { const s = fresh(), a = capLimitM(s, 'haas'); s.season.rounds.push({ ...s.season.rounds[0]!, sprint: true }); while (s.season.rounds.length <= 24) s.season.rounds.push({ ...s.season.rounds[0]!, sprint: false }); expect(capLimitM(s, 'haas')).toBeGreaterThan(a); });
  it('techBudget nunca promete más que el tope y canSpend frena un gasto absurdo', () => { const s = fresh(); for (const id of s.teamOrder) { const b = techBudget(s, id); expect(b.capRoomM).toBeLessThan(s.teams[id]!.finance.capLimitM); expect(canSpend(s, id, 5000, true)).toBe(false); const y = salaryBudget(s, id); expect(y.driversM).toBeGreaterThan(2); expect(y.staffM).toBeGreaterThan(2); } });
  it('la proyección parte de lo gastado', () => { const s = fresh(), p = projectedCapM(s, 'haas'); addLedger(s, 'haas', 'other_out', -30, { inCap: true }); expect(projectedCapM(s, 'haas') - p).toBeCloseTo(30, 3); });
});

/** Cierra 2026 con un exceso dado y deja el juego en octubre de 2027. */
function breach(over: number): GameState {
  const s = fresh(); race(s, s.teamOrder); s.archive.push({ year: 2026, drivers: [], teams: structuredClone(s.season.teams), rounds: [], awards: {} }); for (const t of s.teamOrder) s.teams[t]!.history.push({ year: 2026, pos: s.season.teams.find(r => r.id === t)!.pos, points: 0, wins: 0, podiums: 0, poles: 0, drivers: [] });
  for (const id of s.teamOrder) biz(s).books[id] = [{ year: 2026, byCat: {}, limitM: 215, capM: id === 'haas' ? 215 + over : 200, endCashM: 10, pos: 9 }]; s.year = 2027; s.date = '2027-03-31'; bookPrizes(s, 2027, s.season.teams.map(r => r.id)); s.rng = 12345; fileReports(s); s.date = '2027-10-05'; return s;
}
describe('auditoría del tope', () => {
  it('exceso menor: acuerdo con multa y menos túnel, sin quita de puntos', () => {
    const s = breach(3.4); expect(biz(s).cases.find(c => c.team === 'haas')!.verdict).toBe('minor'); capVerdicts(s); const m = s.inbox.find(x => x.choices?.some(c => c.action?.startsWith('biz:cap:sign')))!; expect(m).toBeTruthy(); const pts = s.archive[0]!.teams.find(r => r.id === 'haas')!.points;
    handleBusinessAction(s, m, m.choices!.find(c => c.id === 'sign')!); expect(s.flags['biz.atrPenalty.haas']).toBeGreaterThan(5); expect(s.archive[0]!.teams.find(r => r.id === 'haas')!.points).toBe(pts); expect(s.teams.haas!.finance.capReports.at(-1)!.verdict).toBe('minor'); expect(s.events.some(e => e.type === 'business:capFine')).toBe(true);
  });
  it('exceso material: quita obligatoria de puntos y tope más bajo', () => { const s = breach(9), before = s.archive[0]!.teams.find(r => r.id === 'haas')!.points; s.archive[0]!.teams.find(r => r.id === 'haas')!.points = before + 200; capVerdicts(s); expect(biz(s).cases.find(c => c.team === 'haas')!.verdict).toBe('material'); expect(s.archive[0]!.teams.find(r => r.id === 'haas')!.points).toBeLessThan(before + 200); expect(s.teams.haas!.finance.capLimitM).toBeLessThan(capLimitM(s, 'haas') + 0.01); });
  it('quitar puntos reordena la tabla y los premios que faltan', () => { const s = breach(0), first = s.archive[0]!.teams[0]!.id, p = biz(s).prizes[first]!.totalM; deductPoints(s, first, 2026, 500); expect(s.archive[0]!.teams[0]!.id).not.toBe(first); expect(s.archive[0]!.teams.find(r => r.id === first)!.pos).toBeGreaterThan(4); expect(biz(s).prizes[first]!.totalM).toBeLessThan(p); });
  it('un caso cerrado no se puede responder dos veces', () => { const s = breach(3); capVerdicts(s); expect(answerCap(s, 'sign', 'haas', 2026)).toBe('cap.closed'); expect(answerCap(s, 'sign', 'haas', 2026)).toBe('cap.gone'); });
});

describe('patrocinadores', () => {
  const offer = (s: GameState): string => { const t = s.teams.haas!; t.finance.deals = t.finance.deals.filter(d => d.slot !== 1); const o = makeOffer(s, 'haas', 1, { from: 2026 })!; return o.id; };
  it('pedir de más termina la negociación; pedir poco mejora la oferta', () => { const s = fresh(), id = offer(s), o = s.teams.haas!.finance.offers.find(x => x.id === id)!, was = o.annualM, r = counter(s, 'haas', id, was * 1.02); expect(r.ok).toBe(true); expect(o.annualM).toBeGreaterThan(was); for (let i = 0; i < 6; i++) counter(s, 'haas', id, was * 5); expect(s.teams.haas!.finance.offers.some(x => x.id === id && x.rounds > 0)).toBe(false); });
  it('no deja firmar dos marcas del mismo rubro ni ocupar dos veces un lugar', () => { const s = fresh(), id = offer(s), t = s.teams.haas!, o = t.finance.offers.find(x => x.id === id)!; expect(sign(s, 'haas', id).ok).toBe(true); expect(conflict(t, o.sponsorId, 2026, 2026)).toBe(o.sponsorId); expect(makeOffer(s, 'haas', 1, { from: 2026 })).toBeNull(); });
  it('la API rechaza ofertas inexistentes con un motivo', () => { const s = fresh(), r = businessApi.signSponsor(s, 'nada'); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(8); });
});

describe('directorio', () => {
  it('el rendimiento es relativo: el mismo resultado vale más para el que tiene peor auto', () => { const s = fresh(), order = ['haas', ...s.teamOrder.filter(x => x !== 'haas')]; race(s, order); expect(relativeResult(s, 'haas')!).toBeGreaterThan(5); const f = structuredClone(base); race(f, ['mclaren', ...f.teamOrder.filter(x => x !== 'mclaren')]); expect(relativeResult(s, 'haas')!).toBeGreaterThan(relativeResult(f, 'mclaren')!); });
  it('nadie es despedido sin aviso y plazo previos', () => {
    const s = fresh(), t = s.teams.haas!; biz(s).bossSince.haas = '2025-01-01'; t.board.confidence = 3; s.date = '2026-05-04'; checkTrust(s, 'haas'); expect(biz(s).warnings.haas).toBeTruthy(); expect(biz(s).ultimatums.haas).toBeUndefined(); expect(s.inbox[0]!.vars!.motivo).toBeTruthy();
    s.date = '2026-05-20'; t.board.confidence = 3; checkTrust(s, 'haas'); expect(biz(s).ultimatums.haas).toBeUndefined();
    s.date = '2026-06-10'; for (const r of s.season.rounds) if (r.dates[1] < s.date) r.status = 'done'; checkTrust(s, 'haas'); const u = biz(s).ultimatums.haas!; expect(u.needPoints).toBeGreaterThan(0); expect(t.board.ultimatum).toBe(u.by); expect(s.manager.unemployed).toBeFalsy();
    const last = ['mclaren', ...s.teamOrder.filter(x => x !== 'mclaren' && x !== 'haas'), 'haas']; let n = 0; while (!s.manager.unemployed && n++ < 12) { race(s, last); t.board.confidence = 3; boardAfterRound(s); } expect(s.manager.unemployed).toBe(true); expect(s.date >= u.by).toBe(true); expect(s.inbox.some(m => m.kind === 'board' && m.link?.screen === 'career' && m.vars?.motivo)).toBe(true);
  });
  it('cumplir el plazo salva el puesto', () => { const s = fresh(), t = s.teams.haas!; biz(s).ultimatums.haas = { from: 0, needPoints: 10, by: '2026-07-01', reason: 'board.standingsBelow', rounds: 4 }; t.board.confidence = 12; race(s, ['haas', ...s.teamOrder.filter(x => x !== 'haas')]); boardAfterRound(s); expect(biz(s).ultimatums.haas).toBeUndefined(); expect(t.board.confidence).toBeGreaterThan(40); expect(s.manager.unemployed).toBeFalsy(); });
  it('sackRisk es cero mientras no haya aviso', () => { const s = fresh(); s.teams.haas!.board.confidence = 20; expect(businessApi.boardView(s).sackRisk).toBe(0); expect(businessApi.boardView(s).target.length).toBeGreaterThan(10); });
  it('un equipo nuevo se mide por llegar y por un rival', () => { const s = newGame(opts('haas', 3, { mode: 'newTeam', newTeam: { name: 'Pampa', fullName: 'Pampa Racing', shortCode: 'PAM', nat: 'AR', base: { city: 'Buenos Aires', country: 'Argentina', lat: -34.6, lon: -58.4 }, colors: { primary: '#1c4ba0', secondary: '#fff', accent: '#fc0', text: '#fff' }, livery: 'l1', pu: 'honda', budget: 'solid', drivers: null, specialty: 'operations' } })); expect(s.commitments.map(c => c.metric)).toEqual(expect.arrayContaining(['biz:finishRate', 'biz:beatTeam'])); expect(expectedPos(s, s.playerTeam)).toBeGreaterThan(8); });
});

describe('sin equipo', () => {
  it('llegan ofertas acordes entre dos y seis semanas después, y se puede asumir', () => {
    const s = fresh(); subsystem.onDay!(s); s.date = '2026-08-03'; s.manager.unemployed = true; s.teams.haas!.isPlayer = false; s.flags['business:fired'] = s.date; s.flags['biz.firedBy'] = 'haas'; s.flags['biz.jobFirst'] = 21; let days = 0; while (!s.manager.jobOffers.length && days < 60) { s.date = addDays(s.date, 7); days += 7; jobMarket(s); }
    expect(days).toBeGreaterThanOrEqual(14); expect(days).toBeLessThanOrEqual(42); const o = s.manager.jobOffers[0]!; expect(o.team).not.toBe('haas'); const m = s.inbox.find(x => x.choices?.some(c => c.action === `biz:job:accept:${o.team}`))!; expect(m).toBeTruthy(); handleBusinessAction(s, m, m.choices![0]!); expect(s.events.some(e => e.type === 'core:acceptJob' && e.data?.team === o.team)).toBe(true); takeJob(s, o.team); expect(s.manager.unemployed).toBeFalsy(); expect(s.manager.salaryM).toBe(o.salaryM);
  });
});

describe('crisis', () => {
  it('sin plata se atrasan sueldos, hay salidas y la administración termina en venta', () => {
    const s = fresh(), t = s.teams.haas!; t.finance.cashM = -40; payroll(s); const c = biz(s).crisis.haas!; expect(c.owedM).toBeGreaterThan(1); expect(s.flags['biz.unpaid.haas']).toBe(1); expect(planOptions(s, 'haas').length).toBeGreaterThanOrEqual(3); crisisWeek(s); expect(s.inbox.some(m => m.choices?.some(x => x.action === 'biz:plan:wait'))).toBe(true);
    c.monthsUnpaid = 3; crisisWeek(s); expect(biz(s).crisis.haas!.stage).toBe('admin'); expect(canSpend(s, 'haas', 0.1, true)).toBe(false); let n = 0; while (biz(s).crisis.haas && n++ < 20) { s.date = addDays(s.date, 7); crisisWeek(s); salesWeek(s); }
    expect(biz(s).crisis.haas).toBeUndefined(); expect(n).toBeLessThan(16); expect(cash(s)).toBeGreaterThan(0); expect(s.flags['biz.freeze.haas']).toBeUndefined(); expect(s.manager.unemployed).toBeFalsy();
  });
  it('las salidas de emergencia mueven plata de verdad', () => { const s = fresh(); s.teams.haas!.finance.cashM = -20; const o = planOptions(s, 'haas').find(x => x.key === 'facility')!; const lv = Object.values(s.teams.haas!.facilities).reduce((a, f) => a + f.level, 0), c0 = cash(s); const m = { id: 'm', subject: '' } as never; handleBusinessAction(s, m, { id: 'facility', label: '', action: 'biz:plan:facility' }); expect(cash(s) - c0).toBeCloseTo(o.gainM, 3); expect(Object.values(s.teams.haas!.facilities).reduce((a, f) => a + f.level, 0)).toBe(lv - 1); });
});

describe('préstamos, presupuesto y agenda', () => {
  it('el préstamo tiene límite, tasa y cuota que lo cancela', () => { const s = fresh(); expect(businessApi.takeLoan(s, 900, 3).ok).toBe(false); const c = cash(s); expect(businessApi.takeLoan(s, 12, 3).ok).toBe(true); expect(cash(s) - c).toBeCloseTo(12, 6); const l = s.teams.haas!.finance.loan!; let p = l.principalM; for (let i = 0; i < 36; i++) p = p * (1 + l.ratePct / 1200) - l.monthlyM; expect(Math.abs(p)).toBeLessThan(0.05); });
  it('no se pueden cambiar partidas contractuales ni vaciar la logística', () => { const s = fresh(); expect(businessApi.setBudget(s, { salDrivers: 1 }).ok).toBe(false); expect(businessApi.setBudget(s, { logistics: 0.1 }).ok).toBe(false); expect(businessApi.setBudget(s, { marketing: 9 }).ok).toBe(true); expect(s.teams.haas!.finance.budgetPlan.marketing).toBe(9); });
  it('repetir una reunión enseguida rinde menos', () => { const gain = (last: string | null): number => { let a = 0; for (let i = 0; i < 60; i++) { const s = fresh(); s.rng = 1000 + i * 77; s.date = '2026-06-01'; if (last) s.flags['world:ag.boardMeeting'] = last; const c = s.teams.haas!.board.confidence; onAgenda(s, { id: 'x', activity: 'boardMeeting', week: s.date, done: false }); a += s.teams.haas!.board.confidence - c; } return a / 60; }; expect(gain(null)).toBeGreaterThan(gain('2026-05-29') + 0.5); });
  it('el pronóstico cubre doce meses y no tiene números rotos', () => { const s = fresh(), f = businessApi.forecast(s); expect(f).toHaveLength(12); expect(f.every(x => Number.isFinite(x.cashM) && x.inM >= 0 && x.outM > 0)).toBe(true); expect(f[0]!.month).toBe('2026-01'); });
  it('sin equipo la API no toca la caja', () => { const s = fresh(); s.manager.unemployed = true; expect(businessApi.takeLoan(s, 5, 2).ok).toBe(false); expect(businessApi.askOwner(s, 5).ok).toBe(false); });
});
