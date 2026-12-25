/**
 * Clima dinámico: frentes, chaparrones y tormentas que cruzan el circuito sector por sector, temperaturas según sol y nubes,
 * película de agua con línea seca, y un radar que se equivoca como el de verdad (más cuanto más lejos mira).
 * La «verdad» sale de la semilla y no depende de lo que pase en pista, salvo el secado y la goma, que dependen del tránsito.
 * Unidades: lluvia mm/h, viento km/h, dirección en grados (de dónde viene), temperaturas °C, película 0-1.
 */
import type { RawCircuit } from '../types/data';
import type { SessionConfig, TrackGeom, WeatherForecast, WeatherPoint } from '../types/session';
import { clamp, clamp01, lerp, smooth } from '../util/math';
import { Rng, hashSeed } from '../util/rng';
import type { EngineCtx, WeatherModel } from './internal';
import { lineWater as effWater, waterLoss } from './tyres';

const MIN = 60;
/** la simulación arranca antes de la sesión para que la pista pueda estar ya mojada */
const PRE = 90 * MIN;
const POST = 250 * MIN;
const GRID = 2 * MIN;
const N = Math.ceil((PRE + POST) / GRID) + 2;

export type Regime = 'clear' | 'cloudy' | 'threat' | 'drizzle' | 'showers' | 'front' | 'storm';
type Trio = [number, number, number];
export interface RainCell {
  id: number; t0: number; rise: number; hold: number; fall: number; peak: number;
  /** desfase y fuerza con que pega en cada sector */
  off: Trio; mul: Trio;
  /** segundos antes de llegar en que aparece en el radar */
  seen: number;
  /** falso: se deshace antes de llegar, cuando faltan `dies` segundos */
  real: boolean; dies: number;
  /** error propio del pronóstico de esta celda (hora e intensidad), en desvíos */
  zT: number; zI: number;
}

// ───────────── Sol ─────────────
/** hora local del mediodía solar; usa la zona horaria real del circuito (con horario de verano) */
export function solarNoon(c: RawCircuit, year: number, month: number): number {
  let off = Math.round(c.lon / 15);
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: c.tz, timeZoneName: 'longOffset' });
    const p = f.formatToParts(new Date(Date.UTC(year, month - 1, 15, 12))).find((x) => x.type === 'timeZoneName')?.value ?? '';
    const m = /GMT([+-])(\d+):?(\d+)?/.exec(p);
    if (m) off = (m[1] === '-' ? -1 : 1) * (Number(m[2]) + Number(m[3] ?? 0) / 60); else if (p === 'GMT') off = 0;
  } catch { /* sin tabla de zonas: alcanza con la longitud */ }
  return 12 + off - c.lon / 15;
}
/** seno de la altura del sol */
export function sunSin(lat: number, month: number, hour: number, noon: number): number {
  const doy = (month - 0.5) * 30.4, dec = -0.4091 * Math.cos((2 * Math.PI * (doy + 10)) / 365), la = (lat * Math.PI) / 180;
  return Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(((hour - noon) * Math.PI) / 12);
}
/** 0 noche – 1 día pleno; cubre el crepúsculo civil */
export const daylightOf = (sinEl: number): number => smooth((sinEl + 0.1045) / 0.23);

// ───────────── Película de agua ─────────────
/** equilibrio 0-1 de la película para una lluvia sostenida: con 3 mm/h se corre con intermedias, recién con ~6 hacen falta las de lluvia (sólo el 7 % de las vueltas de agua en 2019-26) */
export const filmEq = (rain: number): number => (rain <= 0.02 ? 0 : 1 - Math.exp(-Math.pow(rain / 13, 0.55)));
/** multiplicador de evaporación: 1 = asfalto a 30°, viento 10 km/h, humedad 60 % */
export const evaporation = (track: number, wind: number, humidity: number): number =>
  clamp(0.22 + 0.022 * track + 0.012 * wind - 0.006 * (humidity - 60), 0.35, 2.2);
