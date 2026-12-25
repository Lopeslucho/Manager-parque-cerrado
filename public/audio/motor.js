/**
 * Motores V6 turbo híbridos en tiempo real (AudioWorklet). Un solo procesador mezcla todos los autos audibles.
 *
 * Cada auto: 6 combustiones por ciclo con el intervalo desparejo de un V6 a 90° con tres muñequillas (90°-150°), que es lo que da
 * la serie de armónicos cada 1,5 órdenes que se mide en grabaciones reales; escape de cada bancada como guía de onda, turbina,
 * ruido de gases modulado por cada pulso, silbido del turbo, zumbido del motor eléctrico y de los engranajes, goma y aire.
 * Después: línea de retardo con la distancia (da el Doppler sola), rebote en el piso, absorción del aire y paneo.
 *
 * Salidas: 0 = mezcla estéreo directa; 1 = envío mono a la reverberación.
 * Mensajes: { t:'autos', dt, n, d:Float32Array(n*CAMPOS) } · { t:'corte' } (cambio de cámara) · { t:'callar', s } · { t:'pop', ranura }
 */
const CAMPOS = 14; // id, rpm, acel, ers(-1..1), marcha, v, dist, pan, atras(-1 frente..1 cola), aBordo, timbre, patina, nivel, limitador
const TAU = Math.PI * 2, C = 343, MASK = 65535; // 1,36 s de línea = 468 m
const ENC = [0, 101, 240, 341, 480, 581].map((x) => x / 720) /* 90° de encendido + 11° por el largo distinto de cada bancada */, BANCO = [0, 1, 0, 1, 0, 1];

let semilla = 1234567;
const azar = () => { semilla ^= semilla << 13; semilla ^= semilla >>> 17; semilla ^= semilla << 5; return (semilla >>> 0) / 4294967296; };
const ruido = () => azar() * 2 - 1;
// tablas: seno y forma del pulso de escape (apertura brusca de la válvula y barrido posterior)
const SEN = new Float32Array(4097); for (let i = 0; i <= 4096; i++) SEN[i] = Math.sin((TAU * i) / 4096);
const sen = (f) => SEN[((f - Math.floor(f)) * 4096) | 0];
const PUL = new Float32Array(1025), SOB = new Float32Array(1025);
for (let i = 0; i <= 1024; i++) { const x = (i * 9) / 1024, e = x * Math.exp(1 - x); SOB[i] = e; PUL[i] = e * e * 1.25 - 0.34 * x * 0.42 * Math.exp(1 - x * 0.42); }

/** Timbres por motorista: largo de escape, desparejo entre bancadas, formantes, silbido. Ficticios: sólo tienen que distinguirse. */
const TIMBRES = [
  { l1: 0.55, l2: 0.41, b: 0.62, f: [640, 1500, 2850], g: [1.0, 0.75, 0.42], sil: 1.00, aspero: 1.0 },
  { l1: 0.62, l2: 0.36, b: 0.56, f: [560, 1320, 2500], g: [1.15, 0.7, 0.36], sil: 1.13, aspero: 1.18 },
  { l1: 0.51, l2: 0.45, b: 0.67, f: [720, 1720, 3200], g: [0.95, 0.85, 0.48], sil: 0.92, aspero: 0.9 },
  { l1: 0.59, l2: 0.33, b: 0.59, f: [600, 1620, 2700], g: [1.05, 0.65, 0.5], sil: 1.07, aspero: 1.1 },
  { l1: 0.66, l2: 0.39, b: 0.64, f: [530, 1400, 3000], g: [1.1, 0.8, 0.38], sil: 0.86, aspero: 0.96 },
  { l1: 0.53, l2: 0.43, b: 0.55, f: [680, 1450, 2620], g: [1.0, 0.9, 0.4], sil: 1.2, aspero: 1.25 },
];

class Reso { // resonador de dos polos, ganancia ~1 en el pico
  constructor(sr) { this.sr = sr; this.a = this.b = 0; this.set(1000, 200); }
  set(f, bw) { const r = Math.exp((-Math.PI * bw) / this.sr); this.c1 = 2 * r * Math.cos((TAU * f) / this.sr); this.c2 = -r * r; this.g = (1 - r * r) * 0.5; this.x1 = this.x2 = 0; }
  paso(x) { const y = this.g * (x - (this.x2 || 0)) + this.c1 * this.a + this.c2 * this.b; this.x2 = this.x1; this.x1 = x; this.b = this.a; this.a = y; return y; }
}

