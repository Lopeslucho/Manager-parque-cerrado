/**
 * Bucle de la sesión en vivo. El motor avanza en ticks de 0,1 s; el 3D dibuja a la frecuencia de la pantalla
 * interpolando entre los dos últimos cuadros (`prev`, `next`, `alpha`). La interfaz se entera ~8 veces por segundo.
 *
 * Dirección automática (docs/DISENO-JUEGO.md §5): baja la velocidad cuando pasa algo y vuelve sola a la base.
 * Tocar la velocidad la suspende; `setAuto(true)` la devuelve.
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand';
import type { CarFrame, CommandResult, SessionCommand, SessionFrame, SessionSim, SimEvent } from '@core/types';

export type Speed = 0 | 1 | 2 | 4 | 8 | 16 | 32;
export const SPEEDS: Speed[] = [0, 1, 2, 4, 8, 16, 32];
export type ViewHint = 'tv' | 'onboard' | 'pit' | 'map';
export type Decision = NonNullable<SimEvent['decision']> & { event: SimEvent };
export interface RaceUi {
  rev: number; /** cuadro actual: se reutiliza, no lo guardes */ frame: SessionFrame;
  playing: boolean; /** velocidad real de este momento */ speed: number; base: Speed; auto: boolean;
  /** por qué la dirección eligió esta velocidad («Parada de Colapinto») */ why: WhyKey; whyCar?: number; view: ViewHint; focus?: number;
  decision: Decision | null; /** el juego frenó solo por esto */ pausedBy: 'decision' | 'redFlag' | 'retire' | 'penalty' | 'lastRun' | 'hidden' | null;
  jumping: { progress: number; label: string } | null; finished: boolean; events: SimEvent[];
}
export type WhyKey = 'base' | 'start' | 'firstLaps' | 'lastLap' | 'pit' | 'battle' | 'neutral' | 'rain' | 'restart' | 'decision' | 'order' | 'flying' | 'break' | 'action' | 'manual';
export interface LoopOptions {
  /** idx de los autos del jugador */ mine: number[];
  base?: Speed; auto?: boolean;
  /** las decisiones detienen el tiempo (accesible y realista, y la primera carrera de toda partida) */ pauseOnDecision: boolean;
  onEvents?: (ev: SimEvent[]) => void; onFinish?: () => void;
  /** llamado en cada cuadro de pantalla, para el 3D y el audio */ onDraw?: (prev: SessionFrame, next: SessionFrame, alpha: number, dt: number, speed: number) => void;
}
const TICK = 0.1, UI_MS = 125, BUDGET_MS = 11;

const copyCar = (a: CarFrame, b: CarFrame): void => {
  const { sectors, bestSectors, sectorColors, tyre, brakeTemp, damage } = b;
  Object.assign(b, a);
  b.sectors = arr(sectors, a.sectors); b.bestSectors = arr(bestSectors, a.bestSectors); b.sectorColors = arr(sectorColors, a.sectorColors); b.brakeTemp = arr(brakeTemp, a.brakeTemp);
  b.damage = Object.assign(damage, a.damage);
  const surf = arr(tyre.surf, a.tyre.surf), core = arr(tyre.core, a.tyre.core);
  b.tyre = Object.assign(tyre, a.tyre); b.tyre.surf = surf; b.tyre.core = core;
};
const arr = <T extends unknown[]>(d: T, s: T): T => { for (let i = 0; i < s.length; i++) d[i] = s[i]; return d; };
/** Copia un cuadro del motor sobre otro ya reservado, sin basura para el recolector. */
export const copyFrame = (a: SessionFrame, b: SessionFrame): void => {
  const { cars, order, sectorFlags, sc, weather } = b;
  Object.assign(b, a);
  b.sectorFlags = arr(sectorFlags, a.sectorFlags); b.sc = Object.assign(sc, a.sc); b.weather = Object.assign(weather, a.weather);
  order.length = a.order.length; b.order = arr(order, a.order); b.fastest = a.fastest ? { ...a.fastest } : null; b.cars = cars;
  a.cars.forEach((c, i) => { if (cars[i]) copyCar(c, cars[i]); else cars[i] = structuredClone(c); });
};

