/**
 * Memoria de la sesión para la interfaz: marcas de paso cada ~50 m, vueltas, paradas y momentos para repetir.
 * El motor no guarda la historia de las diferencias; acá se mide como en un muro real: hora a la que cada auto pasó por el mismo punto.
 */
import type { SessionConfig, SessionFrame, SimEvent, TyreSet } from '@core/types';

export interface Vuelta { lap: number; time: number; pos: number; kind: TyreSet; age: number; box: boolean; flag: SessionFrame['flag'] }
export interface Parada { car: number; lap: number; time: number; kind: TyreSet; from: TyreSet; pos: number; lost: number; /** cambio con la carrera parada: no cuenta como detención */ roja?: boolean }
/** posiciones de 14 s alrededor de un suceso, para volver a verlo */
export interface Momento { id: number; t: number; lap: number; ev: SimEvent; cars: number[]; weight: number; t0: number; paso: number; n: number; datos: Float32Array }
export interface GuardadoRegistro { v: 1; meta: number[][]; vueltas: Vuelta[][]; paradas: Parada[]; largada: number[]; juegos?: Record<string, [number, number]>[]; naftas?: number[][] }

const PASO = 0.2, ANTES = 8, DESPUES = 6, CAMPOS = 5; // s, d, pitS, v, yaw
export const fueraDePista = (st: string): boolean => st === 'retired' || st === 'stopped' || st === 'garage';

export class Registro {
  readonly largo: number; readonly nm: number; readonly md: number;
  readonly esCarrera: boolean; readonly vueltas: Vuelta[][]; readonly paradas: Parada[] = []; readonly momentos: Momento[] = [];
  /** orden de largada (idx → puesto) */ largada: number[] = [];
  /** por auto: juego → [vueltas, desgaste] de lo que se usó hoy */ juegos: Record<string, [number, number]>[] = [];
  /** margen de nafta al cerrar cada vuelta, por auto */ naftas: number[][] = [];
  private marcas: Float32Array[] = []; private uD: Float64Array; private uT: Float64Array; private goma: TyreSet[] = []; private juego: string[] = []; /** goma que tenía antes del último cambio: el aviso de la parada llega con la nueva ya puesta */ private previa: TyreSet[] = [];
  private anillo: Float32Array[] = []; private anilloT: number[] = []; private cabeza = 0; private sigT = 0;
  private pendientes: SimEvent[] = []; private boxLap: number[] = []; private bandera: SessionFrame['flag'] = 'green';
  private perfilV = -1; private perfilA: Float32Array | null = null;

  constructor(cfg: SessionConfig, saved?: GuardadoRegistro) {
    const n = cfg.entries.length, L = cfg.geom.lengthM;
    this.largo = L; this.nm = Math.max(40, Math.round(L / 50)); this.md = L / this.nm;
    this.esCarrera = cfg.kind === 'RACE' || cfg.kind === 'SPRINT';
    const vueltas = this.esCarrera ? (cfg.laps ?? cfg.circuit.laps) + 3 : 0;
    this.uD = new Float64Array(n).fill(NaN); this.uT = new Float64Array(n);
    this.vueltas = cfg.entries.map(() => []);
    for (let i = 0; i < n; i++) { this.marcas.push(new Float32Array(this.nm * vueltas).fill(NaN)); this.boxLap.push(-1); this.juegos.push({}); this.naftas.push([]); }
    if (saved) {
      saved.vueltas.forEach((v, i) => { this.vueltas[i] = v; }); this.paradas.push(...saved.paradas); this.largada = saved.largada; if (saved.juegos) this.juegos = saved.juegos; if (saved.naftas) this.naftas = saved.naftas;
      saved.meta.forEach((m, i) => m.forEach((t, l) => { if (t >= 0 && this.marcas[i]) this.marcas[i]![l * this.nm] = t; }));
    }
  }
  guardar(): GuardadoRegistro {
    const meta = this.marcas.map((m) => { const o: number[] = []; for (let k = 0; k < m.length; k += this.nm) o.push(Number.isNaN(m[k]!) ? -1 : Math.round(m[k]! * 1000) / 1000); return o; });
    return { v: 1, meta, vueltas: this.vueltas, paradas: this.paradas, largada: this.largada, juegos: this.juegos, naftas: this.naftas };
  }

