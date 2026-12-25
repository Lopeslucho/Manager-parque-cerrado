/** Reglas de dinero, correo y dificultad que ya se rompieron alguna vez, más las previsiones que muestran las pantallas. */
import '../../src/core/mgmt/subsystems';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DecisionRecord, Explanation, GameState } from '../../src/core/types';
import { api } from '../../src/core/mgmt/api';
import { addLedger, aiQuality, boardMercy, player, reportFog } from '../../src/core/mgmt/common';
import { judge, lowerIsBetter } from '../../src/core/mgmt/decisions';
import { balanceOf, topCauses } from '../../src/core/mgmt/debrief';
import { onAgenda } from '../../src/core/mgmt/business';
import { takeJob } from '../../src/core/mgmt/business/career';
import { applyPlan, planOptions } from '../../src/core/mgmt/business/crisis';
import { depreciationM, techSpentM } from '../../src/core/mgmt/business/flows';
import { bills } from '../../src/core/mgmt/business/money';
import { answerSpare, dividends, profitTax, spareMail, spareTechM, yearResultM } from '../../src/core/mgmt/business/plan';
import { driversMonth } from '../../src/core/mgmt/people/drivers';
import { crewFor, pitForecast, pitWeek } from '../../src/core/mgmt/people/pit';
import { marketSalary } from '../../src/core/mgmt/people/model';
import { usedRuns } from '../../src/core/mgmt/tech/develop';
import { estimatedRatings, publicError } from '../../src/core/mgmt/tech/level';
import { dailyNews } from '../../src/core/mgmt/world/news';
import { compact, migrate, packSave, unpackSave } from '../../src/core/mgmt/save';
import { archiveSeason } from '../../src/core/mgmt/season';
import { recomputeStandings } from '../../src/core/mgmt/standings';
import { biz } from '../../src/core/mgmt/business/state';
import { investorSeason } from '../../src/core/mgmt/business/sale';
import { dailyPress } from '../../src/core/mgmt/world/press';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { addDays } from '../../src/core/util/dates';
import { game, play, testContent } from './world-fixture';

let base: GameState; const fresh = (): GameState => structuredClone(base);
beforeAll(() => { testContent(); base = game(11, 'haas'); });
const cash = (s: GameState): number => player(s).finance.cashM;

describe('decisiones', () => {
  const dec = (metric: string, value: number): DecisionRecord => ({ id: 'x', date: '2026-01-05', kind: 'other', summaryKey: 'k', vars: {}, expected: { metric, value }, reviewOn: '2026-07-01' } as unknown as DecisionRecord);
  it('en las métricas de puesto, un número más alto es peor aunque traigan el equipo detrás', () => {
    for (const m of ['biz:pos:haas', 'standing.team', 'teamPos', 'driverPos:x', 'biz:constructorsPos', 'world.constructorsPos']) { expect(lowerIsBetter(m), m).toBe(true); expect(judge(dec(m, 2), 4), m).toBe('worse'); expect(judge(dec(m, 4), 2), m).toBe('better'); }
    for (const m of ['driverPoints:x', 'board', 'biz:finishRate', 'biz:cash', 'pitSkill']) { expect(lowerIsBetter(m), m).toBe(false); expect(judge(dec(m, 40), 80), m).toBe('better'); }
  });
});

describe('informe de carrera', () => {
  it('el renglón que junta causas menores nunca pesa más que la causa principal', () => {
    const l = [2, -2, -2, -2, -1, -1].map((places, i): Explanation => ({ key: `res.k${i}`, weight: places, places, vars: { piloto: 'Uno' } })), t = topCauses(l), big = Math.max(...l.map(x => Math.abs(x.places!)));
    expect(balanceOf(t)).toBe(balanceOf(l)); expect(t.length).toBeLessThanOrEqual(5); expect(Math.abs(t.at(-1)!.places!)).toBeLessThanOrEqual(big);
  });
});

