/**
 * Radio hablada: cola con prioridades, voces por persona y la cadena de un equipo de F1 (micrófono de casco, banda angosta, compresión
 * dura, saturación, pitido de apertura y cierre, soplido mientras el canal está abierto). Al hablar bajan música, motores y ambiente.
 */
import type { Mezcla } from './mezcla';
import type { Papel } from './frases';
import type { Persona } from './tipos';

export interface Pedido { papel: Papel; claves: string[]; persona?: Persona; /** 1 charla, 2 tu auto, 3 orden o aviso, 4 bandera o choque */ peso?: number; /** segundos que sigue valiendo */ vale?: number; ganas?: number }
interface EnCola extends Required<Omit<Pedido, 'persona'>> { persona: Persona; id: number; nace: number; fin: (dicho: boolean) => void }
const RESPALDO: Record<Papel, Persona[]> = { ing: ['ing1', 'ing2', 'ing3'], pil: ['pil1', 'pil2', 'pil3', 'pil4'], dir: ['dir'], rel: ['rel'], muro: ['ing3', 'ing2', 'ing1'] };

export class Radio {
  private cola: EnCola[] = []; private n = 0; private hablando: { p: EnCola; cortar: () => void } | null = null; private entrada: Record<'radio' | 'piloto' | 'limpio', GainNode>; private soplido: GainNode; private motorFondo: GainNode; private ultima = new Map<string, number>();
  /** para subtítulos o pruebas */ alHablar: ((p: { persona: Persona; claves: string[] } | null) => void) | null = null; hechas = 0;
  constructor(private m: Mezcla) {
    this.entrada = { radio: this.cadena(330, 3400, 2.6, 0.56), piloto: this.cadena(420, 3000, 4.2, 0.53), limpio: m.ctx.createGain() };
    // el relator sale por la transmisión, no por la radio: sólo compresión
    const k = m.ctx.createDynamicsCompressor(); k.threshold.value = -20; k.ratio.value = 3; const hp = m.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110; this.entrada.limpio.connect(hp).connect(k).connect(m.bus.voice);
    this.soplido = this.lazo(this.ruidoBlanco(), 1500, 0.55, m.bus.radio); this.motorFondo = this.lazo(this.fondoCasco(), 900, 0.4, this.entrada.piloto);
  }
  private cadena(lo: number, hi: number, empuje: number, sal: number): GainNode {
    const c = this.m.ctx, e = c.createGain(); let u: AudioNode = e; const pega = (n: AudioNode): void => { u.connect(n); u = n; };
    for (const q of [0.6, 0.9]) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = lo; f.Q.value = q; pega(f); }
    const pres = c.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 1900; pres.Q.value = 0.9; pres.gain.value = 6; pega(pres);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -30; comp.ratio.value = 7; comp.attack.value = 0.004; comp.release.value = 0.12; pega(comp);
    const g = c.createGain(); g.gain.value = empuje; pega(g);
    const s = c.createWaveShaper(), k = new Float32Array(1025); for (let i = 0; i <= 1024; i++) { const x = i / 512 - 1; k[i] = Math.tanh(x * 1.7 + 0.12) * 0.62 - 0.074; } s.curve = k; s.oversample = '2x'; pega(s);
    for (const q of [0.7, 1.0]) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hi; f.Q.value = q; pega(f); }
    const o = c.createGain(); o.gain.value = sal; pega(o); u.connect(this.m.bus.radio); return e;
  }
  private ruidoBlanco(): AudioBuffer { const c = this.m.ctx, n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let r = 99; for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; d[i] = r / 1073741823.5 - 1; } return b; }
  /** motor grave que se cuela por el micrófono del casco */
  private fondoCasco(): AudioBuffer {
    const c = this.m.ctx, n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let r = 7, lp = 0;
    for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; lp += (r / 1073741823.5 - 1 - lp) * 0.2; const t = i / c.sampleRate; d[i] = lp * 0.5 + 0.16 * Math.sin(2 * Math.PI * 540 * t + 0.5 * Math.sin(2 * Math.PI * 7 * t)) + 0.1 * Math.sin(2 * Math.PI * 810 * t) + 0.08 * Math.sin(2 * Math.PI * 270 * t); }
    return b;
  }
  private lazo(b: AudioBuffer, f: number, q: number, a: AudioNode): GainNode { const c = this.m.ctx, s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = 0; s.connect(bp).connect(g).connect(a); s.start(); return g; }

  tiene(papel: Papel, clave: string, p?: Persona): boolean { return !!this.elige(papel, clave, p); }
  /** persona pedida, y si no grabó esa frase, otra del mismo papel */
  private elige(papel: Papel, clave: string, p?: Persona): { p: Persona; claves: string[] } | null {
    const v = this.m.indice?.voz; if (!v) return null; const pre = papel === 'muro' ? 'muro.' : '';
    for (const q of [...(p ? [p] : []), ...RESPALDO[papel]]) { const o = v[q]; if (!o) continue; if (clave.includes('#') && o[`${pre}${clave}`]) return { p: q, claves: [`${pre}${clave}`] }; const c: string[] = [], base = clave.split('#')[0]!; for (let i = 1; o[`${pre}${base}#${i}`]; i++) c.push(`${pre}${base}#${i}`); if (c.length) return { p: q, claves: c }; }
    return null;
  }
  /** variante distinta de la última vez */
  private variante(c: string[]): string { if (c.length === 1) return c[0]!; const k = c[0]!, u = this.ultima.get(k) ?? -1; let i = Math.floor(Math.random() * c.length); if (i === u) i = (i + 1) % c.length; this.ultima.set(k, i); return c[i]!; }

  /** pone algo en la cola; la promesa dice si llegó a oírse */
  decir(p: Pedido): Promise<boolean> {
    return new Promise((fin) => {
      const uno = p.claves.map((k) => this.elige(p.papel, k, p.persona)).find((x) => x); if (!uno || this.m.mute || this.m.ctx.state !== 'running') { fin(false); return; }
      const e: EnCola = { papel: p.papel, claves: p.claves, persona: uno.p, peso: p.peso ?? 2, vale: p.vale ?? 7, ganas: p.ganas ?? 1, id: ++this.n, nace: performance.now(), fin };
      this.cola.push(e); this.cola.sort((a, b) => b.peso - a.peso || a.id - b.id); while (this.cola.length > 4) this.cola.pop()!.fin(false);
      // una bandera roja no espera a que termine una charla
      if (this.hablando && e.peso >= 4 && this.hablando.p.peso <= 2) this.hablando.cortar(); else void this.sigue();
    });
  }
  callar(): void { for (const x of this.cola) x.fin(false); this.cola = []; this.hablando?.cortar(); }
  private ocupado = false;
  private async sigue(): Promise<void> {
    if (this.ocupado) return; this.ocupado = true;
    try { for (let e = this.cola.shift(); e; e = this.cola.shift()) { if ((performance.now() - e.nace) / 1000 > e.vale) { e.fin(false); continue; } let ok = false; try { ok = await this.habla(e); } catch (x) { console.warn('radio:', x); } e.fin(ok); } } finally { this.ocupado = false; }
  }
  private async habla(e: EnCola): Promise<boolean> {
    const c = this.m.ctx, partes = e.claves.map((k) => this.elige(e.papel, k, e.persona)).filter((x) => x !== null).filter((x) => x.p === e.persona), bufs = (await Promise.all(partes.map((x) => { const k = this.variante(x.claves); return this.m.clip(`voz/${x.p}.pak`, this.m.indice!.voz[x.p]![k]!); }))).filter((b) => b !== null);
    if (!bufs.length) return false;
    const limpio = e.papel === 'rel', pil = e.papel === 'pil', dest = limpio ? this.entrada.limpio : pil ? this.entrada.piloto : this.entrada.radio, g = c.createGain(); g.gain.value = e.ganas; g.connect(dest);
    let t = c.currentTime + 0.05; const t0 = t, src: AudioBufferSourceNode[] = [];
    if (!limpio) { this.pip(t, e.papel === 'dir' ? 'dir' : 'abre'); t += e.papel === 'dir' ? 0.42 : 0.15; }
    const s0 = t; bufs.forEach((b, i) => { const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); src.push(s); t += b.duration + (i < bufs.length - 1 ? 0.1 + Math.random() * 0.1 : 0); });
    if (!limpio) { this.soplido.gain.setTargetAtTime(0.017, t0, 0.01); this.soplido.gain.setTargetAtTime(0, t + 0.06, 0.012); if (pil) { this.motorFondo.gain.setTargetAtTime(0.05, s0, 0.02); this.motorFondo.gain.setTargetAtTime(0, t + 0.04, 0.02); } this.pip(t + 0.07, 'cierra'); }
    this.agacha(true, limpio); this.alHablar?.({ persona: e.persona, claves: e.claves }); this.hechas++;
    await new Promise<void>((ok) => {
      const id = setTimeout(ok, (t - c.currentTime + 0.16) * 1000);
      this.hablando = { p: e, cortar: () => { clearTimeout(id); const x = c.currentTime; g.gain.setTargetAtTime(0, x, 0.02); for (const s of src) try { s.stop(x + 0.12); } catch { /* ya terminó */ } for (const l of [this.soplido, this.motorFondo]) { l.gain.cancelScheduledValues(x); l.gain.setTargetAtTime(0, x, 0.02); } setTimeout(ok, 150); } };
    });
    this.hablando = null; this.alHablar?.(null); if (!this.cola.length) this.agacha(false, limpio); setTimeout(() => g.disconnect(), 300);
    if (this.cola.length) await new Promise((r) => setTimeout(r, 260));
    return true;
  }
  private agacha(si: boolean, limpio: boolean): void { const s = si ? 0.06 : 0.35; this.m.agachar('music', si ? 0.28 : 1, s); this.m.agachar('engines', si ? (limpio ? 0.62 : 0.42) : 1, s); this.m.agachar('ambience', si ? 0.5 : 1, s); }
  /** pitido corto de apertura y golpe seco al soltar el botón */
  private pip(t: number, q: 'abre' | 'cierra' | 'dir'): void {
    const c = this.m.ctx, tono = (f: number, a: number, d: number, g: number): void => { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = f; v.gain.setValueAtTime(0, a); v.gain.linearRampToValueAtTime(g, a + 0.004); v.gain.setValueAtTime(g, a + d - 0.006); v.gain.linearRampToValueAtTime(0, a + d); o.connect(v).connect(this.m.bus.radio); o.start(a); o.stop(a + d + 0.01); };
    if (q === 'dir') { tono(740, t, 0.12, 0.1); tono(988, t + 0.15, 0.17, 0.1); } else if (q === 'abre') tono(1320, t, 0.07, 0.06); else tono(980, t, 0.045, 0.035);
  }
}
