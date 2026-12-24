import { beforeAll, describe, expect, it } from 'vitest';
import type { GameState } from '../../src/core/types';
import { api } from '../../src/core/mgmt/api';
import { addInbox, addMoment, player } from '../../src/core/mgmt/common';
import { addDays, mondayOf } from '../../src/core/util/dates';
import { ACTIVITIES, agendaOptions, dailyAgenda, freeSlots, planAgenda, quality, unplanAgenda, weeklyAgenda, weekSlots } from '../../src/core/mgmt/world/agenda';
import { ACHIEVEMENTS } from '../../src/core/mgmt/world/achievements';
import { climateMods } from '../../src/core/mgmt/world/climate';
import { addCommitment, commitText, dailyCommitments, renegotiate } from '../../src/core/mgmt/world/commitments';
import { documentary, sceneOf } from '../../src/core/mgmt/world/documentary';
import { applyEffects } from '../../src/core/mgmt/world/effects';
import { eventWeight, fireEvent } from '../../src/core/mgmt/world/events';
import { HOOKS, runHook } from '../../src/core/mgmt/world/hooks';
import { maturing, seedHorizon } from '../../src/core/mgmt/world/horizon';
import { intelOn, startIntel } from '../../src/core/mgmt/world/intel';
import { chooseInbox, expireInbox } from '../../src/core/mgmt/world/mail';
import { answerPress, openPress, say, skipPress } from '../../src/core/mgmt/world/press';
import { lobby, NORMAL_VOTES, openProposal, vote } from '../../src/core/mgmt/world/politics';
import { proposalDef } from '../../src/core/mgmt/world/proposals';
import { makeLegal, riskiest } from '../../src/core/mgmt/world/legal';
import { pactUntil, rivalChoice, rivalMoves } from '../../src/core/mgmt/world/rivalMoves';
import { bossMemory, favor, remember } from '../../src/core/mgmt/world/rivals';
import { activeStories, dailyStories, startStory } from '../../src/core/mgmt/world/storylines';
import { memoryText, voiceChoice, voiceEvent, weeklyVoices } from '../../src/core/mgmt/world/voices';
import { game, TEST_EVENTS, testContent } from './world-fixture';

let base: GameState; const fresh = (): GameState => structuredClone(base);
beforeAll(() => { testContent(); base = game(3, 'alpine'); });

