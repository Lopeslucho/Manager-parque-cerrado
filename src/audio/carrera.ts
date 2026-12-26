/**
 * La carrera en vivo, oída. Con la vista 3D usa su cámara y sus autos; con el mapa 2D pone un micrófono de transmisión al borde de la
 * pista cerca del auto que se mira, y salta al siguiente cuando pasó. A más de ×2 los motores cercanos dejan lugar al rumor del circuito
 * (un auto acelerado ocho veces no suena a nada real).
 */
import type { SessionFrame } from '@core/types/session';
import type { TrackGeom } from '@core/types';
import { dicho } from './frases';
import type { AudioDirector } from './index';
import type { AutoSonoro, Oyente, Persona } from './tipos';

export type VozLinea = 'direccion' | 'ingeniero' | 'piloto' | 'muro' | 'pista';
/** lo que hace falta de la sesión en vivo (`Vivo` de la pantalla de carrera lo cumple tal cual) */
export interface SesionSonora {
  readonly pintores: Set<(p: SessionFrame, n: SessionFrame, a: number, dt: number, v: number) => void>;
  readonly lineas: readonly { id: number; voz: VozLinea; texto: string; car?: number; peso: number; tono?: string; /** frase grabada que significa lo mismo que el texto */ dice?: string }[];
  readonly mios: readonly number[]; readonly geom: TrackGeom; readonly esCarrera: boolean; readonly esClasi: boolean;
  readonly entries: readonly { idx: number; teamId: string; driverId: string; name: string }[];
  readonly foco: { getState(): { car: number } }; readonly loop: { ui: { getState(): { jumping?: unknown; playing?: boolean; frame: SessionFrame } } };
  readonly gente?: { estratega: string; ingenieros: [string, string] };
  readonly rep?: { getState(): { m: unknown } };
}
/** la vista 3D (`RaceView`) */
export interface VistaSonora { audioCars(): (Omit<AutoSonoro, 'timbre' | 'limitador'> & { mode?: number })[]; cameraState(): { mode: string; target: number; kind: string; pos: { x: number; y: number; z: number }; dir: { x: number; y: number; z: number }; cut: boolean } }

const mezcla32 = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** el nombre de pila alcanza para no ponerle voz de hombre a una ingeniera: sólo mira los nombres del juego */
const esMujer = (n: string): boolean => { const p = n.split(' ')[0]!.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return /a$/.test(p) ? !/^(luca|andrea|nicola|mattia|elia|joshua|sasha|misha|nikita|kimia|ezra|noa)$/.test(p) : /^(carmen|ines|beatriz|isabel|raquel|ruth|susan|karen|helen|ellen|hannah|sarah|deborah|elizabeth|margaret|alice|claire|sophie|marie|julie|emilie|charlotte|kate|jane|anne|rachel|megan|lauren|chloe|zoe|yuki|naomi|ingrid|astrid|birgit|heidi|judith|nicole|michelle|joanne|louise|lucy|emily|amy|holly|penelope|rosie|leonie|simone|noemi|mercedes|pilar|rocio|luz|sol|belen|soledad)$/.test(p); };
const PAPEL = { pista: 'rel', ingeniero: 'ing', piloto: 'pil', direccion: 'dir', muro: 'muro' } as const;
const CADA = 300; // m entre micrófonos

