/**
 * Puente con el AudioDirector (src/audio/index.ts). La interfaz sólo conoce este archivo.
 * Si el director todavía no está o falla, los sonidos del kit salen de un sintetizador mínimo propio.
 */
import type { SesionSonora, VistaSonora } from '../audio/carrera';
import { usePrefs } from './prefs';
import { useRouter } from './router';

export type UiSound = 'tap' | 'tab' | 'sealTick' | 'sealLock' | 'sealRelease' | 'advanceDay' | 'notify' | 'error' | 'paper' | 'cash' | 'confirm' | 'back' | 'hover' | 'toggle' | 'signature' | 'alert';
export type MusicScene = 'title' | 'factory' | 'paddock' | 'race' | 'podium' | 'defeat' | 'none';
export interface AudioDirectorLike {
  init(): Promise<void>;
  setVolumes(v: Partial<Record<'master' | 'music' | 'sfx' | 'engines' | 'radio' | 'voice' | 'ambience', number>>): void;
  mute: boolean; suspend(): void; resume(): void;
  ui(name: string): void; music(scene: MusicScene): void;
  playMusic?(id: string | null, fadeS?: number): void;
  session(s: SesionSonora | null): void; view(v: VistaSonora | null): void;
}

const mods = import.meta.glob<{ audio?: AudioDirectorLike }>('../audio/index.ts');
let director: AudioDirectorLike | null = null;
let started = false, scene: MusicScene = 'none';
let ctx: AudioContext | null = null;
let sesion: SesionSonora | null = null, vista: VistaSonora | null = null;

const loadDirector = async (): Promise<void> => {
  const load = mods['../audio/index.ts'];
  if (!load) return;
  try {
    const a = (await load()).audio;
    if (!a) return;
    await a.init();
    director = a;
    syncVolumes();
    a.music(scene); if (vista) a.view(vista); if (sesion) a.session(sesion);
  } catch (e) { console.warn('audio: sigue el sintetizador mínimo', e); }
};
const syncVolumes = (): void => {
  if (!director) return;
  const p = usePrefs.getState();
  director.mute = p.mute;
  director.setVolumes({ master: p.master, music: p.music, sfx: p.sfx, engines: p.engines, radio: p.radio, voice: p.voice, ambience: p.ambience });
};

/** Se cuelga del primer gesto: los navegadores no dejan sonar antes. */
export const initAudio = (): void => {
  const go = (): void => {
    if (started) return;
    started = true;
    removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true);
    void loadDirector();
  };
  addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
  usePrefs.subscribe(syncVolumes);
  // la música sigue a la pantalla: título, oficina y fin de semana de carrera. En la sesión en vivo mandan los motores.
  const lugar = (p: string): void => { const m = ESCENA[p] ?? 'factory'; if (m !== 'none' || !sesion) music(m); };
  lugar(useRouter.getState().screen); useRouter.subscribe((a, b) => { if (a.screen !== b.screen) lugar(a.screen); });
};
const ESCENA: Record<string, MusicScene> = { titulo: 'title', nueva: 'title', cargar: 'title', creditos: 'title', desafios: 'title', finde: 'paddock', carrera: 'none' };

/** La sesión en vivo empieza a sonar (motores, ambiente, efectos y radio hablada). Pasarle el `Vivo`; null al salir. */
export const raceAudio = (s: SesionSonora | null): void => { sesion = s; try { director?.session(s); } catch (e) { console.warn('audio de carrera:', e); } };
/** La vista 3D (`RaceView`) manda desde dónde se escucha; null vuelve al micrófono del mapa 2D. */
export const raceView = (v: VistaSonora | null): void => { vista = v; try { director?.view(v); } catch (e) { console.warn('audio de la vista:', e); } };
export const getAudio = (): AudioDirectorLike | null => director;
export const music = (s: MusicScene): void => { if (scene === s) return; scene = s; try { director?.music(s); } catch { /* nada */ } };

export const sfx = (name: UiSound): void => {
  if (usePrefs.getState().mute || !started) return;
  try { if (director) director.ui(name); else synth(name); } catch { /* el sonido nunca frena la interfaz */ }
};

/** Golpes cortos de plástico y metal con ruido filtrado: alcanza hasta que carga el director. */
const synth = (name: UiSound): void => {
  if (name === 'hover') return;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  const p = usePrefs.getState(), t = ctx.currentTime, out = ctx.createGain();
  out.gain.value = p.master * p.sfx * 0.5; out.connect(ctx.destination);
  const click = (at: number, f: number, dur: number, g: number, q = 3): void => {
    const n = Math.floor(ctx!.sampleRate * dur), buf = ctx!.createBuffer(1, n, ctx!.sampleRate), d = buf.getChannelData(0);
    let r = 7 + Math.round(f);
    for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; d[i] = ((r / 1073741823.5) - 1) * (1 - i / n) ** 3; }
    const src = ctx!.createBufferSource(), bp = ctx!.createBiquadFilter(), a = ctx!.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; a.gain.value = g;
    src.connect(bp).connect(a).connect(out); src.start(t + at);
  };
  const tone = (at: number, f: number, dur: number, g: number): void => {
    const o = ctx!.createOscillator(), a = ctx!.createGain();
    o.type = 'triangle'; o.frequency.value = f; a.gain.setValueAtTime(0, t + at); a.gain.linearRampToValueAtTime(g, t + at + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
    o.connect(a).connect(out); o.start(t + at); o.stop(t + at + dur + 0.02);
  };
  switch (name) {
    case 'sealTick': click(0, 3400, 0.018, 0.9, 5); break;
    case 'sealLock': case 'signature': click(0, 1500, 0.05, 1.6, 2); click(0.045, 420, 0.12, 2.4, 1.2); tone(0.045, 92, 0.16, 0.5); break;
    case 'sealRelease': click(0, 2200, 0.04, 0.6); click(0.05, 1800, 0.04, 0.4); break;
    case 'advanceDay': click(0, 900, 0.03, 0.7, 2); break;
    case 'notify': tone(0, 660, 0.12, 0.16); tone(0.09, 880, 0.18, 0.14); break;
    case 'error': case 'alert': tone(0, 196, 0.16, 0.3); tone(0.1, 165, 0.22, 0.3); break;
    case 'paper': click(0, 5200, 0.09, 0.35, 0.6); break;
    case 'cash': case 'confirm': click(0, 2600, 0.03, 0.8); tone(0.03, 520, 0.14, 0.14); break;
    default: click(0, 1900, 0.014, 0.45, 2);
  }
};