  // ───────────── Entrada ─────────────
  muestra(f: SessionFrame): void {
    this.bandera = f.flag;
    if (!this.largada.length && this.esCarrera && (f.phase === 'grid' || f.phase === 'lights' || f.phase === 'running')) this.largada = f.cars.map((c) => c.pos);
    for (const c of f.cars) {
      const d0 = this.uD[c.idx]!, t0 = this.uT[c.idx]!, m = this.marcas[c.idx]!;
      if (this.esCarrera && !Number.isNaN(d0) && c.dist > d0 && c.dist - d0 < 400 && f.phase !== 'formation') {
        for (let k = Math.max(0, Math.floor(d0 / this.md) + 1); k * this.md <= c.dist && k < m.length; k++) if (Number.isNaN(m[k]!)) m[k] = t0 + ((k * this.md - d0) / (c.dist - d0)) * (f.t - t0);
      }
      this.uD[c.idx] = c.dist; this.uT[c.idx] = f.t; if (c.pitS >= 0) this.boxLap[c.idx] = c.lap;
    }
    if (f.t >= this.sigT || f.t < this.sigT - PASO * 2) { this.sigT = f.t + PASO - 0.001; this.foto(f); }
    if (this.pendientes.length && f.t >= this.pendientes[0]!.t + DESPUES) this.cortar(this.pendientes.shift()!);
  }
  private foto(f: SessionFrame): void {
    const max = Math.ceil((ANTES + DESPUES + 6) / PASO); let a = this.anillo[this.cabeza];
    if (!a) { a = new Float32Array(f.cars.length * CAMPOS); this.anillo[this.cabeza] = a; }
    for (const c of f.cars) { const o = c.idx * CAMPOS; a[o] = c.s; a[o + 1] = c.d; a[o + 2] = fueraDePista(c.status) && c.pitS < 0 && c.status !== 'stopped' ? -9 : c.pitS; a[o + 3] = c.v; a[o + 4] = c.yaw; }
    this.anilloT[this.cabeza] = f.t; this.cabeza = (this.cabeza + 1) % max;
  }
  private cortar(ev: SimEvent): void {
    const n = this.anillo.length, idx: number[] = [];
    for (let q = 0; q < n; q++) { const i = (this.cabeza + q) % n, t = this.anilloT[i]; if (t !== undefined && this.anillo[i] && t >= ev.t - ANTES && t <= ev.t + DESPUES) idx.push(i); }
    idx.sort((a, b) => this.anilloT[a]! - this.anilloT[b]!);
    if (idx.length < 8) return;
    const w = this.anillo[idx[0]!]!.length, datos = new Float32Array(w * idx.length); idx.forEach((i, q) => datos.set(this.anillo[i]!, q * w));
    const t0 = this.anilloT[idx[0]!]!, t1 = this.anilloT[idx[idx.length - 1]!]!;
    const cars = [ev.car, ev.other].filter((x): x is number => x !== undefined);
    this.momentos.push({ id: ev.id, t: ev.t, lap: ev.lap, ev, cars, weight: ev.weight, t0, paso: (t1 - t0) / (idx.length - 1), n: idx.length, datos });
    if (this.momentos.length > 60) { const k = this.momentos.findIndex((m) => m.weight <= 3); this.momentos.splice(Math.max(0, k), 1); }
  }
  sucesos(ev: SimEvent[], f: SessionFrame, mios: Set<number>): void {
    for (const e of ev) {
      const c = e.car !== undefined ? f.cars[e.car] : undefined;
      if (e.type === 'lapDone' && c) {
        const v = this.vueltas[c.idx]!, time = Number(e.data?.time ?? c.lastLap), lap = Math.max(1, e.lap);
        // con bandera roja el motor da por hechas vueltas sin avisar: se anotan como vuelta parada para no correr la cuenta
        if (this.esCarrera) while (v.length < lap - 1) v.push({ lap: v.length + 1, time: v[v.length - 1]?.time ?? time, pos: v[v.length - 1]?.pos ?? c.pos, kind: c.tyre.kind, age: c.tyre.age, box: true, flag: 'red' });
        this.naftas[c.idx]!.push(Math.round(c.fuelDelta * 100) / 100);
        v.push({ lap, time, pos: Number(e.data?.pos ?? c.pos), kind: c.tyre.kind, age: c.tyre.age, box: this.boxLap[c.idx] === lap || this.boxLap[c.idx] === lap + 1 && c.pitS >= 0, flag: this.bandera });
      } else if (e.type === 'pitStop' && c) this.paradas.push({ car: c.idx, lap: e.lap, time: Number(e.data?.time ?? 0), kind: (e.data?.kind as TyreSet) ?? c.tyre.kind, from: this.previa[c.idx] ?? this.goma[c.idx] ?? c.tyre.kind, pos: c.pos, lost: 0 });
      else if (e.type === 'pitError' && c) { const p = this.paradas[this.paradas.length - 1]; if (p?.car === c.idx) p.lost = Number(e.data?.lost ?? 0); }
      const mio = (e.car !== undefined && mios.has(e.car)) || (e.other !== undefined && mios.has(e.other));
      if (this.vale(e, mio)) this.pendientes.push(e);
    }
    // en prácticas y clasificación el motor no avisa cada vuelta: se anota la lanzada cuando cambia
    if (!this.esCarrera) for (const c of f.cars) { const v = this.vueltas[c.idx]!; if (c.lastLap > 0 && v[v.length - 1]?.time !== c.lastLap) v.push({ lap: v.length + 1, time: c.lastLap, pos: c.pos, kind: c.tyre.kind, age: c.tyre.age, box: false, flag: this.bandera }); }
    for (const c of f.cars) { const antes = this.juego[c.idx]; if (this.esCarrera && antes && c.tyre.set && antes !== c.tyre.set && c.lap > 1 && (f.phase === 'suspended' || f.phase === 'grid')) this.paradas.push({ car: c.idx, lap: c.lap - 1, time: 0, kind: c.tyre.kind, from: this.goma[c.idx] ?? c.tyre.kind, pos: c.pos, lost: 0, roja: true }); if (antes && antes !== c.tyre.set) this.previa[c.idx] = this.goma[c.idx] ?? c.tyre.kind; this.juego[c.idx] = c.tyre.set ?? ''; this.goma[c.idx] = c.tyre.kind; if (c.tyre.set) this.juegos[c.idx]![c.tyre.set] = [c.tyre.age, c.tyre.wear]; }
  }
  private vale(e: SimEvent, mio: boolean): boolean {
    if (e.type === 'decision' || e.type === 'message' || e.type === 'finish' || e.type === 'penalty' || e.type === 'investigation' || e.type === 'scStart' || e.type === 'vscStart' || e.type === 'planChange') return false;
    if (e.type === 'overtake' || e.type === 'contact' || e.type === 'spin' || e.type === 'crash' || e.type === 'offTrack') return e.weight >= 4 || (mio && e.weight >= 2);
    return e.car !== undefined && e.weight >= 4;
  }