/**
 * Un paso de la película: `w` es la pista en general, `l` la línea de carrera; `passes` = autos por minuto que pasan por un punto.
 * Con lluvia moderada (~4 mm/h) el cruce a intermedios llega en 2-4 min. Cuánto tarda en volver a slicks está ajustado a las 15 veces que pasó en carrera
 * entre 2019 y 2026 (cuartiles 16, 29 y 54 min; acá 16, 28 y 48), con las mismas vueltas de agua por carrera mojada (49 %).
 */
export function filmStep(w: number, l: number, rain: number, evap: number, passes: number, dt: number): [number, number] {
  const eq = filmEq(rain), up = 1 / (70 + 480 / (1 + rain)), p = Math.min(passes, 18);
  const dryW = 0.00006 * evap + 0.00022 * evap * w;
  const dryL = dryW + p * (rain > 0.05 ? 0.6 : 1) * (0.0000056 + 0.0000115 * l) * (0.6 + 0.4 * evap);
  const nw = clamp01(w + (eq > w ? (eq - w) * up : -dryW) * dt);
  return [nw, clamp(l + ((eq > l ? (eq - l) * up : 0) - dryL) * dt, 0, nw)];
}

// ───────────── Generación ─────────────
/** cuánto más goma deja una vuelta de clasificación: ajustado a la mejora de cada piloto de Q1 a Q2 y a Q3 en 2026 (0,60 y 0,36 %, Jolpica) */
export const QUALI_RUBBER = 3.5;
export interface WeatherOpts {
  circuit: RawCircuit; geom?: TrackGeom; year: number; month: number; startLocalMin: number; seed: number;
  rubber: number; startWetness?: number; /** clasificación: todos con blandos y a fondo, la pista mejora mucho más rápido */ quali?: boolean;
}
type Climate = RawCircuit['climate'][number];
export function climateOf(c: RawCircuit, month: number): Climate {
  let best: Climate | undefined, bd = 99;
  for (const k of c.climate) { const x = Math.abs(k.month - month), d = Math.min(x, 12 - x); if (d < bd) { bd = d; best = k; } }
  return best ?? { month, airMin: 15, airMax: 24, trackMax: 38, rainProb: 0.2, humidity: 60, wind: 12 };
}
/** probabilidad de que llueva en algún momento de una ventana de dos horas, a partir de la probabilidad diaria */
export const windowRainProb = (dailyProb: number): number => (dailyProb <= 0 ? 0 : dailyProb >= 1 ? 1 : clamp(dailyProb * 0.5, 0.005, 0.6)); // 0 exacto = sin lluvia y 1 = lluvia segura (pruebas y ensayos); ningún clima real llega a 1

const poisson = (r: Rng, m: number): number => { const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= r.float(); } while (p > L && k < 12); return k - 1; };
/** normal acumulada (Zelen-Severo corta); alcanza para probabilidades de radar */
export const phi = (x: number): number => {
  const t = 1 / (1 + 0.33267 * Math.abs(x)), d = 0.3989423 * Math.exp(-0.5 * x * x) * t * (0.4361836 + t * (-0.1201676 + 0.937298 * t));
  return x > 0 ? 1 - d : d;
};
/** confianza honesta del radar en una celda a la que le faltan `lead` segundos para llegar */
export const radarConfidence = (lead: number): number => 0.3 + 0.67 * Math.exp(-Math.max(0, lead) / 3600);

const envelope = (c: RainCell, t: number): number => {
  const x = t - c.t0, end = c.rise + c.hold + c.fall;
  if (x <= 0 || x >= end) return 0;
  return x < c.rise ? smooth(x / c.rise) : x < c.rise + c.hold ? 1 : smooth((end - x) / c.fall);
};

export interface WeatherSave { t: number; w: Trio; l: Trio; rubber: number; track: number; air: number; mm: number; sum: [number, number, number, number] }

export class Weather implements WeatherModel {
  readonly regime: Regime; readonly cells: RainCell[] = [];
  now: WeatherPoint;
  /** agua por sector: pista en general y línea de carrera */
  readonly sectorWet: Trio = [0, 0, 0]; readonly sectorLine: Trio = [0, 0, 0]; readonly sectorDry: Trio = [0, 0, 0]; readonly sectorRain: Trio = [0, 0, 0];
  wetness = 0; dryLine = 0; rubber: number; daylight = 1;
  /** mm caídos desde el inicio de la sesión */
  mm = 0;
  private t = 0; private airS = 20; private trackS = 25; private sum: [number, number, number, number] = [0, 0, 0, 0];
  private readonly cl: Climate; private readonly noon: number; private readonly anomaly: number;
  private readonly cloudBase: Float32Array; private readonly gust: Float32Array; private readonly dirN: Float32Array; private readonly pulse: Float32Array;
  private readonly windMean: number; private readonly windDir0: number; private readonly shift: { t: number; deg: number } | null;
  private readonly refIrr: number; private readonly bounds: [number, number]; private readonly lapMin: number;
  private fcCache: WeatherForecast | null = null;

