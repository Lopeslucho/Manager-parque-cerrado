/** La sesión en vivo: motor + bucle + memoria + repetición. Los paneles la leen con useVivo() y se redibujan con usePulso(). */
import { createContext, useContext, useEffect, useState } from 'react';
import { create } from 'zustand';
import type { CarFrame, CommandResult, CreateSession, GameState, RestoreSession, SessionCommand, SessionConfig, SessionEntry, SessionFrame, SessionKey, SessionResult, SessionSim, SimEvent, StrategyPlan, Team, TrackGeom, TyreSet } from '@core/types';
import { RaceLoop, type RaceUi } from '@app/raceLoop';
import { run } from '@app/store';
import { toast } from '@ui/kit';
import { motivo } from './textos';
import { leerFoto, Registro, type GuardadoRegistro, type Momento } from './registro';

export type Pintor = (prev: SessionFrame, next: SessionFrame, alpha: number, dt: number, speed: number) => void;
export interface EstadoRep { m: Momento | null; t: number; vel: number; corre: boolean }
export interface Guardado { v: 1; kind: SessionKey | 'simulacro'; sim: unknown; reg: GuardadoRegistro; lap: number; t: number }

let motor: Promise<{ createSession: CreateSession; restoreSession: RestoreSession }> | null = null;
export const cargarMotor = (): NonNullable<typeof motor> => (motor ??= import('@core/engine').catch((e) => { motor = null; throw e; }));

/** El motor tal cual, pero dejando marcas de paso cada 0,2 s aunque se salte de a una vuelta. */
class SimGrabado implements SessionSim {
  constructor(readonly real: SessionSim, private reg: Registro, private mios: Set<number>) {}
  get config(): SessionConfig { return this.real.config; }
  get time(): number { return this.real.time; }
  get finished(): boolean { return this.real.finished; }
  step(dt: number): void { let r = dt; while (r > 1e-6 && !this.real.finished) { const q = Math.min(r, 0.2); this.real.step(q); r -= q; this.reg.muestra(this.real.frame()); } }
  frame(): SessionFrame { return this.real.frame(); }
  command(c: SessionCommand): CommandResult { return this.real.command(c); }
  decide(a: string, b: string): CommandResult { return this.real.decide(a, b); }
  drainEvents(): SimEvent[] { const e = this.real.drainEvents(); if (e.length) this.reg.sucesos(e, this.real.frame(), this.mios); return e; }
  forecast(): ReturnType<SessionSim['forecast']> { return this.real.forecast(); }
  strategies(i: number): ReturnType<SessionSim['strategies']> { return this.real.strategies(i); }
  insight(i: number): ReturnType<SessionSim['insight']> { return this.real.insight(i); }
  whatIf(i: number, q: Parameters<SessionSim['whatIf']>[1]): ReturnType<SessionSim['whatIf']> { return this.real.whatIf(i, q); }
  runToEnd(): void { this.real.runToEnd(); }
  result(): SessionResult { return this.real.result(); }
  save(): unknown { return this.real.save(); }
}

