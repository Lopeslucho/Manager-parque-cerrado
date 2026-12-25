/** Qué necesita al jefe hoy, en orden. Cada punto dice qué pasa si no se atiende y lleva a donde se resuelve. */
import type { GameState, InboxItem, PartType } from '@core/types';
import { addDays, diffDays, fechaCorta, mesLargo, weekday } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { query } from '@app/api';
import { cuando, nextRace } from '@app/milestones';
import { fallbackChoice, label, type IconName } from '@ui/kit';

export interface Attn { key: string; weight: number; icon: IconName; title: string; why: string; right?: string; tone?: 'warn' | 'bad'; to?: { screen: string; id?: string }; mail?: InboxItem }
const PARTS: PartType[] = ['frontWing', 'rearWing', 'floor', 'sidepods', 'suspension', 'brakes', 'gearbox', 'chassis'];
const list = (x: string[]): string => (x.length < 2 ? (x[0] ?? '') : `${x.slice(0, -1).join(', ')} y ${x.at(-1)}`);
const MAIL_ICON: Partial<Record<InboxItem['kind'], IconName>> = { fia: 'fia', board: 'directorio', sponsor: 'acuerdo', driver: 'casco', offer: 'acuerdo', press: 'prensa', staff: 'personal', academy: 'academia' };
export const mailIcon = (k: InboxItem['kind']): IconName => MAIL_ICON[k] ?? 'correo';

