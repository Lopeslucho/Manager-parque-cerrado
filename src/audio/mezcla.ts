/** Mesa de mezcla: buses con volumen propio, baja de música y motores cuando hablan, reverberación de circuito y limitador final. */
import type { Bus, Indice, Trozo, Volumenes } from './tipos';

export const ruta = (p: string): string => `${import.meta.env.BASE_URL}audio/${p}`;
const BUSES: Bus[] = ['music', 'sfx', 'engines', 'radio', 'voice', 'ambience'];
/** el oído es logarítmico: a mitad de recorrido tiene que sonar como la mitad */
const curva = (v: number): number => (v <= 0 ? 0 : v ** 1.7);

export class Mezcla {
  readonly ctx: AudioContext; readonly bus = {} as Record<Bus, GainNode>; readonly reverb: GainNode; /** último nodo, para medir */ readonly salida: GainNode;
  private vol = {} as Record<Bus, GainNode>; private baja = {} as Record<Bus, GainNode>; private maestro: GainNode; private callado = false; private general = 0.8;
  private paquetes = new Map<string, Promise<ArrayBuffer | null>>(); private clips = new Map<string, Promise<AudioBuffer | null>>(); indice: Indice | null = null;

  constructor() {
    const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    this.maestro = c.createGain();
    // compresor suave para la mezcla y limitador duro al final: 22 motores juntos nunca recortan
    const pega = c.createDynamicsCompressor(); pega.threshold.value = -16; pega.ratio.value = 2.2; pega.knee.value = 14; pega.attack.value = 0.018; pega.release.value = 0.22;
    const tope = c.createDynamicsCompressor(); tope.threshold.value = -3.5; tope.ratio.value = 20; tope.knee.value = 1; tope.attack.value = 0.001; tope.release.value = 0.08;
    const sal = c.createGain(); sal.gain.value = 0.82;
    this.maestro.connect(pega).connect(tope).connect(sal).connect(c.destination); this.salida = sal;
    for (const b of BUSES) { const e = c.createGain(), v = c.createGain(), d = c.createGain(); e.connect(v).connect(d).connect(this.maestro); this.bus[b] = e; this.vol[b] = v; this.baja[b] = d; }
    const conv = c.createConvolver(); conv.normalize = false; conv.buffer = this.impulso(1.7, 0.42);
    const pre = c.createGain(); pre.gain.value = 0.55; this.reverb = c.createGain(); this.reverb.connect(conv).connect(pre).connect(this.vol.engines);
  }
  /** Circuito al aire libre: tres rebotes de muros y tribunas, y una cola difusa que se apaga antes en los agudos. */
  private impulso(seg: number, cuerpo: number): AudioBuffer {
    const sr = this.ctx.sampleRate, n = Math.round(sr * seg), b = this.ctx.createBuffer(2, n, sr); let r = 20260301;
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k); let lp = 0;
      for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; const t = i / sr, a = 1 - Math.exp((-2 * Math.PI * (5200 * Math.exp(-t * 2.6) + 500)) / sr); lp += ((r / 1073741823.5 - 1) - lp) * a; d[i] = lp * Math.exp(-t * 3.9) * Math.min(1, t / 0.03) * 0.055 * cuerpo * 2; }
      for (const [ms, g] of [[31 + k * 7, 0.3], [58 - k * 9, 0.2], [97 + k * 13, 0.13]] as const) { const o = Math.round((ms / 1000) * sr); for (let j = 0; j < 40; j++) if (o + j < n) d[o + j]! += g * 0.35 * Math.exp(-j / 9); }
    }
    return b;
  }
  volumenes(v: Partial<Volumenes>): void {
    const t = this.ctx.currentTime; if (v.master !== undefined) { this.general = v.master; this.aplicar(); }
    for (const b of BUSES) if (v[b] !== undefined) this.vol[b].gain.setTargetAtTime(curva(v[b]!) * (b === 'music' ? 0.8 : 1), t, 0.03);
  }
  set mute(m: boolean) { this.callado = m; this.aplicar(); } get mute(): boolean { return this.callado; }
  private aplicar(): void { this.maestro.gain.setTargetAtTime(this.callado ? 0 : curva(this.general), this.ctx.currentTime, 0.03); }
  /** baja un bus a `g` (1 = normal) en `s` segundos */
  agachar(b: Bus, g: number, s = 0.12): void { this.baja[b].gain.setTargetAtTime(g, this.ctx.currentTime, s); }

  async leer(p: string): Promise<ArrayBuffer | null> { try { const r = await fetch(ruta(p)); if (!r.ok || /html/.test(r.headers.get('content-type') ?? '')) return null; return await r.arrayBuffer(); } catch { return null; } }
  /** sin índice el juego sigue: quedan motores, ambiente sintético y el sintetizador mínimo de la interfaz */
  async cargarIndice(): Promise<void> { const b = await this.leer('indice.json'); if (b) try { this.indice = JSON.parse(new TextDecoder().decode(b)) as Indice; } catch { console.warn('audio: índice ilegible'); } }
  async archivo(p: string): Promise<AudioBuffer | null> { const b = await this.leer(p); if (!b) return null; try { return await this.ctx.decodeAudioData(b); } catch { return null; } }
  paquete(p: string): Promise<ArrayBuffer | null> { let q = this.paquetes.get(p); if (!q) { q = this.leer(p).then((b) => { if (!b) this.paquetes.delete(p); return b; }); this.paquetes.set(p, q); } return q; }
  /** un clip suelto dentro de un paquete; se decodifica al usarlo y quedan en memoria los últimos 160 */
  clip(p: string, t: Trozo): Promise<AudioBuffer | null> {
    const k = `${p}:${t[0]}`; let q = this.clips.get(k);
    if (q) { this.clips.delete(k); this.clips.set(k, q); return q; }
    q = this.paquete(p).then((b) => (b ? this.ctx.decodeAudioData(b.slice(t[0], t[0] + t[1])) : null)).catch(() => null); this.clips.set(k, q);
    if (this.clips.size > 160) this.clips.delete(this.clips.keys().next().value!);
    return q;
  }
}