export interface OpcionesVivo { clave: SessionKey | 'simulacro'; pausaDecisiones: boolean; saved?: Guardado; alTerminar?: () => void }
export class Vivo {
  readonly sim: SessionSim; readonly loop: RaceLoop; readonly reg: Registro; readonly mios: number[]; readonly esMio: Set<number>;
  readonly geom: TrackGeom; readonly entries: SessionEntry[]; readonly clave: SessionKey | 'simulacro'; readonly esCarrera: boolean; readonly esClasi: boolean; readonly esPractica: boolean;
  readonly pintores = new Set<Pintor>();
  readonly rep = create<EstadoRep>()(() => ({ m: null, t: 0, vel: 0.5, corre: false }));
  /** auto que se mira en el mapa y en los gráficos */
  readonly foco = create<{ car: number; rival: number | null }>()(() => ({ car: 0, rival: null }));
  readonly restaurada: boolean;
  /** lo que el muro cree de cada auto propio; se rehace de a uno porque la primera consulta de cada vuelta tarda ~85 ms */
  readonly muro = new Map<number, ReturnType<SessionSim['insight']>>();
  /** plan vigente (el motor no lo expone: se sigue con los sucesos planChange) */ readonly planes = new Map<number, StrategyPlan>();
  readonly enAutomatico = new Set<number>(); private turno = 0; private reloj = 0;
  private fa: SessionFrame | null = null; private fb: SessionFrame | null = null;
  constructor(readonly cfg: SessionConfig, motorListo: { createSession: CreateSession; restoreSession: RestoreSession }, readonly equipos: Record<string, Team>, o: OpcionesVivo) {
    this.geom = cfg.geom; this.entries = cfg.entries; this.clave = o.clave;
    this.esCarrera = cfg.kind === 'RACE' || cfg.kind === 'SPRINT'; this.esClasi = cfg.kind === 'Q' || cfg.kind === 'SQ'; this.esPractica = !this.esCarrera && !this.esClasi;
    this.mios = cfg.entries.filter((e) => e.isPlayer).map((e) => e.idx); this.esMio = new Set(this.mios);
    let real: SessionSim | null = null;
    if (o.saved) try { real = motorListo.restoreSession(cfg, o.saved.sim); } catch (e) { console.error('no se pudo retomar la sesión:', e); }
    this.restaurada = !!real; this.reg = new Registro(cfg, real ? o.saved!.reg : undefined);
    this.sim = new SimGrabado(real ?? motorListo.createSession(cfg), this.reg, this.esMio); this.reg.muestra(this.sim.frame());
    this.foco.setState({ car: this.mios[0] ?? 0 });
    this.loop = new RaceLoop(this.sim, { mine: this.mios, base: this.esCarrera ? 8 : 4, auto: true, pauseOnDecision: o.pausaDecisiones, onEvents: this.alSuceder, onFinish: o.alTerminar, onDraw: this.dibujar });
    if (!this.esCarrera) return;
    for (const i of this.mios) { const p = cfg.entries[i]!.plan ?? this.sim.strategies(i)[0]; if (p) this.planes.set(i, p); this.calcular(i); }
    this.reloj = window.setInterval(() => { if (!this.sim.finished && this.mios.length && !this.loop.ui.getState().jumping) this.calcular(this.mios[this.turno++ % this.mios.length]!); }, 900);
  }
  private calcular(i: number): void { try { if (this.sim.frame().cars[i]!.status !== 'retired') this.muro.set(i, { ...this.sim.insight(i) }); } catch (e) { console.error('muro:', e); } }
  private alSuceder = (ev: SimEvent[]): void => {
    for (const e of ev) if (e.type === 'planChange' && e.car !== undefined && this.esMio.has(e.car)) {
      const end = Number(e.data?.endLap ?? 0), l = String(e.data?.label ?? ''), st = this.sim.frame().cars[e.car]!.stops, p = this.sim.strategies(e.car).find((x) => x.label === l && x.stints[st]?.endLap === end), old = this.planes.get(e.car);
      if (p) this.planes.set(e.car, p); else if (old && end) this.planes.set(e.car, { ...old, label: l || old.label, stints: old.stints.map((x, k) => (k === st ? { ...x, endLap: end } : x)) });
    }
  };
  /** próxima parada según el plan, o null si no quedan */
  proxima(i: number): { lap: number; kind: TyreSet } | null { const p = this.planes.get(i), st = this.cuadro.cars[i]!.stops, a = p?.stints[st], b = p?.stints[st + 1]; return a && b ? { lap: a.endLap, kind: b.kind } : null; }
  /** toda orden del jugador pasa por acá: si el motor dice que no, avisa por qué */
  mandar(c: SessionCommand, ok?: string): boolean {
    const r = this.loop.command(c); if (!r.ok) { toast(motivo(r.reason), { tone: 'warn' }); return false; }
    if (c.type === 'plan') this.planes.set(c.car, c.plan); if (c.type === 'autoStrategy') { if (c.on) this.enAutomatico.add(c.car); else this.enAutomatico.delete(c.car); }
    if (ok) toast(ok, { ms: 2200, silent: true }); return true;
  }
  private dibujar: Pintor = (p, n, a, dt, v) => {
    const r = this.rep.getState();
    if (!r.m) { for (const f of this.pintores) f(p, n, a, dt, v); return; }
    const fin = r.m.t0 + (r.m.n - 1) * r.m.paso; let t = r.t; if (r.corre) { t += dt * r.vel; if (t >= fin) { t = fin; this.rep.setState({ t, corre: false }); } else this.rep.setState({ t }); }
    const u = (t - r.m.t0) / r.m.paso, q = Math.min(r.m.n - 2, Math.max(0, Math.floor(u)));
    this.fa ??= structuredClone(n); this.fb ??= structuredClone(n); this.foto(r.m, q, this.fa, n); this.foto(r.m, q + 1, this.fb, n);
    for (const f of this.pintores) f(this.fa, this.fb, Math.min(1, Math.max(0, u - q)), dt, r.corre ? r.vel : 0);
  };
  private foto(m: Momento, q: number, f: SessionFrame, base: SessionFrame): void {
    f.t = m.t0 + q * m.paso; f.weather = base.weather; f.wetness = base.wetness; f.flag = 'green'; f.sectorFlags = ['green', 'green', 'green']; f.sc.active = false; f.phase = 'running'; f.order = base.order;
    for (const c of f.cars) { const [s, d, p, v, y] = leerFoto(m, q, c.idx), b = base.cars[c.idx]!; c.s = s; c.d = d; c.pitS = p === -9 ? -1 : p; c.v = v; c.yaw = y; c.pos = b.pos; c.status = p === -9 ? 'retired' : p >= 0 ? 'pitBox' : 'track'; }
  }
  repetir(m: Momento): void { this.loop.pause(); if (m.cars[0] !== undefined) this.foco.setState({ car: m.cars[0] }); this.rep.setState({ m, t: m.t0, corre: true }); }
  cerrarRepeticion(): void { this.rep.setState({ m: null, corre: false }); this.foco.setState((f) => ({ car: this.esMio.has(f.car) ? f.car : this.mios[0] ?? f.car })); }
  equipo(i: number): Team { return this.equipos[this.entries[i]!.teamId]!; }
  color(i: number): string { return this.equipo(i).colors.primary; }
  codigo(i: number): string { return this.entries[i]?.code ?? ''; }
  apellido(i: number): string { const n = this.entries[i]?.name ?? ''; return n.slice(n.indexOf(' ') + 1); }
  get cuadro(): SessionFrame { return this.loop.ui.getState().frame; }
  auto(i: number): CarFrame { return this.cuadro.cars[i]!; }
  guardado(): Guardado { return { v: 1, kind: this.clave, sim: this.sim.save(), reg: this.reg.guardar(), lap: this.cuadro.lap, t: this.sim.time }; }
  /** auto que viene atrás en el orden */
  detras(i: number): number | null { const o = this.cuadro.order, k = o.indexOf(i), x = o[k + 1]; return k < 0 || x === undefined || this.cuadro.cars[x]!.status === 'retired' ? null : x; }
  delante(i: number): number | null { const o = this.cuadro.order, k = o.indexOf(i); return k > 0 ? o[k - 1]! : null; }
  dispose(): void { clearInterval(this.reloj); this.loop.dispose(); this.pintores.clear(); }
}

