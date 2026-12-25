import { describe, expect, it, vi } from 'vitest';
import { autopsy } from '../../src/core/engine/lapsim';
import type { SimEvent } from '../../src/core/types/session';
import { circuitIds } from '../../tools/balance/common';
import { auto, badNumbers, clone, force, make, player } from './engine-fixtures';

vi.setConfig({ testTimeout: 300_000 });
const TEAM = 'mclaren', rec = (d: NonNullable<SimEvent['decision']>): string | undefined => d.recommended;
const asked = (ev: SimEvent[]): SimEvent[] => ev.filter((e) => e.type === 'decision' && e.decision), solved = (ev: SimEvent[]): SimEvent[] => ev.filter((e) => e.type === 'decision' && !e.decision);

describe('decisiones con autos del jugador', () => {
  it('en seco pregunta poco, con opciones completas, y nunca dos juntas', () => {
    let n = 0; for (const [id, seed] of [['barcelona', 1], ['hungaroring', 2], ['baku', 3], ['interlagos', 4]] as const) {
      const s = make(id, { seed, player: TEAM }), ev = player(s, (d) => rec(d)), q = asked(ev); n += q.length; expect(s.finished).toBe(true); expect(q.length).toBeLessThanOrEqual(10);
      for (const e of q) { const d = e.decision!; expect(d.options.length).toBeGreaterThanOrEqual(2); expect(d.options.map((o) => o.id)).toContain(d.recommended); expect(d.expiresAt).toBeGreaterThan(e.t); expect(d.confidence).toBeGreaterThan(0); expect(s.sim.cars[e.car!]!.entry.isPlayer).toBe(true); for (const o of d.options) if (o.expectedPos) { expect(o.expectedPos[0]).toBeGreaterThanOrEqual(1); expect(o.expectedPos[1]).toBeGreaterThanOrEqual(o.expectedPos[0]); } }
      const res = s.result(); expect(badNumbers(res)).toEqual([]); for (const c of res.classification.filter((c) => c.teamId === TEAM && c.status === 'finished')) expect(new Set(c.stints.map((x) => x.compound)).size).toBeGreaterThan(1);
    }
    expect(n / 4).toBeGreaterThanOrEqual(2); expect(n / 4).toBeLessThanOrEqual(8);
  });
  it('al terminar deja escrito cómo salió cada una, para la confianza del muro', () => {
    const s = make('barcelona', { seed: 1, player: TEAM }); let odd = 0; const ev = player(s, (d) => { const o = d.options.find((x) => x.id !== d.recommended)!; odd++; return o.id; }), q = asked(ev), r = solved(ev);
    expect(odd).toBeGreaterThan(0); expect(r).toHaveLength(q.length); for (const e of r) { expect(typeof e.data!.choice).toBe('string'); expect(typeof e.data!.recommended).toBe('string'); expect(['player', 'engineer']).toContain(e.data!.by); if ('right' in e.data!) expect(typeof e.data!.right).toBe('boolean'); }
    expect(r.filter((e) => e.data!.by === 'player' && e.data!.choice !== e.data!.recommended).length).toBeGreaterThan(0); expect(s.result().events.filter((e) => e.type === 'decision' && e.data?.choice)).toHaveLength(r.length);
  });
  it('si no contestás, resuelve el ingeniero con lo recomendado', () => { const s = make('hungaroring', { seed: 2, player: TEAM }), ev = player(s, () => undefined), r = solved(ev); expect(asked(ev).length).toBeGreaterThan(0); for (const e of r) { expect(e.data!.by).toBe('engineer'); expect(e.data!.choice).toBe(e.data!.recommended); } });
  it('Safety Car y bandera roja: pregunta y obedece', () => {
    for (const need of ['sc', 'red'] as const) { const s = make('silverstone', { seed: 2, player: TEAM }); s.sim.skipPre(); const got: SimEvent[] = []; while (s.sim.lap < 20) { s.step(1); s.drainEvents().forEach((e) => { if (e.decision) s.decide(e.decision.id, e.decision.recommended!); }); } force(s, need, 200);
      let set = ''; for (let i = 0; i < 400; i++) { s.step(1); for (const e of s.drainEvents()) if (e.decision && e.data!.kind === need) { got.push(e); const o = e.decision.options.find((x) => x.command?.type === 'pit'); if (o?.command?.type === 'pit' && !set) { set = o.command.set; expect(s.decide(e.decision.id, o.id).ok).toBe(true); } } }
      for (let i = 0; i < 5000 && s.frame().phase === 'suspended'; i++) s.step(1); // con roja las gomas se montan al reanudar
      expect(got.length).toBeGreaterThan(0); expect(set).not.toBe(''); expect(s.sim.cars[got[0]!.car!]!.stints.length).toBeGreaterThan(1); expect(s.sim.cars[got[0]!.car!]!.tyreSets.find((x) => x.id === set)!.used).toBe(true); }
  });
});