  constructor(readonly o: WeatherOpts) {
    const r = new Rng(hashSeed('clima', o.seed, o.circuit.id)), cl = (this.cl = climateOf(o.circuit, o.month));
    this.noon = solarNoon(o.circuit, o.year, o.month);
    this.refIrr = Math.max(0.25, sunSin(o.circuit.lat, o.month, this.noon + 1.5, this.noon));
    this.bounds = o.geom ? o.geom.sectors : [o.circuit.lengthM / 3, (o.circuit.lengthM * 2) / 3];
    this.lapMin = (o.circuit.refPole * 1.07) / 60;
    // régimen del día
    const pw = windowRainProb(cl.rainProb), warm = cl.airMax > 26 && cl.humidity > 62;
    let reg: Regime;
    if (r.float() < pw / 0.78) {
      const y = r.float();
      reg = warm ? (y < 0.42 ? 'storm' : y < 0.85 ? 'showers' : y < 0.93 ? 'front' : 'drizzle') : y < 0.48 ? 'showers' : y < 0.76 ? 'front' : y < 0.82 ? 'storm' : 'drizzle';
    } else reg = r.chance(clamp(cl.rainProb * 0.7, 0.03, 0.4)) ? 'threat' : r.chance(clamp(0.2 + cl.rainProb * 0.7, 0.1, 0.65)) ? 'cloudy' : 'clear';
    this.regime = reg;
    const wet = reg === 'storm' || reg === 'showers' || reg === 'front' || reg === 'drizzle';
    this.anomaly = r.normal(wet ? -1.5 : reg === 'clear' ? 1 : 0, 2.2);
    this.windMean = Math.max(2, cl.wind * r.range(0.55, 1.35) * (reg === 'front' ? 1.45 : 1));
    this.windDir0 = r.range(0, 360);
    this.shift = reg === 'front' ? { t: r.range(10, 100) * MIN, deg: r.range(45, 100) * (r.chance(0.7) ? 1 : -1) } : null;
    // celdas
    const a = ((this.windDir0 + 180) * Math.PI) / 180, ux = Math.sin(a), uz = -Math.cos(a), cen = this.sectorCentres();
    const add = (t0: number, rise: number, hold: number, fall: number, peak: number, local: number, seen: number, dies = -1): void => {
      const v = r.range(7, 14); // m/s: las celdas viajan a 25-50 km/h
      const off = cen.map((p) => clamp((p[0] * ux + p[1] * uz) / v, -420, 420)) as Trio, mul = [0, 1, 2].map(() => 1 - local * r.float()) as Trio;
      this.cells.push({ id: this.cells.length, t0, rise, hold, fall, peak, off, mul, seen, real: dies < 0, dies, zT: r.normal(), zI: r.normal() });
    };
    const big = clamp(o.circuit.lengthM / 7000, 0.6, 1), logn = (med: number, s: number): number => med * Math.exp(r.normal(0, s)), m = (x: number, y: number): number => r.range(x, y) * MIN;
    if (reg === 'showers') {
      const n = 1 + poisson(r, 1.2);
      for (let i = 0; i < n; i++) add(m(-55, 125), m(1, 5), m(2, 15), m(2, 8), clamp(logn(3.4, 0.8), 0.4, 26), 0.75 * big, m(12, 60));
    } else if (reg === 'storm') {
      const t0 = m(-30, 115);
      add(t0, m(1, 4), m(8, 32), m(6, 20), clamp(logn(20, 0.55), 8, 65), 0.4 * big, m(10, 35));
      if (r.chance(0.45)) add(t0 + m(30, 80), m(2, 6), m(4, 20), m(5, 15), clamp(logn(7, 0.7), 1, 30), 0.6 * big, m(10, 30));
    } else if (reg === 'front') {
      const t0 = m(-90, 95), hold = m(25, 110), k = poisson(r, 1.4); // núcleos más fuertes dentro del frente
      add(t0, m(5, 20), hold, m(10, 35), clamp(logn(3.2, 0.6), 0.8, 14), 0.2, 1e6);
      for (let i = 0; i < k; i++) add(t0 + r.float() * hold, m(1, 4), m(3, 12), m(2, 8), clamp(logn(6, 0.6), 1.5, 30), 0.4 * big, m(15, 50));
    } else if (reg === 'drizzle') {
      const n = 1 + poisson(r, 0.6);
      for (let i = 0; i < n; i++) add(m(-70, 105), m(5, 15), m(15, 80), m(5, 20), r.range(0.2, 1.4), 0.5 * big, m(15, 80));
    }
    // celdas que el radar muestra y después no llegan: su cantidad hace que la probabilidad publicada sea honesta
    const nf = Math.max(reg === 'threat' ? 1 : 0, poisson(r, reg === 'clear' ? pw * 0.4 : reg === 'cloudy' ? 0.1 + pw * 1.1 : reg === 'threat' ? 1.9 : 0.9));
    for (let i = 0; i < nf; i++) {
      const u = r.range(0.03, 1.56), dies = clamp(-3600 * Math.log(clamp((1 / (1 + u) - 0.3) / 0.67, 0.02, 0.999)), 60, 9000);
      add(m(5, 165), m(2, 8), m(4, 25), m(3, 12), clamp(logn(3, 0.8), 0.4, 25), 0.5, m(40, 150), dies);
    }
    // lluvia pedida como segura: que caiga durante la sesión y no antes ni después
    if (pw >= 1 && !this.cells.some((c) => c.real && c.t0 < 15 * MIN && c.t0 + c.rise + c.hold > 10 * MIN)) { const real = this.cells.filter((c) => c.real), d = m(-5, 12) - Math.min(...real.map((c) => c.t0)); for (const c of real) c.t0 += d; }
    this.cells.sort((x, y) => x.t0 - y.t0);
    // ruidos lentos precalculados
    const base = { clear: 0.12, cloudy: 0.62, threat: 0.72, drizzle: 0.88, showers: 0.58, front: 0.9, storm: 0.6 }[reg];
    const ar = (mean: number, sd: number, k: number): Float32Array => {
      const out = new Float32Array(N); let v = r.normal();
      for (let i = 0; i < N; i++) { v = k * v + Math.sqrt(1 - k * k) * r.normal(); out[i] = mean + sd * v; }
      return out;
    };
    this.cloudBase = ar(base, reg === 'clear' ? 0.09 : 0.16, 0.93); this.gust = ar(1, 0.2, 0.75); this.dirN = ar(0, 14, 0.96); this.pulse = ar(1, 0.24, 0.6);
    // arranque: temperaturas de equilibrio y pista según lo que llovió antes
    this.rubber = clamp01(o.rubber);
    this.airS = this.airTarget(-PRE); this.trackS = this.trackTarget(-PRE, this.airS, 0); this.now = this.pointAt(-PRE);
    for (let t = -PRE; t < 0; t += 20) this.advance(t, 20, 0);
    if (o.startWetness !== undefined) for (let k = 0; k < 3; k++) this.sectorWet[k] = this.sectorLine[k] = o.startWetness;
    this.mm = 0; this.sum = [0, 0, 0, 0]; this.rubber = clamp01(o.rubber);
    this.advance(0, 0, 0);
  }

