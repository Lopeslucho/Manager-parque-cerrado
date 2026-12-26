import { beforeAll, describe, expect, it } from 'vitest';
import type { GameState, PartType } from '../../src/core/types';
import { TEAM_BY_ID } from '../../src/core/data';
import { defaultSettings } from '../../src/core/mgmt/defaults';
import { newGame } from '../../src/core/mgmt/newgame';
import { passDay } from '../../src/core/mgmt/advance';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { techApi, specLevel, teamPace, atrPct, designOf, unitOf, frontWingSpares, legalise, lapValue, puElementRisk, subsystem, banDesign, facilityUpkeepM } from '../../src/core/mgmt/tech';
import { AREAS, PART_TYPES, SHARE } from '../../src/core/mgmt/tech/parts';
import { giveVerdict } from '../../src/core/mgmt/tech/track';
import { conceptOdds } from '../../src/core/mgmt/tech/nextcar';
import { aduoReview } from '../../src/core/mgmt/tech/pu';

const make = (seed = 11, team = 'alpine'): GameState => newGame({ mode: 'career', seed, saveName: 'p', createdOn: '2026-01-01', manager: { name: 'Prueba', nat: 'AR', avatar: 'a', background: 'engineer' }, team, settings: defaultSettings() } as unknown as Parameters<typeof newGame>[0]);
/** Avanza corriendo los fines de semana con el resultado rápido. */
const run = (s: GameState, to: string): void => { while (s.date < to) { const r = s.season.rounds.find(x => x.status === 'future'); if (r && s.date >= r.dates[0]) simulateWeekend(s); else passDay(s); } };
const PROJECT = { type: 'floor' as PartType, forYear: 2026, focus: 'balanced' as const, ambition: 'major' as const, atrPerWeek: 14, engineers: 40, rush: false, legalityRisk: 0.1 };
const clear = (s: GameState): void => { s.teams[s.playerTeam]!.projects = []; };

describe('auto inicial', () => {
  const s = make();
  it('cada área se reparte entera entre las piezas', () => { for (const a of AREAS) expect(PART_TYPES.reduce((x, t) => x + (SHARE[t][a] ?? 0), 0), a).toBeCloseTo(1, 6); });
  it('las piezas más el motor y el plantel dan el auto real de cada equipo', () => {
    for (const id of s.teamOrder) for (const car of [0, 1] as const) { const r = techApi.carRatings(s, id, car), raw = TEAM_BY_ID[id]!.car; for (const a of AREAS) expect(Math.abs(r[a] - raw[a]), `${id} ${a}`).toBeLessThan(0.6); }
  });
  it('nunca hay valores que no sean números, ni con el auto desarmado', () => {
    const x = make(3); x.teams.audi!.cars[0].fitted = {}; x.teams.audi!.units = [];
    for (const a of AREAS) expect(Number.isFinite(techApi.carRatings(x, 'audi', 0)[a])).toBe(true);
    x.teams.audi!.designs = []; for (const a of AREAS) expect(Number.isFinite(techApi.carRatings(x, 'audi', 1)[a])).toBe(true);
  });
  it('cupo aerodinámico según el campeonato anterior', () => { expect(atrPct(s, 'mclaren')).toBe(70); expect(atrPct(s, 'alpine')).toBe(115); expect(atrPct(s, 'cadillac')).toBe(115); });
  it('las consultas no cambian el estado ni gastan azar', () => {
    const b = JSON.stringify(s);
    techApi.ranking(s); techApi.gridAudit(s); techApi.puOptions(s); techApi.conceptOptions(s); techApi.previewProject(s, PROJECT); techApi.facilityInfo(s, 'windTunnel'); for (const t of s.teamOrder) techApi.estimatedRatings(s, t);
    expect(JSON.stringify(s)).toBe(b);
  });
  it('la mirada externa se equivoca, pero dentro de lo razonable', () => {
    const e = s.teamOrder.filter(t => t !== s.playerTeam).map(t => Math.abs(techApi.estimatedRatings(s, t).aeroMid - techApi.carRatings(s, t, 0).aeroMid));
    expect(Math.max(...e)).toBeGreaterThan(0.5); expect(Math.max(...e)).toBeLessThan(16);
    expect(techApi.ranking(s)[0]!.paceGapS).toBe(0);
  });
});

