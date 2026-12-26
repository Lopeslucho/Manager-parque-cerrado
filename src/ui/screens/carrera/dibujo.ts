/**
 * Mapa táctico sobre canvas. Dos vistas de lo mismo: el circuito real y el reloj de diferencias
 * (la vuelta entera es una esfera; la separación entre dos autos es tiempo, como en el muro de verdad).
 */
import type { CarFrame, Flag, SessionFrame } from '@core/types';
import { lerpS } from '@app/raceLoop';
import { ensureContrast, onColor } from '@ui/kit';
import { aMundo, aPantalla, Geo, type Punto, type Vista } from './geo';
import { distHace } from './registro';
import type { Vivo } from './sesion';

export type ModoMapa = 'circuito' | 'reloj';
export interface Fantasma { car: number; pos: number; ahead: number | null; gapA: number; behind: number | null; gapB: number; perdida: number }
export interface Capas { curvas: boolean; zonas: boolean; nombres: boolean }
const FONDO = '#0f1011', BORDE = '#c9cdce', ASFALTO = '#33383b', TENUE = '#6d7579', TXT = '#f1f2ef', TXT2 = '#abb1b3', AMA = '#ffd12e', ROJO = '#ff6156', AZUL = '#4aa8ff';
const LETRA = "'Archivo Variable', Archivo, sans-serif";
const bandera = (f: Flag): string | null => (f === 'yellow' || f === 'doubleYellow' || f === 'sc' || f === 'vsc' ? AMA : f === 'red' ? ROJO : null);
interface Marca { x: number; y: number; nx: number; ny: number; ok: boolean; box: boolean }
const LADOS: [number, number][] = [[1, 0], [-1, 0], [0.75, -0.75], [-0.75, -0.75], [0.75, 0.75], [-0.75, 0.75], [0, -1], [0, 1]];