  private sectorCentres(): [number, number][] {
    const g = this.o.geom;
    if (!g) return [[-600, 300], [600, 300], [0, -600]];
    const out: [number, number][] = [], lim = [0, g.sectors[0], g.sectors[1], g.lengthM]; let mx = 0, mz = 0;
    for (let k = 0; k < 3; k++) {
      let x = 0, z = 0, n = 0;
      for (let s = lim[k]!; s < lim[k + 1]!; s += 80) { const i = Math.min(g.n - 1, Math.floor(s / g.ds)); x += g.x[i]!; z += g.z[i]!; n++; }
      out.push([x / Math.max(1, n), z / Math.max(1, n)]); mx += out[k]![0] / 3; mz += out[k]![1] / 3;
    }
    return out.map((p) => [p[0] - mx, p[1] - mz]);
  }
  private noise(a: Float32Array, t: number): number {
    const x = clamp((t + PRE) / GRID, 0, N - 1.001), i = Math.floor(x);
    return lerp(a[i]!, a[i + 1]!, x - i);
  }
  /** lluvia real en un sector (0-2) */
  rainAt(sector: number, t: number): number {
    let v = 0;
    for (const c of this.cells) if (c.real) v += envelope(c, t - c.off[sector]!) * c.peak * c.mul[sector]!;
    return v > 0.03 ? v * Math.max(0.35, this.noise(this.pulse, t)) : 0;
  }
  private cloudAt(t: number): number {
    let v = clamp01(this.noise(this.cloudBase, t));
    for (const c of this.cells) {
      const x = t - c.t0, end = c.rise + c.hold + c.fall;
      if (!c.real && -x < c.dies) continue;
      v = Math.max(v, (x < 0 ? smooth(1 + x / (15 * MIN)) : x < end ? 1 : smooth(1 - (x - end) / (12 * MIN))) * (c.real ? 0.97 : 0.8));
    }
    return v;
  }
  private hour(t: number): number { const h = (this.o.startLocalMin + t / 60) / 60; return ((h % 24) + 24) % 24; }
  private airTarget(t: number): number {
    const h = this.hour(t), lo = this.noon - 6, hi = this.noon + 2.6;
    const k = h >= lo && h <= hi ? 0.5 - 0.5 * Math.cos((Math.PI * (h - lo)) / (hi - lo)) : 0.5 + 0.5 * Math.cos((Math.PI * ((h > hi ? h : h + 24) - hi)) / (24 - hi + lo));
    return lerp(this.cl.airMin, this.cl.airMax, k) + this.anomaly;
  }
  private trackTarget(t: number, air: number, rain: number): number {
    const h = this.hour(t), el = sunSin(this.o.circuit.lat, this.o.month, h, this.noon), cloud = this.cloudAt(t);
    const ref = Math.max(6, this.cl.trackMax - this.cl.airMax), hot = h < this.noon - 6 ? h + 24 : h;
    const stored = ref * 0.32 * smooth(1.25 - Math.max(0, hot - this.noon - 5) / 8); // calor guardado: de noche la pista no baja de golpe al aire
    const dry = air + stored * (1 - 0.35 * cloud) + ref * 0.68 * Math.pow(Math.max(0, el) / this.refIrr, 1.05) * (1 - 0.74 * cloud) * clamp(1.12 - this.windMean / 110, 0.7, 1.1);
    return lerp(dry, air + (el > 0 ? 1.5 : 0) * (1 - cloud), clamp01(rain / 1.5 + this.wetness * 1.6));
  }
  private pointAt(t: number): WeatherPoint {
    let near = 0; // ráfagas del frente de la tormenta, justo antes de que descargue
    for (const c of this.cells) if (c.real && c.peak > 10) near = Math.max(near, 1 - Math.min(1, Math.abs(t - c.t0) / (6 * MIN)));
    let dir = this.windDir0 + this.noise(this.dirN, t);
    if (this.shift) dir += this.shift.deg * smooth((t - this.shift.t) / (10 * MIN));
    const rain = (this.rainAt(0, t) + this.rainAt(1, t) + this.rainAt(2, t)) / 3;
    return {
      t, rain, cloud: this.cloudAt(t), air: this.airS, track: this.trackS, wind: Math.max(0, this.windMean * Math.max(0.3, this.noise(this.gust, t)) * (1 + 0.6 * near)), windDir: ((dir % 360) + 360) % 360,
      humidity: clamp(this.cl.humidity + (this.cl.airMax - this.airS) * 1.6 + clamp(rain, 0, 5) * 6, 15, 100),
    };
  }