  // ───────────── Lectura ─────────────
  /** hora a la que el auto pasó por esa distancia de carrera; NaN si no hay marca */
  paso(i: number, dist: number): number {
    const m = this.marcas[i]; if (!m || dist < 0) return NaN;
    const u = dist / this.md, k = Math.floor(u), a = m[k]!, b = m[k + 1]!;
    if (Number.isNaN(b)) { if (Number.isNaN(a)) return NaN; const d1 = this.uD[i]!, t1 = this.uT[i]!; return d1 > k * this.md ? a + ((dist - k * this.md) / (d1 - k * this.md)) * (t1 - a) : NaN; }
    return a + (b - a) * (u - k);
  }
  /** segundos de `atras` respecto de `delante`, medidos en el punto donde está ahora `atras` */
  brecha(delante: number, atras: number, vueltasAntes = 0): number | null {
    const d = this.uD[atras]! - vueltasAntes * this.largo, t = vueltasAntes ? this.paso(atras, d) : this.uT[atras]!, p = this.paso(delante, d);
    return Number.isNaN(p) || Number.isNaN(t) ? null : t - p;
  }
  /** cambio de la brecha por vuelta, promediado en las últimas `n`; negativo = se acerca */
  tendencia(delante: number, atras: number, n = 3): number | null {
    // una parada en el medio no es ritmo: se mide desde que los dos salieron de boxes
    const act = this.uD[atras]! / this.largo, par = Math.max(0, ...this.paradas.filter((p) => p.car === delante || p.car === atras).map((p) => p.lap)); if (par) n = Math.min(n, Math.floor(act - par - 0.3)); if (n < 1) return null;
    const now = this.brecha(delante, atras); if (now === null) return null;
    // tampoco un cambio de puesto: si hace k vueltas iban al revés, se mide desde después
    let r: number | null = null; for (let k = 1; k <= n; k++) { const b = this.brecha(delante, atras, k); if (b === null) continue; if (b < 0) break; r = (now - b) / k; }
    return r;
  }
  /** hora de cruce de meta al terminar la vuelta `lap` (0 = largada) */
  meta(i: number, lap: number): number { return this.marcas[i]?.[lap * this.nm] ?? NaN; }
  /** ganancia de A sobre B a lo largo de una vuelta: >0, A viene más rápido. Un valor por marca */
  comparar(a: number, lapA: number, b: number, lapB: number): Float32Array | null {
    const A = this.marcas[a], B = this.marcas[b], n = this.nm; if (!A || !B) return null;
    const a0 = (lapA - 1) * n, b0 = (lapB - 1) * n; if (a0 < 0 || b0 < 0) return null;
    const o = new Float32Array(n + 1);
    for (let k = 0; k <= n; k++) { const v = B[b0 + k]! - B[b0]! - (A[a0 + k]! - A[a0]!); if (Number.isNaN(v)) return null; o[k] = v; }
    return o;
  }
  /** porcentaje de la vuelta (en tiempo) que ya se recorrió en `s`: base del reloj de diferencias */
  perfil(): Float32Array {
    const lider = this.vueltas.reduce((m, v, i) => ((v.length > (this.vueltas[m]?.length ?? 0)) ? i : m), 0), l = this.vueltas[lider]?.length ?? 0;
    if (this.perfilA && this.perfilV === l) return this.perfilA;
    const n = this.nm, m = this.marcas[lider], o = new Float32Array(n + 1); let ok = false;
    if (m && l >= 2) { const a = (l - 1) * n, T = m[a + n]! - m[a]!; ok = T > 0; for (let k = 0; k <= n && ok; k++) { const v = (m[a + k]! - m[a]!) / T; if (Number.isNaN(v)) ok = false; else o[k] = v; } }
    if (!ok) { if (this.perfilA) return this.perfilA; for (let k = 0; k <= n; k++) o[k] = k / n; return o; }
    this.perfilV = l; this.perfilA = o; return o;
  }
  fraccion(s: number): number { const p = this.perfil(), u = (((s % this.largo) + this.largo) % this.largo) / this.md, k = Math.min(this.nm - 1, Math.floor(u)); return p[k]! + (p[k + 1]! - p[k]!) * (u - k); }
  /** ritmo limpio reciente: mediana de las últimas vueltas sin boxes ni neutralización */
  ritmo(i: number, n = 4): number | null {
    const v = this.vueltas[i]!.filter((x) => !x.box && x.lap > 1 && x.flag === 'green').slice(-n).map((x) => x.time).sort((a, b) => a - b);
    return v.length ? v[v.length >> 1]! : null;
  }
}
/** Campos de una foto de repetición */
export const leerFoto = (m: Momento, q: number, car: number): [s: number, d: number, pitS: number, v: number, yaw: number] => {
  const w = m.datos.length / m.n, o = Math.max(0, Math.min(m.n - 1, q)) * w + car * CAMPOS, x = m.datos;
  return [x[o]!, x[o + 1]!, x[o + 2]!, x[o + 3]!, x[o + 4]!];
};
/** Distancia de carrera en la que estaba el auto hace `seg` segundos: donde quedaría hoy si perdiera ese tiempo */
export const distHace = (r: Registro, i: number, dist: number, seg: number, ahora: number): number | null => {
  let lo = Math.max(0, dist - r.largo * 1.6), hi = dist; if (Number.isNaN(r.paso(i, lo))) return null;
  for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2, t = r.paso(i, m); if (Number.isNaN(t)) return null; if (ahora - t > seg) lo = m; else hi = m; }
  return (lo + hi) / 2;
};
