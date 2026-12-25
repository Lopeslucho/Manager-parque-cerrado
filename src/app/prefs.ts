/** Preferencias del aparato (no de la partida): gráficos, audio, accesibilidad. Viven en localStorage. */
import { create } from 'zustand';

export type Quality = 'auto' | 'low' | 'medium' | 'high' | 'ultra';
export type Medal = 'gold' | 'silver' | 'bronze';
export interface Prefs {
  quality: Quality; fpsCap: 0 | 30 | 60; showFps: boolean; cameraShake: number; motionBlur: boolean;
  mute: boolean; master: number; music: number; sfx: number; engines: number; radio: number; voice: number; ambience: number;
  text: 'normal' | 'grande' | 'enorme'; contrast: 'normal' | 'alto'; motion: 'auto' | 'menos'; tapSeal: boolean; colorSafe: boolean; subtitles: boolean;
  hotkeys: boolean; advanceSpeed: 1 | 2 | 3; cloud: boolean; lastSave?: string; seenTips: string[];
  /** medallas ganadas en los desafíos: quedan aunque se borre la partida */
  medals: Record<string, Medal>;
  /** la guía de la primera partida: pasos hechos y si se salteó */
  guia: { done: string[]; off: boolean };
  /** pantallas fijadas en el riel */
  pins: { screen: string; param?: string }[];
  /** cómo te llamaste la última vez, para no volver a escribirlo */
  me?: { name: string; nat: string; avatar: string; background: 'engineer' | 'exDriver' | 'business' | 'strategist' | 'journalist' };
}
export const DEFAULT_PREFS: Prefs = {
  quality: 'auto', fpsCap: 0, showFps: false, cameraShake: 0.6, motionBlur: false,
  mute: false, master: 0.8, music: 0.5, sfx: 0.8, engines: 0.8, radio: 0.9, voice: 0.9, ambience: 0.6,
  text: 'normal', contrast: 'normal', motion: 'auto', tapSeal: false, colorSafe: false, subtitles: true,
  hotkeys: true, advanceSpeed: 1, cloud: true, seenTips: [], medals: {}, pins: [], guia: { done: [], off: false },
};
const KEY = 'pc:prefs';
const read = (): Prefs => {
  try { return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>) }; } catch { return { ...DEFAULT_PREFS }; }
};
const reducedMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export const prefersLessMotion = (p: Prefs = usePrefs.getState()): boolean => p.motion === 'menos' || !!reducedMq?.matches;

const applyToDom = (p: Prefs): void => {
  const d = document.documentElement.dataset;
  d.letra = p.text; d.contraste = p.contrast;
  if (prefersLessMotion(p)) d.quieto = ''; else delete d.quieto;
  if (p.colorSafe) d.daltonico = ''; else delete d.daltonico;
};
export const usePrefs = create<Prefs & { set: (p: Partial<Prefs>) => void; reset: () => void }>()((set, get) => {
  const save = (): void => {
    const { set: _s, reset: _r, ...p } = get();
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* sin almacenamiento: valen por esta sesión */ }
    applyToDom(p);
  };
  return { ...read(), set: (p) => { set(p); save(); }, reset: () => { const { medals, me, pins, guia } = get(); set({ ...DEFAULT_PREFS, medals, me, pins, guia }); save(); } };
});
export const initPrefs = (): void => { applyToDom(usePrefs.getState()); reducedMq?.addEventListener('change', () => applyToDom(usePrefs.getState())); };