  step(t: number, dt: number, carsOnTrack: number): void { this.advance(t, dt, carsOnTrack / this.lapMin); }

  /** `passes` = autos por minuto que pasan por un punto cualquiera */
  private advance(t: number, dt: number, passes: number): void {
    this.t = t;
    const mean = (this.sectorRain[0] + this.sectorRain[1] + this.sectorRain[2]) / 3;
    const airT = this.airTarget(t) - (this.wetness > 0.05 || mean > 0.1 ? clamp(1.2 + mean * 0.35, 0, 6) : 0) - 2.2 * this.cloudAt(t) + 0.8;
    this.airS += (airT - this.airS) * (1 - Math.exp(-dt / (mean > 0.3 ? 420 : 1100)));
    this.trackS += (this.trackTarget(t, this.airS, mean) - this.trackS) * (1 - Math.exp(-dt / (mean > 0.3 ? 200 : 760)));
    const p = (this.now = this.pointAt(t)), ev = evaporation(p.track, p.wind, p.humidity);
    let w = 0, l = 0, rs = 0;
    for (let k = 0; k < 3; k++) {
      const rain = this.rainAt(k, t); this.sectorRain[k] = rain; rs += rain / 3;
      if (rain > 0 || this.sectorWet[k]! > 0) {
        const f = filmStep(this.sectorWet[k]!, this.sectorLine[k]!, rain, ev, passes, dt);
        this.sectorWet[k] = f[0]; this.sectorLine[k] = f[1];
      }
      this.sectorDry[k] = this.sectorWet[k]! > 0.004 ? clamp01(1 - this.sectorLine[k]! / this.sectorWet[k]!) : 0;
      w += this.sectorWet[k]! / 3; l += this.sectorLine[k]! / 3;
    }
    this.wetness = w; this.dryLine = w > 0.004 ? clamp01(1 - l / w) : 0;
    this.mm += (rs * dt) / 3600;
    // goma: la ponen los autos con pista seca y la lava la lluvia
    if (rs > 0.3) this.rubber *= Math.exp((-rs * dt) / 3600 / 9);
    if (passes > 0 && l < 0.06) this.rubber = clamp01(this.rubber + (1 - this.rubber) * passes * (dt / 60) * (this.o.quali ? QUALI_RUBBER : 1) * (0.00022 + 0.0000034 * this.o.circuit.gripEvolution));
    this.daylight = daylightOf(sunSin(this.o.circuit.lat, this.o.month, this.hour(t), this.noon));
    this.sum[0] += dt; this.sum[1] += rs > 0.1 ? dt : 0; this.sum[2] += this.airS * dt; this.sum[3] += this.trackS * dt;
  }

