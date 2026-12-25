import { describe, expect, it, vi } from 'vitest';
import { Session, restoreSession } from '../../src/core/engine/session';
import type { SessionFrame } from '../../src/core/types/session';
import { auto, badNumbers, clone, events, force, make } from './engine-fixtures';

vi.setConfig({ testTimeout: 300_000 }); // carreras enteras: en una máquina cargada tardan
const light = (s: Session): unknown => { const r = clone(s.result()) as unknown as Record<string, unknown>; delete r.events; return r; };

describe('determinismo y guardado', () => {
  it('la misma semilla da la misma carrera, evento por evento; otra semilla, otra', () => {
    const o = { laps: 12, seed: 4 }, a = auto(make('monza', o)), b = auto(make('monza', o)); expect(b.result()).toEqual(a.result()); expect(events(a, 'overtake').length).toBeGreaterThan(5);
    expect(light(auto(make('monza', { laps: 12, seed: 5 })))).not.toEqual(light(a));
  });
  it('da igual avanzar de a mucho o de a poco', () => { const a = make('spa', { laps: 4 }), b = make('spa', { laps: 4 }); for (const s of [a, b]) for (const c of s.sim.cars) c.auto = true; while (!a.finished) a.step(1); while (!b.finished) b.step(1 / 60); expect(b.result()).toEqual(a.result()); });
  it.each([['en verde', undefined], ['con Safety Car', 'sc'], ['con bandera roja', 'red']] as const)('guardar a mitad de carrera y restaurar sigue idéntico: %s', (_, need) => {
    const a = make('baku', { laps: 9, seed: 2 }); for (const c of a.sim.cars) c.auto = true; a.sim.skipPre(); while (a.sim.lap < 4) a.sim.step(); if (need) force(a, need, 60); for (let i = 0; i < 377; i++) a.sim.step();
    const b = restoreSession(clone(a.config), JSON.parse(JSON.stringify(a.save()))) as Session; a.runToEnd(); b.runToEnd(); expect(light(b)).toEqual(light(a)); expect(b.sim.events.map((e) => [e.t, e.type, e.car])).toEqual(a.sim.events.map((e) => [e.t, e.type, e.car]));
  });
  it('guardar en clasificación y en práctica también', () => {
    for (const kind of ['Q', 'FP1'] as const) { const a = make('monza', { kind, seed: 3 }, (c) => { if (kind === 'FP1') c.durationS = 1200; }); for (const c of a.sim.cars) c.auto = true; for (let i = 0; i < 6000; i++) a.sim.step(); const b = restoreSession(clone(a.config), JSON.parse(JSON.stringify(a.save()))) as Session; a.runToEnd(); b.runToEnd(); expect(light(b)).toEqual(light(a)); }
  });
});

describe('señales para el 3D', () => {
  it('nada salta: posición, velocidad, costado, deriva y marcha; todo finito y en rango', () => {
    const s = make('suzuka', { laps: 14, seed: 6 }), L = s.config.geom.lengthM; let prev: { s: number; d: number; v: number; yaw: number; st: string; pit: number }[] | null = null; let jumps = 0, side = 0, accel = 0, yaw = 0; const bad = new Set<string>();
    auto(s, () => {
      const f: SessionFrame = s.frame(), now = f.cars.map((c) => ({ s: c.s, d: c.d, v: c.v, yaw: c.yaw, st: c.status, pit: c.pitS }));
      f.cars.forEach((c, i) => {
        if (c.soc < 0 || c.soc > 1 || c.throttle < 0 || c.throttle > 1.01 || c.brake < 0 || c.brake > 1.01 || c.gear < 0 || c.gear > 8 || c.rpm > 16000 || c.v < 0 || c.v > 105 || c.fuelKg < 0 || c.s < 0 || c.s >= L + 1) bad.add(`${c.status} soc${c.soc} thr${c.throttle} br${c.brake} g${c.gear} rpm${c.rpm} v${c.v} s${c.s}`);
        const p = prev?.[i]; if (!p || p.st === 'retired' || c.status === 'retired' || c.status === 'grid' || p.st === 'grid') return; if ((p.pit >= 0) !== (c.pitS >= 0)) return;
        let ds = c.s - p.s; if (ds < -L / 2) ds += L; if (c.pitS < 0 && (ds < -0.5 || ds > 11)) jumps++; if (c.pitS < 0 && Math.abs(c.d - p.d) > 0.6 + c.v * 0.035) side++; if (Math.abs(c.v - p.v) > 7 && !(c.status === 'stopped' || c.status === 'slowing')) accel++; const dy = Math.abs(c.yaw - p.yaw); if (Math.min(dy, 2 * Math.PI - dy) > 1.3) yaw++;
      }); prev = now;
    });
    expect([...bad].slice(0, 3)).toEqual([]); expect({ jumps, side, accel, yaw }).toEqual({ jumps: 0, side: 0, accel: 0, yaw: 0 }); expect(badNumbers(s.frame())).toEqual([]);
  });
  it('dos autos no ocupan el mismo lugar: ni una largada ni una carrera los deja encimados', () => {
    let deep = 0, worst = 0, t = 0; for (const [id, seed] of [['monza', 1], ['monaco', 2], ['baku', 3]] as const) auto(make(id, { seed, laps: 15 }), ({ sim: S }) => {
      t += 0.1; for (let q = 0; q < S.nRing; q++) for (let e = 1; e < 4 && e < S.nRing; e++) { const b = S.cars[S.ring[q]!]!, a = S.cars[S.ring[(q + e) % S.nRing]!]!; if (a.zone !== 2 || b.zone !== 2) continue; let g = a.s - b.s; if (g < 0) g += S.track.L; if (g > 5.4) break; const dep = Math.min(5.4 - g, 1.9 - Math.abs(a.d - b.d)); if (dep > 0.7) deep += 0.1; if (dep > worst) worst = dep; }
    });
    expect(t).toBeGreaterThan(3000); expect(deep / 3).toBeLessThan(2.5); expect(worst).toBeLessThan(1.9); // segundos·par por carrera, sumando los 22 autos
  });
});