describe('proyectos', () => {
  it('la previsión coincide con el proyecto y no se puede volver a tirar', () => {
    const s = make(); clear(s); const a = techApi.previewProject(s, PROJECT), b = techApi.previewProject(s, PROJECT); expect(a).toEqual(b);
    expect(a.lapGainS).toBeGreaterThan(0.03); expect(a.lapGainS).toBeLessThan(0.4); expect(a.confidence).toBeLessThan(0.97);
    const r = techApi.startProject(s, PROJECT); expect(r.ok).toBe(true); expect(s.teams.alpine!.projects[0]!.expected).toEqual(a.expected);
    expect(s.decisions.some(d => d.kind === 'part')).toBe(true);
  });
  it('rechaza lo imposible con un motivo', () => {
    const s = make(); clear(s);
    for (const bad of [{ engineers: 2 }, { engineers: 9999 }, { atrPerWeek: 0 }, { forYear: 2031 }, { type: 'chassis' as PartType, trackType: 'low' as const }]) { const r = techApi.startProject(s, { ...PROJECT, ...bad }); expect(r.ok, JSON.stringify(bad)).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(8); }
    expect(techApi.startProject(s, PROJECT).ok).toBe(true); expect(techApi.startProject(s, PROJECT).ok).toBe(false);
  });
  it('más ambición y más apuro: más ganancia o velocidad, y más riesgo', () => {
    const s = make(); clear(s); const m = techApi.previewProject(s, { ...PROJECT, ambition: 'minor' }), g = techApi.previewProject(s, PROJECT), r = techApi.previewProject(s, { ...PROJECT, rush: true });
    expect(g.lapGainS).toBeGreaterThan(m.lapGainS); expect(g.confidence).toBeLessThan(m.confidence); expect(g.costM).toBeGreaterThan(m.costM); expect(r.days).toBeLessThan(g.days); expect(r.costM).toBeGreaterThan(g.costM); expect(r.confidence).toBeLessThan(g.confidence);
  });
  it('termina, se fabrica, se monta, se valida en pista y cobra lo que dijo', () => {
    const s = make(); clear(s); const t = s.teams.alpine!, before = specLevel(s, 'alpine', 'real').aeroMid!, r = techApi.startProject(s, PROJECT); if (!r.ok) throw new Error(r.reason);
    run(s, '2026-05-26'); const d = t.designs.find(x => x.type === 'floor' && x.version > 1); expect(d).toBeDefined();
    expect(t.units.filter(u => u.designId === d!.id).length).toBeGreaterThanOrEqual(2);
    const spent = -t.finance.ledger.filter(e => e.cat === 'development').reduce((a, e) => a + e.amountM, 0); expect(spent).toBeGreaterThan(0.5);
    techApi.autoFit(s); run(s, '2026-07-20'); expect(d!.verified).toBeGreaterThan(0.5);
    if (d!.verdict === 'ok') expect(specLevel(s, 'alpine', 'real').aeroMid!).toBeGreaterThan(before);
  }, 60000);
  it('una pieza que no correlaciona deja lección y vuelve la especificación anterior', () => {
    const s = make(); clear(s); const t = s.teams.alpine!, v1 = t.designs.find(d => d.type === 'floor')!;
    const bad = { ...structuredClone(v1), id: 'x1', version: 2, baseId: v1.id, verified: 0, expected: { ...v1.stats, aeroMid: v1.stats.aeroMid! + 3 }, stats: { ...v1.stats, aeroMid: v1.stats.aeroMid! - 1 }, focus: 'balanced' as const, ambition: 'major' as const };
    delete (bad as { measured?: unknown }).measured; delete (bad as { verdict?: unknown }).verdict; t.designs.push(bad); t.units.push({ id: 'ux1', designId: 'x1', condition: 100, km: 0 }, { id: 'ux2', designId: 'x1', condition: 100, km: 0 });
    techApi.autoFit(s); expect(designOf(t, unitOf(t, t.cars[0].fitted.floor)?.designId)?.id).toBe('x1');
    giveVerdict(s, t, bad, 'suzuka'); expect(bad.verdict).toBe('fail'); expect(t.tech!.lessons[0]).toMatchObject({ type: 'floor', strength: 1 });
    techApi.autoFit(s); expect(designOf(t, unitOf(t, t.cars[0].fitted.floor)?.designId)?.id).toBe(v1.id);
  });
});

