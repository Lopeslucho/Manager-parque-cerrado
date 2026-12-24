import { beforeAll, describe, expect, it } from 'vitest';
import type { GameState, InboxItem } from '../../src/core/types';
import '../../src/core/mgmt/world';
import { content } from '../../src/core/mgmt/world/content';
import { knownAction } from '../../src/core/mgmt/world/hooks';
import { answerAll, game, play } from './world-fixture';

/** Con los textos reales del juego (los que wire.ts encuentre): revisa solo lo que se vaya entregando. */
describe('textos reales', () => {
  let s: GameState; const seen = new Map<string, InboxItem>();
  beforeAll(() => { s = game(5, 'alpine'); play(s, 230, x => { for (const m of x.inbox) if (!seen.has(m.id)) seen.set(m.id, m); answerAll(x); }); }, 180_000);
  it('todas las acciones de los textos existen', () => {
    const l = [...content().events.map(e => ({ id: e.id, m: e })), ...content().storylines.flatMap(d => Object.entries(d.stages).map(([k, m]) => ({ id: `${d.id}/${k}`, m })))];
    const bad = l.flatMap(({ id, m }) => [m.action, ...(m.choices ?? []).map(c => c.action)].filter((a): a is string => !!a && !knownAction(a)).map(a => `${id}: ${a}`)); expect(bad).toEqual([]);
  });
  it('ningún correo sale con huecos ni contracciones rotas', () => { for (const m of seen.values()) expect(`${m.from} | ${m.subject} | ${m.body}`, m.subject).not.toMatch(m.vars?._src || m.vars?.voice ? /\{[^}]*\}|—|undefined|NaN|\[object|\bde el [a-z]/ : /\{[^}]*\}|undefined|NaN|\[object/); });
  it('arrancan historias escritas y escriben las voces de la fábrica', () => { expect(s.storylines.length).toBeGreaterThan(2); expect([...seen.values()].filter(m => m.vars?.voice).length).toBeGreaterThan(3); });
});
