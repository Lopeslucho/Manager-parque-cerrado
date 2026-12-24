/** Atajos globales. Una lista única: la misma que muestra la ayuda (tecla ?). */
import { useEffect } from 'react';
import { typing, useEvent } from '@ui/kit/cx';
import { usePrefs } from './prefs';

export interface Hotkey { k: string; label: string; group: 'Moverse' | 'Tiempo' | 'Pantalla'; run: (e: KeyboardEvent) => void; /** también al escribir en un campo */ always?: boolean }
const live = new Set<{ list: Hotkey[] }>();
export const hotkeyList = (): Hotkey[] => [...live].flatMap((x) => x.list);
const name = (e: KeyboardEvent): string => { const k = e.key === ' ' ? 'espacio' : e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase(); return `${e.metaKey || e.ctrlKey ? 'ctrl+' : ''}${e.altKey ? 'alt+' : ''}${k}`; };
let bound = false;
const bind = (): void => {
  if (bound) return;
  bound = true;
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.repeat || e.isComposing) return;
    const k = name(e), modal = document.querySelector('dialog[open]');
    for (const { list } of [...live].reverse()) for (const h of list) {
      if (h.k !== k || (!h.always && (typing(e.target) || modal || !usePrefs.getState().hotkeys))) continue;
      if (k === 'espacio' && (e.target as Element).closest?.('button, a, [role=button], input, select')) continue; // el espacio activa lo enfocado
      e.preventDefault(); h.run(e); return;
    }
  });
};
/** Atajos vivos mientras el componente está montado. */
export const useHotkeys = (list: Hotkey[]): void => {
  const get = useEvent(() => list), sig = list.map((h) => h.k).join();
  useEffect(() => {
    bind();
    const box = { get list() { return get(); } };
    live.add(box);
    return () => { live.delete(box); };
  }, [sig, get]);
};