describe('fábrica', () => {
  it('fabricar tarda y cuesta; apurar sale más caro', () => {
    const s = make(), t = s.teams.alpine!, d = t.designs.find(x => x.type === 'frontWing')!, n = t.units.length, cash = t.finance.cashM;
    expect(techApi.manufacture(s, d.id, 2, false).ok).toBe(true); const slow = t.units.at(-1)!; expect(t.units.length).toBe(n + 2); expect(slow.readyOn! > s.date).toBe(true); const c1 = cash - t.finance.cashM; expect(c1).toBeGreaterThan(0);
    const c = t.finance.cashM; techApi.manufacture(s, d.id, 2, true); expect(c - t.finance.cashM).toBeGreaterThan(c1); expect(t.units.at(-1)!.readyOn! < slow.readyOn!).toBe(true);
    expect(techApi.fitPart(s, 0, slow.id).ok).toBe(false);
  });
  it('sin repuestos se corre con lo que hay, y las trompas de repuesto se cuentan', () => {
    const s = make(), t = s.teams.alpine!; expect(frontWingSpares(s, 'alpine')).toBeGreaterThanOrEqual(1);
    t.units = t.units.filter(u => u.fittedTo !== undefined || designOf(t, u.designId)?.type !== 'frontWing'); expect(frontWingSpares(s, 'alpine')).toBe(0);
  });
  it('una pieza ilegal se retira y se vuelve a la anterior', () => {
    const s = make(), t = s.teams.alpine!, v1 = t.designs.find(d => d.type === 'floor')!; t.designs.push({ ...structuredClone(v1), id: 'x1', version: 2, legality: 30, measured: { ...v1.stats, aeroMid: v1.stats.aeroMid! + 2 } }); t.units.push({ id: 'ux1', designId: 'x1', condition: 100, km: 0 }, { id: 'ux2', designId: 'x1', condition: 100, km: 0 }); techApi.autoFit(s);
    expect(banDesign(s, 'alpine', 'floor')?.id).toBe('x1'); expect(designOf(t, unitOf(t, t.cars[0].fitted.floor)?.designId)?.id).toBe(v1.id);
  });
});

describe('reglamento', () => {
  it('legalizar una pieza cuesta centésimas, no medio segundo, y el equipo se entera', () => {
    const s = make(), d = s.teams.alpine!.designs.find(x => x.type === 'floor')!, a = lapValue(d.stats, { race: true }); d.legality = 40; legalise(d);
    const lost = a - lapValue(d.stats, { race: true }); expect(lost).toBeGreaterThan(0.01); expect(lost).toBeLessThan(0.1); expect(d.legality).toBe(90); expect(d.measured!.aeroMid).toBeCloseTo(d.stats.aeroMid!, 1);
  });
});

describe('instalaciones', () => {
  it('las ocho informan costo, plazo y efectos, y una obra termina', () => {
    const s = make(5, 'ferrari'), t = s.teams.ferrari!;
    for (const k of Object.keys(t.facilities) as (keyof typeof t.facilities)[]) { const i = techApi.facilityInfo(s, k); expect(i.effect.length, k).toBeGreaterThan(8); if (t.facilities[k].level < 10) expect(i.next!.effectKeys.length, k).toBeGreaterThan(0); expect(i.upkeepM).toBeGreaterThan(0); }
    const k = (Object.keys(t.facilities) as (keyof typeof t.facilities)[]).find(x => t.facilities[x].level < 10)!, l = t.facilities[k].level; t.finance.cashM = 200;
    expect(techApi.upgradeFacility(s, k).ok).toBe(true); expect(techApi.upgradeFacility(s, k).ok).toBe(false); const e = s.events.find(x => x.type === 'tech:facilityDone')!; subsystem.onEvent!(s, e); expect(t.facilities[k].level).toBe(l + 1);
    expect(facilityUpkeepM(s, 'ferrari')).toBeGreaterThan(5);
  });
});