describe('dinero de fin de año', () => {
  it('el impuesto sale sólo de la ganancia, sin contar el aporte del dueño ni las obras', () => {
    const s = fresh(), id = s.playerTeam, y0 = yearResultM(s, id); addLedger(s, id, 'sponsor', 40, { inCap: false }); addLedger(s, id, 'owner', 30, { inCap: false }); addLedger(s, id, 'facilityBuild', -20, { inCap: false });
    const y = yearResultM(s, id); expect(y - y0).toBeCloseTo(40, 3); const c = cash(s); profitTax(s); const tax = c - cash(s); expect(tax).toBeGreaterThan(0); expect(tax).toBeLessThan(40 * 0.35);
  });
  it('un equipo que pierde plata no paga impuesto', () => { const s = fresh(); addLedger(s, s.playerTeam, 'logistics', -60, { inCap: true }); const c = cash(s); profitTax(s); expect(cash(s)).toBe(c); });
  it('los dueños retiran sólo lo que pasa la reserva y te avisan', () => {
    const s = fresh(), t = player(s); t.finance.cashM = 5; dividends(s); expect(cash(s)).toBe(5); t.finance.cashM = 400; const n = s.inbox.length; dividends(s); expect(cash(s)).toBeLessThan(400); expect(cash(s)).toBeGreaterThan(50); expect(s.inbox.length).toBe(n + 1);
  });
  it('el equipamiento comprado cuenta para el tope todos los años y no mueve caja', () => {
    const s = fresh(), t = player(s), d0 = depreciationM(s, t.id); expect(d0).toBeGreaterThan(1); t.facilities.windTunnel.level += 1; const d = depreciationM(s, t.id); expect(d).toBeGreaterThan(d0);
    const run = (x: GameState): number => { const f = player(x).finance, n = f.ledger.length, a = f.capSpentM; bills(x); return f.capSpentM - a + f.ledger.slice(n).filter(e => e.inCap).reduce((q, e) => q + e.amountM, 0); }; // lo que entra en el tope sin asiento de caja
    expect(run(fresh())).toBeCloseTo(d0 / 12, 2); expect(run(s)).toBeCloseTo(d / 12, 2);
  });
});

describe('plata de sobra', () => {
  it('Finanzas avisa cuando el presupuesto técnico quedó corto, y sumarlo lo sube', () => {
    const s = fresh(), t = player(s); s.date = '2026-06-01'; t.finance.cashM = 180; t.finance.budgetPlan.development = 5 + techSpentM(s, t.id); t.finance.budgetPlan.manufacture = 5; const x = spareTechM(s, t.id); expect(x).toBeGreaterThan(8);
    spareMail(s); expect(s.inbox.some(m => m.choices?.some(c => c.action === 'biz:budget:all'))).toBe(true); const p = t.finance.budgetPlan.development + t.finance.budgetPlan.manufacture; answerSpare(s, 'some'); expect(t.finance.budgetPlan.development + t.finance.budgetPlan.manufacture - p).toBeCloseTo(x * 0.6, 1);
  });
  it('fuera de abril, junio y agosto no molesta', () => { const s = fresh(); s.date = '2026-05-01'; player(s).finance.cashM = 200; const n = s.inbox.length; spareMail(s); expect(s.inbox.length).toBe(n); });
});

describe('primeras prácticas vendidas', () => {
  it('se cobran una vez y se entregan: corre el que pagó y baja la deuda', () => {
    const s = fresh(), t = player(s); t.finance.cashM = -20; expect(planOptions(s, t.id).some(o => o.key === 'fp1')).toBe(true); const c = cash(s); applyPlan(s, t.id, 'fp1'); expect(cash(s)).toBeGreaterThan(c); const k = `biz.fp1Sold.${t.id}`, owed = Number(s.flags[k]); expect(owed).toBeGreaterThan(0);
    t.finance.cashM = 60; let n = 0; while (n < 6 && Number(s.flags[k] ?? 0) >= owed) { const st = api.advance(s, 40); if (st.reason === 'weekend') { simulateWeekend(s); n++; } }
    expect(Number(s.flags[k] ?? 0)).toBeLessThan(owed); const r = s.season.rounds.filter(x => x.status === 'done').at(-1)!, fp = r.results.FP1; if (fp) expect(fp.classification.filter(x => x.teamId === t.id).some(x => !t.drivers.includes(x.driverId))).toBe(true);
  });
});

describe('mercado y dificultad', () => {
  it('sin contrato para el año que viene, desde octubre se pide menos', () => {
    const s = fresh(), d = Object.values(s.drivers).find(x => x.contract && x.career.starts > 60 && !x.nextContract && x.series === 'F1')!; d.contract!.until = s.year; const at = (m: string): number => { s.date = `2026-${m}-05`; return marketSalary(s, d); };
    const jul = at('07'), dec = at('12'); expect(dec).toBeLessThan(jul * 0.8); d.contract!.until = s.year + 1; expect(at('12')).toBeCloseTo(jul, 0);
  });
  it('más dificultad: rivales más afilados, informes con más error y directorio menos paciente', () => {
    const v = (['accesible', 'realista', 'exigente', 'leyenda'] as const).map(d => { const s = fresh(); s.settings.difficulty = d; return [aiQuality(s), reportFog(s), -boardMercy(s), publicError(s)]; });
    for (let i = 1; i < 4; i++) for (const k of [0, 1, 2, 3]) expect(v[i]![k]!).toBeGreaterThan(v[i - 1]![k]!);
  });
});

