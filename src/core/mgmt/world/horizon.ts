/** I6. ¿Hay algo que madure en siete días, en tres carreras y en el año? Si la semana viene vacía, se siembra: el motor de sucesos e historias toma la marca. */
import type { GameState } from '../../types';
import { diffDays, mondayOf } from '../../util/dates';
import { isPending, player, upcomingRound } from '../common';
import { activeStories } from './storylines';

const within = (s: GameState, d: string | undefined, days: number): boolean => !!d && d > s.date && diffDays(s.date, d) <= days;
/** Cosas con fecha que el jugador ya puede ver venir. */
export function maturing(s: GameState, days: number): number {
  const t = player(s); let n = 0;
  n += t.projects.filter(p => p.stage !== 'done' && within(s, p.eta, days)).length; n += t.units.filter(u => within(s, u.readyOn, days)).length; n += Object.values(t.facilities).filter(f => within(s, f.upgrading?.doneOn, days)).length;
  n += s.politics.proposals.filter(p => p.status === 'open' && within(s, p.votesOn, days)).length + s.politics.investigations.filter(v => v.status === 'open' && within(s, v.resolvesOn, days)).length + s.politics.intel.filter(o => o.status === 'running' && within(s, o.endsOn, days)).length;
  n += s.commitments.filter(c => c.status === 'open' && within(s, c.due, days)).length + s.decisions.filter(d => !d.reviewed && within(s, d.reviewOn, days)).length + s.inbox.slice(0, 60).filter(m => isPending(m) && within(s, m.expires, days)).length;
  n += s.market.negotiations.filter(x => x.team === t.id && x.status === 'open' && within(s, x.replyOn, days)).length + (within(s, t.board.ultimatum, days) ? 1 : 0); return n;
}
export function seedHorizon(s: GameState): void {
  const r = upcomingRound(s), week = maturing(s, 7), race = !!r && diffDays(s.date, r.dates[1]) <= 7, rounds = s.season.rounds.filter(x => x.status === 'future').slice(0, 3), mid = rounds.length ? maturing(s, Math.max(14, diffDays(s.date, rounds[rounds.length - 1]!.dates[1]))) : maturing(s, 35);
  // una carrera sola no alcanza si nada más la rodea; y a mitad de camino siempre tiene que haber una historia abierta
  if ((week === 0 && !race) || (mid < 2 && !activeStories(s).length)) s.flags['world:seed'] = mondayOf(s.date); else if (s.flags['world:seed'] && s.flags['world:seed'] !== mondayOf(s.date)) delete s.flags['world:seed'];
}