  sectorOf(s: number): 0 | 1 | 2 { return s < this.bounds[0] ? 0 : s < this.bounds[1] ? 1 : 2; }
  private blend(a: Trio, s: number): number {
    if (a[0] === a[1] && a[1] === a[2]) return a[0];
    const k = this.sectorOf(s), L = this.o.geom?.lengthM ?? this.o.circuit.lengthM, lo = k === 0 ? 0 : this.bounds[k - 1 as 0 | 1], hi = k === 2 ? L : this.bounds[k as 0 | 1], B = 250;
    if (s - lo < B) return lerp(a[(k + 2) % 3]!, a[k], 0.5 + (0.5 * Math.max(0, s - lo)) / B);
    if (hi - s < B) return lerp(a[(k + 1) % 3]!, a[k], 0.5 + (0.5 * Math.max(0, hi - s)) / B);
    return a[k];
  }
  wetAt(s: number): number { return this.blend(this.sectorLine, s); }
  wetOffLine(s: number): number { return this.blend(this.sectorWet, s); }

  /** Pronóstico público: se refresca cada 2 min y el error se achica al acercarse la celda. */
  forecast(t = this.t): WeatherForecast {
    const issued = Math.floor(t / 120) * 120, k = issued / 480;
    if (this.fcCache?.issuedAt === issued) return this.fcCache;
    const seen: { c: RainCell; conf: number; s: number; e: number; sT: number; sI: number; peak: number }[] = [];
    for (const c of this.cells) {
      const len = c.rise + c.hold + c.fall, lead = c.t0 - issued, end = c.t0 + len;
      if (issued > end || lead > c.seen || (!c.real && lead < c.dies)) continue;
      const jit = (salt: number): number => { const i = Math.floor(k), h = (j: number): number => new Rng(hashSeed(this.o.seed, 'radar', c.id, salt, j)).normal(); return lerp(h(i), h(i + 1), k - i); };
      const left = Math.max(0, lead), sI = 0.1 + Math.min(0.85, (0.5 * left) / 3600), eI = Math.exp(sI * (0.8 * c.zI + 0.6 * jit(2))), peak = ((c.peak * (c.mul[0] + c.mul[1] + c.mul[2])) / 3) * eI;
      if (lead > 0) {
        const sT = 25 + Math.min(1500, 0.2 * left), eT = sT * (0.8 * c.zT + 0.6 * jit(1));
        seen.push({ c, conf: radarConfidence(left), s: c.t0 + eT, e: end + eT * 1.15, sT, sI, peak });
      } else { // ya llueve: la duda es cuándo para
        const sT = 20 + 0.16 * (end - issued);
        seen.push({ c, conf: 0.97, s: c.t0 - 3600, e: end + sT * (0.8 * c.zI + 0.6 * jit(3)), sT, sI, peak });
      }
    }
    const pw = windowRainProb(this.cl.rainProb), points: WeatherForecast['points'] = [];
    for (let i = 0; i <= 24; i++) {
      const pt = issued + i * 300, lead = pt - issued; let no = 1, exp = 0, hi = 0;
      for (const f of seen) {
        const inside = clamp01(phi((pt - f.s) / f.sT) - phi((pt - f.e) / f.sT)); no *= 1 - f.conf * inside;
        exp += f.peak * inside * clamp01((pt - f.s) / Math.max(60, f.c.rise) + 0.4) * clamp01((f.e - pt) / Math.max(60, f.c.fall) + 0.4); hi += f.peak * inside * Math.exp(1.28 * f.sI);
      }
      // fondo: celdas que se arman de golpe y que el radar todavía no puede ver
      const bg = (this.regime === 'clear' ? 0.05 : this.regime === 'cloudy' ? 0.12 : 0.3) * pw * smooth(lead / 3600);
      let prob = clamp(1 - no * (1 - bg), 0, 0.99), rain = prob > 0.08 ? exp : 0;
      if (i === 0) { rain = this.now.rain; prob = rain > 0.05 ? 0.99 : Math.min(prob, 0.5); }
      const base = this.trend(pt), spread = clamp(lead / 3600, 0, 2);
      points.push({
        t: pt, rain, cloud: clamp01(base.cloud * (1 - 0.12 * spread) + 0.06 * spread), air: base.air, track: base.track - Math.min(8, prob * exp * 2), wind: this.windMean, windDir: this.now.windDir, humidity: this.now.humidity,
        rainProb: Math.round(prob * 100) / 100, rainLo: prob > 0.7 ? rain * Math.exp(-0.7 - 0.4 * spread) : 0, rainHi: prob > 0.08 ? Math.max(rain, hi) : 0,
      });
    }
    return (this.fcCache = { issuedAt: issued, points });
  }
  /** tendencia de temperatura y nubes, que en la vida real se pronostica bien */
  private trend(t: number): { cloud: number; air: number; track: number } {
    const cloud = clamp01(this.noise(this.cloudBase, t)), da = this.airTarget(t) - this.airTarget(this.t), el = (x: number): number => Math.max(0, sunSin(this.o.circuit.lat, this.o.month, this.hour(x), this.noon));
    const ref = Math.max(6, this.cl.trackMax - this.cl.airMax);
    return { cloud, air: this.airS + da, track: Math.max(this.airS + da - 2, this.trackS + da + (ref * 0.68 * (1 - 0.74 * cloud) * (el(t) - el(this.t))) / this.refIrr) };
  }
  summary(): { rainShare: number; airAvg: number; trackAvg: number } {
    const d = Math.max(1, this.sum[0]);
    return this.sum[0] > 0 ? { rainShare: this.sum[1] / d, airAvg: this.sum[2] / d, trackAvg: this.sum[3] / d } : { rainShare: 0, airAvg: this.airS, trackAvg: this.trackS };
  }

