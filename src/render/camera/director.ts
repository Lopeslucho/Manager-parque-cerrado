/**
 * Director de TV. Decide QUÉ historia contar y CON QUÉ cámara.
 *  - Historias: eventos por peso, peleas, punta, autos del jugador, boxes. Cada una pierde interés con el tiempo.
 *  - Secuencia: encadena cámaras de costado en el sentido de marcha y mete a bordo, helicóptero o boxes como respiro.
 *  - Ritmo: planos de 4 a 11 s; corte inmediato sólo por evento fuerte; nunca dos cortes en menos de 1,8 s.
 *  - Sin saltos de eje: penaliza cambiar de lado de la pista o repetir el mismo encuadre.
 */
import type { CameraSpot } from '../world/api';
import type { SimEventType } from '../../core/types/session';
import { covers } from './spots';
import { HeliShot, OnboardShot, PitShot, SpotShot, StartShot, type OnboardView } from './shots';
import type { CarState } from '../cars/animator';
import type { CamCtx, Shot } from './types';
import { alive, wrapD } from './util';

interface Story { car: number; other: number; score: number; until: number; kind: string }
const HOLD: Partial<Record<SimEventType, number>> = { overtake: 9, crash: 12, contact: 9, spin: 10, offTrack: 6, lockup: 4, pitIn: 7, pitStop: 7, pitOut: 6, mechanical: 9, puncture: 10, damage: 6, retire: 8, finish: 9, lastLap: 6, fastestLap: 6, jumpStart: 6, bestTime: 7 };

export class TvDirector {
  shot: Shot | null = null; target = 0; private age = 0; private planned = 6; private stories: Story[] = []; private storyAge = 0; private recent: string[] = []; private side: 'L' | 'R' = 'L'; private nShots = 0; private cur: Story | null = null; private lost = 0;
  /** preferencia del jugador: seguir a los propios (0-1) y fijar un auto */
  playerBias = 0.45; pinned: number | null = null;
  onCut: ((label: string, target: number, reason: string) => void) | null = null;
  private pend: Story | null = null; private hint: number | null = null; private now = 0;
  /** la dirección automática de la carrera bajó la velocidad por este auto: la cámara va con él. null = que elija sola */
  propose(car: number | null, kind = 'ritmo'): void { if (car === this.hint) return; this.hint = car; if (car !== null) this.pend = { car, other: -1, score: 2, until: this.now + 12, kind }; }
  constructor(private spots: CameraSpot[]) {}
  reset(): void { this.shot = null; this.age = 0; this.recent = []; this.cur = null; this.stories = []; }

  private interest(c: CamCtx): Story[] {
    const list: Story[] = this.stories.filter((s) => s.until > c.time && alive(c.states[s.car])); const pl = new Set(c.player);
    const order = c.frame.order.length ? c.frame.order : c.states.map((s) => s.idx);
    for (let k = 0; k < order.length; k++) {
      const i = order[k]!, s = c.states[i]; if (!alive(s) || s.mode === 2 || s.mode === 3) continue; const cf = c.frame.cars[i]; if (!cf) continue; let sc = 0.25 + Math.max(0, 1 - k / 12) * 0.35; let other = -1; let kind = 'ritmo';
      const nx = order[k + 1]; const gapBehind = nx !== undefined ? c.frame.cars[nx]?.gapAhead ?? 9 : 9; if (s.mode === 0 && nx !== undefined && gapBehind > 0 && gapBehind < 1.6 && alive(c.states[nx]) && c.states[nx]!.mode === 0) { sc += (1.7 - gapBehind) * 0.85 * (1.15 - k / 26); other = nx; kind = 'pelea'; if (cf.inBattle) sc += 0.35; }
      if (i === this.hint) sc += 0.9; if (k === 0) sc += c.flag === 'sc' ? 1.1 : 0.3; /* con Safety Car, la punta detrás del auto de seguridad */ if (pl.has(i) || (other >= 0 && pl.has(other))) sc += this.playerBias; if (s.mode === 1) sc += 0.15; if (cf.status === 'finished') sc *= k < 3 ? 1 : 0.4; if (cf.lapsDown > 0) sc *= 0.5;
      // relevo: lo que ya se mostró mucho pierde interés
      if (this.cur && this.cur.car === i) sc += 0.35 - this.storyAge * 0.022; list.push({ car: i, other, score: sc, until: 0, kind });
    }
    return list.sort((a, b) => b.score - a.score);
  }

