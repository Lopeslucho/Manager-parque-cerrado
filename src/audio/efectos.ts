/** Efectos cortos (un solo paquete) y ambientes en bucle. Todo sale de tools/audio/efectos.py: síntesis propia, sin grabaciones ajenas. */
import type { Mezcla } from './mezcla';
import type { Bus } from './tipos';

export class Efectos {
  private lazos = new Map<string, { g: GainNode; src: AudioBufferSourceNode | null; quiere: number }>(); private vivos = 0;
  constructor(private m: Mezcla) {}
  async precargar(filtro: RegExp): Promise<void> { const fx = this.m.indice?.fx; if (!fx) return; await Promise.all(Object.keys(fx).filter((k) => filtro.test(k)).map((k) => this.m.clip('efectos.pak', fx[k]!))); }
  /** variantes: «pistola#1», «pistola#2»… se eligen al azar */
  private clave(n: string): string | null { const fx = this.m.indice?.fx; if (!fx) return null; if (fx[n]) return n; let k = 0; while (fx[`${n}#${k + 1}`]) k++; return k ? `${n}#${1 + Math.floor(Math.random() * k)}` : null; }
  tiene(n: string): boolean { return this.clave(n) !== null; }
  tocar(n: string, o: { g?: number; pan?: number; tono?: number; en?: number; bus?: Bus; sala?: number } = {}): void {
    const k = this.clave(n), c = this.m.ctx; if (!k || c.state !== 'running' || this.vivos > 28) return; const pedido = performance.now();
    void this.m.clip('efectos.pak', this.m.indice!.fx[k]!).then((b) => {
      if (!b || performance.now() - pedido > 400) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = o.tono ?? 1; g.gain.value = o.g ?? 1; let u: AudioNode = s.connect(g);
      if (o.pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); u = u.connect(p); } u.connect(this.m.bus[o.bus ?? 'sfx']); if (o.sala) { const r = c.createGain(); r.gain.value = o.sala; g.connect(r).connect(this.m.reverb); }
      this.vivos++; s.onended = () => { this.vivos--; g.disconnect(); }; s.start(c.currentTime + (o.en ?? 0));
    });
  }
  /** nivel 0-1 de un ambiente; se carga la primera vez que hace falta y se suelta al apagarse */
  lazo(n: string, nivel: number, s = 0.8, bus: Bus = 'ambience'): void {
    const c = this.m.ctx; let l = this.lazos.get(n);
    if (!l) { if (nivel < 0.004) return; const info = this.m.indice?.lazos[n]; if (!info) return; const g = c.createGain(); g.gain.value = 0; g.connect(this.m.bus[bus]); l = { g, src: null, quiere: nivel }; this.lazos.set(n, l); const yo = l; void this.m.archivo(info.f).then((b) => { if (!b || this.lazos.get(n) !== yo) return; const x = (yo.src = c.createBufferSource()); x.buffer = b; x.loop = true; x.connect(yo.g); x.start(0, Math.random() * b.duration); yo.g.gain.setTargetAtTime(yo.quiere, c.currentTime, s / 3); }); return; }
    if (Math.abs(l.quiere - nivel) < 0.004) return; l.quiere = nivel; if (l.src) l.g.gain.setTargetAtTime(nivel, c.currentTime, s / 3);
    if (nivel < 0.004) { const yo = l; setTimeout(() => { if (yo.quiere < 0.004 && this.lazos.get(n) === yo) { yo.src?.stop(); yo.g.disconnect(); this.lazos.delete(n); } }, s * 2200); }
  }
  apagar(s = 0.6): void { for (const n of [...this.lazos.keys()]) this.lazo(n, 0, s); }
}