describe('antes de largar', () => {
  it('hay rato en la grilla para cambiar de goma, y el cambio se respeta', () => {
    const s = make('spa', { seed: 1, player: TEAM }), me = s.sim.cars.findIndex((c) => c.entry.isPlayer); expect(s.frame().phase).toBe('pre'); const plans = s.strategies(me); expect(plans.length).toBeGreaterThan(1); const p = plans.find((x) => x.stints[0]!.kind !== plans[0]!.stints[0]!.kind) ?? plans[1]!;
    s.step(5); expect(s.command({ type: 'plan', car: me, plan: p }).ok).toBe(true); s.sim.skipPre(); while (s.frame().phase !== 'running') s.step(1); expect(s.frame().cars[me]!.tyre.set).toBe(p.stints[0]!.set);
  });
  it('con agua a la vista pregunta en la grilla y monta lo elegido', () => {
    let seen = false; for (let seed = 1; seed < 9 && !seen; seed++) { const s = make('spa', { seed, player: TEAM, dry: false }, (c) => { c.circuit.climate = c.circuit.climate.map((k) => ({ ...k, rainProb: 1 })); c.startWetness = 0.2; }); let pick: { car: number; set: string } | null = null;
      while (s.frame().phase !== 'running') { s.step(1); for (const e of s.drainEvents()) if (e.decision && e.data!.kind === 'grid' && !pick) { const o = e.decision.options.find((x) => x.id === 'fitI') ?? e.decision.options[0]!; expect(s.decide(e.decision.id, o.id).ok).toBe(true); pick = { car: e.car!, set: String(o.vars!.set) }; } }
      if (pick) { seen = true; expect(s.frame().cars[(pick as { car: number }).car]!.tyre.set).toBe((pick as { set: string }).set); } }
    expect(seen).toBe(true);
  });
  it('los planes son reglamentarios y distintos en todos los circuitos', () => {
    for (const id of circuitIds()) { const s = make(id, { player: TEAM }), me = s.sim.cars.findIndex((c) => c.entry.isPlayer), ps = s.strategies(me); expect(ps.length, id).toBeGreaterThan(1); for (const p of ps) { expect(new Set(p.stints.map((x) => x.compound)).size, id).toBeGreaterThan(1); expect(p.stints[p.stints.length - 1]!.endLap).toBe(s.sim.totalLaps); expect(new Set(p.stints.map((x) => x.set)).size).toBe(p.stints.length); for (let i = 1; i < p.stints.length; i++) expect(p.stints[i]!.endLap).toBeGreaterThan(p.stints[i - 1]!.endLap); } }
  });
});