export function attention(s: GameState): Attn[] {
  const t = s.teams[s.playerTeam]!, out: Attn[] = [], race = nextRace(s), left = (d: string): number => diffDays(s.date, d);
  for (const i of s.inbox) if (i.choices?.length && !i.chosen) {
    const n = i.expires ? left(i.expires) : 30, def = fallbackChoice(i);
    out.push({ key: i.id, mail: i, weight: (i.urgent ? 90 : 55) + Math.max(0, 14 - n), icon: mailIcon(i.kind), title: i.subject, why: `${i.from}${def ? `. Si no contestás: ${def.label.charAt(0).toLowerCase()}${def.label.slice(1)}` : ''}`, right: i.expires ? (n <= 0 ? 'vence hoy' : `vence ${cuando(s.date, i.expires)}`) : undefined, tone: n <= 1 ? 'warn' : undefined, to: { screen: 'correo', id: i.id } });
  }
  t.drivers.forEach((d, i) => { if (!d) out.push({ key: `seat${i}`, weight: 110, icon: 'casco', title: 'Hay una butaca sin piloto', why: 'Sin dos pilotos no podés largar con los dos autos.', tone: 'bad', to: { screen: 'mercado' } }); });
  if (t.board.ultimatum) out.push({ key: 'ult', weight: 100, icon: 'directorio', title: 'El directorio te puso un plazo', why: 'Si no se cumple, te reemplazan.', right: cuando(s.date, t.board.ultimatum), tone: 'bad', to: { screen: 'directorio' } });
  const cap = query('capProjection', (a) => a.capProjection(s), null);
  if (cap && cap.projectedM > cap.limitM) out.push({ key: 'cap', weight: cap.risk === 'material' ? 88 : 72, icon: 'finanzas', title: `El tope cierra ${dinero(cap.projectedM - cap.limitM)} arriba`, why: cap.risk === 'material' ? 'Pasarse así cuesta puntos y horas de túnel.' : 'Un exceso chico se paga con multa y menos túnel.', tone: cap.risk === 'material' ? 'bad' : 'warn', to: { screen: 'finanzas' } });
  const dry = query('forecast', (a) => a.forecast(s), []).find((m) => m.cashM < 0);
  if (t.finance.cashM < 0) out.push({ key: 'cash', weight: 96, icon: 'plata', title: 'La caja está en rojo', why: 'Si pasás el límite del banco, no salen los sueldos.', tone: 'bad', to: { screen: 'finanzas', id: 'plata' } });
  else if (dry) out.push({ key: 'cash', weight: 80, icon: 'plata', title: `La caja llega hasta ${mesLargo(Number(dry.month.slice(5, 7)))}`, why: 'Después no alcanza para los sueldos.', tone: 'bad', to: { screen: 'finanzas' } });
  if (race && race.days <= 21 && t.units.length) {
    const bare = PARTS.filter((p) => { const ds = new Set(t.designs.filter((d) => d.type === p).map((d) => d.id)); return ds.size > 0 && t.units.filter((u) => ds.has(u.designId) && u.condition > 35 && (!u.readyOn || u.readyOn <= race.from)).length < 3; });
    if (bare.length) out.push({ key: 'spares', weight: 60 + Math.max(0, 10 - race.days), icon: 'taller', title: `Sin repuesto de ${list(bare.slice(0, 3).map((p) => label('partType', p).toLowerCase()))}`, why: `Un toque en ${race.gp.replace(/^Gran Premio (de |del )?/i, '')} deja un auto a medias.`, tone: 'warn', to: { screen: 'fabrica' } });
  }
  for (const n of s.market.negotiations) if (n.status === 'open' && n.team === t.id && !n.replyOn) { const d = n.kind === 'driver' ? s.drivers[n.target] : undefined, who = d ? `${d.first} ${d.last}` : (s.staff[n.target]?.name ?? n.target); out.push({ key: n.id, weight: 66, icon: 'acuerdo', title: `${who} espera tu oferta`, why: 'Si la charla se enfría, sube el precio o se va con otro.', to: { screen: n.kind === 'staff' ? 'personal' : 'mercado', id: n.id } }); }
  const off = t.finance.offers.filter((o) => left(o.expires) <= 10);
  if (off.length) out.push({ key: 'offers', weight: 50, icon: 'acuerdo', title: off.length === 1 ? 'Una oferta de patrocinio por vencer' : `${off.length} ofertas de patrocinio por vencer`, why: `Valen ${dinero(off.reduce((a, o) => a + o.annualM, 0))} por año.`, right: `vence ${cuando(s.date, off.map((o) => o.expires).sort()[0]!)}`, to: { screen: 'patrocinadores' } });
  const vote = s.politics.proposals.find((p) => p.status === 'open' && !p.playerVote && left(p.votesOn) <= 10);
  if (vote) out.push({ key: vote.id, weight: 48, icon: 'politica', title: `Falta tu voto: ${vote.title}`, why: `Vale desde ${vote.effectiveYear}.`, right: cuando(s.date, vote.votesOn), to: { screen: 'politica', id: vote.id } });
  if (s.press && !s.press.done) out.push({ key: 'press', weight: 58, icon: 'prensa', title: 'Te esperan en la conferencia', why: 'Si no vas, la prensa escribe sin tu versión.', to: { screen: 'prensa' } });
  if (s.season.phase === 'season' && !t.projects.some((p) => p.stage !== 'done') && t.atr.runsLeft > 0) out.push({ key: 'atr', weight: 62, icon: 'tunel', title: 'El túnel está parado', why: `Quedan ${Math.round(t.atr.runsLeft)} corridas y se pierden el ${fechaCorta(t.atr.periodEnds)}.`, tone: 'warn', to: { screen: 'desarrollo' } });
  if (Number(s.date.slice(5, 7)) >= 5) for (const id of t.drivers) { const d = id && s.drivers[id]; if (d && d.contract?.until === s.year && !s.market.negotiations.some((n) => n.target === d.id && n.status === 'open')) out.push({ key: `c${d.id}`, weight: 45, icon: 'casco', title: `${d.last} termina contrato este año`, why: 'Otros equipos ya pueden hacerle una oferta.', to: { screen: 'mercado', id: d.id } }); }
  const free = s.agenda.slots - s.agenda.planned.length, wd = weekday(s.date);
  if (free > 0 && !s.weekend && wd >= 1 && wd <= 4) out.push({ key: 'agenda', weight: 30, icon: 'agenda', title: free === 1 ? 'Te queda un hueco esta semana' : `Te quedan ${free} huecos esta semana`, why: 'Una visita al taller, una charla con un piloto o una llamada política.', right: `hasta ${cuando(s.date, addDays(s.date, 7 - wd))}`, to: { screen: 'agenda' } });
  return out.sort((a, b) => b.weight - a.weight);
}