export class Mapa {
  modo: ModoMapa = 'circuito'; capas: Capas = { curvas: true, zonas: true, nombres: true }; fantasma: Fantasma | null = null;
  /** tramo hasta la entrada de boxes mientras corre una decisión */ mecha: number | null = null;
  seguir = false; alElegir: ((i: number) => void) | null = null; miniatura = false;
  private geo: Geo; private cx: CanvasRenderingContext2D; private bg: CanvasRenderingContext2D; private w = 0; private h = 0; private dpr = 1;
  private base: Vista = { k: 1, rot: 0, cx: 0, cy: 0 }; vista: Vista = { k: 1, rot: 0, cx: 0, cy: 0 }; private libre = false; private firma = ''; private firmaBg = ''; private sucio = true;
  private marcas: Marca[] = []; private lado: number[] = []; private p: Punto = { x: 0, y: 0, tx: 0, ty: 0 }; private col: string[]; private tinta: string[]; private zoomSeg = 1.6; private sect: Path2D[];
  private zonas: Path2D[]; private cuadro: SessionFrame | null = null; private cajas: number[][] = []; /** rótulos fijos ya puestos: el que no entra de un lado prueba del otro, y si no, no va */ private puestos: number[][] = [];
  constructor(private fondo: HTMLCanvasElement, private canvas: HTMLCanvasElement, private v: Vivo) {
    this.geo = new Geo(v.geom); this.bg = fondo.getContext('2d')!; this.cx = canvas.getContext('2d')!;
    this.col = v.entries.map((e) => ensureContrast(v.color(e.idx), FONDO, 2.4)); this.tinta = this.col.map((c) => onColor(c)); this.marcas = v.entries.map(() => ({ x: 0, y: 0, nx: 0, ny: 0, ok: false, box: false }));
    const [a, b] = v.geom.sectors; this.sect = [this.geo.camino(0, a), this.geo.camino(a, b), this.geo.camino(b, this.geo.L - 0.1)];
    this.zonas = v.geom.straightZones.map((z) => this.geo.camino(z.s0, z.s1));
  }
  tamano(w: number, h: number): void {
    if (w < 2 || h < 2) return; /* escondido en otra solapa: queda como estaba */ if (w === this.w && h === this.h) return; this.firmaBg = ''; /* cambiar el tamaño borra el lienzo */ this.w = w; this.h = h; this.dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [this.fondo, this.canvas]) { c.width = Math.round(w * this.dpr); c.height = Math.round(h * this.dpr); }
    const m = this.miniatura ? 14 : Math.min(64, w * 0.09); /* arriba va la franja del duelo: el dibujo baja un poco */ const cel = !this.miniatura && w < 500, q = cel ? 40 : this.v.esCarrera && !this.miniatura ? 26 : 0, pie = cel ? 36 : 0; /* en el celular, abajo van los botones del mapa */
    this.base = this.geo.encuadre(Math.max(40, w - m * 2), Math.max(40, h - m * 2 - q - pie)); if (q) { const [x, y] = aMundo(this.base, w, h, w / 2, h / 2 - (q - pie) / 2); this.base.cx = x; this.base.cy = y; } if (!this.libre) this.vista = { ...this.base }; this.tocar();
  }
  tocar(): void { this.sucio = true; }
  encuadrar(): void { this.libre = false; this.seguir = false; this.vista = { ...this.base }; this.tocar(); }
  zoom(f: number, px = this.w / 2, py = this.h / 2): void {
    if (this.modo === 'reloj') return; const v = this.vista, k = Math.min(7, Math.max(this.base.k * 0.9, v.k * f)); if (this.seguir) { this.zoomSeg = k; v.k = k; this.tocar(); return; }
    const [x, y] = aMundo(v, this.w, this.h, px, py); v.k = k; const [qx, qy] = aMundo(v, this.w, this.h, px, py); v.cx += x - qx; v.cy += y - qy; this.libre = k > this.base.k * 1.01; if (!this.libre) this.vista = { ...this.base }; this.tocar();
  }
  mover(dx: number, dy: number): void { if (this.modo === 'reloj') return; const v = this.vista, [a, b] = aMundo(v, this.w, this.h, 0, 0), [c, d] = aMundo(v, this.w, this.h, dx, dy); v.cx -= c - a; v.cy -= d - b; this.libre = true; this.seguir = false; this.tocar(); }
  ponerSeguir(on: boolean): void { this.seguir = on; if (on) { this.libre = true; if (this.vista.k < 1) this.vista.k = Math.max(this.zoomSeg, this.base.k * 1.8); } else this.encuadrar(); this.tocar(); }
  get acercado(): boolean { return this.libre; }
  buscar(px: number, py: number, r = 18): number | null { let b: number | null = null, d = r * r; this.marcas.forEach((m, i) => { if (!m.ok) return; const q = (m.x - px) ** 2 + (m.y - py) ** 2; if (q < d) { d = q; b = i; } }); return b; }

  // ───────────── Cuadro ─────────────
  pintar(prev: SessionFrame, next: SessionFrame, a: number): void {
    if (!this.w) return; const f = `${next.t.toFixed(1)}${a.toFixed(3)}`; if (f === this.firma && !this.sucio) return; this.firma = f; this.cuadro = next; this.sucio = false;
    if (this.modo === 'circuito') { this.ubicar(prev, next, a); if (this.seguir) this.centrar(); this.pistaFija(next); this.circuito(next); } else this.reloj(prev, next, a);
  }
  private centrar(): void {
    const c = this.v.foco.getState().car, m = this.marcas[c]; if (!m?.ok) return; const [x, y] = aMundo(this.vista, this.w, this.h, m.x, m.y), v = this.vista, q = 0.14;
    v.cx += (x - v.cx) * q; v.cy += (y - v.cy) * q; if (Math.abs(x - v.cx) + Math.abs(y - v.cy) > 0.3) this.sucio = true; for (const t of this.marcas) if (t.ok) { const [wx, wy] = [t.nx, t.ny]; const [sx, sy] = aPantalla(v, this.w, this.h, wx, wy); t.x = sx; t.y = sy; }
  }
  /** px que ocupa el ancho de la pista: el real, o un mínimo legible */
  private get grosor(): number { return Math.max(this.miniatura ? 4 : 8, this.geo.ancho * this.vista.k); }
  private ubicar(prev: SessionFrame, next: SessionFrame, a: number): void {
    const L = this.geo.L, esc = this.grosor / (this.geo.ancho * this.vista.k), p = this.p;
    for (const c of next.cars) {
      const o = prev.cars[c.idx]!, m = this.marcas[c.idx]!; m.ok = c.status !== 'retired' && c.status !== 'garage'; m.box = c.pitS >= 0; if (!m.ok) continue;
      if (c.pitS >= 0) this.geo.box(o.pitS >= 0 ? o.pitS + (c.pitS - o.pitS) * a : c.pitS, p); else this.geo.punto(o.pitS >= 0 ? c.s : lerpS(o.s, c.s, a, L), (o.d + (c.d - o.d) * a) * esc, p);
      m.nx = p.x; m.ny = p.y; [m.x, m.y] = aPantalla(this.vista, this.w, this.h, p.x, p.y);
    }
  }
  private mundo(c: CanvasRenderingContext2D): void { const v = this.vista, d = this.dpr, co = Math.cos(v.rot) * v.k * d, si = Math.sin(v.rot) * v.k * d; c.setTransform(co, si, -si, co, (this.w / 2) * d - v.cx * co + v.cy * si, (this.h / 2) * d - v.cx * si - v.cy * co); }
  private pistaFija(f: SessionFrame): void {
    const v = this.vista, wet = Math.round(f.wetness * 30), dry = Math.round(f.dryLine * 10), sw = (f as SessionFrame & { sectorWet?: number[] }).sectorWet;
    const fi = `${v.k.toFixed(4)}|${v.cx.toFixed(1)}|${v.cy.toFixed(1)}|${this.w}x${this.h}|${f.flag}|${f.sectorFlags.join()}|${wet}|${dry}|${sw?.map((x) => Math.round(x * 20)).join() ?? ''}|${this.capas.curvas}${this.capas.zonas}${this.mecha !== null}|${Math.round(f.weather.windDir / 5)}`;
    if (fi === this.firmaBg) return; this.firmaBg = fi;
    const c = this.bg, g = this.grosor, px = 1 / v.k; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.fondo.width, this.fondo.height); this.mundo(c); c.lineJoin = 'round'; c.lineCap = 'butt';
    c.strokeStyle = TENUE; c.lineWidth = Math.max(3 * px, this.vista.k > 1.5 ? 8 : 0); c.globalAlpha = 0.75; c.stroke(this.geo.boxes); c.globalAlpha = 1;
    const todo = bandera(f.flag);
    c.strokeStyle = todo ?? BORDE; c.lineWidth = (g + (todo ? 5 : 2.4)) * px; c.stroke(this.geo.pista);
    f.sectorFlags.forEach((s, i) => { const b = bandera(s); if (b && !todo) { c.strokeStyle = b; c.lineWidth = (g + 6) * px; c.stroke(this.sect[i]!); } });
    c.strokeStyle = ASFALTO; c.lineWidth = g * px; c.stroke(this.geo.pista);
    f.sectorFlags.forEach((s, i) => { const b = bandera(s) ?? todo; if (b) { c.strokeStyle = b; c.globalAlpha = 0.22; c.lineWidth = g * px; c.stroke(this.sect[i]!); c.globalAlpha = 1; } });
    for (let i = 0; i < 3; i++) { const w = sw?.[i] ?? f.wetness; if (w > 0.03) { c.strokeStyle = '#2f7fd6'; c.globalAlpha = Math.min(0.85, 0.25 + w * 0.8); c.lineWidth = g * px; c.stroke(this.sect[i]!); c.globalAlpha = 1; } }
    if (f.dryLine > 0.08 && f.wetness > 0.03) { c.strokeStyle = ASFALTO; c.globalAlpha = f.dryLine; c.lineWidth = g * 0.36 * px; c.stroke(this.geo.pista); c.globalAlpha = 1; }
    if (this.capas.zonas && !this.miniatura) { c.strokeStyle = TXT2; c.lineWidth = 1.6 * px; c.setLineDash([7 * px, 5 * px]); for (const z of this.zonas) c.stroke(z); c.setLineDash([]); }
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); if (this.miniatura) { this.tick(c, 0, g + 6, TXT, 2); return; }
    this.puestos = []; if (this.mecha !== null) { this.tick(c, this.v.geom.pit.entryS, g + 14, TXT, 3); this.rotulo(c, this.v.geom.pit.entryS, 'Entrada a boxes', -(g / 2 + 14), TXT, 12); }
    this.tick(c, 0, g + 12, TXT, 3); this.rotulo(c, 0, 'Meta', -(g / 2 + 15), TXT);
    const G = this.v.geom; G.sectors.forEach((s, i) => { this.tick(c, s, g + 9, TXT2, 1.5); this.rotulo(c, s, `S${i + 2}`, g / 2 + 13, TXT2); }); this.rotulo(c, 40 * px, 'S1', g / 2 + 13, TXT2);
    if (this.capas.zonas && this.mecha === null) { this.tick(c, G.overtakeDetect, g + 7, AZUL, 2); this.rotulo(c, G.overtakeDetect, 'Det.', g / 2 + 13, AZUL); this.tick(c, G.overtakeActivate, g + 7, AZUL, 2); this.rotulo(c, G.overtakeActivate, 'Adel.', -(g / 2 + 16), AZUL); }
    if (this.capas.curvas) for (const q of G.corners) { const d = (q.dir === 'L' ? -1 : 1) * (g / 2 + 10); this.rotulo(c, q.s, v.k > 1.4 && q.name ? `${q.n} ${q.name}` : String(q.n), d, TXT2, 11); }
    this.rosa(c, f);
  }
  private tick(c: CanvasRenderingContext2D, s: number, largo: number, color: string, w: number): void {
    const p = this.geo.punto(s, 0, this.p), [x, y] = aPantalla(this.vista, this.w, this.h, p.x, p.y), co = Math.cos(this.vista.rot), si = Math.sin(this.vista.rot), nx = p.ty * co + p.tx * si, ny = p.ty * si - p.tx * co;
    c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x - (nx * largo) / 2, y - (ny * largo) / 2); c.lineTo(x + (nx * largo) / 2, y + (ny * largo) / 2); c.stroke();
  }
  /** texto a `d` px del eje, + a la izquierda del sentido de marcha */
  private rotulo(c: CanvasRenderingContext2D, s: number, t: string, d: number, color: string, tam = 12): void {
    const p = this.geo.punto(s, 0, this.p), [x, y] = aPantalla(this.vista, this.w, this.h, p.x, p.y), co = Math.cos(this.vista.rot), si = Math.sin(this.vista.rot), nx = p.ty * co + p.tx * si, ny = p.ty * si - p.tx * co;
    if (x < -60 || y < -60 || x > this.w + 60 || y > this.h + 60) return; c.font = `560 ${tam}px ${LETRA}`; const w = c.measureText(t).width, ex = Math.abs(nx) * (w / 2 - 3); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const q of [d, -d]) { const tx = x + nx * (q + Math.sign(q) * ex), ty = y + ny * (q + Math.sign(q) * ex), b = [tx - w / 2 - 2, ty - tam / 2 - 1, tx + w / 2 + 2, ty + tam / 2 + 1]; if (this.puestos.some((o) => b[0]! < o[2]! && b[2]! > o[0]! && b[1]! < o[3]! && b[3]! > o[1]!)) continue; this.puestos.push(b); c.fillText(t, tx, ty); return; }
  }
  /** norte y viento: hacia dónde sopla */
  private rosa(c: CanvasRenderingContext2D, f: SessionFrame): void {
    const x = 30, y = this.h - 34, n = this.vista.rot; c.save(); c.translate(x, y); c.rotate(n); c.strokeStyle = TENUE; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 15, 0, Math.PI * 2); c.stroke(); c.fillStyle = TXT2; c.font = `600 11px ${LETRA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(0, -15); c.rotate(-n); c.fillStyle = FONDO; c.fillRect(-6, -6, 12, 12); c.fillStyle = TXT; c.fillText('N', 0, 0); c.restore();
    c.rotate(((f.weather.windDir + 180) * Math.PI) / 180); c.strokeStyle = TXT; c.fillStyle = TXT; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -5); c.stroke(); c.beginPath(); c.moveTo(0, -11); c.lineTo(4.5, -3); c.lineTo(-4.5, -3); c.fill(); c.restore();
    c.fillStyle = TXT2; c.font = `500 12px ${LETRA}`; c.textAlign = 'left'; c.fillText(`Viento ${Math.round(f.weather.wind)} km/h`, x + 24, y);
  }

  private circuito(f: SessionFrame): void {
    const c = this.cx, V = this.v, foco = V.foco.getState(), v = this.vista, g = this.grosor, px = 1 / v.k; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const L = this.geo.L; this.mundo(c); c.lineCap = 'round';
    if (this.mecha !== null) { const q = f.cars[this.mecha]!, e = V.geom.pit.entryS; if (q.pitS < 0 && q.status !== 'retired') { const len = (((e - q.s) % L) + L) % L; c.strokeStyle = TXT; c.lineWidth = Math.min(5, g * 0.5) * px; c.stroke(this.geo.camino(q.s, q.s + Math.min(len, L - 5))); } }
    // pelea: el tramo entre dos autos a menos de un segundo
    if (V.esCarrera && f.phase === 'running') for (let k = 1; k < f.order.length; k++) { const b = f.cars[f.order[k]!]!, a = f.cars[f.order[k - 1]!]!; if (b.gapAhead > 0 && b.gapAhead < 1 && a.pitS < 0 && b.pitS < 0 && b.status === 'track' && a.status === 'track') { const len = (((a.s - b.s) % L) + L) % L; if (len < 120) { c.strokeStyle = V.esMio.has(a.idx) || V.esMio.has(b.idx) ? TXT : TXT2; c.lineWidth = 2.4 * px; c.stroke(this.geo.camino(b.s, b.s + len)); } } }
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.lineCap = 'butt';
    if (this.fantasma && V.esCarrera) this.pintarFantasma(c, f);
    if (f.sc.active) { const p = this.geo.punto(f.sc.s, 0, this.p), [x, y] = aPantalla(v, this.w, this.h, p.x, p.y); c.fillStyle = AMA; c.strokeStyle = FONDO; c.lineWidth = 2; caja(c, x - 13, y - 9, 26, 18, 3); c.stroke(); c.fill(); c.fillStyle = FONDO; c.font = `750 12px ${LETRA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SC', x, y + 0.5); }
    this.autos(c, f, foco.car, foco.rival);
  }
  private autos(c: CanvasRenderingContext2D, f: SessionFrame, foco: number, rival: number | null): void {
    const V = this.v, mini = this.miniatura, r0 = mini ? 3.4 : 6, forma = this.vista.k >= 2.2 && this.modo === 'circuito', ord = [...f.order].reverse().sort((a, b) => this.peso(a, foco, rival) - this.peso(b, foco, rival));
    for (const i of ord) {
      const m = this.marcas[i]!, q = f.cars[i]!; if (!m.ok || m.x < -30 || m.y < -30 || m.x > this.w + 30 || m.y > this.h + 30) continue; const mio = V.esMio.has(i), r = mio ? r0 + 2.5 : r0, lento = q.status === 'slowing' || q.status === 'stopped';
      c.globalAlpha = m.box ? 0.75 : q.lapsDown > 0 && !mio && V.esCarrera ? 0.7 : 1;
      if (forma) { const k = this.vista.k, p = m.box ? this.geo.box(q.pitS, this.p) : this.geo.punto(q.s, 0, this.p), a = Math.atan2(p.ty, p.tx) + this.vista.rot - q.yaw; c.save(); c.translate(m.x, m.y); c.rotate(a); c.fillStyle = this.col[i]!; c.strokeStyle = mio ? TXT : FONDO; c.lineWidth = 1.5; caja(c, -2.8 * k, -1 * k, 5.6 * k, 2 * k, k * 0.6); c.fill(); c.stroke(); c.restore(); } else {
        c.beginPath(); c.arc(m.x, m.y, r, 0, Math.PI * 2); c.fillStyle = this.col[i]!; c.fill(); c.lineWidth = mio ? 2.5 : 1.5; c.strokeStyle = mio ? TXT : FONDO; c.stroke();
        if (i === rival || (i === foco && !mini && !mio)) { c.beginPath(); c.arc(m.x, m.y, r + 4, 0, Math.PI * 2); c.strokeStyle = TXT; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.stroke(); c.setLineDash([]); }
      }
      if (lento) { c.strokeStyle = AMA; c.lineWidth = 2; c.beginPath(); c.arc(m.x, m.y, r + 5, 0, Math.PI * 2); c.stroke(); } c.globalAlpha = 1;
    }
    if (mini) return; this.cajas.length = 0; for (const i of ord) { const m = this.marcas[i]!; if (m.ok) this.cajas.push([m.x - 6, m.y - 6, 12, 12]); }
    for (let k = ord.length - 1; k >= 0; k--) this.nombre(c, f.cars[ord[k]!]!, ord[k]! === foco || ord[k]! === rival || V.esMio.has(ord[k]!));
  }
  private peso(i: number, foco: number, rival: number | null): number { const c = this.cuadro?.cars[i]; return i === foco ? 100 : this.v.esMio.has(i) ? 90 : i === rival ? 80 : c && c.pos === 1 ? 40 : c ? 22 - c.pos : 0; }
  private nombre(c: CanvasRenderingContext2D, q: CarFrame, fuerte: boolean): void {
    const m = this.marcas[q.idx]!; if (!m.ok || (!this.capas.nombres && !fuerte) || m.x < 0 || m.y < 0 || m.x > this.w || m.y > this.h) return; const mio = this.v.esMio.has(q.idx), t = this.v.codigo(q.idx), tam = fuerte ? 13 : 11.5; c.font = `${fuerte ? 700 : 600} ${tam}px ${LETRA}`;
    const pos = fuerte && q.pos ? String(q.pos) : '', wp = pos ? c.measureText(pos).width + 9 : 0, w = c.measureText(t).width + (fuerte ? 10 : 2) + wp, h = fuerte ? 19 : 13, sep = (mio ? 11 : 8) + 2, prevL = this.lado[q.idx] ?? 0;
    for (let n = 0; n < LADOS.length + (fuerte ? 1 : 0); n++) {
      const l = n === 0 ? prevL : n - 1 < prevL ? n - 1 : n; const L = LADOS[l % LADOS.length]!, x = Math.max(2, Math.min(this.w - w - 2, m.x + L[0] * sep + (L[0] > 0 ? 0 : L[0] < 0 ? -w : -w / 2))), y = m.y + L[1] * (sep + h * 0.4) - h / 2;
      const choca = this.cajas.some((b) => x < b[0]! + b[2]! && x + w > b[0]! && y < b[1]! + b[3]! && y + h > b[1]!); if (choca && !(fuerte && n === LADOS.length)) continue;
      this.lado[q.idx] = l % LADOS.length; this.cajas.push([x, y, w, h]); c.textBaseline = 'middle'; c.textAlign = 'left';
      if (fuerte) { c.fillStyle = mio ? this.col[q.idx]! : '#2a2e31'; caja(c, x, y, w, h, 2); c.fill(); c.fillStyle = mio ? this.tinta[q.idx]! : TXT; if (pos) { c.fillText(pos, x + 5, y + h / 2 + 0.5); c.globalAlpha = 0.45; c.fillRect(x + wp, y + 3, 1, h - 6); c.globalAlpha = 1; } c.fillText(t, x + wp + 5, y + h / 2 + 0.5); }
      else { c.strokeStyle = FONDO; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeText(t, x + 1, y + h / 2); c.fillStyle = q.pitS >= 0 ? TENUE : TXT2; c.fillText(t, x + 1, y + h / 2); }
      return;
    }
  }
  private distFantasma(f: SessionFrame): number | null {
    const g = this.fantasma!; if (g.ahead !== null && g.gapA > 0) return distHace(this.v.reg, g.ahead, f.cars[g.ahead]!.dist, g.gapA, f.t);
    return distHace(this.v.reg, g.car, f.cars[g.car]!.dist, g.perdida, f.t);
  }
  private pintarFantasma(c: CanvasRenderingContext2D, f: SessionFrame): void {
    const g = this.fantasma!, q = f.cars[g.car]!; if (q.pitS >= 0 || q.status !== 'track' || this.miniatura) return; const d = this.distFantasma(f); if (d === null) return;
    const p = this.geo.punto(d, 0, this.p), [x, y] = aPantalla(this.vista, this.w, this.h, p.x, p.y); this.sombra(c, x, y, g);
  }
  private sombra(c: CanvasRenderingContext2D, x: number, y: number, g: Fantasma): void {
    c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fillStyle = 'rgba(15,16,17,.6)'; c.fill(); c.strokeStyle = this.col[g.car]!; c.lineWidth = 2.5; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
    const t = `Si para: ${g.pos}.º`; c.font = `600 12px ${LETRA}`; const w = c.measureText(t).width + 10, bx = x + w + 14 > this.w ? x - w - 14 : x + 14; c.fillStyle = 'rgba(15,16,17,.88)'; caja(c, bx, y - 10, w, 20, 2); c.fill(); c.strokeStyle = this.col[g.car]!; c.lineWidth = 1; c.stroke(); c.fillStyle = TXT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, bx + 5, y + 0.5);
  }

  // ───────────── Reloj de diferencias ─────────────
  private reloj(prev: SessionFrame, f: SessionFrame, a: number): void {
    this.firmaBg = ''; this.bg.setTransform(1, 0, 0, 1, 0, 0); this.bg.clearRect(0, 0, this.fondo.width, this.fondo.height);
    const c = this.cx, V = this.v, R = Math.min(this.w, this.h) / 2 - 58, X = this.w / 2, Y = this.h / 2, T = this.vueltaRef(f), foco = V.foco.getState(), L = this.geo.L; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const ang = (fr: number): number => fr * Math.PI * 2 - Math.PI / 2, at = (fr: number, r: number): [number, number] => [X + Math.cos(ang(fr)) * r, Y + Math.sin(ang(fr)) * r];
    const b = bandera(f.flag); c.strokeStyle = b ?? '#565d61'; c.lineWidth = b ? 5 : 3; c.beginPath(); c.arc(X, Y, R, 0, Math.PI * 2); c.stroke();
    // marcas cada segundo; número cada diez
    c.font = `500 12px ${LETRA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let s = 0; s < T - 0.5; s++) { const g = s % 10 === 0, m = s % 5 === 0; c.strokeStyle = g ? TXT2 : '#4a5155'; c.lineWidth = g ? 2 : 1; const [x0, y0] = at(s / T, R - (g ? 13 : m ? 9 : 5)), [x1, y1] = at(s / T, R - 1); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); if (g && (s === 0 || T - s > 4)) { const [tx, ty] = at(s / T, R - 25); c.fillStyle = s ? TENUE : TXT2; c.fillText(s ? `${s}` : 'Meta', tx, ty); } }
    const mio = f.cars[foco.car]!, g = this.fantasma;
    if (g && g.car === foco.car && mio.pitS < 0 && mio.status === 'track') {
      const fr = V.reg.fraccion(lerpS(prev.cars[mio.idx]!.s, mio.s, a, L)), d = this.distFantasma(f), fr1 = d === null ? fr - g.perdida / T : V.reg.fraccion(d); let largo = fr - fr1; while (largo < 0) largo++;
      c.strokeStyle = this.col[mio.idx]!; c.globalAlpha = 0.85; c.lineWidth = 7; c.beginPath(); c.arc(X, Y, R, ang(fr - largo), ang(fr)); c.stroke(); c.globalAlpha = 1;
      const [x, y] = at(fr - largo, R); this.sombra(c, x, y, g);
    }
    for (const q of f.cars) { const m = this.marcas[q.idx]!; m.ok = q.status !== 'retired' && q.status !== 'garage'; m.box = q.pitS >= 0; if (!m.ok) continue; const s = m.box ? q.s : lerpS(prev.cars[q.idx]!.s, q.s, a, L); [m.x, m.y] = at(V.reg.fraccion(s), m.box ? R - 40 : R); }
    if (f.sc.active) { const [x, y] = at(V.reg.fraccion(f.sc.s), R + 20); c.fillStyle = AMA; caja(c, x - 13, y - 9, 26, 18, 3); c.fill(); c.fillStyle = FONDO; c.font = `750 12px ${LETRA}`; c.fillText('SC', x, y + 0.5); }
    this.autos(c, f, foco.car, foco.rival);
  }
  private vueltaRef(f: SessionFrame): number { const l = f.cars[f.order[0] ?? 0]!, r = this.v.reg.ritmo(l.idx); return r ?? (l.lastLap > 40 && l.lastLap < 200 ? l.lastLap : this.v.cfg.circuit.refPole * 1.05); }
}
const caja = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void => { c.beginPath(); c.roundRect(x, y, w, h, r); };