/** Guarda la sesión a mitad de camino dentro de la partida. */
export const guardarVivo = (v: Vivo | null): void => {
  if (!v || v.sim.finished || v.clave === 'simulacro' || v.sim.time < 1) return;
  run((_a, s: GameState) => { if (s.weekend) s.weekend.liveSave = v.guardado(); });
};
export const borrarVivo = (s: GameState): void => { if (s.weekend) delete s.weekend.liveSave; };
export const leerVivo = (s: GameState, kind: string): Guardado | undefined => { const g = s.weekend?.liveSave as Guardado | undefined; return g?.v === 1 && g.kind === kind ? g : undefined; };

export const CtxVivo = createContext<Vivo | null>(null);
export const useVivo = (): Vivo => { const v = useContext(CtxVivo); if (!v) throw new Error('fuera de la sesión'); return v; };
export const useUi = <T,>(fn: (u: RaceUi) => T): T => useVivo().loop.ui(fn);
/** Cuadro actual, redibujando como mucho cada `ms`. El objeto se reutiliza: leelo y soltalo. */
export const usePulso = (ms = 250): SessionFrame => {
  const v = useVivo(), [, set] = useState(0);
  useEffect(() => {
    let last = performance.now(), timer = 0; const go = (): void => { timer = 0; last = performance.now(); set((x) => x + 1); };
    const un = v.loop.ui.subscribe((a, b) => { if (a.rev === b.rev && a.finished === b.finished) return; const w = ms - (performance.now() - last); if (w <= 0) { if (timer) clearTimeout(timer); go(); } else if (!timer) timer = window.setTimeout(go, w); });
    return () => { un(); clearTimeout(timer); };
  }, [v, ms]);
  return v.cuadro;
};
