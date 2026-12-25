/**
 * Avanzar el calendario con sensación de tiempo: un día por vez, frenando cuando algo necesita al jugador.
 * Junta lo que pasó en el camino para el resumen de llegada.
 */
import { create } from 'zustand';
import type { AdvanceStop, HorizonItem, InboxItem, NewsItem } from '@core/types';
import { addDays, diffDays } from '@core/util/dates';
import { api, hasApi, query } from './api';
import { sfx } from './audio';
import { markBefore } from './cambios';
import { prefersLessMotion, usePrefs } from './prefs';
import { bump, cerrarVotadas, game, run, saveSoon, useApp, votoDe } from './store';
import { navigate, useRouter } from './router';

export interface Happened { date: string; kind: 'mail' | 'news' | 'horizon'; id: string; title: string; from?: string; urgent?: boolean; link?: { screen: string; id?: string } }
export interface Raced { round: number; gp: string; cars: { driver: string; pos: number; grid: number; out: boolean; points: number }[] }
interface AdvState { running: boolean; from: string; date: string; target: string | null; items: Happened[]; stop: AdvanceStop | null; open: boolean; /** la fecha que se está corriendo sin vos, y cómo salió */ racing: string | null; raced: Raced | null }
export const useAdvance = create<AdvState>()(() => ({ running: false, from: '', date: '', target: null, items: [], stop: null, open: false, racing: null, raced: null }));

/** Lo próximo con fecha, en orden: lo que nombra el botón Avanzar. */
export interface Milestone { date: string; text: string; days: number; link?: { screen: string; id?: string } }
const inbox = (): InboxItem[] => game().inbox;
const waiting = (i: InboxItem): boolean => !!i.choices?.length && !i.chosen;
/** cartas que se intentaron contestar y el juego no lo aceptó: no pueden trabar el calendario; al vencer se hace lo que dicen */
const imposibles = new Set<string>();
export const noSePudo = (id: string): void => { imposibles.add(id); bump(); };
/** se vota al empezar el día: el voto hace falta la víspera */
export const mustDecide = (): InboxItem[] => inbox().filter((i) => waiting(i) && !imposibles.has(i.id) && (i.urgent || (i.expires !== undefined && diffDays(game().date, i.expires) <= (votoDe(i) ? 1 : 0))));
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
  cancel = false; markBefore(s);
  const from = s.date, target = until === 'day' ? addDays(from, 1) : until === 'next' ? null : until, seenMail = new Set(s.inbox.map((i) => i.id)), seenNews = new Set(s.news.map((n) => n.id));
  useAdvance.setState({ running: true, from, date: from, target, items: [], stop: null, open: true, raced: null });
  let stop: AdvanceStop | null = null;
  try {
    for (let n = 0; n < 120 && !stop; n++) {
      const t0 = performance.now(), before = s.date;
      stop = hasApi('advanceDay') ? api.advanceDay(s) : api.advance(s, 1);
      if (stop?.reason === 'dayLimit') stop = null;
      cerrarVotadas(s);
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
  if (stop?.reason !== 'weekend' && quiet && diffDays(from, s.date) <= 1) useAdvance.setState({ open: false }); else sfx('notify');
};
export const closeAdvance = (go?: { screen: string; id?: string }): void => { useAdvance.setState({ open: false }); if (go) navigate(go.screen, go.id); };
/** La fecha que ya empezó (o empieza hoy) y todavía no se corrió. */
export const roundNow = (s = useApp.getState().game): { round: number; gp: string } | null => {
  if (!s || s.manager.unemployed) return null;
  if (s.weekend) { const r = s.season.rounds.find((x) => x.round === s.weekend!.round); return r ? { round: r.round, gp: r.gpName } : null; }
  const r = s.season.rounds.find((x) => x.status === 'future' || x.status === 'live');
  return r && s.date >= r.dates[0] ? { round: r.round, gp: r.gpName } : null;
};
export const enterWeekend = (): void => {
  const s = game();
  if (!s.weekend && !run((a, g) => a.startWeekend(g)).ok) return;
  closeAdvance({ screen: 'finde' });
};
/** Tu gente corre el fin de semana entero y te trae el resultado. */
export const delegateWeekend = async (): Promise<void> => {
  const s = game(), r = roundNow(s);
  if (!r || useAdvance.getState().running || useAdvance.getState().racing) return;
  useAdvance.setState({ open: true, racing: r.gp, raced: null, items: [], stop: null, date: s.date, from: s.date });
  await wait(420); // que se lea qué está pasando antes de la cuenta larga
  try {
    const { simulateWeekend } = await import('@core/mgmt/api');
    markBefore(s); simulateWeekend(s);
    const res = s.season.rounds.find((x) => x.round === r.round)?.results.RACE;
    useAdvance.setState({ raced: { ...r, cars: (res?.classification ?? []).filter((c) => c.teamId === s.playerTeam).map((c) => ({ driver: c.driverId, pos: c.pos, grid: c.gridPos, out: c.status !== 'finished', points: c.points })).sort((a, b) => a.pos - b.pos) } });
  } catch (e) { console.error('fin de semana:', e); (await import('@ui/kit/overlay')).toast('No se pudo completar el fin de semana. Tu último guardado está a salvo.', { tone: 'bad' }); useAdvance.setState({ open: false }); }
  useAdvance.setState({ racing: null, date: s.date }); bump(); saveSoon(200); sfx('notify');
};
export const currentScreen = (): string => useRouter.getState().screen;
