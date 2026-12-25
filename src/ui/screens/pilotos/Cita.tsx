/** Una hora del jefe de equipo: anotarla en la agenda desde cualquier pantalla de gente, ver para cuándo quedó y cómo salió la última. */
import type { AgendaActivity, AgendaSlot, GameState } from '@core/types';
import { fechaCorta, weekday } from '@core/util/dates';
import { query } from '@app/api';
import { run } from '@app/store';
import { Button, Tip, type IconName } from '@ui/kit';

const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const diaDe = (d: string): string => `el ${DIA[weekday(d)]} ${Number(d.slice(8, 10))}`;
type Opcion = { activity: AgendaActivity; cost: number; available: boolean; reason?: string; targets?: { id: string; label: string }[]; hint: string };
export const opcionesAgenda = (s: GameState): Opcion[] => query('agendaOptions', (a) => a.agendaOptions(s) as Opcion[], []);
/** ranuras que quedan esta semana */
export const ranuras = (s: GameState): number => { const l = opcionesAgenda(s); return Math.max(0, s.agenda.slots - s.agenda.planned.reduce((n, p) => n + (l.find((o) => o.activity === p.activity)?.cost ?? 1), 0)); };
export const anotada = (s: GameState, act: AgendaActivity, target?: string): AgendaSlot | undefined => s.agenda.planned.find((p) => !p.done && p.activity === act && (target === undefined || p.target === target));
/** la última vez que se hizo, con lo que pasó */
export const ultimaCita = (s: GameState, act: AgendaActivity, target?: string): { on: string; text: string; tier: string } | null => {
  const l = [...s.agenda.planned.filter((p) => p.done), ...[...s.agenda.log].sort((a, b) => (a.week < b.week ? 1 : -1))].filter((p) => p.activity === act && (target === undefined || p.target === target) && typeof p.vars?.text === 'string');
  const p = l[0]; return p ? { on: String(p.vars?.on ?? p.week), text: String(p.vars!.text), tier: String(p.vars?.tier ?? 'ok') } : null;
};
export function Cita({ s, act, target, label, ok, icon = 'agenda', kind, size, block }: { s: GameState; act: AgendaActivity; target?: string; label: string; ok: string; icon?: IconName; kind?: 'primary' | 'secondary'; size?: 's' | 'm'; block?: boolean }) {
  const p = anotada(s, act, target), o = opcionesAgenda(s).find((x) => x.activity === act);
  if (p) return <span className="pil-cita">Anotada para {diaDe(String(p.vars?.on ?? p.week))}. <button type="button" className="enlace" onClick={() => run((a, g) => a.unplanAgenda(g, p.id), { ok: 'Fuera de la agenda' })}>Sacarla</button></span>;
  if (!o) return null;
  const n = ranuras(s);
  return <Tip text={o.available ? `${o.hint} Ocupa ${o.cost === 1 ? 'una ranura' : `${o.cost} ranuras`} de tu semana: te ${n === 1 ? 'queda 1' : `quedan ${n}`}.` : (o.reason ?? '')}><Button kind={kind} size={size} block={block} icon={icon} disabled={!o.available} why={o.reason} onClick={() => run((a, g) => a.planAgenda(g, act, target), { ok })}>{label}</Button></Tip>;
}
export function Salio({ s, act, target, que }: { s: GameState; act: AgendaActivity; target?: string; que: string }) {
  const u = ultimaCita(s, act, target); return u ? <p className="pil-salio"><b>{que}, {fechaCorta(u.on)}.</b> {u.text}</p> : null;
}