export class Auto {
  constructor(sr) {
    this.sr = sr; this.id = -1; this.nivel = 0; this.nivelT = 0; this.linea = new Float32Array(MASK + 1); this.w = 0; this.linAire = 0;
    this.caños = [new Float32Array(512), new Float32Array(512)]; this.prim = [new Float32Array(256), new Float32Array(256)]; this.p = 0;
    this.res = [new Reso(sr), new Reso(sr), new Reso(sr)]; this.adm = [new Reso(sr), new Reso(sr)]; this.nz = new Reso(sr); this.sop = new Reso(sr); this.goma = new Reso(sr); this.chill = new Reso(sr);
    this.reset(-1);
  }
  reset(id) {
    this.id = id; this.fase = 0; this.k = 1; this.prox = ENC[1]; this.blip = 0; this.salto = 0; this.sg = 1; this.dist2 = undefined; this.edad = [1e6, 1e6]; this.amp = [0, 0]; this.dur = [48, 48]; this.rpm = 4500; this.rpmT = 4500; this.acel = 0; this.acelT = 0; this.ers = 0; this.ersT = 0; this.v = 0; this.vT = 0;
    this.marcha = 1; this.corte = 0; this.pasoRpm = 0; this.turbo = 0.1; this.fT = 0; this.fK = azar(); this.fG = azar(); this.fG2 = azar(); this.lpC = [0, 0]; this.lpT = [0, 0]; this.dc = 0; this.dcx = 0; this.pops = 0; this.golpe = 0;
    this.dist = this.distT = 60; this.velD = 0; this.panA = this.panT = 0; this.atr = this.atrT = 0; this.ob = this.obT = 0; this.pat = this.patT = 0; this.lim = 0; this.aire1 = this.aire2 = this.sue = 0; this.ruiLP = 0; this.fw = 0; this.fl = azar() * 9; this.som1 = this.som2 = 0; this.gra = 0; this.recien = true; this.timbre(0);
  }
  timbre(i) { const t = (this.tb = TIMBRES[((i % TIMBRES.length) + TIMBRES.length) % TIMBRES.length]); const s = this.sr; this.D1 = Math.min(500, Math.round((2 * t.l1 * s) / 610)); this.D2 = Math.min(250, Math.round((2 * t.l2 * s) / 640)); t.f.forEach((f, k) => this.res[k].set(f, f * [0.42, 0.36, 0.4][k])); this.adm[0].set(430, 190); this.adm[1].set(1080, 420); this.nz.set(2300, 2600); this.sop.set(7200, 3400); this.goma.set(560, 900); this.chill.set(1450, 260); this.tbi = i; }
  /** datos nuevos del cuadro; dt en segundos hasta el próximo */
  datos(d, o, corte) {
    const id = d[o]; if (id !== this.id) { this.reset(id); }
    const g = d[o + 4], rpm = Math.max(2800, d[o + 1]);
    if (this.recien) { this.rpm = rpm; this.marcha = g; this.dist = d[o + 6]; this.panA = d[o + 7]; this.atr = d[o + 8]; this.ob = d[o + 9]; this.acel = d[o + 2]; this.v = d[o + 5]; this.recien = false; }
    if (g !== this.marcha) { // cambio: al subir se corta la chispa ~22 ms y el régimen cae; al bajar, golpe de acelerador
      if (g > this.marcha && this.acelT > 0.3) { this.corte = Math.round(this.sr * 0.022); this.golpe = 1; } else if (g < this.marcha) { this.pops = Math.max(this.pops, 0.35); this.blip = Math.round(this.sr * 0.07); }
      this.pasoRpm = Math.max(1200, Math.abs(rpm - this.rpm)) / (this.sr * (g > this.marcha ? 0.034 : 0.06)); this.marcha = g;
    }
    this.rpmT = rpm; if (d[o + 2] < 0.15 && this.acelT > 0.5 && rpm > 8000) this.pops = 1; this.acelT = d[o + 2]; this.ersT = d[o + 3]; this.vT = d[o + 5];
    this.distT = Math.min(d[o + 6], ((MASK - 2000) / this.sr) * C); this.panT = d[o + 7]; this.atrT = d[o + 8]; this.obT = d[o + 9]; if (d[o + 10] !== this.tbi) this.timbre(d[o + 10]); this.patT = d[o + 11]; this.nivelT = d[o + 12]; this.lim = d[o + 13];
    if (corte) { this.salto = Math.round(this.sr * 0.012); }
  }
  /** suma n muestras en L y R (directo) y V (envío) */
  procesar(L, R, V, n) {
    const sr = this.sr, tb = this.tb, kF = 1 - Math.exp(-1 / (sr * 0.018)), kM = 1 - Math.exp(-1 / (sr * 0.03)), kD = 1 - Math.exp(-1 / (sr * 0.045));
    if (this.nivel < 1e-4 && this.nivelT < 1e-4) { this.nivel = 0; return; }
    const A = this.caños, P = this.prim, lin = this.linea;
    // control por bloque
    this.ob += (this.obT - this.ob) * 0.3; const ob = this.ob, ext = 1 - ob;
    const turT = Math.min(1, 0.12 + 0.95 * this.acelT * Math.min(1, this.rpmT / 10500)); this.turbo += (turT - this.turbo) * (n / sr) * (turT > this.turbo ? 3.2 : 1.7);
    if (this.pops > 0) this.pops = Math.max(0, this.pops - (n / sr) * 1.6);
    this.fl += n / sr; const viento = 0.85 + 0.15 * Math.sin(this.fl * 2.1) * Math.sin(this.fl * 0.83 + 1);
    const dist = this.dist, cort = 19000 / (1 + dist / 70) * (0.55 + 0.45 * (0.5 + 0.5 * this.atr)) + 900, kA = 1 - Math.exp((-TAU * Math.min(cort, 17000)) / sr);
    const kG = 1 - Math.exp((-TAU * 230) / sr), vK = Math.min(1.2, this.v / 85), aire = vK * vK * (0.55 + 0.45 * vK), kTurb = 1 - Math.exp((-TAU * (1050 + 1250 * this.acel + 4300 * ob)) / sr), D1 = this.D1, D2 = this.D2;
    const gl1 = Math.sqrt(0.5 * (1 - this.panA * 0.92)), gr1 = Math.sqrt(0.5 * (1 + this.panA * 0.92)); let gl = this.gl ?? gl1, gr = this.gr ?? gr1; const dgl = (gl1 - gl) / n, dgr = (gr1 - gr) / n; this.gl = gl1; this.gr = gr1;
    for (let i = 0; i < n; i++) {
      // régimen: durante el cambio va en rampa corta; el resto, un filtro que tapa los escalones de los cuadros
      if (this.pasoRpm > 0) { const e = this.rpmT - this.rpm; if (Math.abs(e) <= this.pasoRpm) { this.rpm = this.rpmT; this.pasoRpm = 0; } else this.rpm += Math.sign(e) * this.pasoRpm; } else this.rpm += (this.rpmT - this.rpm) * kF * 0.6;
      this.acel += (this.acelT - this.acel) * kF; this.ers += (this.ersT - this.ers) * kM * 0.5; this.v += (this.vT - this.v) * kM; this.nivel += (this.nivelT - this.nivel) * kM; this.pat += (this.patT - this.pat) * kM;
      let carga = 0.24 + 0.76 * this.acel; if (this.blip > 0) { this.blip--; carga = Math.max(carga, 0.62); }
      const fc = (this.rpm * (1 + this.fw * 0.035)) / 120; this.fase += fc / sr;
      if (this.corte > 0) this.corte--;
      if (this.fase >= this.prox) {
        const b = BANCO[this.k], irregular = 0.11 + 0.16 * (1 - this.acel); let a = carga * (1 + ruido() * irregular) * (b ? tb.b : 1) * (1 + 0.05 * Math.sin(this.k * 2.4 + this.tbi));
        if (this.corte > 0) a *= 0.06; else if (this.golpe) { a *= 1.55; this.golpe = 0; }
        if (this.lim > 0.5 && Math.sin(this.fl * TAU * 13 + this.k) > 0.1) a *= 0.12; // limitador de boxes: saltea combustiones
        if (this.pops > 0.02 && this.acel < 0.3 && azar() < 0.075 * this.pops) a += 1.1 + azar() * 0.9; // nafta que prende en el escape
        this.amp[b] = a; this.edad[b] = 0; this.dur[b] = sr * (0.00016 + 22 / 720 / fc) * (1 + ruido() * 0.03);
        if (this.k === 0) this.fase -= 1; this.k = (this.k + 1) % 6; this.prox = this.k === 0 ? 1 : ENC[this.k];
      }
      // escape de cada bancada
      const p = this.p; let esc = 0, env = 0; const nn = ruido();
      for (let b = 0; b < 2; b++) {
        const x = this.edad[b]++ / this.dur[b]; let q = 0; if (x < 9) { const j = (x * 113.7) | 0; q = this.amp[b] * PUL[j]; env += this.amp[b] * SOB[j]; }
        const src = q + nn * (x < 9 ? Math.abs(q) : 0) * (0.34 + 0.3 * this.acel) * tb.aspero;
        const pr = src + 0.36 * P[b][(p - D2) & 255]; P[b][p & 255] = pr;
        const rr = A[b][(p - D1 - b * 5) & 511]; this.lpC[b] += (rr - this.lpC[b]) * 0.42; const y = pr - 0.42 * this.lpC[b]; A[b][p & 511] = y;
        this.lpT[b] += (y - this.lpT[b]) * kTurb; esc += this.lpT[b];
      }
      this.p = p + 1;
      // las ondas de presión se empinan con la carga: más brillo cuanto más fuerte
      const dr = 0.75 + 1.5 * this.acel; let s = esc * dr; s = s / (1 + Math.abs(s) * 0.55) + 0.12 * s * Math.abs(s) / (1 + s * s);
      const form = this.res[0].paso(s) * tb.g[0] * (0.85 + 0.6 * ob) + this.res[1].paso(s) * tb.g[1] * (1.25 + 0.65 * ob) + this.res[2].paso(s) * tb.g[2] * (0.9 + 1.2 * ob);
      const gas = this.nz.paso(nn) * env * (0.10 + 0.24 * this.acel) * tb.aspero;
      // mecánica: turbo, motor eléctrico, engranajes
      const om = this.rpm / 60, tur = this.turbo; this.fw += (nn - this.fw) * 0.004; this.fT += ((700 + 2350 * tur) * tb.sil * (1 + this.fw * 0.09)) / sr; if (this.fT > 1) this.fT -= 1; this.fK += (om * 24) / sr; if (this.fK > 4) this.fK -= 4; this.fG += (om * 13.4) / sr; if (this.fG > 1) this.fG -= 1; this.fG2 += (this.v * 21.3) / sr; if (this.fG2 > 1) this.fG2 -= 1;
      const el = Math.abs(this.ers), tT = sen(this.fT) * tur * tur * 0.030, so = this.sop.paso(nn) * tur * tur * 0.10, elA = (this.ers < 0 ? 0.030 : 0.017) * el, tK = (sen(this.fK + 0.12 * sen(this.fG)) * 0.8 + 0.42 * sen(2 * this.fK + 0.11 * sen(this.fG)) + 0.34 * sen(this.fK * 1.25 + 0.2) + 0.15 * sen(3 * this.fK)) * elA;
      const tG = (sen(this.fG) * 0.018 + sen(this.fG2) * 0.026 * Math.min(1, this.v / 40)) * (0.4 + 0.6 * carga);
      const adm = (this.adm[0].paso(esc + nn * env * 0.3) * 1.6 + this.adm[1].paso(esc) * 1.3) * carga;
      this.ruiLP += (nn - this.ruiLP) * 0.5; const gom = this.goma.paso(this.ruiLP) * aire * viento, ch = this.pat > 0.02 ? this.chill.paso(nn * 0.6 + sen(7.3 * this.fG2) * 0.12) * this.pat : 0;
      let y = ext * (s * 0.42 + form * 0.62 + gas * 0.42 + (tT + so) * 0.7 + tK * 0.9 + tG * 0.25 + gom * 1.1 + ch * 0.55) + ob * (s * 0.30 + form * 0.36 + adm * 0.75 + gas * 0.7 + (tT + so) * 1.6 + tK * 2.0 + tG * 1.8 + gom * 1.05 + ch * 0.5);
      // cuerpo: al aire libre lo que más llega es la fundamental (200-400 Hz en la grabación de Imola)
      this.gra += (y - this.gra) * kG; y += this.gra * 1.5 * ext;
      // sin continua
      const hp = y - this.dcx + 0.9935 * this.dc; this.dcx = y; this.dc = hp; y = hp;
      // propagación: la distancia manda el retardo; al moverse aparece el Doppler
      const w = this.w; lin[w] = y; this.w = (w + 1) & MASK; let lee;
      if (this.salto > 0) { this.salto--; const m = this.salto / (sr * 0.012); if (this.salto === Math.round(sr * 0.006)) { this.dist = this.dist2 = this.distT; this.panA = this.panT; this.atr = this.atrT; } this.sg = Math.abs(m * 2 - 1); } else this.sg = 1;
      // dos filtros en serie: sigue la distancia sin escalones de cuadro; el paso máximo limita el Doppler a ±110 m/s
      this.dist2 = (this.dist2 === undefined ? this.dist : this.dist2) + (this.distT - (this.dist2 === undefined ? this.dist : this.dist2)) * kD; let dd = (this.dist2 - this.dist) * kD; const mx = 110 / sr; dd = dd > mx ? mx : dd < -mx ? -mx : dd; this.dist += dd; this.panA += (this.panT - this.panA) * kD; this.atr += (this.atrT - this.atr) * kD;
      if (ob > 0.5) lee = y; else { const r = (this.dist / C) * sr + 2, ri = r | 0, fr = r - ri, a = lin[(w - ri) & MASK], b2 = lin[(w - ri - 1) & MASK], r2 = r + (2 * 0.6 * 1.7 / Math.max(3, this.dist)) / C * sr + 1.5, r2i = r2 | 0, f2 = r2 - r2i, c1 = lin[(w - r2i) & MASK], c2 = lin[(w - r2i - 1) & MASK]; this.sue += (c1 + (c2 - c1) * f2 - this.sue) * 0.35; lee = a + (b2 - a) * fr + this.sue * 0.42; this.aire1 += (lee - this.aire1) * kA; this.aire2 += (this.aire1 - this.aire2) * Math.min(1, kA * 1.6); lee = this.aire2; }
      const gd = ob > 0.5 ? 0.5 : (1.35 / (1 + this.dist / 13)) * (0.72 + 0.28 * this.atr), z = lee * gd * this.nivel * this.sg, pan = this.panA; gl += dgl; gr += dgr;
      // sombra de la cabeza: el oído lejano pierde agudos
      this.som1 += (z - this.som1) * (pan > 0 ? 1 - 0.7 * pan : 1); this.som2 += (z - this.som2) * (pan < 0 ? 1 + 0.7 * pan : 1);
      L[i] += this.som1 * gl; R[i] += this.som2 * gr; V[i] += z * (ob > 0.5 ? 0.25 : Math.min(1.6, 0.45 + this.dist / 90));
    }
  }
}