export class CarreraSonora {
  private vista: VistaSonora | null = null; private visto = 0; private spot = -1e9; private lado = 1; private t = 0; private publico = 0.35; private antes: SessionFrame['phase'] | null = null; private luces = 0; private estado: string[] = []; private quieto = 0; private pos = new Map<number, number>(); private ultimoTrueno = 0; private nivel2d = 0;
  readonly voces: { ing: [Persona, Persona]; pil: Map<number, Persona>; muro: Persona };
  constructor(private d: AudioDirector, private s: SesionSonora) {
    const g = s.gente, voz = (n?: string): Persona => (n && esMujer(n) ? 'ing2' : 'ing1'), P: Persona[] = ['pil1', 'pil2', 'pil3', 'pil4'], a = voz(g?.ingenieros[0]); let b = voz(g?.ingenieros[1]); if (a === b && a === 'ing1') b = 'ing3';
    const libre = (['ing3', 'ing1', 'ing2'] as Persona[]).filter((x) => x !== a && x !== b), m = voz(g?.estratega); this.voces = { ing: [a, b], pil: new Map(), muro: m === 'ing2' && libre.includes('ing2') ? 'ing2' : libre[0] ?? 'ing3' };
    // dos pilotos del mismo equipo nunca comparten voz
    s.mios.forEach((i, k) => { let n = mezcla32(s.entries[i]?.driverId ?? String(i)) % 4; if (k && P[n] === this.voces.pil.get(s.mios[0]!)) n = (n + 1) % 4; this.voces.pil.set(i, P[n]!); });
    this.visto = s.lineas.length; s.pintores.add(this.pintor); this.quieto = window.setInterval(this.reposo, 200);
  }
  conVista(v: VistaSonora | null): void { this.vista = v; this.spot = -1e9; }
  private timbre = (i: number): number => mezcla32(this.s.entries[i]?.teamId ?? '') % 6;
  /** el bucle deja de dibujar en pausa y con la pestaña oculta: sin cuadros nuevos, los motores callan */
  private momento = '';
  /** música sólo en los bordes: grilla de largada y resultado. En carrera mandan los motores. */
  private musica(): void {
    const f = this.s.loop.ui.getState().frame, m = f.phase === 'finished' ? 'fin' : this.s.esCarrera && (f.phase === 'pre' || f.phase === 'formation' || f.phase === 'grid') ? 'grilla' : 'pista'; if (m === this.momento) return; const primera = !this.momento; this.momento = m;
    if (m === 'grilla') this.d.escenaCarrera('race'); else if (m === 'pista') this.d.escenaCarrera('none');
    else if (this.s.esCarrera && !primera) { const p = Math.min(...this.s.mios.map((i) => (f.cars[i]!.status === 'retired' ? 99 : f.cars[i]!.pos))); window.setTimeout(() => { if (this.momento === 'fin') this.d.escenaCarrera(p <= 3 ? 'podium' : p > 10 ? 'defeat' : 'none'); }, 5200); }
  }
  private reposo = (): void => { this.musica(); const parado = performance.now() - this.t > 260 || !this.s.loop.ui.getState().playing; if (parado) { this.d.motores.callar(); this.d.efectos.lazo('rumor', 0, 0.8); this.d.velocidad = 0; } this.hablar(parado ? 0 : this.d.velocidad); };

  private pintor = (p: SessionFrame, n: SessionFrame, a: number, dt: number, v: number): void => {
    this.t = performance.now(); this.d.velocidad = v; const f = n, repite = !!this.s.rep?.getState().m;
    if (v > 0 && !repite) this.sucesos(f, dt, v); this.ambiente(f, dt, v);
    const cerca = v > 0 && v <= 2.05; const tel = f.phase === 'grid' || f.phase === 'lights';
    if (!cerca) { this.d.motores.callar(); this.nivel2d = 0; return; }
    if (this.vista) {
      const c = this.vista.cameraState(), h = Math.hypot(c.dir.x, c.dir.y, c.dir.z) || 1, o: Oyente = { ...c.pos, dx: c.dir.x / h, dy: c.dir.y / h, dz: c.dir.z / h, aBordo: c.mode === 'onboard' ? c.target : -1, corte: c.cut };
      this.d.motores.cuadro(o, this.vista.audioCars().map((x) => this.viste(x, f, tel)), 1); return;
    }
    this.nivel2d = Math.min(1, this.nivel2d + dt * 2); const autos = f.cars.map((c, i) => this.auto2d(p.cars[i]!, c, a, i, f, tel)), o = this.microfono(p, f, a); this.d.motores.cuadro(o, autos, 0.8 * this.nivel2d);
  };
  /** detalles que la vista no sabe: timbre, limitador de boxes y régimen de largada */
  private viste(x: Omit<AutoSonoro, 'timbre' | 'limitador'>, f: SessionFrame, tel: boolean): AutoSonoro { const c = f.cars[x.idx]!; return { ...x, timbre: this.timbre(x.idx), limitador: c.pitS >= 0 && c.v > 15, ...(tel ? this.enGrilla(x.idx, f) : {}) }; }
  private enGrilla(i: number, f: SessionFrame): { rpm: number; throttle: number } { const l = f.phase === 'lights' ? f.lights : 0, w = Math.sin(performance.now() / (90 + (i % 5) * 13) + i); return { rpm: 4600 + l * 1050 + (l > 1 ? 620 * w : 120 * w), throttle: 0.12 + l * 0.13 + (l > 1 ? 0.12 * w : 0) }; }

