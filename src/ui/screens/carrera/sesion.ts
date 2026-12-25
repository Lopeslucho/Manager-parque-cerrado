/** La sesión en vivo: motor + bucle + memoria + repetición. Los paneles la leen con useVivo() y se redibujan con usePulso(). */
import { Relato } from './relato';
import { createContext, useContext, useEffect, useState } from 'react';
import { create } from 'zustand';
import type { CarFrame, CarSetup, CommandResult, CreateSession, GameState, RestoreSession, SessionCommand, SessionConfig, SessionEntry, SessionFrame, SessionKey, SessionResult, SessionSim, SetupFeedback, SetupKnowledge, SimEvent, StrategyPlan, Team, TrackGeom, TyreSet, TyreSetState } from '@core/types';
import { RaceLoop, type RaceUi } from '@app/raceLoop';
import { run } from '@app/store';
import { toast } from '@ui/kit';
import { linea, motivo, type Linea } from './textos';
import { juegoPara, type Programa, type Tanda } from './programa';
import { leerFoto, Registro, type GuardadoRegistro, type Momento } from './registro';

export type Pintor = (prev: SessionFrame, next: SessionFrame, alpha: number, dt: number, speed: number) => void;
export interface EstadoRep { m: Momento | null; t: number; vel: number; corre: boolean }
export interface Guardado { v: 1; kind: SessionKey | 'simulacro'; sim: unknown; /** autos que maneja el ingeniero */ auto?: number[]; reg: GuardadoRegistro; radio?: Linea[]; lap: number; t: number; garaje?: { cola: Record<number, Tanda[]>; hechas: Record<number, Tanda[]>; puesta: Record<number, CarSetup>; tocada: Record<number, boolean>; dijo: Record<number, string[]> } }

let motor: Promise<{ createSession: CreateSession; restoreSession: RestoreSession }> | null = null;
export const cargarMotor = (): NonNullable<typeof motor> => (motor ??= import('@core/engine').catch((e) => { motor = null; throw e; }));

