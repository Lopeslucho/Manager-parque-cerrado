/**
 * Avanzar el calendario con sensación de tiempo: un día por vez, frenando cuando algo necesita al jugador.
 * Junta lo que pasó en el camino para el resumen de llegada.
 */
import { create } from 'zustand';
import type { AdvanceStop, HorizonItem, InboxItem, NewsItem } from '@core/types';
import { addDays, diffDays } from '@core/util/dates';
import { api, hasApi, query } from './api';
import { sfx } from './audio';
import { prefersLessMotion, usePrefs } from './prefs';
import { bump, game, saveSoon, useApp } from './store';
import { navigate, useRouter } from './router';

export interface Happened { date: string; kind: 'mail' | 'news' | 'horizon'; id: string; title: string; from?: string; urgent?: boolean; link?: { screen: string; id?: string } }
interface AdvState { running: boolean; from: string; date: string; target: string | null; items: Happened[]; stop: AdvanceStop | null; open: boolean }
export const useAdvance = create<AdvState>()(() => ({ running: false, from: '', date: '', target: null, items: [], stop: null, open: false }));

/** Lo próximo con fecha, en orden: lo que nombra el botón Avanzar. */
export interface Milestone { date: string; text: string; days: number; link?: { screen: string; id?: string } }
const inbox = (): InboxItem[] => game().inbox;
const waiting = (i: InboxItem): boolean => !!i.choices?.length && !i.chosen;
export const mustDecide = (): InboxItem[] => inbox().filter((i) => waiting(i) && (i.urgent || (i.expires !== undefined && diffDays(game().date, i.expires) <= 0)));
export const horizon = (): HorizonItem[] => query('horizon', (a) => a.horizon(game()), []);

let cancel = false;
export const stopAdvance = (): void => { cancel = true; };
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const REST: Record<1 | 2 | 3, number> = { 1: 230, 2: 110, 3: 30 };

/** `until`: 'next' frena en lo primero que pida atención; una fecha avanza hasta ahí salvo que algo frene antes. */
export const advance = async (until: 'next' | 'day' | string = 'next'): Promise<void> => {
  const s = useApp.getState().game;
  if (!s || useAdvance.getState().running) return;
  if (!hasApi('advanceDay') && !hasApi('advance')) { useAdvance.setState({ open: false }); (await import('@ui/kit/overlay')).toast('El calendario todavía no está disponible en esta versión.', { tone: 'warn' }); return; }
  cancel = false;
  const from = s.date, target = until === 'day' ? addDays(from, 1) : until === 'next' ? null : until, seenMail = new Set(s.inbox.map((i) => i.id)), seenNews = new Set(s.news.map((n) => n.id));
  useAdvance.setState({ running: true, from, date: from, target, items: [], stop: null, open: true });
  let stop: AdvanceStop | null = null;
  try {
    for (let n = 0; n < 120 && !stop; n++) {
      const t0 = performance.now(), before = s.date;
      stop = hasApi('advanceDay') ? api.advanceDay(s) : api.advance(s, 1);
      if (stop?.reason === 'dayLimit') stop = null;
      const fresh: Happened[] = [];
      for (const i of s.inbox) if (!seenMail.has(i.id)) { seenMail.add(i.id); fresh.push({ date: s.date, kind: 'mail', id: i.id, title: i.subject, from: i.from, urgent: i.urgent || waiting(i), link: { screen: 'correo', id: i.id } }); }
      for (const x of s.news as NewsItem[]) if (!seenNews.has(x.id)) { seenNews.add(x.id); if (x.big || x.about.includes(s.playerTeam)) fresh.push({ date: s.date, kind: 'news', id: x.id, title: x.headline, from: x.outlet, link: { screen: 'prensa', id: x.id } }); }
      useAdvance.setState((a) => ({ date: s.date, items: [...a.items, ...fresh] }));
      sfx('advanceDay');
      if (s.date === before && !stop) break; // el núcleo no se mueve: evitar un bucle
      if (!stop && (cancel || (target !== null && diffDays(s.date, target) <= 0))) stop = { reason: 'dayLimit', date: s.date };
      if (!stop) { const p = usePrefs.getState(), ms = (fresh.length ? 1.9 : 1) * REST[p.advanceSpeed]; await wait(Math.max(0, (prefersLessMotion(p) ? 20 : ms) - (performance.now() - t0))); }
    }
  } catch (e) {
    console.error('avance:', e);
    (await import('@ui/kit/overlay')).toast('El calendario se trabó en este día. Tu último guardado está a salvo.', { tone: 'bad' });
  }
  useAdvance.setState({ running: false, stop, date: s.date });
  bump(); saveSoon(200);
  const quiet = !useAdvance.getState().items.length;
  if (stop?.reason === 'weekend') { useAdvance.setState({ open: false }); navigate('finde'); } else if (quiet && diffDays(from, s.date) <= 1) useAdvance.setState({ open: false }); else sfx('notify');
};
export const closeAdvance = (go?: { screen: string; id?: string }): void => { useAdvance.setState({ open: false }); if (go) navigate(go.screen, go.id); };
export const currentScreen = (): string => useRouter.getState().screen;