describe('unidad de potencia', () => {
  it('ofrece motoristas con motivo cuando no se puede, y firma para el año que viene', () => {
    const s = make(5, 'haas'), o = techApi.puOptions(s); expect(o.length).toBeGreaterThanOrEqual(5); for (const x of o) if (!x.available) expect(x.reason!.length).toBeGreaterThan(8);
    const pick = o.find(x => x.available && x.pu !== s.teams.haas!.pu.pu); if (!pick) return; s.teams.haas!.finance.cashM = 200;
    const r = techApi.signPu(s, pick.pu, 3); expect(r.ok).toBe(true); expect(s.teams.haas!.nextPu).toMatchObject({ pu: pick.pu, until: 2029 }); expect(techApi.signPu(s, pick.pu, 3).ok).toBe(false);
  });
  it('ADUO: dos mejoras con más de 4 %, una con 2 a 4 %, ninguna al mejor, sin acumular en el año', () => {
    const s = make(); const [a, b, c] = Object.values(s.puMakers).filter(m => m.active); for (const m of Object.values(s.puMakers)) m.ratings.icePower = 90;
    b!.ratings.icePower = 80; c!.ratings.icePower = 70; aduoReview(s, 6); expect([a, b, c].map(m => m!.aduo.upgradesLeft)).toEqual([0, 1, 2]); aduoReview(s, 12); expect([a, b, c].map(m => m!.aduo.upgradesLeft)).toEqual([0, 1, 2]);
  });
  it('el motor propio exige fábrica y caja, y debuta varios años después', () => {
    const s = make(5, 'williams'), t = s.teams.williams!; t.finance.cashM = 20; expect(techApi.startOwnPuProgram(s).ok).toBe(false);
    t.finance.cashM = 300; t.facilities.factory.level = 9; expect(techApi.startOwnPuProgram(s).ok).toBe(true); expect(t.tech!.ownPu!.entryYear).toBeGreaterThanOrEqual(2030); expect(techApi.startOwnPuProgram(s).ok).toBe(false);
  });
  it('el riesgo de rotura sube con el desgaste', () => {
    const s = make(), c = s.teams.alpine!.cars[0]; const a = puElementRisk(s, 'alpine', 0); for (const i of Object.values(c.puActive)) if (c.puPool[i as number]) c.puPool[i as number]!.wear = 0.95; const b = puElementRisk(s, 'alpine', 0);
    for (let i = 0; i < a.length; i++) expect(b[i]!.risk).toBeGreaterThan(a[i]!.risk);
  });
});

describe('consultas para las pantallas', () => {
  const s = make(4); clear(s); const t = s.teams.alpine!;
  it('dicen lo mismo que hacen las acciones', () => {
    const d = t.designs.find(x => x.type === 'floor')!, q = techApi.manufacturePreview(s, d.id, 3, true)!, x = structuredClone(s), cash = x.teams.alpine!.finance.cashM; techApi.manufacture(x, d.id, 3, true);
    expect(cash - x.teams.alpine!.finance.cashM).toBeCloseTo(q.costM, 1); expect(x.teams.alpine!.units.slice(-3).map(u => u.readyOn)).toEqual(q.readyOn);
    const u = t.units.find(y => y.fittedTo === undefined)!; expect(techApi.repairPreview(s, u.id)).toBeNull(); const y = structuredClone(s), v = y.teams.alpine!.units.find(z => z.id === u.id)!; v.condition = 40; v.broken = true; const r = techApi.repairPreview(y, u.id)!; expect(techApi.repairUnit(y, u.id).ok).toBe(true); expect(v.condition).toBe(r.condition);
  });
  it('el pronóstico tiene margen y no revela si el proyecto va a fallar', () => {
    const x = structuredClone(s), r = techApi.startProject(x, PROJECT); if (!r.ok) throw new Error(r.reason); const o = techApi.projectOutlook(x, r.value)!; expect(o.loS).toBeLessThan(o.gainS); expect(o.hiS).toBeGreaterThan(o.gainS); expect(o.arrivesRound).toBeGreaterThan(1);
    x.teams.alpine!.projects[0]!.hidden = { mult: 0.5, corr: 'fail', factor: -0.3 }; expect(techApi.projectOutlook(x, r.value)).toEqual(o);
  });
  it('cupo, gente, zonas y motores cierran', () => {
    const a = techApi.atrView(s); expect(a.periods).toHaveLength(6); expect(a.runs.total).toBe(368); expect(a.from <= s.date && s.date <= a.to).toBe(true);
    const w = techApi.workforce(s); expect(w.parts + w.nextCar).toBe(w.total);
    const z = techApi.paceBreakdown(s); expect(z).toHaveLength(8); for (const k of z) expect(k.teams.find(y => y.team === 'alpine')).toMatchObject({ s: 0, err: 0 });
    const sum = (id: string): number => z.reduce((n, k) => n + k.teams.find(y => y.team === id)!.s, 0); expect(sum('mercedes')).toBeGreaterThan(sum('cadillac'));
    expect(techApi.puView(s).filter(p => p.mine)).toHaveLength(1); expect(techApi.setPuMode(s, 0, 0.8).ok).toBe(true); expect(techApi.puMode(s, 0)).toBe(0.8); expect(techApi.setPuMode(s, 0, 3).ok).toBe(false);
  });
});