  save(): WeatherSave { return { t: this.t, w: [...this.sectorWet], l: [...this.sectorLine], rubber: this.rubber, track: this.trackS, air: this.airS, mm: this.mm, sum: [...this.sum] }; }
  load(data: unknown): void {
    const s = data as WeatherSave;
    for (let k = 0; k < 3; k++) { this.sectorWet[k] = s.w[k]!; this.sectorLine[k] = s.l[k]!; this.sectorRain[k] = this.rainAt(k, s.t); }
    this.wetness = (s.w[0] + s.w[1] + s.w[2]) / 3; this.rubber = s.rubber; this.trackS = s.track; this.airS = s.air; this.mm = s.mm; this.fcCache = null;
    this.advance(s.t, 0, 0); this.sum = [...s.sum];
  }
}

export const weatherOpts = (cfg: SessionConfig): WeatherOpts => ({
  circuit: cfg.circuit, geom: cfg.geom, year: cfg.year, month: cfg.month, startLocalMin: cfg.startLocalMin, seed: cfg.weatherSeed, rubber: cfg.rubber, ...(cfg.kind === 'Q' || cfg.kind === 'SQ' ? { quali: true } : {}),
  ...(cfg.startWetness !== undefined ? { startWetness: cfg.startWetness } : {}),
});
export const createWeather = (ctx: EngineCtx): WeatherModel => new Weather(weatherOpts(ctx.cfg));

