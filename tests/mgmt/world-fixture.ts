/** Partida real con un banco de textos mínimo: prueba el motor sin depender de lo que escriba el guion. */
import type { EventDef, StorylineDef } from '../../src/content/types';
import type { GameSettings, GameState, NewGameOptions } from '../../src/core/types';
import { api } from '../../src/core/mgmt/api';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { chooseInbox } from '../../src/core/mgmt/world/mail';
import { setContent } from '../../src/core/mgmt/world/content';
import { player, upcomingRound } from '../../src/core/mgmt/common';

const ev = (id: string, kind: EventDef['kind'], weight: EventDef['weight'], decide = true): EventDef => ({
  id, kind, from: 'Prueba', fromRole: 'Banco', subject: [`Asunto ${id} de {equipo}`], body: ['Cuerpo con {equipo} y {pos}.', 'Otra variante con {equipo}.'], cooldownDays: 60, maxPerSeason: 2, weight,
  ...(decide ? { choices: [{ id: 'a', label: 'Sí', effects: [{ type: 'board', value: 1 }] }, { id: 'b', label: 'No', effects: [{ type: 'reputation', value: -1 }], reply: ['Quedó anotado, {jefe}.'] }] } : {}),
});
const KINDS = ['driver', 'staff', 'board', 'sponsor', 'decision'] as const;
export const TEST_EVENTS: EventDef[] = [
  ...Array.from({ length: 45 }, (_, i) => ev(`dec${i}`, KINDS[i % KINDS.length]!, () => 1 + (i % 3))), ...Array.from({ length: 25 }, (_, i) => ev(`inf${i}`, 'info', () => 1, false)),
  { ...ev('hueco', 'info', () => 50, false), subject: ['Sin datos'], body: ['No cita nada.'] }, { ...ev('roto', 'info', () => 5, false), body: ['Falta {variableQueNoExiste} de {equipo}'] },
];
export const TEST_STORIES: StorylineDef[] = Array.from({ length: 12 }, (_, i) => ({
  id: `st${i}`, title: `Historia ${i}`, cooldownDays: 300, weight: () => 1, actors: (s: GameState) => ({ driver: player(s).drivers[i % 2]! }), first: 'uno',
  stages: {
    uno: { kind: 'driver', from: '{piloto}', fromRole: 'Piloto', subject: ['Inicio con {piloto}'], body: ['Algo pasa con {piloto}.'], delayDays: [0, 2], choices: [{ id: 'x', label: 'Hablar', effects: [{ type: 'morale', target: '$driver', value: 3 }], next: 'dos' }, { id: 'y', label: 'Dejarlo', effects: [], next: [{ stage: 'dos', weight: 1 }, { stage: 'tres', weight: 2 }] }] },
    dos: { kind: 'driver', from: '{piloto}', fromRole: 'Piloto', subject: ['Sigue {piloto}'], body: ['{piloto} vuelve al tema.'], delayDays: [6, 14], next: 'tres' },
    tres: { kind: 'info', from: '{piloto}', fromRole: 'Piloto', subject: ['Cierre de {piloto}'], body: ['{piloto} cierra el tema.'], delayDays: [5, 9], end: true, outcome: 'Se habló.' },
  },
}));
export function testContent(): void {
  setContent({
    events: TEST_EVENTS, storylines: TEST_STORIES,
    pickPress: (s, ctx, n, rnd, avoid) => Array.from({ length: 90 }, (_, i) => `q-${ctx}-${i}`).filter(q => !avoid?.includes(q)).sort(() => rnd() - 0.5).slice(0, n).map((id, i) => ({
      def: { id }, actors: { driver: player(s).drivers[0]! }, vars: {}, outlet: 'Gaceta', text: `Pregunta ${id}`,
      options: [{ id: 'a', tone: 'calm' as const, text: 'Tranquilos.', effects: [{ type: 'board' as const, value: 1 }] }, { id: 'b', tone: 'bold' as const, text: 'Vamos a ganar.', effects: [{ type: 'flag' as const, target: i % 2 ? 'said.title' : 'said.driverSafe', value: 1 }, { type: 'fanbase' as const, value: 1 }] }, { id: 'c', tone: 'honest' as const, text: 'No alcanza.', effects: [{ type: 'flag' as const, target: 'said.title', value: -1 }] }],
    })),
    pressHeadline: () => null, pressArticle: null, writeNews: (key, vars) => ({ outlet: 'Gaceta', headline: `${key} ${String(vars.equipo ?? vars.piloto ?? '')}`, body: JSON.stringify(vars), tone: 0, big: false, variant: 0, reactions: [] }),
    actorVars: null, agenda: {}, achievements: {}, voices: {}, moments: {},
  });
}
const D = { mode: 'yo' as const };
export const SETTINGS: GameSettings = { difficulty: 'realista', autosave: false, rookieHelp: true, delegate: { setup: { mode: 'resolve' }, strategy: { mode: 'resolve' }, parts: { mode: 'resolve' }, pu: { mode: 'resolve' }, sponsors: D, press: D, scouting: D, pitTraining: D, manufacture: { mode: 'resolve' }, staff: D }, stopOn: { info: false, decision: true, report: false, offer: true, board: true, fia: true, press: true, staff: true, driver: true, sponsor: true, academy: false, result: false } };
export function game(seed = 7, team = 'alpine', o: Partial<NewGameOptions> = {}): GameState {
  return api.newGame({ mode: 'career', seed, saveName: 'prueba', createdOn: '2026-01-01', manager: { name: 'Alex Prueba', nat: 'AR', avatar: 'a1', background: 'engineer' }, team, settings: structuredClone(SETTINGS), ...o });
}
/** Resuelve todo lo pendiente con una regla determinista por correo. Con trabajo, rechaza las ofertas de otros equipos: las pruebas siguen a un equipo. */
export function answerAll(s: GameState, pick: (n: number, i: number) => number = (n, i) => i % n): void {
  let i = 0; for (const m of [...s.inbox]) if (m.choices?.length && !m.chosen) { const by = m.choices[pick(m.choices.length, i++)]!.id, job = !s.manager.unemployed && m.choices.some(c => c.action?.startsWith('biz:job:accept')), r = chooseInbox(s, m.id, job ? 'no' : by); if (!r.ok) for (const c of m.choices) if (chooseInbox(s, m.id, c.id).ok) break; }
  if (s.press && !s.press.done) for (const q of [...s.press.questions]) if (!q.answered) api.answerPress(s, q.id, q.options[i++ % q.options.length]!.id);
}
/** Juega días sin interfaz. `each` corre todos los días antes de avanzar. */
export function play(s: GameState, days: number, each?: (s: GameState) => void): void {
  for (let i = 0; i < days; i++) { each?.(s); const r = upcomingRound(s); if (r && s.date >= r.dates[0] && !s.manager.unemployed) { simulateWeekend(s); continue; } api.advanceDay(s); }
}