  update(c: CamCtx): { shot: Shot; target: number; cut: boolean } {
    this.age += c.dt; this.storyAge += c.dt; this.now = c.time;
    for (const e of c.events) { if (e.car === undefined || e.weight < 2 || !(e.type in HOLD)) continue; const st: Story = { car: e.car, other: e.other ?? -1, score: 0.4 + e.weight * 0.62 + (c.player.includes(e.car) ? this.playerBias : 0), until: c.time + (HOLD[e.type] ?? 6) * Math.max(1, c.rate), kind: e.type }; this.stories.push(st); if (e.weight >= 4 || (e.weight >= 3 && c.player.includes(e.car))) this.pend = st; }
    this.stories = this.stories.filter((s) => s.until > c.time).slice(-12);
    const ph = c.frame.phase; if ((ph === 'grid' || ph === 'lights' || ph === 'pre') && c.states.some((s) => s.visible && s.mode === 0)) { if (this.shot?.kind !== 'largada') return this.cut(c, new StartShot(), c.frame.order[0] ?? 0, 'largada', 60); return this.keep(); }
    if (this.shot?.kind === 'largada' && this.shot.left(c) > 0) return this.keep();
    const left = this.shot ? this.shot.left(c) : 0; this.lost = left <= 0 ? this.lost + c.dt : 0; const t = c.states[this.target]; const gone = !alive(t);
    const urgent = this.pend; if (urgent && (urgent.until < c.time || !alive(c.states[urgent.car]) || this.pinned !== null)) this.pend = null;
    else if (urgent && (this.age > 1.8 || !this.shot)) { this.pend = null; if (urgent.car !== this.target || !this.shot || left < 1 ) { this.cur = urgent; this.storyAge = 0; this.nShots = 0; return this.pick(c, urgent, 'evento'); } }
    if (!this.shot || gone) return this.next(c, 'perdida');
    if (t.mode === 1 && this.shot.kind !== 'boxes' && this.age > 1.8) { const falta = this.toBox(c, t); if (falta < 90 && falta > 0) return this.pick(c, { car: this.target, other: -1, score: 1, until: 0, kind: 'boxes' }, 'boxes'); }
    if (left <= 0.02 && this.age > 1.8) return this.next(c, 'fin-cobertura'); // el auto salió del tramo
    if (left < 1.1 && this.age > 4 && t.v * c.rate > 12) return this.next(c, 'fin-cobertura');
    if (this.age > this.planned) return this.next(c, 'ritmo');
    return this.keep();
  }
  /** metros que le faltan para su cajón; negativo si ya lo pasó */
  private toBox(c: CamCtx, s: CarState): number { return c.api.pitBox(c.garage?.(s.idx) ?? s.idx >> 1).pitS - s.ps; }
  private keep(): { shot: Shot; target: number; cut: boolean } { return { shot: this.shot!, target: this.target, cut: false }; }
  private next(c: CamCtx, why: string): { shot: Shot; target: number; cut: boolean } {
    const list = this.interest(c); let st = this.pinned !== null && alive(c.states[this.pinned]) ? { car: this.pinned, other: -1, score: 9, until: 0, kind: 'fijo' } : list[0] ?? null;
    // nadie en pista (prácticas y clasificación): el garaje propio
    if (!st) { const g = c.player.find((i) => c.states[i]?.visible && c.states[i]!.mode === 2); if (g !== undefined) { this.cur = null; return this.cut(c, new PitShot(this.nShots % 2 ? 2 : 0), g, why, 14, 'garaje'); } }
    if (!st) return this.shot ? this.keep() : this.cut(c, new HeliShot(), 0, why, 6);
    const same = this.cur && list.find((x) => x.car === this.cur!.car); if (this.pinned === null && same && this.nShots < 4 && this.storyAge < 24 && same.score > st.score - 0.55) st = same; else if (!this.cur || st.car !== this.cur.car) { this.storyAge = 0; this.nShots = 0; }
    this.cur = st; return this.pick(c, st, why);
  }
  private pick(c: CamCtx, st: Story, why: string): { shot: Shot; target: number; cut: boolean } {
    // en una pelea se sigue al de atrás la mitad de las veces: es el que ataca
    let tg = st.car; if (st.other >= 0 && alive(c.states[st.other]) && this.nShots % 2 === 1) tg = st.other; const s = c.states[tg]!;
    const last = this.recent[this.recent.length - 1] ?? ''; const fast = c.rate > 6; const cand: { shot: () => Shot; score: number; dur: number; side?: 'L' | 'R'; label: string }[] = [];
    if (s.mode === 1) { // lejos del cajón se va con el auto; la cámara del cajón entra cuando está por llegar
      const falta = this.toBox(c, s), v = (Math.random() * 3) | 0; if (falta < 110 && falta > -30) cand.push({ shot: () => new PitShot(v as 0 | 1 | 2), score: 2, dur: 14, label: 'boxes' });
      else { // con bandera roja están todos en fila y parados: se muestra desde arriba
        const vw: OnboardView = falta > 0 ? 'tcam' : 'rear'; cand.push({ shot: () => new OnboardShot(vw), score: (s.v < 2 ? 0.2 : 1.2) + Math.random() * 0.4, dur: 9, label: `abordo-${vw}` }, { shot: () => new HeliShot(), score: 1.1 + Math.random() * 0.4, dur: 9, label: 'helicoptero' }); } }
    if (s.mode === 0) {
      for (const sp of this.spots) { if (!covers(sp, s.s)) continue; const L = c.api.length, rem = (((sp.s1 - s.s) % L) + L) % L, tm = s.v < 3 ? 9 : rem / (s.v * Math.max(1, c.rate)); if (tm < 2.4) continue; const dNow = s.pos.distanceTo(sp.pos); let sc = sp.score + Math.min(1, tm / 6) * 0.35; const id = sp.id; if (this.recent.includes(id)) sc -= 0.5; if (sp.side !== this.side && last !== 'helicoptero' && !last.startsWith('abordo')) sc -= 0.22; if (sp.kind === 'baja') sc += last === 'baja' ? -0.6 : 0.12 * (s.v > 30 ? 1 : 0); if (dNow > 420) sc -= 0.35; if (st.kind === 'pelea' && sp.kind === 'torre') sc += 0.12; sc += Math.random() * 0.22; cand.push({ shot: () => new SpotShot(sp, st.kind === 'pelea' ? 0.5 : 0.36 + Math.random() * 0.16), score: sc, dur: Math.min(tm - 0.4, 6 + Math.random() * 5), side: sp.side, label: id }); }
      const ob = this.recent.slice(-4).some((r) => r.startsWith('abordo')); const views: OnboardView[] = st.kind === 'pelea' && tg === st.car ? ['rear', 'tcam', 'nose'] : ['tcam', 'tcam', 'nose', 'face', 'wheel']; const vw = views[(Math.random() * views.length) | 0]!;
      if (!fast) cand.push({ shot: () => new OnboardShot(vw), score: (ob ? 0.15 : 0.86) + Math.random() * 0.25 + (s.v > 25 ? 0 : -0.6), dur: 5 + Math.random() * 3.5, label: `abordo-${vw}` });
      const hl = this.recent.slice(-4).includes('helicoptero'); cand.push({ shot: () => new HeliShot(), score: (fast ? 1.6 : hl ? 0.1 : 0.72) + Math.random() * 0.25, dur: fast ? 9 : 5.5 + Math.random() * 3, label: 'helicoptero' });
    }
    if (!cand.length) cand.push({ shot: () => new HeliShot(), score: 1, dur: 6, label: 'helicoptero' });
    cand.sort((a, b) => b.score - a.score); const best = cand[0]!; if (best.side) this.side = best.side; return this.cut(c, best.shot(), tg, why, Math.max(3.6, best.dur), best.label);
  }
  private cut(c: CamCtx, shot: Shot, target: number, why: string, dur: number, label = shot.label): { shot: Shot; target: number; cut: boolean } {
    this.shot = shot; this.target = target; this.age = 0; this.planned = dur; this.nShots++; this.recent.push(label); if (this.recent.length > 7) this.recent.shift(); c.target = target; shot.begin(c); this.onCut?.(label, target, why); return { shot, target, cut: true };
  }
  /** para modo «borde de pista»: la mejor cámara de costado que cubra al auto */
  static bestSpot(spots: CameraSpot[], c: CamCtx, avoid = ''): CameraSpot | null {
    const s = c.states[c.target]; if (!alive(s)) return null; const L = c.api.length; let b: CameraSpot | null = null, bs = -1e9; for (const sp of spots) { if (!covers(sp, s.s)) continue; const rem = (((sp.s1 - s.s) % L) + L) % L; const sc = sp.score + Math.min(1, rem / 260) * 0.8 - (sp.id === avoid ? 1 : 0) - (s.pos.distanceTo(sp.pos) > 380 ? 0.4 : 0); if (sc > bs) { bs = sc; b = sp; } }
    if (b) return b; let bd = 1e9; for (const sp of spots) { const d = Math.abs(wrapD(sp.sFocus - s.s, L)); if (d < bd) { bd = d; b = sp; } } return b;
  }
}