/** carrera en marcha en la vuelta 5 y sin ninguna neutralización propia todavía: la que se mide es la que fuerza la prueba */
const quiet = (id: string, laps: number, from: number): Session => { for (let seed = from; ; seed++) { const s = make(id, { laps, seed }); for (const c of s.sim.cars) c.auto = true; s.sim.skipPre(); while (s.sim.lap < 5) s.sim.step(); if (s.sim.control.flag === 'green' && !events(s, 'scStart').length && !events(s, 'vscStart').length) return s; } };

describe('banderas', () => {
  it('Safety Car: junta al pelotón, nadie pasa y se relanza', () => {
    const s = quiet('silverstone', 16, 4), S = s.sim; force(s, 'sc', 150); const spread = (): number => { const v = S.cars.filter((c) => !c.retired).map((c) => c.dist); return Math.max(...v) - Math.min(...v); };
    let green = 0, min = 1e9; const over = events(s, 'overtake').length; let during = 0; for (let i = 0; i < 9000 && !green; i++) { S.step(); if (S.control.flag === 'sc') { min = Math.min(min, spread()); during = events(s, 'overtake').length - over; } else if (S.control.flag === 'green' && min < 1e9) green = S.t; }
    expect(green).toBeGreaterThan(0); expect(events(s, 'scStart')).toHaveLength(1); expect(events(s, 'scIn').length).toBeGreaterThan(0); expect(min).toBeLessThan(1500); expect(during).toBeLessThan(8) /* sólo los que salen de boxes; antes dos autos a la par se alternaban y daba más de 10 */; auto(s); expect(s.result().sc).toBe(events(s, 'scStart').length); expect(badNumbers(s.result())).toEqual([]);
  });
  it('VSC: todos más lento y sin pases', () => {
    const s = quiet('silverstone', 12, 3), S = s.sim; force(s, 'vsc', 80); for (let i = 0; i < 250; i++) S.step(); const n = events(s, 'overtake').length; let v = 0, vr = 0; for (let i = 0; i < 400 && S.control.flag === 'vsc'; i++) { S.step(); for (const c of S.cars) if (c.zone === 2 && !c.retired) { v += c.v; vr += S.track.vRef(c.s); } }
    /* real 2019-26: la vuelta con VSC tarda 1,29 a 1,44 veces la verde */ expect(v / vr).toBeLessThan(0.78); expect(v / vr).toBeGreaterThan(0.6); expect(events(s, 'overtake').length - n).toBeLessThan(4); auto(s); expect(events(s, 'vscEnd').length).toBeGreaterThan(0);
  });
  it('bandera roja: todos a la calle de boxes, gomas nuevas y relargada', () => {
    const s = make('mexico', { laps: 16, seed: 3 }); for (const c of s.sim.cars) c.auto = true; s.sim.skipPre(); while (s.sim.lap < 6) s.sim.step(); force(s, 'red'); auto(s); const r = s.result(); expect(r.red).toBe(1); expect(events(s, 'restart').length).toBeGreaterThan(0);
    const fin = r.classification.filter((c) => c.status === 'finished'); expect(fin.length).toBeGreaterThan(14); expect(fin[0]!.laps).toBe(16); expect(fin.filter((c) => c.stints.length > 1).length).toBeGreaterThan(12);
  });
  it('si abandonan los 22 la sesión termina igual', () => { const s = make('monza', { laps: 10 }); s.sim.skipPre(); while (s.sim.lap < 2) s.sim.step(); for (let i = 0; i < 22; i++) s.command({ type: 'retire', car: i }); auto(s, undefined, 20000); expect(s.finished).toBe(true); expect(s.result().classification).toHaveLength(22); });
  it('con la bandera a cuadros un rezagado que cruza antes no queda adelante', () => {
    for (const seed of [1, 2]) { const s = auto(make('monaco', { laps: 30, seed })), r = s.result(), f = s.frame(), ok = r.classification.filter((c) => c.status === 'finished'); expect(f.order.slice(0, ok.length).map((i) => s.sim.cars[i]!.lapTimes.length)).toEqual([...ok].map((c) => c.laps)); }
  });
});