export class Mezcla {
  constructor(sr, n) { this.sr = sr; this.autos = Array.from({ length: n }, () => new Auto(sr)); }
  datos(m) {
    const d = m.d, vistos = new Set(); for (let i = 0; i < m.n; i++) vistos.add(d[i * CAMPOS]);
    for (const a of this.autos) if (a.id >= 0 && !vistos.has(a.id)) { a.nivelT = 0; if (a.nivel < 2e-3) a.id = -1; }
    for (let i = 0; i < m.n; i++) { const id = d[i * CAMPOS]; let a = this.autos.find((x) => x.id === id) ?? this.autos.find((x) => x.id < 0); if (a) a.datos(d, i * CAMPOS, m.corte); }
  }
  callar() { for (const a of this.autos) a.nivelT = 0; }
  procesar(L, R, V, n) { for (const a of this.autos) if (a.id >= 0) a.procesar(L, R, V, n); }
}

if (typeof registerProcessor === 'function') {
  registerProcessor('pc-motor', class extends AudioWorkletProcessor {
    constructor(o) { super(); this.m = new Mezcla(sampleRate, o.processorOptions?.voces ?? 8); /** cuadros con hora fija, para la prueba fuera de línea */ this.g = o.processorOptions?.guion ?? []; this.port.onmessage = (e) => { const x = e.data; if (x.t === 'autos') this.m.datos(x); else if (x.t === 'callar') this.m.callar(); else if (x.t === 'fin') this.fin = true; }; this.cuadro = 0; }
    process(_i, out) { while (this.g.length && this.g[0].en <= currentTime) this.m.datos(this.g.shift()); const a = out[0], n = a[0].length; const L = a[0], R = a[1] ?? a[0], V = out[1]?.[0] ?? new Float32Array(n); this.m.procesar(L, R, V, n); return !this.fin; }
  });
}
