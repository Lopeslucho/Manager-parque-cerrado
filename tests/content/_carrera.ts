/** Una sesión corrida sin pantalla con el relato de verdad: el mismo `linea` y el mismo `Relato` que usa el muro. */
import { Session } from '../../src/core/engine/session';
import type { SessionConfig, SessionFrame, SimEvent, StrategyPlan } from '../../src/core/types/session';
import { Registro } from '../../src/ui/screens/carrera/registro';
import { Relato } from '../../src/ui/screens/carrera/relato';
import type { Vivo } from '../../src/ui/screens/carrera/sesion';
import { linea, type Linea } from '../../src/ui/screens/carrera/textos';
import { useApp } from '../../src/app/store';
import type { GameState } from '../../src/core/types/game';
import { raceConfig, teams, type CfgOpts } from '../../tools/balance/strat-common';

/** Un campeonato apretado antes de la fecha 20, para que haya algo en juego. */
function campeonato(cfg: SessionConfig, paso: number): GameState {
  const fila = (id: string, k: number, p: number): object => ({ id, points: Math.max(0, 200 - k * p), wins: k < 3 ? 3 - k : 0 }), eq = [...new Set(cfg.entries.map((e) => e.teamId))];
  return { weekend: { round: 20 }, season: { rounds: Array.from({ length: 24 }, (_, k) => ({ round: k + 1, status: k < 19 ? 'done' : 'future', sprint: false, results: k < 19 ? { RACE: {} } : {} })), drivers: cfg.entries.map((e, k) => fila(e.driverId, (k * 7) % cfg.entries.length, paso)), teams: eq.map((t, k) => fila(t, (k * 3) % eq.length, paso * 2)) } } as unknown as GameState;
}
export async function correr(id: string, o: CfgOpts & { /** puntos entre un piloto y el siguiente */ campeonato?: number } = {}): Promise<{ v: Vivo; lineas: Linea[]; eventos: SimEvent[] }> {
  const cfg: SessionConfig = raceConfig(id, { player: 'williams', ...o }); useApp.setState({ game: o.campeonato ? campeonato(cfg, o.campeonato) : null });
  const sim = new Session(cfg), carrera = cfg.kind === 'RACE' || cfg.kind === 'SPRINT', mios = cfg.entries.filter((e) => e.isPlayer).map((e) => e.idx), esMio = new Set(mios), reg = new Registro(cfg), lineas: Linea[] = [], eventos: SimEvent[] = [], muro = new Map<number, unknown>();
  const auto = (i: number): SessionFrame['cars'][number] => sim.frame().cars[i]!, plan = (i: number): StrategyPlan | undefined => auto(i).plan ?? cfg.entries[i]!.plan, tramo = (i: number): number => auto(i).stops;
  const v = {
    cfg, geom: cfg.geom, entries: cfg.entries, mios, esMio, reg, sim, lineas, muro, clave: cfg.kind, gp: `Gran Premio de ${cfg.circuit.country}`, esCarrera: carrera, esClasi: cfg.kind === 'Q' || cfg.kind === 'SQ', esPractica: cfg.kind.startsWith('FP'),
    get orden() { return sim.finished ? sim.result().classification.map((c) => c.idx) : sim.frame().order; }, get cuadro() { return sim.frame(); }, auto, plan, tramo, final: () => sim.result(), equipo: (i: number) => teams.find((t) => t.id === cfg.entries[i]!.teamId)!, apellido: (i: number) => cfg.entries[i]!.name.replace(/^\S+ /, ''),
    proxima: (i: number) => { const p = plan(i), a = p?.stints[tramo(i)], b = p?.stints[tramo(i) + 1]; return a && b ? { lap: a.endLap, kind: b.kind, set: b.set } : null; }, nafta: (i: number) => auto(i).fuelDelta,
  } as unknown as Vivo;
  const R = new Relato(v, (l) => lineas.push(l)); let ult = 0;
  while (!sim.finished) {
    sim.step(0.2); const f = sim.frame(), ev = sim.drainEvents(); eventos.push(...ev); if (ev.length) reg.sucesos(ev, f, esMio); reg.muestra(f);
    if (carrera) { if (f.lap !== ult) { ult = f.lap; for (const i of mios) if (f.cars[i]!.status !== 'retired') muro.set(i, sim.insight(i)); } R.paso(f); }
    for (const e of ev) { if (e.decision) sim.decide(e.decision.id, e.decision.recommended ?? e.decision.options[0]!.id); const l = linea(v, e); if (l) lineas.push(l); }
  }
  await Promise.resolve(); return { v, lineas, eventos };
}