/** El motor tal cual, pero dejando marcas de paso cada 0,2 s aunque se salte de a una vuelta. */
class SimGrabado implements SessionSim {
  constructor(readonly real: SessionSim, private reg: Registro, private mios: Set<number>, private alPaso: (f: SessionFrame) => void) {}
  get config(): SessionConfig { return this.real.config; }
  get time(): number { return this.real.time; }
  get finished(): boolean { return this.real.finished; }
  step(dt: number): void { let r = dt; while (r > 1e-6 && !this.real.finished) { const q = Math.min(r, 0.2); this.real.step(q); r -= q; const f = this.real.frame(); this.reg.muestra(f); this.alPaso(f); } }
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

/** quién habla por el muro: nombre y apellido */
export interface GenteMuro { estratega: string; ingenieros: [string, string] }
/** lo aprendido de un auto en las prácticas, según el muro */
export interface Saber { setup: SetupKnowledge; nivel: number; gomas: number; aero: number; carrera?: number; clasi?: number }
export interface OpcionesVivo { /** tandas previstas por auto propio, en prácticas */ programa?: Programa; clave: SessionKey | 'simulacro'; gp: string; gente: GenteMuro; /** 0-1: cuánto se aprendió de las gomas en las prácticas */ sabeGomas: [number, number]; pausaDecisiones: boolean; saved?: Guardado; alTerminar?: () => void }
export interface Duelo { rival: number; chance: number }
export class Vivo {
  readonly sim: SessionSim; readonly loop: RaceLoop; readonly reg: Registro; readonly mios: number[]; readonly esMio: Set<number>;
  readonly geom: TrackGeom; readonly entries: SessionEntry[]; readonly clave: SessionKey | 'simulacro'; readonly esCarrera: boolean; readonly esClasi: boolean; readonly esPractica: boolean;
  readonly pintores = new Set<Pintor>();
  /** quiénes quieren los sucesos del motor apenas salen (la vista 3D) */ readonly oyentes = new Set<(ev: SimEvent[]) => void>();
  readonly rep = create<EstadoRep>()(() => ({ m: null, t: 0, vel: 0.5, corre: false }));
  /** auto que se mira en el mapa y en los gráficos */
  readonly foco = create<{ car: number; rival: number | null }>()(() => ({ car: 0, rival: null }));
  readonly restaurada: boolean;
  /** lo que el muro cree de cada auto propio; se rehace de a uno porque la primera consulta de cada vuelta tarda ~85 ms */
  readonly muro = new Map<number, ReturnType<SessionSim['insight']>>();
  /** radio completa, de la más vieja a la más nueva */ readonly lineas: Linea[] = [];
  readonly gp: string; readonly gente: GenteMuro; readonly sabeGomas: [number, number];
  /** prácticas: tandas por hacer, puesta a punto montada y lo que se aprendió */
  readonly garaje = create<{ cola: Record<number, Tanda[]>; hechas: Record<number, Tanda[]>; puesta: Record<number, CarSetup>; tocada: Record<number, boolean>; saber: Record<number, Saber>; dijo: Record<number, string[]>; /** hora desde la que puede volver a salir */ listo: Record<number, number>; frena: Record<number, boolean> }>()(() => ({ cola: {}, hechas: {}, puesta: {}, tocada: {}, saber: {}, dijo: {}, listo: {}, frena: {} }));
  private turno = 0; private reloj = 0;
  private fa: SessionFrame | null = null; private fb: SessionFrame | null = null;
  constructor(readonly cfg: SessionConfig, motorListo: { createSession: CreateSession; restoreSession: RestoreSession }, readonly equipos: Record<string, Team>, o: OpcionesVivo) {
    this.geom = cfg.geom; this.entries = cfg.entries; this.clave = o.clave; this.gp = o.gp; this.gente = o.gente; this.sabeGomas = o.sabeGomas;
    this.esCarrera = cfg.kind === 'RACE' || cfg.kind === 'SPRINT'; this.esClasi = cfg.kind === 'Q' || cfg.kind === 'SQ'; this.esPractica = !this.esCarrera && !this.esClasi;
    this.mios = cfg.entries.filter((e) => e.isPlayer).map((e) => e.idx); this.esMio = new Set(this.mios);
    let real: SessionSim | null = null;
    if (o.saved) try { real = motorListo.restoreSession(cfg, o.saved.sim); } catch (e) { console.error('no se pudo retomar la sesión:', e); }
    this.restaurada = !!real; this.reg = new Registro(cfg, real ? o.saved!.reg : undefined);
    this.sim = new SimGrabado(real ?? motorListo.createSession(cfg), this.reg, this.esMio, this.alPaso); this.reg.muestra(this.sim.frame());
    this.foco.setState({ car: this.mios[0] ?? 0 });
    this.loop = new RaceLoop(this.sim, { mine: this.mios, base: this.esCarrera ? 8 : 4, auto: true, pauseOnDecision: o.pausaDecisiones, onEvents: this.alSuceder, onFinish: () => { this.llegadas(); o.alTerminar?.(); }, onDraw: this.dibujar });
    if (this.restaurada && o.saved?.radio) this.lineas.push(...o.saved.radio);
    // en clasificación los ingenieros mandan los autos a pista salvo que el jugador elija hacerlo: nadie se queda sin tiempo por no saber
    for (const i of this.restaurada ? o.saved?.auto ?? [] : this.esClasi && ingenieroEnClasi() ? this.mios : []) this.loop.command({ type: 'autoStrategy', car: i, on: true });
    if (!this.esCarrera) {
      this.garaje.setState((g) => { for (const i of this.mios) { const e = cfg.entries[i]!; g.cola[i] = this.esPractica ? [...(o.programa?.[(i % 2) as 0 | 1] ?? [])] : []; g.hechas[i] = []; g.puesta[i] = { ...e.setup }; g.saber[i] = { setup: e.setupKnowledge, nivel: 0, gomas: 0, aero: 0 }; g.dijo[i] = []; g.listo[i] = this.sim.time + 20 + 70 * (i % 2); if (!this.restaurada) continue; this.aprender(i, g.saber); const s = o.saved?.garaje; if (s) { g.cola[i] = s.cola[i] ?? []; g.hechas[i] = s.hechas[i] ?? []; g.puesta[i] = s.puesta[i] ?? g.puesta[i]!; g.tocada[i] = s.tocada[i] ?? false; g.dijo[i] = s.dijo[i] ?? []; } } return { ...g }; });
      return;
    }
    const todos = (): void => { for (const i of this.mios) this.calcular(i); this.avisar(); }; todos();
    this.loop.ui.subscribe((a, b) => { if (b.jumping && !a.jumping && !this.sim.finished) todos(); });
    this.reloj = window.setInterval(() => { if (!this.sim.finished && this.mios.length && !this.loop.ui.getState().jumping) { this.calcular(this.mios[this.turno++ % this.mios.length]!); this.avisar(); } }, 900);
  }
  /** en pausa el bucle no publica: sin esto, los paneles quedan con lo que el muro creía antes */
  private avisar(): void { const u = this.loop.ui.getState(); if (!u.playing) this.loop.ui.setState({ rev: u.rev + 1 }); }
  /** lucha por parar antes, por auto propio. `gain`: segundos de margen; negativo, no alcanza. Es la misma cuenta con la que deciden los rivales. */
  readonly antes = new Map<number, { ataque: Duelo | null; defensa: Duelo | null }>();
  private calcular(i: number): void { try { if (this.sim.frame().cars[i]!.status !== 'retired') { const m = { ...this.sim.insight(i) }; this.muro.set(i, m); const at = this.detras(i), u = at !== null && !this.esMio.has(at) ? this.sim.insight(at).undercut : null; this.antes.set(i, { ataque: m.undercut && { rival: m.undercut.target, chance: m.undercut.chance }, defensa: u && u.target === i ? { rival: at!, chance: u.chance } : null }); } } catch (e) { console.error('muro:', e); } }
  private alSuceder = (ev: SimEvent[]): void => {
    for (const f of this.oyentes) f(ev);
    for (const e of ev) {
      const l = linea(this, e); if (l) this.lineas.push(l);
      if (this.esPractica && e.car !== undefined && this.esMio.has(e.car) && (e.type === 'runDone' || e.type === 'setupFeedback')) { const i = e.car; this.garaje.setState((g) => { if (e.type === 'setupFeedback') { const fb = (e.data?.feedback as SetupFeedback[] | undefined) ?? []; g.dijo[i] = (fb.length ? fb.map((x) => x.textKey) : [String(e.data?.textKey)]).slice(0, 3); } else { this.aprender(i, g.saber); g.listo[i] = this.sim.time + 110; } return { ...g }; }); }
    }
    if (this.lineas.length > 900) this.lineas.splice(0, 200);
  };
  /** el puesto del aviso de llegada mezcla rezagados: la radio lo dice al final, con el resultado en la mano */
  private llegadas(): void {
    if (!this.esCarrera) return; for (const c of this.final().classification) if (this.esMio.has(c.idx) && c.status === 'finished' && c.pos > 1) this.lineas.push({ id: 9e6 + c.idx, t: this.sim.time, lap: c.laps, voz: 'ingeniero', texto: `${this.apellido(c.idx)} termina ${c.pos}.º.`, tono: c.points ? 'bien' : undefined, car: c.idx, peso: 4 });
  }
  private aprender(i: number, s: Record<number, Saber>): void { const c = this.sim.result().classification.find((x) => x.idx === i), p = c?.practice; if (c) s[i] = { setup: structuredClone(c.setupKnowledge), nivel: p?.setup ?? 0, gomas: p?.tyres ?? 0, aero: p?.aero ?? 0, ...(p?.racePaceEst ? { carrera: p.racePaceEst } : {}), ...(p?.qualiEst ? { clasi: p.qualiEst } : {}) }; }
  /** saca la próxima tanda del programa cuando el auto está listo en el garaje */
  private relato = new Relato(this, (l) => this.lineas.push(l));
  /** hora a la que cada auto quedó quieto en su cajón, para el reloj de la parada */ readonly cajon = new Map<number, number>();
  private alPaso = (f: SessionFrame): void => {
    for (const c of f.cars) if (c.status !== 'pitBox') this.cajon.delete(c.idx); else if (!this.cajon.has(c.idx)) this.cajon.set(c.idx, f.t);
    if (this.esCarrera) { this.relato.paso(f); return; }
    if (this.esClasi) { this.ultimaSalida(f); return; }
    if (!this.esPractica || f.phase !== 'running' || f.flag === 'red') return; const g = this.garaje.getState();
    for (const i of this.mios) {
      const c = f.cars[i]!, t = g.cola[i]?.[0]; if (!t || g.frena[i] || c.status !== 'garage' || f.t < (g.listo[i] ?? 0) || this.loop.delegated.has(i)) continue;
      const max = Math.floor(f.timeLeft / (this.cfg.circuit.refPole * 1.08)) - 1; g.listo[i] = f.t + 25; if (max < 1) { this.garaje.setState((x) => ({ cola: { ...x.cola, [i]: [] } })); continue; }
      this.salir(i, { ...t, laps: Math.min(t.laps, max) }, true);
    }
  };
  private avisado = new Set<string>();
  /** Clasificación: si un auto tuyo sigue en el garaje, afuera del corte, y queda el tiempo justo para una vuelta más, frena. Vale también dentro de un salto. */
  private ultimaSalida(f: SessionFrame): void {
    const justo = this.cfg.circuit.refPole * 1.35 + 95; if (f.phase !== 'running' || f.flag === 'red' || f.timeLeft <= 0 || f.timeLeft > justo) return;
    const r = this.cfg.rules, corte = (this.clave === 'SQ' ? r.sprintQualiSegments : r.qualiSegments)[f.segment]?.advance ?? 0;
    for (const i of this.mios) {
      const c = f.cars[i]!, k = `${f.segment}:${i}`; if (this.avisado.has(k) || c.status !== 'garage' || c.eliminated || this.loop.delegated.has(i)) continue;
      const t = this.sim.result().classification.find((x) => x.idx === i)?.segmentTimes?.[f.segment] ?? 0, p = f.order.indexOf(i) + 1; if (t > 0 && (!corte || p <= corte)) continue;
      if (!this.loop.stop('lastRun')) return; this.avisado.add(k); this.foco.setState({ car: i });
      this.lineas.push({ id: 8e6 + this.avisado.size, t: f.t, lap: c.lap, voz: 'ingeniero', texto: t ? `${this.apellido(i)} está ${p}.º y pasan ${corte}. Queda tiempo para una vuelta más: tiene que salir ya.` : `${this.apellido(i)} no tiene tiempo y queda lugar para una sola vuelta. Tiene que salir ya.`, tono: 'mal', car: i, peso: 5 });
      toast(`${this.apellido(i)} ${t ? `está ${p}.º, afuera del corte` : 'sigue sin tiempo'}. Es la última chance de salir.`, { tone: 'warn', ms: 8000 }); return;
    }
  }
  /** manda el auto a la pista con esa tanda; devuelve si pudo */
  salir(i: number, t: Tanda, callado = false): boolean {
    const s = juegoPara([...this.juegos(i), ...this.entries[i]!.tyreSets.filter((x) => x.id === this.auto(i).tyre.set)], t.kind, t.program, this.cfg.kind); if (!s) { if (!callado) toast('No quedan juegos para esa tanda.', { tone: 'warn' }); return false; }
    const r = this.sim.command({ type: 'run', car: i, program: t.program, set: s.id, laps: t.laps }); if (!r.ok) { if (!callado) toast(motivo(r.reason), { tone: 'warn' }); return false; }
    this.garaje.setState((g) => ({ cola: { ...g.cola, [i]: (g.cola[i] ?? []).filter((x) => x.id !== t.id) }, hechas: { ...g.hechas, [i]: [...(g.hechas[i] ?? []), t] } })); return true;
  }
  montar(i: number, p: Partial<CarSetup>): boolean { if (!this.mandar({ type: 'setup', car: i, setup: p })) return false; this.garaje.setState((g) => ({ puesta: { ...g.puesta, [i]: { ...g.puesta[i]!, ...p } }, tocada: { ...g.tocada, [i]: true } })); return true; }
  plan(i: number): StrategyPlan | undefined { return this.auto(i).plan ?? this.entries[i]!.plan; }
  enAutomatico(i: number): boolean { return this.loop.delegated.has(i); }
  /** próxima parada según el plan, o null si no quedan */
  /** tanda del plan en la que está: con bandera roja se cambia goma sin que cuente como parada, y un plan puede quedar viejo */
  tramo(i: number): number { const p = this.plan(i), c = this.auto(i); let k = Math.max(c.stops, this.reg.paradas.filter((x) => x.car === i).length); if (!p) return k; while (k < p.stints.length - 1 && (p.stints[k]!.endLap < c.lap || p.stints[k + 1]!.set === c.tyre.set)) k++; return Math.min(k, p.stints.length - 1); }
  proxima(i: number): { lap: number; kind: TyreSet; set: string } | null { const p = this.plan(i), st = this.tramo(i), a = p?.stints[st], b = p?.stints[st + 1]; return a && b ? { lap: a.endLap, kind: b.kind, set: b.set } : null; }
  /** vueltas entre las que el muro cree que se cae la goma: más ancho cuanto menos se rodó en las prácticas */
  caida(i: number): [number, number] | null {
    const m = this.muro.get(i), c = this.auto(i); if (!m || !m.tyreCliffLap || !this.esCarrera) return null;
    const falta = Math.max(0, m.tyreCliffLap - c.lap), e = Math.max(1, Math.round(1 + falta * (0.16 - 0.1 * this.sabeGomas[(i % 2) as 0 | 1])));
    return [Math.max(c.lap, m.tyreCliffLap - e), m.tyreCliffLap + e];
  }
  /** juegos que le quedan al auto para esta carrera, con lo que ya rodaron hoy */
  juegos(i: number): TyreSetState[] {
    const hoy = this.reg.juegos[i] ?? {}, puesto = this.auto(i).tyre.set;
    return this.entries[i]!.tyreSets.filter((x) => !x.returned && x.id !== puesto).map((x) => { const h = hoy[x.id]; return h ? { ...x, ageLaps: h[0], wear: h[1], used: true } : x; });
  }
  /** toda orden del jugador pasa por acá: si el motor dice que no, avisa por qué */
  mandar(c: SessionCommand, ok?: string): boolean {
    const r = this.loop.command(c); if (!r.ok) { toast(motivo(r.reason), { tone: 'warn' }); return false; }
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
    for (const c of f.cars) { const [s, d, p, v, y] = leerFoto(m, q, c.idx), b = base.cars[c.idx]!; c.s = s; c.d = d; c.pitS = p === -9 ? -1 : p; c.v = v; c.yaw = y; c.pos = b.pos; c.status = p === -9 ? 'retired' : p >= 0 ? (v < 0.4 ? 'pitBox' : 'pitExit') : 'track'; c.tyre = b.tyre;
      // la grabación no guarda pedales: salen de cómo cambia la velocidad
      const a = (leerFoto(m, Math.min(m.n - 1, q + 1), c.idx)[3] - v) / m.paso; c.throttle = a > -2 ? 1 : 0; c.brake = a < -6 ? Math.min(1, -a / 45) : 0; c.gear = Math.max(1, Math.min(8, 1 + Math.floor(v / 11))); c.rpm = 8600 + ((v / 11) % 1) * 3000; }
  }
  repetir(m: Momento): void { this.loop.pause(); if (m.cars[0] !== undefined) this.foco.setState({ car: m.cars[0] }); this.rep.setState({ m, t: m.t0, corre: true }); }
  cerrarRepeticion(): void { this.rep.setState({ m: null, corre: false }); this.foco.setState((f) => ({ car: this.esMio.has(f.car) ? f.car : this.mios[0] ?? f.car })); }
  equipo(i: number): Team { return this.equipos[this.entries[i]!.teamId]!; }
  color(i: number): string { return this.equipo(i).colors.primary; }
  codigo(i: number): string { return this.entries[i]?.code ?? ''; }
  apellido(i: number): string { const n = this.entries[i]?.name ?? '', k = n.indexOf(' '), uno = n.slice(0, k); /* Zhou Guanyu: el apellido va primero, y la sigla lo delata */ return k > 0 && uno.toUpperCase().startsWith(this.codigo(i)) ? uno : n.slice(k + 1); }
  get cuadro(): SessionFrame { return this.loop.ui.getState().frame; }
  auto(i: number): CarFrame { return this.cuadro.cars[i]!; }
  guardado(): Guardado { return { v: 1, kind: this.clave, auto: [...this.loop.delegated], sim: this.sim.save(), reg: this.reg.guardar(), radio: this.lineas.slice(-120), ...(this.esPractica ? { garaje: (({ cola, hechas, puesta, tocada, dijo }) => ({ cola, hechas, puesta, tocada, dijo }))(this.garaje.getState()) } : {}), lap: this.cuadro.lap, t: this.sim.time }; }
  private ord: { rev: number; o: number[] } = { rev: -1, o: [] };
  /** Orden de la pista. Desde que gana el primero, el del cuadro mezcla rezagados: acá mandan las vueltas completas, y al terminar, el resultado. */
  get orden(): number[] {
    const f = this.cuadro, u = this.loop.ui.getState(); if (!this.esCarrera) return f.order; if (this.ord.rev === u.rev && this.ord.o.length) return this.ord.o;
    let o = f.order;
    if (this.sim.finished) o = this.final().classification.map((c) => c.idx);
    else if (f.cars[f.order[0]!]?.status === 'finished') { const k = (i: number): number => { const c = f.cars[i]!; return c.status === 'retired' || c.status === 'stopped' ? -1 : c.status === 'finished' ? Math.floor(c.dist / this.geom.lengthM) : Math.ceil(c.dist / this.geom.lengthM); }; o = [...f.order].sort((a, b) => k(b) - k(a) || f.cars[a]!.pos - f.cars[b]!.pos); }
    this.ord = { rev: u.rev, o }; return o;
  }
  private seg: { rev: number; t: number[] } = { rev: -1, t: [] };
  /** Clasificación: la mejor vuelta de este segmento, que es la que ordena. El cuadro sólo trae la mejor de toda la sesión. */
  tiempoSeg(i: number): number {
    const u = this.loop.ui.getState(), s = this.cuadro.segment; if (this.seg.rev !== u.rev) { const t: number[] = []; for (const c of this.sim.result().classification) { const x = c.segmentTimes ?? []; let q = this.cuadro.cars[c.idx]?.eliminated ? x.length - 1 : s; while (q > 0 && this.cuadro.cars[c.idx]?.eliminated && !x[q]) q--; t[c.idx] = x[q] ?? 0; } this.seg = { rev: u.rev, t }; }
    return this.seg.t[i] ?? 0;
  }
  puesto(i: number): number { return this.orden.indexOf(i) + 1; }
  private res: SessionResult | null = null; final(): SessionResult { return (this.res ??= this.sim.result()); }
  /** vueltas de nafta que sobran o faltan en la bandera si sigue gastando como en las últimas vueltas */
  nafta(i: number): number { const c = this.auto(i), h = (this.reg.naftas[i] ?? []).slice(-9), n = h.length; if (n < 4) return Math.max(0, c.fuelDelta); const d = h.slice(1).map((x, k) => x - h[k]!).sort((a, b) => a - b), ritmo = d[d.length >> 1]!; return c.fuelDelta + ritmo * Math.max(0, (this.cfg.laps ?? 0) - c.lap); }
  /** auto que viene atrás en el orden */
  detras(i: number): number | null { const o = this.orden, k = o.indexOf(i), x = o[k + 1]; return k < 0 || x === undefined || this.cuadro.cars[x]!.status === 'retired' ? null : x; }
  delante(i: number): number | null { const o = this.orden, k = o.indexOf(i); return k > 0 ? o[k - 1]! : null; }
  /** Directo a la largada, o a la vuelta de formación. Si en la grilla te preguntan por la goma, espera la respuesta y sigue sola. */
  async largar(hasta: 'formation' | 'lights' = 'lights'): Promise<void> {
    const l = this.loop, llego = (x: SessionFrame): boolean => x.phase === 'lights' || x.phase === 'running' || x.phase === hasta;
    for (;;) {
      await l.jump((ev, x) => llego(x) || ev.some((e) => !!e.decision), hasta === 'lights' ? 'Vuelta de formación' : 'Se vacía la grilla'); if (!l.ui.getState().finished) l.play();
      if (!l.ui.getState().decision) return;
      await new Promise<void>((listo) => { const un = l.ui.subscribe((u) => { if (!u.decision) { un(); listo(); } }); });
      if (llego(this.cuadro)) return;
    }
  }
  dispose(): void { clearInterval(this.reloj); this.loop.dispose(); this.pintores.clear(); this.oyentes.clear(); }
}

/** ¿Quién manda los autos en clasificación? Queda como lo dejaste la última vez. */
const LLAVE_CLASI = 'pc-clasi-ingeniero';
export const ingenieroEnClasi = (): boolean => { try { return localStorage.getItem(LLAVE_CLASI) !== 'no'; } catch { return true; } };
export const recordarClasi = (si: boolean): void => { try { localStorage.setItem(LLAVE_CLASI, si ? 'si' : 'no'); } catch { /* sin espacio: vale por esta sesión */ } };

/** Guarda la sesión a mitad de camino dentro de la partida. */
export const guardarVivo = (v: Vivo | null): void => {
  if (!v || v.sim.finished || v.clave === 'simulacro' || v.sim.time < 1) return;
  if (v.loop.ui.getState().decision) return; // con una pregunta abierta no se guarda: vale el guardado anterior
  run((a, s: GameState) => { a.setLiveSave(s, v.guardado()); });
};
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