describe('agenda', () => {
  it('ofrece las 23 actividades con ayuda y motivo cuando no se puede', () => {
    const l = agendaOptions(fresh()); expect(l).toHaveLength(23); for (const o of l) { expect(o.hint.length, o.activity).toBeGreaterThan(8); if (!o.available) expect(o.reason).toBeTruthy(); }
  });
  it('respeta ranuras, pide objetivo y permite sacar lo planeado', () => {
    const s = fresh(); s.agenda.slots = 2; expect(planAgenda(s, 'driverOneOnOne').ok).toBe(false); expect(planAgenda(s, 'driverOneOnOne', player(s).drivers[0]!).ok).toBe(true); expect(planAgenda(s, 'factoryWalk').ok).toBe(true);
    expect(freeSlots(s)).toBe(0); expect(planAgenda(s, 'rest').ok).toBe(false); expect(unplanAgenda(s, s.agenda.planned[1]!.id).ok).toBe(true); expect(freeSlots(s)).toBe(1);
  });
  it('cumple lo planeado y cuenta qué pasó', () => {
    const s = fresh(); planAgenda(s, 'factoryWalk'); planAgenda(s, 'techMeeting'); const e = s.agenda.energy; for (let i = 0; i < 5; i++) { s.date = addDays(s.date, 1); dailyAgenda(s); }
    for (const p of s.agenda.planned) { expect(p.done).toBe(true); expect(String(p.vars?.text).length).toBeGreaterThan(20); expect(String(p.vars?.text)).not.toMatch(/\{|undefined|NaN/); } expect(s.agenda.energy).toBeLessThan(e);
  });
  it('repetir rinde menos y el cansancio saca una ranura', () => {
    const s = fresh(), a = quality(s, 'factoryWalk'); s.flags['world:ag.factoryWalk'] = s.date; const b = quality(s, 'factoryWalk'); expect(b.q).toBeLessThan(a.q); expect(b.fresh).toBeLessThan(a.fresh);
    const n = weekSlots(s); s.agenda.energy = 10; expect(weekSlots(s)).toBe(n - 1);
  });
  it('la semana sin usar recupera más que la llena', () => {
    const run = (n: number): number => { const s = fresh(); s.agenda.energy = 50; for (const a of (['factoryWalk', 'techMeeting', 'fanEvent', 'fiaMeeting'] as const).slice(0, n)) planAgenda(s, a); s.date = addDays(mondayOf(s.date), 7); weeklyAgenda(s); return s.agenda.energy; }; expect(run(0)).toBeGreaterThan(run(4) + 15);
  });
  it('ninguna actividad tiene textos rotos en ningún resultado', () => { for (const d of Object.values(ACTIVITIES)) for (const l of Object.values(d.texts)) for (const t of l) expect(t.length).toBeGreaterThan(15); });
});

describe('sucesos e historias', () => {
  it('no manda textos sin hechos ni con variables sin completar', () => {
    const s = fresh(), hueco = TEST_EVENTS.find(e => e.id === 'hueco')!, roto = TEST_EVENTS.find(e => e.id === 'roto')!, n = s.inbox.length; expect(eventWeight(s, hueco)).toBe(0); expect(fireEvent(s, roto)).toBe(false); expect(s.inbox.length).toBe(n);
  });
  it('un suceso no vuelve hasta cumplir la espera ni pasa el máximo por año', () => {
    const s = fresh(), e = TEST_EVENTS[0]!; expect(fireEvent(s, e)).toBe(true); expect(eventWeight(s, e)).toBe(0); s.date = addDays(s.date, 70); expect(eventWeight(s, e)).toBeGreaterThan(0); fireEvent(s, e); s.date = addDays(s.date, 70); expect(eventWeight(s, e)).toBe(0);
  });
  it('decidir aplica efectos una sola vez y la respuesta llega al día siguiente', () => {
    const s = fresh(); fireEvent(s, TEST_EVENTS[0]!); const m = s.inbox[0]!, rep = s.manager.reputation; expect(chooseInbox(s, m.id, 'b').ok).toBe(true); expect(s.manager.reputation).toBeCloseTo(rep - 1, 5); expect(chooseInbox(s, m.id, 'a').ok).toBe(false); expect(s.events.some(e => e.type === 'world:reply')).toBe(true);
  });
  it('lo que vence usa la opción por defecto', () => { const s = fresh(); fireEvent(s, TEST_EVENTS[0]!); const m = s.inbox[0]!; s.date = addDays(m.expires!, 1); expireInbox(s); expect(m.chosen).toBe('a'); });
  it('una historia recorre sus etapas y termina sola', () => {
    const s = fresh(); expect(startStory(s, 'st0')).toBe(true); expect(startStory(s, 'st0')).toBe(false); for (let i = 0; i < 60 && activeStories(s).length; i++) { dailyStories(s); for (const m of s.inbox) if (m.choices && !m.chosen) chooseInbox(s, m.id, m.choices[0]!.id); s.date = addDays(s.date, 1); }
    expect(s.storylines[0]!.done).toBe(true); expect(s.storylines[0]!.outcomeKey).toBe('Se habló.');
  });
  it('si el protagonista se va del mapa, la historia se cierra sin correo', () => {
    const s = fresh(); startStory(s, 'st0'); s.drivers[player(s).drivers[0]!]!.series = 'RETIRED'; const n = s.inbox.length; for (let i = 0; i < 5; i++) { dailyStories(s); s.date = addDays(s.date, 1); } expect(activeStories(s)).toHaveLength(0); expect(s.inbox.length).toBe(n);
  });
});

describe('efectos y acciones', () => {
  it('cada efecto cuenta qué movió', () => {
    const s = fresh(), out = applyEffects(s, [{ type: 'morale', target: '$driver', value: 4 }, { type: 'cash', value: -1 }, { type: 'board', value: 2 }, { type: 'flag', target: 'climate.unity', value: 3 }], { actors: { driver: player(s).drivers[0]! } }); expect(out).toHaveLength(4); for (const o of out) expect(o.text).toMatch(/[+−-]/);
  });
  it('ninguna acción rompe la partida aunque falten actores', () => { for (const k of Object.keys(HOOKS)) { const s = fresh(); expect(() => runHook(s, k, {}), k).not.toThrow(); expect(JSON.stringify(s)).not.toContain('null,"NaN"'); } }, 30_000);
  it('el piloto con dinero entra de reserva', () => { const s = fresh(); runHook(s, 'payDriver:Rolf_Van_Aert', {}); expect(s.drivers[player(s).reserve!]!.last).toBe('Van Aert'); });
  it('los multiplicadores del clima están acotados para todos', () => { const s = fresh(); for (const v of [0, 50, 100]) { s.climate = { factoryMorale: v, pressure: v, unity: v, leaks: v }; for (const t of s.teamOrder) { const m = climateMods(s, t); expect(m.pace).toBeGreaterThan(0.99); expect(m.pace).toBeLessThan(1.01); expect(m.dev).toBeLessThanOrEqual(1.07); expect(m.pit).toBeGreaterThanOrEqual(0.93); } } });
});

describe('prensa', () => {
  it('máximo tres preguntas y ninguna repetida en la temporada', () => {
    const s = fresh(), seen: string[] = []; for (let i = 0; i < 12; i++) { s.press = null; expect(openPress(s, 'prerace')).toBe(true); expect(s.press!.questions.length).toBeLessThanOrEqual(3); seen.push(...s.press!.questions.map(q => q.text)); } expect(new Set(seen).size).toBe(seen.length);
  });
  it('contradecirse sale publicado y cuesta', () => { const s = fresh(), rep = s.manager.reputation; say(s, 'title', 1, 'Vamos por el título.', {}); s.date = addDays(s.date, 20); expect(say(s, 'title', -1, 'Nunca hablamos de título.', {})).toContain('contrario'); expect(s.manager.reputation).toBeLessThan(rep); expect(s.news[0]!.headline).toContain('contradiction'); });
  it('lo prometido en público queda en el libro de compromisos', () => { const s = fresh(); say(s, 'driverSafe', 1, 'Tiene su lugar.', { driver: player(s).drivers[0]! }); const c = s.commitments.at(-1)!; expect(c.metric).toBe('world.keepDriver'); expect(commitText(c)).not.toContain('{'); say(s, 'driverSafe', 1, 'Lo repito.', { driver: player(s).drivers[0]! }); expect(s.commitments.filter(x => x.metric === 'world.keepDriver')).toHaveLength(1); });
  it('se puede mandar a la jefa de prensa', () => { const s = fresh(); openPress(s, 'prerace'); expect(skipPress(s).ok).toBe(true); expect(s.press!.done).toBe(true); expect(answerPress(s, 'q0', 'a').ok).toBe(false); });
});

describe('política, legales e inteligencia', () => {
  it('sin cuatro equipos, FIA y FOM no se aprueba nada', () => {
    const s = fresh(), def = proposalDef('cap.up')!, p = openProposal(s, def, 'fom', addDays(s.date, 1)); expect(p.threshold).toBeGreaterThanOrEqual(NORMAL_VOTES); for (const k of Object.keys(p.stances)) p.stances[k] = 100; p.stances.fia = -100; s.date = addDays(s.date, 1); api.advanceDay(s); expect(p.status).toBe('rejected');
  });
  it('con apoyo se aprueba y cambia el reglamento que viene', () => {
    const s = fresh(), def = proposalDef('cap.up')!, before = s.nextRegs.costCapM, p = openProposal(s, def, 'fom', addDays(s.date, 1)); for (const k of Object.keys(p.stances)) p.stances[k] = 100; api.advanceDay(s); expect(p.status).toBe('passed'); if (p.effectiveYear === s.nextRegs.year) expect(s.nextRegs.costCapM).toBeGreaterThan(before);
  });
  it('el lobby exige voto definido y gasta capital', () => { const s = fresh(), p = openProposal(s, proposalDef('cap.up')!, 'fom', addDays(s.date, 20)); player(s).politicalCapital = 50; expect(lobby(s, p.id, 'ferrari', 2).ok).toBe(false); vote(s, p.id, 'yes'); expect(lobby(s, p.id, 'ferrari', 2).ok).toBe(true); expect(player(s).politicalCapital).toBeLessThan(50); });
  it('los jefes rivales recuerdan con fecha y pesa en la relación', () => { const s = fresh(), r = player(s).relTeams.ferrari ?? 0; remember(s, 'ferrari', -20, 'Rompiste tu palabra'); expect(bossMemory(s, 'ferrari')[0]).toMatchObject({ delta: -20, text: 'Rompiste tu palabra', date: s.date }); expect(player(s).relTeams.ferrari).toBeLessThan(r); });
  it('un jefe con motivos te contesta citando el hecho, y no insiste a la semana', () => {
    const s = fresh(); for (const t of s.teamOrder) if (t !== s.playerTeam) { player(s).relTeams[t] = 0; remember(s, t, -30, 'Rompiste tu palabra en la votación del tope'); }
    let n = 0; for (let i = 0; i < 12; i++) { rivalMoves(s); const m = s.inbox.find(x => x.choices?.some(c => c.action?.startsWith('w:rival')) && !x.chosen); if (m) { n++; expect(m.body).toContain('rompiste tu palabra'); expect(chooseInbox(s, m.id, m.choices!.at(-1)!.id).ok).toBe(true); } } expect(n).toBe(1);
  });
  it('deber un favor, pagarlo con el voto y el pacto de no llamarse la gente', () => {
    const s = fresh(), p = openProposal(s, proposalDef('cap.up')!, 'fom', addDays(s.date, 25)); rivalChoice(s, 'haas', 'staff.sorry'); expect(favor(s, 'haas')).toBe(-1); rivalChoice(s, 'haas', `debt.pay.${p.id}.yes`); expect(favor(s, 'haas')).toBe(0); expect(s.commitments.some(c => c.metric === 'world.vote' && c.to.id === 'haas')).toBe(true);
    for (let i = 0; i < 20 && !pactUntil(s, 'haas'); i++) rivalChoice(s, 'haas', 'staff.pact'); expect(pactUntil(s, 'haas')! > s.date).toBe(true);
  });
  it('volver legal un piso cuesta centésimas, no décimas', () => {
    const s = fresh(), d = riskiest(player(s), 'floor')!, before = { ...d.stats }; d.legality = 60; makeLegal(d, 0.25); expect(d.legality).toBeGreaterThanOrEqual(90);
    for (const [k, v] of Object.entries(before)) if (typeof v === 'number' && v > 0) { const now = (d.stats as Record<string, number>)[k]!; expect(now / v, k).toBeGreaterThan(0.9); }
  });
  it('la inteligencia termina y deja un resultado', () => { const s = fresh(); expect(startIntel(s, { type: 'gps', target: 'ferrari' }).ok).toBe(true); expect(startIntel(s, { type: 'photos', target: 'ferrari' }).ok).toBe(false); for (let i = 0; i < 16; i++) api.advanceDay(s); expect(s.politics.intel[0]!.status).not.toBe('running'); if (s.politics.intel[0]!.status === 'success') expect(intelOn(s, 'ferrari')).toBeGreaterThan(10); });
});

describe('compromisos, voces, horizonte y documental', () => {
  it('avisa una vez, cumple o rompe, y renegocia una sola vez', () => {
    const s = fresh(), c = addCommitment(s, { to: { kind: 'press', id: 'press' }, textKey: 'com.press.result', vars: { n: 1, anio: s.year }, metric: 'world.constructorsPos', target: 1, due: addDays(s.date, 30) }); s.date = addDays(s.date, 12); dailyCommitments(s); dailyCommitments(s);
    expect(s.inbox.filter(m => m.subject.startsWith('Vence en'))).toHaveLength(1); expect(renegotiate(s, c.id).ok).toBe(true); if (c.status === 'open') expect(renegotiate(s, c.id).ok).toBe(false); c.status = 'open'; s.date = addDays(s.date, 25); dailyCommitments(s); expect(['kept', 'broken']).toContain(c.status);
  });
  it('las voces escriben sólo por un hecho y pueden irse', () => {
    const s = fresh(); expect(s.voices).toHaveLength(8); const n = s.inbox.length; for (let i = 0; i < 10; i++) { s.date = addDays(s.date, 7); weeklyVoices(s); } expect(s.inbox.length).toBe(n);
    voiceEvent(s, 'el podio en el Gran Premio de Prueba', { cook: 5 }); for (let i = 0; i < 2 && s.inbox.length === n; i++) weeklyVoices(s); const v = s.voices.find(x => x.role === 'cook')!; expect(memoryText(v.memory[0]!.key)).toContain('podio'); voiceChoice(s, v.id, 'go'); expect(v.gone).toBe(s.date);
  });
  it('siembra cuando no hay nada por venir', () => { const s = fresh(); player(s).projects = []; s.politics.proposals = []; s.commitments = []; s.decisions = []; s.inbox = []; s.storylines = []; expect(maturing(s, 7)).toBe(0); seedHorizon(s); expect(s.flags['world:seed']).toBe(mondayOf(s.date)); });
  it('el documental elige de 6 a 8 escenas con peso y sin huecos', () => {
    const s = fresh(); for (let i = 0; i < 14; i++) { s.date = addDays(`${s.year}-03-01`, i * 12); addMoment(s, 4 + (i % 6), ['mom.win', 'mom.podium', 'mom.zero', 'moment.upgradeHit', 'mom.driverSacked', 'mom.ultimatum', 'mom.voiceGone'][i % 7]!, { piloto: 'Ana Prueba', gp: 'GP', grilla: 5, pos: 3, pieza: 'el piso', lugar: 'Spa', nombre: 'Owen', area: 'cocina' }); }
    const d = documentary(s); expect(d.scenes.length).toBeGreaterThanOrEqual(6); expect(d.scenes.length).toBeLessThanOrEqual(8); for (const x of d.scenes) expect(x.text + x.title).not.toMatch(/\{|undefined/); expect([...d.scenes].sort((a, b) => (a.date < b.date ? -1 : 1))).toEqual(d.scenes); expect(sceneOf({ date: s.date, weight: 9, key: 'nadie.conoce', vars: {} })).toBeNull();
  });
  it('hay unos sesenta logros, con ids únicos', () => { expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(60); expect(new Set(ACHIEVEMENTS.map(a => a.id)).size).toBe(ACHIEVEMENTS.length); });
  it('un correo ajeno sin acción propia no rompe chooseInbox', () => { const s = fresh(), m = addInbox(s, { kind: 'info', from: 'X', fromRole: 'Y', subject: 'Z', body: 'W', choices: [{ id: 'k', label: 'K', action: 'accionQueNoExiste' }] }); expect(chooseInbox(s, m.id, 'k').ok).toBe(true); });
});
