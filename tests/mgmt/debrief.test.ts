/** Las causas del informe de carrera tienen que cerrar: texto, valor y suma cuentan lo mismo, contra el puesto esperado. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Explanation, GameState, RoundState } from '../../src/core/types';
import { api } from '../../src/core/mgmt/api';
import { advance } from '../../src/core/mgmt/advance';
import { balanceOf, debriefCar, debriefRound, topCauses } from '../../src/core/mgmt/debrief';
import { newGame } from '../../src/core/mgmt/newgame';
import { simulateWeekend } from '../../src/core/mgmt/weekend';
import { options } from '../../tools/balance/season-report';

const done: { s: GameState; r: RoundState }[] = [];
beforeAll(() => {
  for (const [team, seed] of [['haas', 3], ['ferrari', 8]] as const) {
    const s = newGame(options(seed, team)); let n = 0;
    while (n < 6) if (advance(s, 9).reason === 'weekend') { const r = s.season.rounds[s.season.current]!; simulateWeekend(s); n++; done.push({ s: structuredClone(s), r: structuredClone(r) }); }
  }
}, 120_000);
const each = (f: (s: GameState, r: RoundState) => void): void => { for (const x of done) f(x.s, x.r); };

describe('causas de la carrera', () => {
  it('por auto, la suma de las causas es esperado menos puesto final, en los 22 autos', () => each((s, r) => {
    for (const c of r.results.RACE!.classification) {
      if (c.status === 'dns') continue; const l = debriefCar(s, r, r.results.RACE!, c), v = l[0]!.vars!;
      expect(l.length).toBeGreaterThan(0); expect(l.every(x => Number.isInteger(x.places) && x.vs === 'expected')).toBe(true);
      expect(v.final).toBe(c.pos); expect(balanceOf(l), `${r.circuit} ${c.driverId}`).toBe(Number(v.esperado) - c.pos);
    }
  }));
  it('lo que se muestra son tres renglones, hasta cinco si el resto pesa mucho, y siguen sumando lo mismo', () => each((s, r) => {
    const mine = r.results.RACE!.classification.filter(c => c.teamId === s.playerTeam), car = (k: number): Explanation[] => s.debriefs[`r${s.season.year}-${r.round}:${k}`]!;
    for (const k of [0, 1]) { const l = car(k), v = l[0]!.vars!, c = mine.find(x => x.idx % 2 === k)!; expect(l.length).toBeLessThanOrEqual(5); expect(v.final).toBe(c.pos); expect(balanceOf(l), `${r.circuit} ${k}`).toBe(Number(v.esperado) - c.pos); }
    const want = balanceOf(car(0)) + balanceOf(car(1));
    const shown = api.explainRound(s, r.round); expect(shown.length).toBeGreaterThan(0); expect(shown.length).toBeLessThanOrEqual(5); expect(balanceOf(shown)).toBe(want);
  }));
  it('el número del texto es el del costado: estrategia, largada, sanciones y abandonos ajenos', () => each((s, r) => {
    const same = (l: Explanation[]): void => { for (const x of l) if (/^res\.(strategy|start|gridPenalty|rivals\.out)/.test(x.key)) expect(Number(x.vars!.n), x.key).toBe(Math.abs(x.places!)); };
    for (const c of r.results.RACE!.classification) same(debriefCar(s, r, r.results.RACE!, c)); same(debriefRound(s, r));
  }));
  it('juntar causas menores no cambia la suma ni repite renglones', () => {
    const l = [4, -3, 2, -1, 1, 1].map((places, i): Explanation => ({ key: `res.k${i}`, weight: places, places, vars: { piloto: 'Uno' } })), t = topCauses(l);
    expect(t.length).toBe(3); expect(balanceOf(t)).toBe(4); expect(new Set(t.map(x => x.key)).size).toBe(3);
  });
});