  private punto(s: number, d: number): { x: number; y: number; z: number; tx: number; tz: number } {
    const g = this.s.geom, L = g.lengthM, u = ((((s % L) + L) % L) / L) * g.n, i = Math.floor(u) % g.n, j = (i + 1) % g.n, f = u - Math.floor(u), dx = g.x[j]! - g.x[i]!, dz = g.z[j]! - g.z[i]!, m = Math.hypot(dx, dz) || 1, tx = dx / m, tz = dz / m;
    return { x: g.x[i]! + dx * f + tz * d, y: g.y[i]! + (g.y[j]! - g.y[i]!) * f, z: g.z[i]! + dz * f - tx * d, tx, tz };
  }
  private auto2d(p: SessionFrame['cars'][number], n: SessionFrame['cars'][number], a: number, i: number, f: SessionFrame, tel: boolean): AutoSonoro {
    const L = this.s.geom.lengthM; let ds = n.s - p.s; if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L; const v = p.v + (n.v - p.v) * a, enBox = n.pitS >= 0, P = this.s.geom.pit;
    let q; if (enBox) { const u = Math.min(P.x.length - 1.01, Math.max(0, (n.pitS / P.lengthM) * (P.x.length - 1))), k = Math.floor(u), fr = u - k, dx = P.x[k + 1]! - P.x[k]!, dz = P.z[k + 1]! - P.z[k]!, m = Math.hypot(dx, dz) || 1; q = { x: P.x[k]! + dx * fr, y: P.y[k] ?? 0, z: P.z[k]! + dz * fr, tx: dx / m, tz: dz / m }; } else q = this.punto(p.s + ds * a, p.d + (n.d - p.d) * a);
    const patina = Math.min(1, Math.abs(n.yaw) * 2.2 + (n.surface === 'gravel' || n.surface === 'grass' ? 0.25 : 0));
    return { idx: i, x: q.x, y: q.y + 0.6, z: q.z, vx: q.tx * v, vy: 0, vz: q.tz * v, rpm: n.rpm, gear: n.gear, throttle: p.throttle + (n.throttle - p.throttle) * a, brake: n.brake, ers: n.ersKW, slip: patina, visible: n.status !== 'garage' && n.status !== 'retired' && n.status !== 'stopped', timbre: this.timbre(i), limitador: enBox && v > 15, ...(tel ? this.enGrilla(i, f) : {}) };
  }
  private microfono(p: SessionFrame, f: SessionFrame, a: number): Oyente {
    const L = this.s.geom.lengthM, k = this.s.foco.getState().car, c = f.cars[k] ?? f.cars[0]!, b = p.cars[k] ?? c; let ds = c.s - b.s; if (ds < -L / 2) ds += L; const s = b.s + ds * a; let rel = this.spot - s; rel -= Math.round(rel / L) * L; let corte = false;
    if (rel < -170 || rel > 340) { this.spot = s + (c.v > 8 ? Math.min(210, 40 + c.v * 2.4) : 4); this.lado = -this.lado; corte = true; this.spot = Math.round(this.spot / (CADA / 20)) * (CADA / 20); }
    const g = this.s.geom, i = Math.floor(((((this.spot % L) + L) % L) / L) * g.n) % g.n, w = this.lado > 0 ? g.wl[i]! : g.wr[i]!, q = this.punto(this.spot, this.lado * (w + 7));
    // mira a la pista, de través
    return { x: q.x, y: q.y + 2.2, z: q.z, dx: -this.lado * q.tz, dy: 0, dz: this.lado * q.tx, aBordo: -1, corte };
  }

