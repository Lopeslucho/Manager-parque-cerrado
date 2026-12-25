/** Música: una pista por vez, en bucle exacto, con fundido cruzado. En la gestión se turnan pistas tranquilas con silencio en el medio. */
import type { Mezcla } from './mezcla';

export type Escena = 'title' | 'factory' | 'paddock' | 'race' | 'podium' | 'defeat' | 'none';
const LISTA: Record<Escena, string[]> = { title: ['titulo'], factory: ['fabrica1', 'fabrica2', 'fabrica3'], paddock: ['previa'], race: ['tension'], podium: ['podio'], defeat: ['derrota'], none: [] };
interface Pista { id: string; g: GainNode; src: AudioBufferSourceNode }

export class Musica {
  private ahora: Pista | null = null; private escena: Escena = 'none'; private turno = 0; private reloj = 0; private orden = 0;
  constructor(private m: Mezcla) {}
  poner(e: Escena): void { if (e === this.escena) return; this.escena = e; clearTimeout(this.reloj); const l = LISTA[e]; if (!l.length) { void this.tocar(null, 2.5); return; } if (e === 'factory') { if (this.ahora && l.includes(this.ahora.id)) return; void this.gestion(); } else void this.tocar(l[0]!, e === 'podium' ? 0.3 : 2.5); }
  /** cada pista suena unas vueltas y deja uno o dos minutos de silencio: son muchas horas de oficina */
  private async gestion(): Promise<void> {
    const l = LISTA.factory, id = l[this.turno++ % l.length]!; await this.tocar(id, 3); const seg = this.m.indice?.musica[id]?.seg ?? 120;
    this.reloj = window.setTimeout(() => { if (this.escena !== 'factory') return; void this.tocar(null, 7); this.reloj = window.setTimeout(() => { if (this.escena === 'factory') void this.gestion(); }, 70_000 + Math.random() * 60_000); }, seg * 2 * 1000);
  }
  async tocar(id: string | null, fundido = 2): Promise<void> {
    const n = ++this.orden, c = this.m.ctx, info = id ? this.m.indice?.musica[id] : null; if (id && this.ahora?.id === id) return;
    const b = info ? await this.m.archivo(info.f) : null; if (n !== this.orden) return; const v = this.ahora; this.ahora = null;
    if (v) { v.g.gain.cancelScheduledValues(c.currentTime); v.g.gain.setTargetAtTime(0, c.currentTime, fundido / 4); v.src.stop(c.currentTime + fundido * 1.6); }
    if (!b || !id) return; const src = c.createBufferSource(), g = c.createGain(); src.buffer = b; src.loop = info!.lazo; g.gain.value = 0; src.connect(g).connect(this.m.bus.music); g.gain.setTargetAtTime(1, c.currentTime, fundido / 4); src.start(); this.ahora = { id, g, src };
  }
  get id(): string | null { return this.ahora?.id ?? null; }
}
