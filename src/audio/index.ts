/**
 * Todo el sonido del juego. La interfaz sólo conoce `src/app/audio.ts`, que carga esto con el primer gesto del jugador.
 * Cómo se usa y cómo se rehace cada parte: src/audio/README.md.
 */
import { CarreraSonora, type SesionSonora, type VistaSonora } from './carrera';
import { Efectos } from './efectos';
import { Mezcla } from './mezcla';
import { Motores } from './motores';
import { Musica, type Escena } from './musica';
import { Radio, type Pedido } from './radio';
import type { AutoSonoro, Oyente, Volumenes } from './tipos';
export type { SesionSonora, VistaSonora } from './carrera';
export type { AutoSonoro, Oyente } from './tipos';

/** sonidos de interfaz → efecto y nivel. Son golpes de plástico, metal y papel: nada de campanitas en cada clic. */
const UI: Record<string, [string, number, number?]> = {
  tap: ['ui.toque', 0.5], tab: ['ui.solapa', 0.42], toggle: ['ui.llave', 0.5], back: ['ui.toque', 0.42, 0.86], hover: ['', 0], confirm: ['ui.confirma', 0.62], cash: ['ui.plata', 0.55], notify: ['ui.aviso', 0.5], alert: ['ui.alerta', 0.55], error: ['ui.error', 0.55],
  paper: ['ui.papel', 0.55], signature: ['ui.firma', 0.6], sealTick: ['ui.precinto', 0.4], sealLock: ['ui.traba', 0.8], sealRelease: ['ui.suelta', 0.55], advanceDay: ['ui.dia', 0.5],
};

export class AudioDirector {
  readonly m: Mezcla; readonly motores: Motores; readonly efectos: Efectos; readonly radio: Radio; private pista: Musica; private carrera: CarreraSonora | null = null; private vista: VistaSonora | null = null; private escena: Escena = 'none'; private oculta = false; private lista: Promise<void> | null = null;
  /** segundos simulados por segundo real, del último cuadro */ velocidad = 0;
  constructor() { this.m = new Mezcla(); this.motores = new Motores(this.m); this.efectos = new Efectos(this.m); this.radio = new Radio(this.m); this.pista = new Musica(this.m); }

  /** desde un gesto del jugador; se puede llamar varias veces */
  init(): Promise<void> {
    return (this.lista ??= (async () => {
      void this.m.ctx.resume(); await this.m.cargarIndice(); await this.efectos.precargar(/^ui\./);
      document.addEventListener('visibilitychange', this.alOcultar); addEventListener('pointerdown', this.despierta, true); addEventListener('keydown', this.despierta, true);
      // Safari corta el contexto con una llamada o un cambio de auriculares
      this.m.ctx.onstatechange = () => { if (this.m.ctx.state !== 'running' && !this.oculta && !document.hidden) void this.m.ctx.resume().catch(() => undefined); };
    })());
  }
  private despierta = (): void => { if (this.m.ctx.state !== 'running' && !document.hidden) void this.m.ctx.resume().catch(() => undefined); };
  private alOcultar = (): void => { this.oculta = document.hidden; if (document.hidden) void this.m.ctx.suspend(); else void this.m.ctx.resume(); };
  suspend(): void { void this.m.ctx.suspend(); } resume(): void { void this.m.ctx.resume(); }

  setVolumes(v: Partial<Volumenes>): void { this.m.volumenes(v); }
  get mute(): boolean { return this.m.mute; } set mute(x: boolean) { this.m.mute = x; if (x) this.radio.callar(); }

  ui(n: string): void { const u = UI[n] ?? UI.tap!; if (u[0]) this.efectos.tocar(u[0], { g: u[1], tono: (u[2] ?? 1) * (0.97 + Math.random() * 0.06) }); }
  music(e: Escena): void { this.escena = e; if (!this.carrera) this.pista.poner(e); }
  playMusic(id: string | null, fadeS = 2): void { void this.pista.tocar(id, fadeS); }

  sfx(n: string, o: { gain?: number; pan?: number } = {}): void { this.efectos.tocar(n, { g: o.gain ?? 1, pan: o.pan ?? 0 }); }
  crowd(nivel: number): void { this.efectos.lazo('publico', nivel); }
  weather(w: { rain: number; wind: number }): void { this.efectos.lazo('lluvia', w.rain); this.efectos.lazo('viento', w.wind); }
  /** para quien quiera manejar los motores a mano (escenas sueltas, el garaje) */
  raceFrame(o: Oyente, autos: AutoSonoro[], nivel = 1): void { this.motores.cuadro(o, autos, nivel); }
  /** frases sueltas del guion: `say({ papel: 'ing', claves: ['radio'] })` */
  say(p: Pedido): Promise<boolean> { return this.radio.decir(p); }

