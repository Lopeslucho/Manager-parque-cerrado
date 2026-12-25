/** Lo que alguna vez trabó o arruinó una partida jugada con clics: simulacro, votaciones sin contestar y novatos en la primera práctica. */
import '../../src/core/mgmt/subsystems';
import { beforeAll, describe, expect, it } from 'vitest';
import type { GameState, TrackGeom } from '../../src/core/types';
import { Session } from '../../src/core/engine/session';
import { api } from '../../src/core/mgmt/api';
import { isPending } from '../../src/core/mgmt/common';
import { buildDrill, countDrill } from '../../src/core/mgmt/whatif';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { openProposal } from '../../src/core/mgmt/world/politics';
import { PROPOSALS } from '../../src/core/mgmt/world/proposals';
import { addDays } from '../../src/core/util/dates';
import { geom } from '../../tools/balance/common';
import { answerAll, game, testContent } from './world-fixture';

let base: GameState; const fresh = (): GameState => structuredClone(base);
beforeAll(() => { testContent(); base = game(11, 'alpine'); });

describe('simulacro de muro', () => {
  it('los autos del jugador no entran a boxes si nadie lo pidió, y los dos primeros son en seco', () => {
    for (const seed of [11, 12, 13]) {
      const s = game(seed, 'alpine'), g = geom(s.season.rounds[0]!.circuit) as TrackGeom;
      for (let n = 0; n < 2; n++) {
        const cfg = buildDrill(s, g), ses = new Session(cfg); let wet = 0;
        for (let i = 0; i < 4000 && !ses.finished; i++) { ses.step(1); wet = Math.max(wet, ses.sim.weather.wetness); ses.drainEvents(); }
        expect(ses.finished).toBe(true); expect(wet).toBeLessThan(0.05); countDrill(s);
        const mine = ses.result().classification.filter(c => c.teamId === s.playerTeam); expect(mine).toHaveLength(2); for (const c of mine) expect(c.stops, `${seed}/${n} ${c.driverId}`).toBe(0);
      }
    }
  }, 90_000);
});

describe('votaciones de la Comisión', () => {
  it('la que nadie contesta queda como abstención, no traba el calendario y no baja las siglas a minúscula', () => {
    for (const def of PROPOSALS.slice(0, 6)) {
      const s = fresh(), p = openProposal(s, def, 'fia', addDays(s.date, 6)); let asked = 0;
      for (let i = 0; i < 9; i++) { api.advanceDay(s); const m = s.inbox.find(x => x.choices?.some(c => c.action?.startsWith(`w:vote:${p.id}:`))); if (m && isPending(m)) { asked++; expect(m.expires! < p.votesOn).toBe(true); } }
      expect(asked).toBeGreaterThan(0); expect(p.status).not.toBe('open'); expect(s.inbox.filter(m => isPending(m) && m.choices!.some(c => c.action?.startsWith('w:vote:')))).toHaveLength(0);
      expect(s.inbox.some(m => /us\$/.test(m.subject))).toBe(false);
    }
  });
  it('contestar la carta el último día registra el voto', () => {
    const s = fresh(), p = openProposal(s, PROPOSALS[0]!, 'fia', addDays(s.date, 5)); let m; for (let i = 0; i < 5 && !m; i++) { api.advanceDay(s); m = s.inbox.find(x => isPending(x) && x.choices!.some(c => c.action?.startsWith(`w:vote:${p.id}:`))); }
    while (s.date < m!.expires!) api.advanceDay(s); expect(isPending(m!)).toBe(true); expect(api.chooseInbox(s, m!.id, 'yes').ok).toBe(true); expect(p.playerVote).toBe('yes'); api.advanceDay(s); expect(p.status).not.toBe('open');
  });
});

describe('novatos en la primera práctica', () => {
  it('nadie los usa en las dos primeras fechas, ninguno maneja dos autos y todos los equipos cumplen el año', () => {
    const s = game(21, 'ferrari'), per: number[] = [], need = s.regs.mandatoryRookieFP1;
    while (s.season.rounds.some(r => r.status !== 'done' && r.status !== 'cancelled')) {
      answerAll(s); const r = api.nextRound(s); if (!r) break; if (s.date < r.dates[0]) { api.advanceDay(s); continue; }
      const race = new Set(s.teamOrder.flatMap(t => s.teams[t]!.cars.map(c => c.driverId))); simulateWeekend(s);
      const fp = s.season.rounds.find(x => x.round === r.round)!.results.FP1; if (!fp) { per.push(0); continue; }
      const ids = fp.classification.map(c => c.driverId); expect(new Set(ids).size, `fecha ${r.round}`).toBe(ids.length); per.push(ids.filter(d => !race.has(d)).length);
    }
    expect(per[0]! + per[1]!).toBe(0); expect(per.length).toBeGreaterThan(20);
    for (const t of s.teamOrder) { const n = [0, 1].reduce((a, c) => a + Number(s.flags[`core:rk:${t}:${c}`] ?? 0), 0); expect(n, `${t} ${per.join(',')}`).toBeGreaterThanOrEqual(need); }
  }, 90_000);
});
