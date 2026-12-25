/**
 * Motores: elige qué autos se oyen, los pasa a coordenadas del que escucha y se los manda al AudioWorklet (public/audio/motor.js).
 * La síntesis, el Doppler y la absorción del aire viven en el worklet; acá sólo hay geometría y criterio.
 */
import { ruta, type Mezcla } from './mezcla';
import type { AutoSonoro, Oyente } from './tipos';

const CAMPOS = 14, GEAR = [0, 126, 92, 72, 59, 49.5, 43, 38.2, 34.2]; // rpm por km/h: las mismas relaciones del motor de carrera
/** autos a la vez: cada uno cuesta ~2 % de un núcleo de PC */
export const VOCES = ((): number => { const h = navigator.hardwareConcurrency || 4, cel = matchMedia('(pointer: coarse)').matches; return cel ? 3 : h <= 4 ? 5 : 8; })();

export class Motores {
  private nodo: AudioWorkletNode | null = null; private sal: GainNode; private ultimo = 0; private elegidos = new Set<number>(); private callado = true; private hist = 0;
  listo = false;
  constructor(private m: Mezcla) { this.sal = m.ctx.createGain(); this.sal.connect(m.bus.engines); }
  async cargar(): Promise<void> {
    if (this.listo || !this.m.ctx.audioWorklet) return;
    try {
      await this.m.ctx.audioWorklet.addModule(ruta('motor.js'));
      const n = (this.nodo = new AudioWorkletNode(this.m.ctx, 'pc-motor', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [2, 1], processorOptions: { voces: VOCES + 2 } }));
      n.onprocessorerror = () => { console.warn('audio: se cortó la síntesis de motores'); this.listo = false; };
      n.connect(this.sal, 0); n.connect(this.m.reverb, 1); this.listo = true;
    } catch (e) { console.warn('audio: sin motores', e); }
  }
  /** Un cuadro. `nivel` 0-1 sirve para apagarlos sin cortar (pausa, cámara rápida). */
  cuadro(o: Oyente, autos: AutoSonoro[], nivel = 1): void {
    if (!this.nodo) return; const ahora = performance.now(); if (ahora - this.ultimo < 11 && !o.corte) return; this.ultimo = ahora;
    // derecha del que escucha, en el plano (three.js: x derecha, y arriba, z hacia atrás)
    const h = Math.hypot(o.dx, o.dz) || 1, rx = -o.dz / h, rz = o.dx / h; const lista: { a: AutoSonoro; d: number; k: number }[] = [];
    for (const a of autos) { if (!a.visible) continue; const d = a.idx === o.aBordo ? 0.5 : Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z); if (d > 460) continue; lista.push({ a, d, k: d * (this.elegidos.has(a.idx) ? 0.85 : 1) }); }
    lista.sort((p, q) => p.k - q.k); lista.length = Math.min(lista.length, VOCES); this.elegidos = new Set(lista.map((x) => x.a.idx));
    const buf = new Float32Array(lista.length * CAMPOS); let i = 0; this.hist++;
    for (const { a, d } of lista) {
      const ob = a.idx === o.aBordo ? 1 : 0, ux = (a.x - o.x) / Math.max(0.5, d), uz = (a.z - o.z) / Math.max(0.5, d), v = Math.hypot(a.vx, a.vy, a.vz), pan = ob ? 0 : ux * rx + uz * rz;
      // > 0: el auto se aleja y se oye el escape; < 0: viene de frente
      const atras = ob ? 1 : v > 1 ? (a.vx * ux + a.vz * uz) / v : 0.6, directo = v * 3.6 * (GEAR[Math.max(1, Math.min(8, Math.round(a.gear)))] ?? 60), rpm = directo > 5200 && directo < 13200 && v > 8 ? directo : a.rpm;
      // con alguien a bordo, los de afuera se oyen por encima del casco: más lejos
      const lejos = !ob && o.aBordo >= 0 ? d + 9 : d;
      buf.set([a.idx, Math.min(12900, rpm), a.throttle, Math.max(-1, Math.min(1, a.ers / 350)), a.gear, v, lejos, pan, atras, ob, a.timbre ?? 0, a.slip, nivel, a.limitador ? 1 : 0], i); i += CAMPOS;
    }
    this.nodo.port.postMessage({ t: 'autos', n: lista.length, d: buf, corte: o.corte ?? false }, [buf.buffer]); this.callado = nivel <= 0;
  }
  callar(): void { if (!this.callado) { this.callado = true; this.nodo?.port.postMessage({ t: 'callar' }); } }
  fin(): void { this.nodo?.port.postMessage({ t: 'fin' }); this.nodo?.disconnect(); this.nodo = null; this.listo = false; }
}