export class RaceLoop {
  readonly ui: UseBoundStore<StoreApi<RaceUi>>;
  prev: SessionFrame; next: SessionFrame;
  private raf = 0; private last = 0; private uiAt = 0; private viewT: number; private alive = true; private eff = 0; private skip = 0;
  private hot = { until: 0, why: 'action' as WhyKey, car: undefined as number | undefined, view: 'tv' as ViewHint };
  private fight = { key: '', spent: 0, coolUntil: 0 }; private real = 0; private resumeAfterHide = false; private mine: Set<number>; private held = false;
  /** autos que el jugador le dejó al ingeniero */ readonly delegated = new Set<number>();
  constructor(readonly sim: SessionSim, private o: LoopOptions) {
    this.mine = new Set(o.mine);
    const f = sim.frame();
    this.prev = structuredClone(f); this.next = structuredClone(f); this.viewT = f.t;
    this.ui = create<RaceUi>()(() => ({ rev: 0, frame: this.next, playing: false, speed: 0, base: o.base ?? 8, auto: o.auto ?? true, why: 'base', view: 'tv', decision: null, pausedBy: null, jumping: null, finished: sim.finished, events: [] }));
    document.addEventListener('visibilitychange', this.onHide);
    this.raf = requestAnimationFrame(this.loop);
  }
  // ───────────── Controles ─────────────
  play(): void { const u = this.ui.getState(); if (u.finished || (u.decision && this.o.pauseOnDecision)) return; this.ui.setState({ playing: true, pausedBy: null }); }
  pause(): void { this.ui.setState({ playing: false }); }
  toggle(): void { if (this.ui.getState().playing) this.pause(); else this.play(); }
  /** El jugador elige velocidad: toma el control. En pausa, `0` equivale a frenar. */
  setSpeed(v: Speed): void { if (v === 0) { this.pause(); return; } this.ui.setState({ base: v, auto: false, why: 'manual' }); this.eff = v; this.play(); }
  /** Cambia la base sin soltar la dirección automática. */
  setBase(v: Exclude<Speed, 0>): void { this.ui.setState({ base: v }); }
  setAuto(on: boolean): void { this.ui.setState({ auto: on, why: on ? 'base' : 'manual' }); }
  /** Mientras el jugador arma una orden el tiempo corre a 1×, sin tocar su velocidad. */
  hold(on: boolean): void { this.held = on; if (on && this.eff > 1) this.eff = 1; }
  command(c: SessionCommand): CommandResult {
    const r = this.sim.command(c);
    if (r.ok && c.type === 'autoStrategy') { if (c.on) this.delegated.add(c.car); else this.delegated.delete(c.car); }
    // una orden directa contesta la pregunta que hubiera abierta sobre ese auto
    const d = this.ui.getState().decision; if (r.ok && d && 'car' in c && c.car === d.event.car && (c.type === 'pit' || c.type === 'autoStrategy' || c.type === 'retire')) this.closeDecision();
    this.pull(); return r;
  }
  private closeDecision(): void { const held = this.ui.getState().pausedBy === 'decision'; this.ui.setState({ decision: null, ...(held ? { pausedBy: null } : {}) }); if (held) this.play(); }
  decide(id: string, option: string): CommandResult {
    const r = this.sim.decide(id, option);
    if ((r.ok || r.reason === 'expired') && this.ui.getState().decision?.id === id) this.closeDecision();
    this.pull();
    return r;
  }
  dispose(): void { this.alive = false; cancelAnimationFrame(this.raf); document.removeEventListener('visibilitychange', this.onHide); this.skip++; }