  private ambiente(f: SessionFrame, dt: number, v: number): void {
    const e = this.d.efectos, w = f.weather, enCarrera = this.s.esCarrera; let base = enCarrera ? 0.34 : 0.2; if (f.phase === 'grid') base = 0.5; else if (f.phase === 'lights') base = 0.62; else if (f.phase === 'finished') base = 0.55; if (f.phase === 'running' && enCarrera && f.totalLaps && f.lap >= f.totalLaps - 1) base += 0.12;
    this.publico += (base - this.publico) * Math.min(1, dt * 0.25); e.lazo('publico', v > 0 ? this.publico * 0.8 : this.publico * 0.35, 1.2);
    e.lazo('rumor', v > 2.05 && f.phase === 'running' && f.flag !== 'red' ? (f.flag === 'sc' || f.flag === 'vsc' ? 0.35 : 0.7) : v > 0 && f.phase === 'running' ? 0.22 : 0, 1.4);
    const ll = Math.min(1, Math.sqrt(Math.max(0, w.rain) / 9)); e.lazo('lluvia', ll * 0.8, 2.5); e.lazo('viento', Math.min(0.5, Math.max(0, w.wind - 2) / 16), 3);
    if (w.rain > 4 && v > 0 && performance.now() > this.ultimoTrueno) { if (this.ultimoTrueno) e.tocar('trueno', { g: 0.35 + Math.random() * 0.4, pan: Math.random() * 1.4 - 0.7, bus: 'ambience' }); this.ultimoTrueno = performance.now() + 18_000 + Math.random() * 50_000; }
  }
  private ovacion(k: number, g = 1): void { this.publico = Math.min(1, this.publico + 0.35 * k); this.d.efectos.tocar('ovacion', { g: g * k, bus: 'ambience' }); }