/** agua media sobre la línea de carrera: lo que decide qué goma va */
export const lineWater = (w: Pick<WeatherModel, 'wetness' | 'dryLine'>): number => effWater(w.wetness, w.dryLine);
const meet = (a: 'M' | 'I', b: 'I' | 'W'): number => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (waterLoss(a, m) < waterLoss(b, m)) lo = m; else hi = m; } return lo; };
/** agua en la línea a partir de la cual conviene intermedio, y lluvia extrema; sale de las curvas reales de neumáticos */
export const CROSS = { inter: meet('M', 'I'), wet: meet('I', 'W') };

/**
 * Proyección del agua en la línea minuto a minuto según un pronóstico. La usa el muro (IA e insight) para decidir el cruce:
 * `bias` -1 = se cumple el escenario seco, 0 = lo más probable, 1 = el mojado.
 */
export function projectLine(fc: WeatherForecast, w: number, l: number, evap: number, passes: number, fromT: number, minutes: number, bias = 0): number[] {
  const out: number[] = [];
  for (let m = 0; m < minutes; m++) {
    const x = clamp((fromT + m * 60 - fc.issuedAt) / 300, 0, fc.points.length - 1.001), i = Math.floor(x), a = fc.points[i]!, b = fc.points[i + 1]!, f = x - i;
    const mix = (k: 'rain' | 'rainLo' | 'rainHi' | 'rainProb'): number => lerp(a[k], b[k], f), p = mix('rainProb');
    const mid = p > 0.5 ? mix('rain') : p > 0.35 ? mix('rain') * 0.35 : 0; // debajo del 35 % el escenario central es que no llueve
    const rain = bias < 0 ? lerp(mid, mix('rainLo'), -bias) : lerp(mid, mix('rainHi'), bias);
    for (let k = 0; k < 4; k++) [w, l] = filmStep(w, l, rain, evap, passes, 15);
    out.push(effWater(w, w > 1e-4 ? 1 - l / w : 1));
  }
  return out;
}

/** Pronóstico de varios días antes (pantallas de fábrica y de viaje): se acerca a lo real a medida que falta menos. */
export function outlook(o: WeatherOpts, leadDays: number): { rainProb: number; airLo: number; airHi: number } {
  const w = new Weather(o), base = windowRainProb(climateOf(o.circuit, o.month).rainProb);
  const rains = w.cells.some((c) => c.real && c.t0 < 7200 && c.t0 + c.rise + c.hold + c.fall > 0);
  const skill = clamp(0.9 * Math.exp(-leadDays / 4.5), 0, 0.9), n = new Rng(hashSeed(o.seed, 'dias', Math.round(leadDays * 4))).normal(0, 0.12 * (1 - skill)), e = 1.2 + leadDays * 0.45;
  return { rainProb: clamp(lerp(base * 1.1, rains ? 0.92 : 0.04, skill) + n, 0.01, 0.97), airLo: w.now.air - e, airHi: w.now.air + e };
}