  // ───────────── Saltar sin dibujar ─────────────
  /** Corre hasta que `done` dé verdadero, en tandas cortas que no traban la pantalla. Se corta con cancelJump(). */
  async jump(done: (e: SimEvent[], f: SessionFrame) => boolean, label: string, o: { autopilot?: boolean } = {}): Promise<boolean> {
    const me = ++this.skip, was = this.ui.getState().playing, start = this.sim.time;
    this.pause(); this.ui.setState({ jumping: { progress: 0, label }, pausedBy: null });
    this.solo = !!o.autopilot;
    if (o.autopilot) for (const car of this.mine) this.sim.command({ type: 'autoStrategy', car, on: true });
    let ok = false;
    while (this.alive && me === this.skip && !this.sim.finished && !ok) {
      const t0 = performance.now();
      do { this.sim.step(1); const ev = this.take(o.autopilot); ok = done(ev, this.sim.frame()); } while (!ok && !this.sim.finished && performance.now() - t0 < 24);
      this.pull(true);
      const f = this.next, p = f.totalLaps > 0 ? Math.min(1, Math.max(f.lap - 1, 0) / f.totalLaps) : f.timeLeft > 0 ? (this.sim.time - start) / (this.sim.time - start + f.timeLeft) : 0;
      this.ui.setState({ jumping: { progress: p, label } });
      await new Promise((r) => setTimeout(r));
    }
    if (o.autopilot && this.alive && !this.sim.finished) for (const car of this.mine) if (!this.delegated.has(car)) this.sim.command({ type: 'autoStrategy', car, on: false });
    if (me === this.skip || !this.ui.getState().jumping) this.solo = false;
    if (!this.alive) return false;
    this.viewT = this.sim.time; this.ui.setState({ jumping: null }); this.pull(true);
    if (this.sim.finished) this.finish(); else if (was && !this.ui.getState().pausedBy) this.play();
    return ok;
  }
  cancelJump(): void { this.skip++; }
  /** Hasta el próximo suceso de peso o que toque a un auto propio. */
  jumpToEvent(): Promise<boolean> { return this.jump((ev) => ev.some((e) => !!e.decision || e.weight >= 4 || (e.weight >= 3 && this.own(e))), 'Buscando el próximo suceso'); }
  jumpLaps(n: number): Promise<boolean> { const to = this.next.lap + n; return this.jump((ev, f) => f.lap >= to || ev.some((e) => !!e.decision), n === 1 ? 'Avanzando una vuelta' : `Avanzando ${n} vueltas`); }
  /** Hasta el final: decide el ingeniero. */
  jumpToEnd(): Promise<boolean> { return this.jump(() => false, 'Corriendo hasta la bandera', { autopilot: true }); }