describe('muro', () => {
  it('¿y si…?: contesta con sentido, no toca la carrera y no ve el futuro', () => {
    const s = make('silverstone', { seed: 3, player: TEAM }), t = make('silverstone', { seed: 3, player: TEAM }), me = s.sim.cars.findIndex((c) => c.entry.isPlayer); for (const x of [s, t]) { x.sim.skipPre(); while (x.sim.lap < 14) x.step(1); }
    const set = s.sim.cars[me]!.tyreSets.find((x) => !x.used && !x.returned && x.kind === 'H')!.id; for (const q of [{ type: 'pitNow', set }, { type: 'letPass' }, { type: 'pace', mode: 5 }, { type: 'pitOnLap', lap: 22, set }] as const) { const r = s.whatIf(me, q); expect(r.pos[0]).toBeLessThanOrEqual(r.likely); expect(r.pos[1]).toBeGreaterThanOrEqual(r.likely); expect(r.risk).toBeGreaterThanOrEqual(0); expect(r.risk).toBeLessThanOrEqual(1); }
    const i = s.insight(me); expect(badNumbers(i)).toEqual([]); s.step(300); t.step(300); expect(clone(s.frame())).toEqual(clone(t.frame()));
    const wet = make('silverstone', { seed: 3, player: TEAM, weatherSeed: 77 }); wet.sim.skipPre(); while (wet.sim.lap < 14) wet.step(1); expect(wet.whatIf(me, { type: 'pitNow', set }).likely).toBeGreaterThan(0);
  });
  it('autopsia del lunes: el camino real cae cerca del resultado real', () => {
    let err = 0, n = 0; for (const seed of [1, 2]) { const s = auto(make('interlagos', { seed })), r = s.result(); for (const k of [0, 4, 9]) { const c = r.classification[k]!, a = autopsy(s.config, r, c.idx, { lap: Math.max(8, (c.stints[0]?.to ?? 20) - 6), kind: 'H' }); expect(a.real).toBe(c.pos); expect(a.pos[0]).toBeLessThanOrEqual(a.pos[1]); err += Math.abs(a.base.likely - c.pos); n++; } } expect(err / n).toBeLessThan(3);
  });
  it('órdenes de equipo: cambio, prohibido atacar, y quedan en el resultado', () => {
    let done = 0; for (let seed = 1; seed < 13 && !done; seed++) { // hace falta que los dos queden pegados en la pista, y eso depende de la largada
      const s = make('barcelona', { seed, player: TEAM }, (c) => { const t = c.entries.filter((e) => e.teamId === TEAM); t[0]!.gridPos = 5; t[1]!.gridPos = 6; c.entries.filter((e) => e.teamId !== TEAM).forEach((e, i) => { e.gridPos = i < 4 ? i + 1 : i + 3; }); for (const e of t) { e.morale = 95; e.traits = ['teamPlayer']; } }); s.sim.skipPre(); while (s.sim.lap < 3) s.step(1);
      let ok = false; for (let i = 0; i < 900 && !ok; i++) { s.step(1); s.drainEvents().forEach((e) => { if (e.decision) s.decide(e.decision.id, 'free'); }); const [a, b] = s.sim.cars.filter((c) => c.entry.isPlayer).sort((x, y) => x.pos - y.pos); if (a!.pos === b!.pos - 1) ok = s.command({ type: 'teamOrder', order: 'swap' }).ok; } if (!ok) continue;
      s.step(300); if (!s.command({ type: 'teamOrder', order: 'hold' }).ok) continue; s.runToEnd(); const o = s.result().orders!.filter((x) => x.teamId === TEAM); expect(o.some((x) => x.order === 'swap')).toBe(true); expect(o.some((x) => x.order === 'hold')).toBe(true); if (o.some((x) => x.order === 'swap' && x.accepted && x.done)) done = seed;
    } expect(done).toBeGreaterThan(0);
  });
  it('reglas de la casa: con «después de las paradas, nadie ataca» los compañeros no se pasan', () => {
    const count = (racing: 'free' | 'holdAfterStops'): number => { let n = 0; for (const seed of [1, 2, 3]) { const s = make('monza', { seed }, (c) => { c.houseRules = Object.fromEntries([...new Set(c.entries.map((e) => e.teamId))].map((t) => [t, { pitPriority: 'ahead' as const, swapBackAfterBadStop: true, racing }])); }); auto(s); const E = s.config.entries; const swaps = s.sim.events.filter((e) => e.type === 'teamOrderObeyed'); n += s.sim.events.filter((e) => e.type === 'overtake' && E[e.car!]!.teamId === E[e.other!]!.teamId && e.lap > 40 && !swaps.some((o) => Math.abs(o.t - e.t) < 40 && [o.car, o.other].includes(e.car) && [o.car, o.other].includes(e.other))).length; // un cambio ordenado no es un ataque
      } return n; };
    const free = count('free'), hold = count('holdAfterStops'); expect(hold).toBeLessThanOrEqual(free); expect(hold).toBeLessThan(6);
  });
  it('invitado al podio: queda en el resultado', () => { const s = make('monza', { laps: 5, player: TEAM }); s.sim.skipPre(); while (s.sim.lap < 2) s.step(1); expect(s.command({ type: 'podiumGuest', staffId: 'st1' }).ok).toBe(true); s.runToEnd(); expect(s.result().events.some((e) => e.data?.podiumGuest === 'st1')).toBe(true); });
  it('sólo se manda sobre los autos propios', () => { const s = make('monza', { laps: 5, player: TEAM }), other = s.sim.cars.findIndex((c) => !c.entry.isPlayer); expect(s.command({ type: 'pace', car: other, mode: 5 })).toEqual({ ok: false, reason: 'notYours' }); });
});
