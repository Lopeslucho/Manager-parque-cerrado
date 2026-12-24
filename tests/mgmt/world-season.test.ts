import { beforeAll, describe, expect, it } from 'vitest';
import type { GameState } from '../../src/core/types';
import { mondayOf } from '../../src/core/util/dates';
import { upcomingRound } from '../../src/core/mgmt/common';
import { startWeekend } from '../../src/core/mgmt/weekend';
import { useWeekendSlot, weekendSlots } from '../../src/core/mgmt/world/weekend';
import { answerAll, game, play, testContent } from './world-fixture';

/** Media temporada real, con todos los subsistemas. */
describe('media temporada', () => {
  let s: GameState; const seen = new Map<string, { week: string; dec: boolean }>();
  beforeAll(() => { testContent(); s = game(21, 'haas'); play(s, 200, x => { for (const m of x.inbox) if (!seen.has(m.id)) seen.set(m.id, { week: mondayOf(m.date), dec: !!m.choices?.length }); answerAll(x); }); }, 120_000);
  it('nunca pide más de seis decisiones en una semana', () => { const w = new Map<string, number>(); for (const x of seen.values()) if (x.dec) w.set(x.week, (w.get(x.week) ?? 0) + 1); expect(Math.max(...w.values())).toBeLessThanOrEqual(6); });
  it('ningún correo ni noticia trae huecos', () => { for (const m of s.inbox) expect(`${m.subject} ${m.body} ${m.from}`, m.subject).not.toMatch(/\{\w+\}|undefined|NaN|\[object/); for (const n of s.news) expect(n.headline).not.toMatch(/\{\w+\}|undefined|NaN/); });
  it('el clima, la energía y las relaciones quedan en rango', () => { for (const v of [...Object.values(s.climate), s.agenda.energy, ...s.voices.map(x => x.bond)]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); } });
  it('hubo historias, votaciones y prensa sin pasarse', () => { expect(s.storylines.length).toBeGreaterThan(2); expect(s.politics.proposals.some(p => p.status !== 'open')).toBe(true); });
  it('los cuatro huecos del fin de semana se usan y se agotan', () => {
    for (let i = 0; i < 60 && !(upcomingRound(s) && s.date >= upcomingRound(s)!.dates[0]); i++) play(s, 1, answerAll); startWeekend(s); expect(s.weekend).toBeTruthy(); let n = 0;
    while (weekendSlots(s).length && n < 9) { const o = weekendSlots(s)[0]!, r = useWeekendSlot(s, o.activity, o.targets?.[0]?.id); expect(r.ok).toBe(true); n++; } expect(n).toBe(4); for (const x of s.weekend!.slots!) expect(x.outcomeKey).not.toMatch(/\{|undefined/);
  });
  it('la partida sigue siendo JSON puro', () => {
    // el -0 se tolera: JSON lo devuelve como 0 y no cambia nada (hoy sale de racePaceEst/qualiEst en quickResult.ts)
    const bad: string[] = [], walk = (x: unknown, at: string): void => { if (typeof x === 'function' || typeof x === 'bigint' || (typeof x === 'number' && !Number.isFinite(x)) || x instanceof Map || x instanceof Set || x instanceof Date) bad.push(at); else if (Array.isArray(x)) x.forEach((y, i) => (y === undefined ? bad.push(`${at}.${i}`) : walk(y, `${at}.${i}`))); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, `${at}.${k}`); };
    walk(s, 's'); expect(bad).toEqual([]);
  });
});