  /** la sesión en vivo empieza a sonar; null la apaga y vuelve la música de la pantalla */
  session(s: SesionSonora | null): void {
    this.carrera?.fin(); this.carrera = null; this.velocidad = 0; if (!s) { this.pista.poner(this.escena); return; }
    this.pista.poner('none'); void this.motores.cargar(); void this.efectos.precargar(/^(?!ui\.)/); void this.m.paquete('voz/dir.pak');
    const c = (this.carrera = new CarreraSonora(this, s)); if (this.vista) c.conVista(this.vista); c.usarExactas(DEVOLUCION); for (const p of new Set([...c.voces.ing, ...c.voces.pil.values(), c.voces.muro])) void this.m.paquete(`voz/${p}.pak`); void this.m.paquete('voz/rel.pak');
  }
  escenaCarrera(e: Escena): void { if (this.carrera) this.pista.poner(e); }
  /** la vista 3D pasa a mandar la posición del que escucha; null vuelve al micrófono del mapa 2D */
  view(v: VistaSonora | null): void { this.vista = v; this.carrera?.conVista(v); }
  stopRace(): void { this.session(null); }

  /** parada en boxes: gatos, cuatro pistolas, caída y salida, en el tiempo real de una parada */
  parada(v: number): void {
    const t = this.efectos, k = Math.max(1, Math.min(2, v)); t.tocar('gato', { g: 0.6, en: 0.05 }); [0.22, 0.27, 0.3, 0.36].forEach((x, i) => t.tocar('pistola', { g: 0.5, en: x / k, pan: i % 2 ? 0.45 : -0.45, tono: 0.95 + 0.04 * i })); [1.35, 1.42, 1.5, 1.57].forEach((x, i) => t.tocar('pistola', { g: 0.55, en: x / k, pan: i % 2 ? 0.45 : -0.45, tono: 1.02 + 0.03 * i })); t.tocar('baja', { g: 0.75, en: 2.1 / k });
  }
  susto(k = 1): void { this.efectos.tocar('susto', { g: 0.7 * k, bus: 'ambience', en: 0.12 }); }

  dispose(): void { this.session(null); this.motores.fin(); document.removeEventListener('visibilitychange', this.alOcultar); removeEventListener('pointerdown', this.despierta, true); removeEventListener('keydown', this.despierta, true); void this.m.ctx.close(); }
}
/** devoluciones del piloto en las prácticas: mismo texto que en pantalla (src/ui/screens/carrera/textos.ts) y en el guion */
const DEVOLUCION: Record<string, string> = {
  'fb.vague': 'No sé bien qué decirte. Necesito más vueltas.', 'fb.understeer.fast': 'En las rápidas no dobla: la trompa se va para afuera.', 'fb.understeer.slow': 'En las lentas le cuesta meter la trompa.', 'fb.oversteer.fast': 'La cola está nerviosa en las rápidas. No me puedo confiar.', 'fb.oversteer.exit': 'Al salir de las lentas se me va la cola.', 'fb.topspeed.low': 'Nos falta punta. En la recta me comen.',
  'fb.grip.fast.low': 'Le falta agarre en las curvas rápidas.', 'fb.bounce.straight': 'Rebota mucho al final de la recta. Me cuesta ver el punto de frenada.', 'fb.floor.high': 'El auto está alto, le falta apoyo del piso.', 'fb.kerbs.harsh': 'Está muy duro. En los pianos me sacude entero.', 'fb.platform.lazy': 'Se mueve mucho, tarda en apoyarse.', 'fb.traction.poor': 'No tracciona. Patina cada vez que acelero.', 'fb.brakes.frontLock': 'Bloqueo adelante en las frenadas fuertes.', 'fb.brakes.rearLock': 'Se me bloquea atrás al frenar.',
  'fb.temps.high': 'Está recalentando. Hay que abrir más.', 'fb.cooling.open': 'De temperatura vamos sobrados. Se puede cerrar y ganar punta.', 'fb.great': 'Está perfecto. No toques nada.', 'fb.good': 'Está bien, cerca de lo que quiero.', 'fb.ok': 'Se puede manejar, pero hay más.',
};

export const audio = new AudioDirector();
if (import.meta.env.DEV) Object.assign(window, { audioDirector: audio });