describe('previsiones y estimaciones', () => {
  it('pitForecast da lo mismo que entrenar de verdad cuando no hay carreras ni bajas en el medio', () => {
    for (const plan of ['speed', 'consistency', 'rest'] as const) {
      const s = fresh(), t = player(s); t.pit.training = plan; t.pit.fatigue = 30; const f = pitForecast(s, plan, 3); expect(f.carreras).toBe(0); let hurt = false; for (let i = 0; i < 3; i++) { const n = s.inbox.length; pitWeek(s); hurt ||= s.inbox.length > n; }
      if (!hurt) { expect(f.tipica).toBeCloseTo(crewFor(s, t.id).stopMean, 6); expect(f.cansancio).toBeCloseTo(t.pit.fatigue, 6); }
    }
  });
  it('pitForecast cuenta las carreras del plazo, cansa más con ellas y no toca la partida', () => {
    const s = fresh(); s.date = addDays(s.season.rounds[0]!.dates[1], -3); const before = JSON.stringify(s), f = pitForecast(s, 'speed', 4), r = pitForecast(s, 'rest', 4); expect(f.carreras).toBeGreaterThan(1); expect(r.cansancio).toBeLessThan(f.cansancio); expect(JSON.stringify(s)).toBe(before);
  });
  it('averiguar cosas de un rival achica el error de la estimación, sólo para ese rival', () => {
    const s = fresh(), rival = 'ferrari', other = 'mclaren', e = publicError(s, rival), o = JSON.stringify(estimatedRatings(s, other)); s.flags[`world:intel.${rival}`] = 70; expect(publicError(s, rival)).toBeLessThan(e * 0.65); expect(publicError(s, other)).toBe(e); expect(publicError(s)).toBe(e); expect(JSON.stringify(estimatedRatings(s, other))).toBe(o);
    const err = (z: ReturnType<typeof api.paceBreakdown>): number => z.reduce((a, x) => a + x.teams.find(q => q.team === rival)!.err, 0), after = err(api.paceBreakdown(s)); delete s.flags[`world:intel.${rival}`]; expect(after).toBeLessThan(err(api.paceBreakdown(s)));
  });
  it('un proyecto que salió del túnel no ocupa corridas', () => {
    const s = fresh(), t = player(s); t.projects = [{ id: 'a', type: 'floor', stage: 'tunnel', atrPerWeek: 9 }, { id: 'b', type: 'sidepods', stage: 'design', atrPerWeek: 7 }, { id: 'c', type: 'nose', stage: 'manufacture', atrPerWeek: 5 }] as unknown as typeof t.projects; expect(usedRuns(t)).toBe(9);
  });
});

describe('registro de pases', () => {
  it('las noticias cuentan lo nuevo y al guardar se conserva lo último', () => {
    const s = fresh(), log = s.market.transferLog, [a, b] = Object.values(s.drivers).filter(d => d.series === 'F1' && d.contract?.team !== s.playerTeam); log.length = 0;
    for (let i = 0; i < 450; i++) log.push({ date: '2025-01-01', who: a!.id, kind: 'renew' }); dailyNews(s); const n = s.news.length; log.unshift({ date: s.date, who: b!.id, kind: 'sign', to: b!.contract!.team }); dailyNews(s);
    expect(s.news.slice(0, s.news.length - n + 4).some(x => x.about.includes(b!.id))).toBe(true); const again = s.news.filter(x => x.about.includes(b!.id)).length; dailyNews(s); expect(s.news.filter(x => x.about.includes(b!.id) && x.date === s.date).length).toBeLessThanOrEqual(again);
    compact(s); const back = unpackSave(packSave(s)); expect(back.market.transferLog.length).toBeLessThanOrEqual(400); expect(back.market.transferLog[0]!.who).toBe(b!.id);
  });
});

describe('agenda y propuestas', () => {
  it('las reuniones de negocio traen el dato aparte y la escena sale del guion, sin fechas en crudo', () => {
    const s = fresh(); for (const activity of ['boardMeeting', 'ownerCall', 'sponsorHunt', 'financeReview'] as const) for (let i = 0; i < 6; i++) { const r = onAgenda(s, { id: 'x', activity, week: s.date, done: false })!; expect(r.vars.text.length).toBeGreaterThan(10); expect(r.vars.data).toBeDefined(); expect(r.vars.data).not.toMatch(/\d{4}-\d{2}/); }
  });
  it('al aceptar un puesto, las otras propuestas quedan contestadas', () => {
    const s = fresh(), offer = (team: string) => ({ id: `o${team}`, date: s.date, kind: 'board', from: 'x', fromRole: 'x', subject: 'x', body: 'x', read: false, choices: [{ id: 'yes', label: 'Sí', action: `biz:job:accept:${team}` }, { id: 'no', label: 'No', action: `biz:job:reject:${team}` }] }) as unknown as (typeof s.inbox)[number];
    const a = offer('audi'), b = offer('alpine'); s.inbox.unshift(a, b); takeJob(s, 'audi'); expect(b.chosen).toBe('no'); expect(a.chosen).toBeUndefined();
  });
});