  /** lo que se ve en el cuadro y no trae mensaje: luces, paradas, fin */
  private sucesos(f: SessionFrame, _dt: number, v: number): void {
    const e = this.d.efectos;
    if (f.phase === 'lights' && f.lights > this.luces) e.tocar('luz', { g: 0.55 }); if (this.luces > 0 && f.lights === 0 && f.phase === 'running') { e.tocar('largada', { g: 0.8 }); this.ovacion(1); } this.luces = f.lights;
    if (this.antes && this.antes !== f.phase && f.phase === 'finished' && this.s.esCarrera) this.ovacion(1); this.antes = f.phase;
    for (const i of this.s.mios) {
      const c = f.cars[i]!, a = this.estado[i]; if (a && a !== c.status && v <= 8.5) { if (c.status === 'pitBox' && this.s.esCarrera) this.d.parada(v); }
      this.estado[i] = c.status; const q = this.pos.get(i); if (q !== undefined && c.pos < q && f.phase === 'running' && this.s.esCarrera && v <= 4 && c.status === 'track') this.publico = Math.min(1, this.publico + 0.12); this.pos.set(i, c.pos);
    }
  }
  private exactas = new Map<string, string>(); private ultPuesto = -1e9;
  /** las líneas nuevas de la radio de pantalla, dichas */
  private hablar(v: number): void {
    const l = this.s.lineas; if (l.length < this.visto) this.visto = l.length; if (l.length === this.visto) return; const nuevas = l.slice(this.visto); this.visto = l.length;
    if (this.s.loop.ui.getState().jumping || nuevas.length > 12) return; // un salto de vueltas no se narra
    for (const x of nuevas) {
      const mio = x.car !== undefined && this.s.mios.includes(x.car); this.efecto(x, mio); let y = dicho(x.voz, x.texto, this.exactas) ?? (x.dice ? { papel: PAPEL[x.voz], claves: [x.dice] } : null), car = x.car; if (!y) continue;
      if (y.papel === 'rel' && / pasa a /.test(x.texto)) { const o = this.superado(x.texto); if (o >= 0 && !mio) { y = { papel: 'ing', claves: ['puestoPerdido'] }; car = o; } else if (mio && o < 0 && Math.random() < 0.5) y = { papel: 'ing', claves: ['puestoGanado'] }; }
      if (/^puesto|^pasa$/.test(y.claves[0]!)) { const h = performance.now(); if (h - this.ultPuesto < 10_000) continue; if (mio || car !== x.car || x.peso >= 4) this.ultPuesto = h; } // en la primera vuelta hay un cambio por segundo
      const grave = /roja|Safety Car en pista|Safety Car virtual\.|Choque de/.test(x.texto), peso = grave ? 4 : y.papel === 'pil' || /boxes, a boxes|Entrás en esta|salir ya|Gana/.test(x.texto) ? 3 : mio && x.peso >= 3 ? 3 : mio || car !== x.car ? 2 : 1;
      if (peso < 2 && x.voz !== 'direccion' && x.voz !== 'muro' && x.peso < 3 && y.papel !== 'rel') continue; if (y.papel === 'rel' && (!mio && x.peso < 4)) continue; if (v > 8.5 && peso < 3) continue;
      const persona: Persona | undefined = y.papel === 'ing' ? this.voces.ing[((car ?? 0) % 2) as 0 | 1] : y.papel === 'pil' ? this.voces.pil.get(x.car ?? -1) : y.papel === 'muro' ? this.voces.muro : undefined;
      void this.d.radio.decir({ papel: y.papel, claves: y.claves, peso, vale: grave ? 14 : y.papel === 'pil' ? 12 : 6, ...(persona ? { persona } : {}) }).then((ok) => { if (ok && peso === 3 && y.papel === 'ing' && /^box(#|$)/.test(y.claves[0] ?? '') && Math.random() < 0.6) void this.d.radio.decir({ papel: 'pil', claves: ['copiado'], peso: 3, vale: 8, ...(x.car !== undefined && this.voces.pil.has(x.car) ? { persona: this.voces.pil.get(x.car)! } : {}) }); });
    }
  }
  /** cuál de los tuyos perdió el puesto en «X pasa a Y y queda…»; -1 si ninguno */
  private superado(t: string): number { const q = / pasa a (.+) y queda/.exec(t)?.[1]; return q ? (this.s.mios.find((i) => this.s.entries.find((e) => e.idx === i)?.name.endsWith(q)) ?? -1) : -1; }
  private efecto(x: SesionSonora['lineas'][number], mio: boolean): void {
    const e = this.d.efectos, t = x.texto;
    if (x.voz === 'direccion') { if (/^Bandera roja|^Safety Car|amarilla en/.test(t)) e.tocar('alarma', { g: /roja|Safety/.test(t) ? 0.6 : 0.3 }); }
    else if (/^¡Choque/.test(t)) { e.tocar('choque', { g: mio ? 0.95 : 0.6, sala: 0.4 }); this.d.susto(); } else if (/^Se tocan/.test(t)) e.tocar('toque', { g: mio ? 0.7 : 0.35, sala: 0.2 }); else if (/^¡Trompo/.test(t)) { e.tocar('chirrido', { g: 0.5, sala: 0.3 }); this.d.susto(0.5); } else if (/^Bloqueé/.test(t)) e.tocar('bloqueo', { g: 0.4 }); else if (/^¡Gana/.test(t)) this.ovacion(1); else if (mio && / pasa a /.test(t)) this.ovacion(0.45);
  }
  usarExactas(m: Record<string, string>): void { for (const k in m) this.exactas.set(m[k]!, k); }
  fin(): void { this.s.pintores.delete(this.pintor); clearInterval(this.quieto); this.momento = ''; this.d.radio.callar(); this.d.motores.callar(); this.d.efectos.apagar(); }
}