describe('temporada completa', () => {
  let s: GameState, start: Record<string, number>;
  beforeAll(() => { s = make(21, 'haas'); start = Object.fromEntries(s.teamOrder.map(t => [t, teamPace(s, t)])); run(s, '2026-12-30'); }, 60000);
  it('todos los rivales desarrollan entre 0,2 y 2,1 s y traen varias piezas', () => {
    for (const t of s.teamOrder) if (t !== 'haas') { const g = teamPace(s, t) - start[t]!; expect(g, t).toBeGreaterThan(0.2); expect(g, t).toBeLessThan(2.1); /* una sola semilla: el que más mejora da 1,3-1,95 según el azar (24 temporadas medidas) */ expect(techApi.gridAudit(s).find(x => x.team === t)!.partsIntroduced, t).toBeGreaterThan(6); }
  });
  it('la IA respeta el tope y el cupo de túnel', () => { for (const t of s.teamOrder) { const T = s.teams[t]!; expect(T.finance.capSpentM, t).toBeLessThanOrEqual(T.finance.capLimitM); expect(T.atr.runsLeft, t).toBeGreaterThanOrEqual(0); expect(T.atr.cfdLeft, t).toBeGreaterThanOrEqual(0); } });
  it('hay aciertos y también fracasos', () => { const y = s.teamOrder.map(t => s.teams[t]!.tech!.tally!).filter(Boolean), sum = (k: 'ok' | 'partial' | 'fail'): number => y.reduce((a, x) => a + x[k], 0), n = sum('ok') + sum('partial') + sum('fail'); expect(sum('ok') / n).toBeGreaterThan(0.6); expect((sum('partial') + sum('fail')) / n).toBeGreaterThan(0.07); });
  it('todos eligieron concepto y el auto nuevo nace con sorpresa que se revela en los tests', () => {
    for (const t of s.teamOrder) expect(s.teams[t]!.nextCar.concept, t).toBeDefined();
    run(s, '2027-01-03'); expect(s.year).toBe(2027); const t = s.teams.audi!; expect(t.tech!.launch).toMatchObject({ year: 2027, revealed: false }); expect(t.designs.every(d => d.year === 2027)).toBe(true); expect(t.designs[0]!.verified).toBe(0);
    for (const id of s.teamOrder) for (const a of AREAS) expect(Number.isFinite(techApi.carRatings(s, id, 0)[a]), `${id} ${a}`).toBe(true);
    run(s, '2027-03-05'); expect(t.tech!.launch!.revealed).toBe(true); expect(t.nextCar.concept!.revealed).toBe(true); expect(t.designs[0]!.verified).toBe(1);
  }, 60000);
  it('el estado sigue siendo JSON puro', () => { expect(JSON.parse(JSON.stringify(s))).toEqual(s); });
});

describe('concepto y determinismo', () => {
  it('el concepto se elige de julio en adelante; cambiarlo cuesta trabajo ya hecho', () => {
    const s = make(); expect(techApi.conceptOptions(s)).toHaveLength(0); expect(techApi.chooseConcept(s, 'bold').ok).toBe(false); s.date = '2026-08-10'; s.teams.alpine!.nextCar.knowledge.aeroMid = 40;
    const o = techApi.conceptOptions(s); expect(o.map(x => x.id)).toEqual(['bold', 'balanced', 'safe']); expect(o[0]!.risk).toBeGreaterThan(o[1]!.risk); expect(o[1]!.risk).toBeGreaterThan(o[2]!.risk);
    expect(techApi.chooseConcept(s, 'bold').ok).toBe(true); expect(techApi.chooseConcept(s, 'bold').ok).toBe(false); expect(techApi.chooseConcept(s, 'safe').ok).toBe(true); expect(s.teams.alpine!.nextCar.knowledge.aeroMid).toBeCloseTo(32); expect(s.teams.alpine!.nextCar.concept!.switched).toBe(1);
    const t = s.teams.alpine!; expect(conceptOdds(s, t, 'bold').sd).toBeGreaterThan(conceptOdds(s, t, 'safe').sd);
  });
  it('misma semilla, misma historia', () => { const a = make(9), b = make(9); run(a, '2026-04-20'); run(b, '2026-04-20'); expect(JSON.stringify(a.teams)).toBe(JSON.stringify(b.teams)); }, 60000);
});