describe('suplentes', () => {
  it('si el titular y el suplente están lesionados, el tercero corre pero la butaca sigue siendo del titular', () => {
    const s = fresh(), t = s.teams.williams!, own = t.drivers[0]!, hurt = { until: addDays(s.date, 200), desc: 'prueba', severity: 2 };
    s.drivers[own]!.injury = { ...hurt }; if (t.reserve) s.drivers[t.reserve]!.injury = { ...hurt }; t.cars[0].driverId = t.reserve ?? own;
    let g = 0, ran = false; while (g++ < 150 && !ran) { const x = api.advance(s, 1); if (x.reason === 'weekend') { simulateWeekend(s); ran = true; } } expect(ran).toBe(true);
    expect(t.drivers[0]).toBe(own); expect(t.cars[0].driverId).not.toBe(own); expect(s.drivers[own]!.contract?.team).toBe('williams');
  });
  it('una partida vieja con un titular sin contrato no se corta al cerrar el mes', () => {
    const s = fresh(), id = s.teams.williams!.drivers.find(x => s.drivers[x!]!.birth < '1994-12-31')!; expect(id).toBeTruthy(); delete s.drivers[id]!.contract;
    expect(() => driversMonth(s)).not.toThrow();
  });
});

describe('presentación del auto', () => {
  it('trae una rueda corta ese día, una sola vez, y no reemplaza la de la primera fecha', () => {
    const s = fresh(); let launch = 0, season = 0, last = ''; play(s, 75, x => { if (x.press && x.press.id !== last) { last = x.press.id; if (x.press.context === 'launch') { launch++; expect(x.press.questions.length).toBeLessThanOrEqual(2); } if (x.press.context === 'season') season++; } }); expect(launch).toBe(1); expect(season).toBe(1);
    dailyPress(s); expect(s.press?.context).not.toBe('launch');
  });
});

describe('equipo hundido y sin plata', () => {
  it('termina entrando un socio: más plata, los mismos dueños; al que gasta normal no le pasa', () => {
    const s = fresh(), b = biz(s), poor = 'cadillac', o = b.owners[poor]!, was = { name: o.name, commit: o.commitM, cash: s.teams[poor]!.finance.cashM };
    const book = (capM: number, year: number): (typeof b.books)[string][number] => ({ year, byCat: {}, capM, limitM: 215, endCashM: 0, pos: 11 });
    for (const t of s.teamOrder) b.books[t] = [2023, 2024, 2025].map(y => book(t === poor ? 120 : 200, y));
    for (let i = 0; i < 20 && !o.partner; i++) investorSeason(s);
    expect(o.partner).toBeTruthy(); expect(o.name).toBe(was.name); expect(o.commitM).toBeGreaterThan(was.commit + 10); expect(s.teams[poor]!.finance.cashM).toBeGreaterThan(was.cash); expect(s.teamOrder.filter(t => b.owners[t]!.partner)).toEqual([poor]);
    const n = o.commitM; investorSeason(s); expect(o.commitM).toBe(n); // no entra otro enseguida
  });
});

describe('archivo del año', () => {
  it('guarda el puesto después de cada fecha y el día de cada carrera', () => {
    const s = fresh(); for (let i = 0; i < 3; i++) { play(s, 60); if (s.season.rounds.filter(r => r.results.RACE).length >= 3) break; }
    recomputeStandings(s); const ran = s.season.rounds.filter(r => r.results.RACE); expect(ran.length).toBeGreaterThan(1); archiveSeason(s); const a = s.archive.at(-1)!;
    expect(a.rounds.map(r => r.date)).toEqual(ran.map(r => r.dates[1])); for (const l of [a.drivers, a.teams]) { for (const x of l) { expect(x.posRound).toHaveLength(ran.length); expect(x.perRound).toHaveLength(ran.length); expect(x.posRound!.at(-1)).toBe(x.pos); } expect([...l.map(x => x.posRound![0])].sort((x, y) => x! - y!)).toEqual(l.map((_, i) => i + 1)); }
  });
});

describe('delegación vieja', () => {
  it('«consultame» pasa a como se comportaba: en motor resuelven, en el resto decide el jugador', () => {
    const s = fresh(); s.settings.delegate.pu = { mode: 'consultame' }; s.settings.delegate.staff = { mode: 'consultame' }; const m = migrate(JSON.parse(JSON.stringify(s))); expect(m.settings.delegate.pu.mode).toBe('resolve'); expect(m.settings.delegate.staff.mode).toBe('yo');
  });
});