describe('formatos', () => {
  it('sprint: sin paradas de rutina, puntos de sprint', () => {
    const s = auto(make('shanghai', { kind: 'SPRINT', seed: 2 })), r = s.result(), pts = r.classification.map((c) => c.points); expect(pts.slice(0, 8)).toEqual([8, 7, 6, 5, 4, 3, 2, 1]); expect(pts.slice(8).every((p) => p === 0)).toBe(true); expect(r.classification[0]!.laps).toBe(s.sim.totalLaps); expect(r.classification.filter((c) => c.stops > 0).length).toBeLessThan(6);
  });
  it('clasificación: 22, 16 y 10 autos; todos con tiempo y ordenados', () => {
    const s = auto(make('barcelona', { kind: 'Q', seed: 2 })), r = s.result(), c = r.classification; expect(s.finished).toBe(true); expect(events(s, 'segmentEnd').length).toBe(3); expect(c.filter((x) => x.bestLap > 0).length).toBeGreaterThan(19); for (let i = 1; i < 10; i++) if (c[i]!.segmentTimes![2] && c[i - 1]!.segmentTimes![2]) expect(c[i]!.segmentTimes![2]!).toBeGreaterThanOrEqual(c[i - 1]!.segmentTimes![2]!);
    expect(c.filter((x) => (x.segmentTimes?.length ?? 0) === 3).length).toBeGreaterThan(7); expect(c[0]!.time / s.config.circuit.refPole).toBeGreaterThan(0.985); expect(c[0]!.time / s.config.circuit.refPole).toBeLessThan(1.02);
  });
  it('práctica: todos ruedan y aprenden de la puesta a punto', () => {
    const s = auto(make('zandvoort', { kind: 'FP1', seed: 2 })), r = s.result(); expect(s.finished).toBe(true); expect(r.duration).toBeGreaterThan(3000); expect(r.classification.filter((c) => c.laps > 8).length).toBeGreaterThan(17); expect(r.classification.filter((c) => c.practice && c.practice.setup > 0).length).toBeGreaterThan(15); expect(badNumbers(r)).toEqual([]);
  });
  it('lluvia de punta a punta: gomas de agua, más lento y sin trabarse', () => {
    const wet = (c: { circuit: { climate: { rainProb: number }[] }; startWetness?: number }): void => { c.circuit.climate = c.circuit.climate.map((k) => ({ ...k, rainProb: 1 })); c.startWetness = 0.35; };
    for (const seed of [1, 2]) { const s = auto(make('spa', { laps: 14, seed, dry: false }, wet)), r = s.result(), used = new Set(r.classification.flatMap((c) => c.stints.map((x) => x.kind))); expect(s.finished).toBe(true); expect(used.has('I') || used.has('W')).toBe(true); expect(r.classification.filter((c) => c.status === 'finished').length).toBeGreaterThan(9); expect(badNumbers(r)).toEqual([]);
      // real 2019-26 (15 carreras): la mejor vuelta con goma de agua queda entre 1,06 y 1,28 de la pole seca
      const agua = s.sim.cars.flatMap((c) => c.stints.flatMap((x) => (x.kind === 'I' || x.kind === 'W' ? c.lapTimes.slice(x.from, x.to - 1) : []))), best = Math.min(...agua) / s.config.circuit.refPole; expect(agua.length).toBeGreaterThan(30); expect(best).toBeGreaterThan(1.05); expect(best).toBeLessThan(1.32); }
  });
  it('simulacro: 12 vueltas del final con el Safety Car prometido y nafta para llegar', () => {
    const s = auto(make('singapore', { laps: 12, seed: 5 }, (c) => { c.drill = { startLap: c.circuit.laps - 11, forceScLap: 5 }; })), r = s.result(), sc = events(s, 'scStart'); expect(sc.length).toBeGreaterThan(0); expect(sc[0]!.lap - (s.config.circuit.laps - 12)).toBeLessThanOrEqual(6); expect(r.classification[0]!.laps).toBe(s.config.circuit.laps); expect(r.classification.filter((c) => c.dnfCause === 'fuel')).toEqual([]); expect(r.classification.filter((c) => c.status === 'finished').length).toBeGreaterThan(16);
  });
  it('la nafta alcanza y no sobra: menos de 8 kg al llegar', () => { for (const id of ['monaco', 'spa']) { const r = auto(make(id, { seed: 7 })).result(), left = r.classification.filter((c) => c.status === 'finished').map((c) => c.fuelLeft!); expect(r.classification.filter((c) => c.dnfCause === 'fuel').length).toBeLessThan(2); expect(left.reduce((a, b) => a + b, 0) / left.length).toBeLessThan(8); } });
});