  // ───────────── Interno ─────────────
  private own(e: SimEvent): boolean { return (e.car !== undefined && this.mine.has(e.car)) || (e.other !== undefined && this.mine.has(e.other)); }
  private onHide = (): void => {
    if (document.hidden) { if (this.ui.getState().playing) { this.resumeAfterHide = true; this.pause(); this.ui.setState({ pausedBy: 'hidden' }); } } else if (this.resumeAfterHide) { this.resumeAfterHide = false; this.last = 0; if (this.ui.getState().pausedBy === 'hidden') this.play(); }
  };
  private pull(force = false): void { copyFrame(this.sim.frame(), this.next); if (force) copyFrame(this.next, this.prev); this.publish(); }
  private publish(): void { this.uiAt = performance.now(); this.ui.setState((u) => ({ rev: u.rev + 1, frame: this.next, speed: u.playing ? this.eff : 0 })); }
  private finish(): void { if (this.ui.getState().finished) return; this.ui.setState({ finished: true, playing: false, decision: null }); this.o.onFinish?.(); }
  /** Vacía los sucesos del motor, abre decisiones y anota lo que merece bajar la velocidad. */
  private take(autopilot = false): SimEvent[] {
    const ev = this.sim.drainEvents();
    if (!ev.length) return ev;
    for (const e of ev) {
      if (e.decision) {
        if (autopilot) this.sim.decide(e.decision.id, e.decision.recommended ?? e.decision.options[0]!.id);
        else { this.ui.setState({ decision: { ...e.decision, event: e } }); if (this.o.pauseOnDecision) this.halt('decision'); }
      }
      if (autopilot) continue;
      const open = this.ui.getState().decision; if (open && e.type === 'message' && (e.data?.decision === open.id && e.data?.option !== undefined || e.data?.textKey === 'dec.gone')) this.closeDecision();
      const mine = this.own(e);
      if (e.type === 'redFlag') this.halt('redFlag'); else if (mine && e.type === 'retire' && e.car !== undefined && this.mine.has(e.car)) this.halt('retire'); else if (mine && e.type === 'penalty' && e.car !== undefined && this.mine.has(e.car)) this.halt('penalty');
      const why: WhyKey = /^(scStart|vscStart|yellow)$/.test(e.type) ? 'neutral' : /^(rainStart|rainHeavy|crossover)$/.test(e.type) ? 'rain' : /^(restart|scIn|green)$/.test(e.type) ? 'restart' : 'action';
      // en prácticas no hay carrera que mirar: sólo frena lo malo de un auto propio
      if (this.next.kind.startsWith('FP') && !(mine && /^(crash|spin|mechanical|puncture|contact)$/.test(e.type))) continue;
      if (e.weight >= 4 || (e.weight >= 3 && (mine || why !== 'action'))) this.hot = { until: this.real + 6000, why, car: e.car, view: 'tv' };
    }
    this.ui.setState((u) => ({ events: u.events.length > 4000 ? [...u.events.slice(-3000), ...ev] : [...u.events, ...ev] }));
    this.o.onEvents?.(ev);
    return ev;
  }
  /** Frena todo, un salto incluido, porque la pantalla vio algo que no puede esperar. Durante «Hasta la bandera» decide el muro y no frena. */
  stop(by: NonNullable<RaceUi['pausedBy']>): boolean { if (this.solo) return false; this.skip++; this.halt(by); return true; }
  private solo = false;
  private halt(by: NonNullable<RaceUi['pausedBy']>): void { this.ui.setState({ playing: false, pausedBy: by }); }
  private direct(dt: number): { v: number; why: WhyKey; view: ViewHint; car?: number } {
    const u = this.ui.getState(), f = this.next, base = u.base || 1, cars = [...this.mine].map((i) => f.cars[i]).filter((c) => !!c), race = f.kind === 'RACE' || f.kind === 'SPRINT', lead = [...cars].sort((a, b) => a.pos - b.pos)[0];
    const at = (v: number, why: WhyKey, view: ViewHint, car?: number): { v: number; why: WhyKey; view: ViewHint; car?: number } => ({ v: Math.min(v, base), why, view, car });
    if (u.decision) { if (this.sim.time > u.decision.expiresAt + 1) this.closeDecision(); else return at(1, 'decision', 'map', u.decision.event.car); }
    if (this.held) return at(1, 'order', u.view, u.focus);
    if (f.kind === 'Q' || f.kind === 'SQ') {
      if (f.phase === 'segmentBreak') return { v: 32, why: 'break', view: 'map' };
      const fl = cars.find((c) => c.status === 'track' && c.curLapTime > 3 && c.v > 20); if (fl) return at(fl.sectors[0] > 0 && fl.sectors[1] > 0 ? 2 : 4, 'flying', 'tv', fl.idx);
    }
    if (race && f.phase !== 'running' && f.phase !== 'finished' && f.phase !== 'suspended') return at(f.phase === 'formation' ? 4 : 1, 'start', 'tv', lead?.idx);
    const pit = cars.find((c) => c.status === 'pitEntry' || c.status === 'pitBox' || c.status === 'pitExit');
    if (race && pit) return at(1, 'pit', 'pit', pit.idx);
    if (race && f.lap <= 2 && f.flag !== 'sc' && f.flag !== 'red') return at(1, f.lap <= 1 ? 'start' : 'firstLaps', this.next.t < 25 ? 'onboard' : 'tv', lead?.idx);
    // El final: con pelea tuya o por la punta se mira entero; si no hay nada en juego, la última vuelta pasa más rápido y frena para la bandera.
    const faltan = f.totalLaps - f.lap, corre = race && f.totalLaps > 0 && f.phase === 'running' && f.flag === 'green', punta = [f.cars[f.order[0]!], f.cars[f.order[1]!]], previo = (c: CarFrame): CarFrame | undefined => f.cars[f.order[c.pos - 2] ?? -1],
      /** pelea por el puesto con el de adelante, aunque a los dos ya los haya doblado el líder */ junto = (c: CarFrame | undefined): boolean => { const a = c && previo(c); return !!a && c!.status === 'track' && a.status === 'track' && c!.gapAhead >= 0 && c!.gapAhead < 1.3; };
    if (corre && faltan < 4) {
      const b = cars.find((c) => c.pos > 1 && junto(c)) ?? cars.find((c) => { const x = f.cars[f.order[c.pos] ?? -1]; return junto(x); }), p = junto(punta[1]) ? punta[1] : undefined;
      if (b || p) return at(faltan <= 0 ? 1 : 2, faltan <= 0 ? 'lastLap' : 'battle', 'tv', (b ?? p)!.idx);
    }
    if (race && f.totalLaps > 0 && f.lap >= f.totalLaps && f.phase === 'running') { const vivos = cars.filter((c) => c.status === 'track'), c0 = vivos.sort((a, b) => a.pos - b.pos)[0] ?? (punta[0]?.status === 'finished' ? undefined : punta[0]);
      if (!c0) return { v: Math.max(base, 8), why: 'base', view: 'map', car: lead?.idx }; // ya llegaron los tuyos: que terminen los demás
      return at(c0.curLapTime > 0.7 * (c0.lastLap || 80) ? 1 : 4, 'lastLap', 'tv', c0.idx); }
    if (this.real < this.hot.until) return at(2, this.hot.why, this.hot.view, this.hot.car);
    if (race && f.flag === 'green') {
      // Una pelea merece cámara lenta un rato, no las diez vueltas que puede durar un tren de autos.
      const b = cars.find((c) => c.inBattle && (junto(c) || junto(f.cars[f.order[c.pos] ?? -1]))), key = b ? `${b.idx}` : '';
      if (key !== this.fight.key) this.fight = { key, spent: 0, coolUntil: key ? this.fight.coolUntil : Math.max(this.fight.coolUntil, this.sim.time + 60) };
      if (b && this.sim.time >= this.fight.coolUntil) { this.fight.spent += dt; if (this.fight.spent > 18_000) this.fight.coolUntil = this.sim.time + 270; else return at(2, 'battle', 'tv', b.idx); }
    }
    return { v: base, why: 'base', view: 'map', car: lead?.idx };
  }
  private loop = (t: number): void => {
    if (!this.alive) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.last ? Math.min(100, t - this.last) : 16; this.last = t;
    const u = this.ui.getState();
    if (u.jumping) return;
    if (u.playing) {
      this.real += dt;
      const d = u.auto ? this.direct(dt) : { v: this.held || u.decision ? Math.min(1, u.base) : u.base as number, why: 'manual' as WhyKey, view: u.view, car: u.focus };
      // frena enseguida, vuelve a la base en un segundo
      if (d.v < this.eff || this.eff < 1) this.eff = d.v; else if (d.v > this.eff) this.eff = Math.min(d.v, this.eff * 2 ** ((dt / 1000) * Math.max(1, Math.log2(u.base || 1))));
      if (d.why !== u.why || d.view !== u.view || d.car !== u.focus) this.ui.setState({ why: d.why, view: d.view, focus: d.car, whyCar: d.car });
      this.viewT += (dt / 1000) * this.eff;
      const t0 = performance.now();
      while (this.next.t < this.viewT && !this.sim.finished) {
        const near = this.viewT - this.next.t <= TICK * 2;
        if (near) copyFrame(this.next, this.prev);
        this.sim.step(TICK); this.take();
        copyFrame(this.sim.frame(), this.next);
        if (!this.ui.getState().playing) { this.viewT = this.next.t; break; }
        if (performance.now() - t0 > BUDGET_MS) { this.viewT = Math.min(this.viewT, this.next.t); break; } // el aparato no llega: baja la velocidad real, no los cuadros
      }
      if (this.sim.finished) { this.viewT = this.next.t; this.publish(); this.finish(); }
    }
    const span = this.next.t - this.prev.t, a = span > 0 ? Math.min(1, Math.max(0, 1 - (this.next.t - this.viewT) / span)) : 1;
    this.o.onDraw?.(this.prev, this.next, a, dt / 1000, u.playing ? this.eff : 0);
    if (t - this.uiAt > UI_MS && this.ui.getState().playing) this.publish();
  };
}
/** Posición en la vuelta interpolada, cuidando el paso por meta. */
export const lerpS = (a: number, b: number, k: number, length: number): number => { let d = b - a; if (d < -length / 2) d += length; else if (d > length / 2) d -= length; return (((a + d * k) % length) + length) % length; };
