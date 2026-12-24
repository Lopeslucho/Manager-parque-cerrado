/** Carrera del jefe: aceptar un puesto, renunciar, y qué pasa con el equipo que queda atrás. */
import type { ActionResult, GameState, TeamId } from '../types';
import { fail, flag, log, ok, player, unflag } from './common';
import { leaveJob, takeJob } from './bridge';
import { notifyPlayerTeam } from './subsystems';

const failed = (r: unknown): string | null => (r && typeof r === 'object' && 'ok' in r && (r as { ok: boolean }).ok === false ? String((r as { reason?: string }).reason ?? 'No se pudo.') : null);

/** `signed`: el contrato ya se firmó antes (evento `core:acceptJob`), así que la oferta puede haber vencido. */
export function acceptJob(s: GameState, team: TeamId, signed = false): ActionResult {
  if (!s.teams[team]) return fail('Ese equipo no existe.');
  const o = s.manager.jobOffers.find(x => x.team === team) ?? (signed ? { team, salaryM: s.manager.salaryM, until: s.year + 2, expires: s.date } : undefined); if (!o) return fail('Esa oferta ya no está sobre la mesa.'); if (s.weekend) return fail('Terminá el fin de semana antes de cambiar de equipo.'); if (!signed && o.expires < s.date) return fail('La oferta venció.');
  const from = s.manager.unemployed ? null : s.playerTeam; if (from === team) return fail('Ya dirigís ese equipo.');
  const e = failed(takeJob(s, team)); if (e) return fail(e);
  // si negocio no hizo el pase, lo completa el núcleo
  const pos = s.season.teams.find(r => r.id === s.playerTeam); if (from && !s.manager.career.some(c => c.year === s.year && c.team === from)) s.manager.career.push({ year: s.year, team: from, pos: pos?.pos ?? 0, wins: pos?.wins ?? 0, podiums: pos?.podiums ?? 0, reason: 'moved' });
  for (const t of Object.values(s.teams)) t.isPlayer = t.id === team; s.playerTeam = team; delete s.manager.unemployed; s.manager.salaryM = o.salaryM; s.manager.contractUntil = o.until; s.manager.jobOffers = []; unflag(s, 'business:fired');
  player(s).wall = { authority: 55, overrides: [] }; s.press = null; notifyPlayerTeam(s, from, team); log(s, 'carrera', `nuevo equipo: ${team}`); return ok();
}
export function resign(s: GameState): ActionResult {
  if (s.manager.unemployed) return fail('Ya no tenés equipo.'); if (s.weekend) return fail('Terminá el fin de semana antes de renunciar.');
  leaveJob(s, 'resigned'); becomeUnemployed(s, 'resigned'); return ok();
}
/** Deja el equipo en manos de la IA. La llaman la renuncia y el despido. */
export function becomeUnemployed(s: GameState, reason: string): void {
  if (s.manager.unemployed && !player(s).isPlayer) return; const p = s.season.teams.find(r => r.id === s.playerTeam);
  if (!s.manager.career.some(c => c.year === s.year && c.team === s.playerTeam)) s.manager.career.push({ year: s.year, team: s.playerTeam, pos: p?.pos ?? 0, wins: p?.wins ?? 0, podiums: p?.podiums ?? 0, reason });
  s.manager.unemployed = true; player(s).isPlayer = false; s.press = null; flag(s, 'core:unemployedSince', s.date);
}
