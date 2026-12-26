/** Comisión de F1, lobby, favores entre jefes de equipo y Pacto de la Concordia. */
import type { ActionResult, GameState, ISODate, Id, InboxItem, Regulations, RuleProposal, Team, TeamId } from '../../types';
import { clamp, round } from '../../util/math';
import { addDays, diffDays, fechaCorta, fechaLarga, monthOf, yearOf } from '../../util/dates';
import { chance, normal, pick, rnd, rndRange, weighted } from '../../util/rng';
import { addInbox, aiTeams, allTeams, boardEvent, fail, log, newId, numFlag, ok, player, relTeamsDelta, unflag } from '../common';
import { positionShare } from '../business/prizes';
import { daysSince, hasPerk, managerSkill, teamPos } from './ctx';
import { applyImpact, PROPOSALS, proposalDef, type ProposalDef } from './proposals';
import { emitNews } from './news';
import { practice } from './manager';
import { promiseVote } from './commitments';
import { addFavor, favor, memoryWeight, remember } from './rivals';
import { bossName } from './vars';

/** Fechas de reunión, con el ritmo real de 2026. */
const MEETINGS = ['02-18', '04-24', '06-02', '07-22', '09-09', '11-14'];
const OPEN_DAYS = 24, MAIL_DAYS = 4;
/** Título en medio de una frase: baja sólo la primera letra («US$ 10 M» queda igual). */
const lower = (x: string): string => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1));
/** Desde esta fecha los cambios para el año siguiente piden supermayoría y las sedes ya no entran. */
const LATE = '09-15';
export const NORMAL_VOTES = 4, SUPER_VOTES = 6;

export const nextMeeting = (s: GameState, minDays = 0): ISODate => {
  const from = addDays(s.date, minDays);
  for (const y of [yearOf(from), yearOf(from) + 1]) for (const m of MEETINGS) if (`${y}-${m}` >= from) return `${y}-${m}`;
  return `${yearOf(from) + 1}-${MEETINGS[0]}`;
};
export const openProposals = (s: GameState): RuleProposal[] => s.politics.proposals.filter(p => p.status === 'open');
const label = (s: GameState, id: string): string => (id === 'fia' ? 'la FIA' : id === 'fom' ? 'la FOM' : s.teams[id]?.name ?? id);

// ───────────── Relaciones y capital ─────────────
/** Punto de equilibrio de la relación entre dos equipos: motorista compartido acerca, pelear el mismo puesto aleja. */
export function baseRelation(s: GameState, a: Team, b: Team): number {
  const works = a.pu.pu === b.pu.pu ? (a.pu.works || b.pu.works ? 22 : 10) : 0;
  const mem = a.isPlayer ? memoryWeight(s, b.id) : b.isPlayer ? memoryWeight(s, a.id) : 0;
  return works + mem - (Math.abs(teamPos(s, a.id) - teamPos(s, b.id)) <= 1 ? 10 : 0);
}

export function initPolitics(s: GameState): void {
  const n = allTeams(s).length;
  s.politics.concorde = { until: s.politics.concorde?.until || 2030, shares: s.politics.concorde?.shares?.length ? s.politics.concorde.shares : Array.from({ length: n }, (_, i) => round(positionShare(i + 1, n), 4)) };
  for (const a of allTeams(s)) {
    if (!a.politicalCapital) a.politicalCapital = round(18 + a.reputation * 0.35);
    for (const b of allTeams(s)) if (a.id < b.id && a.relTeams[b.id] === undefined) { const v = round(baseRelation(s, a, b) + rndRange(s, -12, 12)); a.relTeams[b.id] = v; b.relTeams[a.id] = v; }
  }
}
export function weeklyPolitics(s: GameState): void {
  for (const t of allTeams(s)) {
    const skill = t.isPlayer ? managerSkill(s, 'politics') : 55; t.politicalCapital = clamp(t.politicalCapital + 0.35 + skill / 130 + t.relFIA / 200, 0, 100);
    for (const o of allTeams(s)) if (t.id < o.id) { const v = t.relTeams[o.id] ?? 0, d = (baseRelation(s, t, o) - v) * 0.015; t.relTeams[o.id] = v + d; o.relTeams[t.id] = v + d; }
  }
  // los rivales también hacen pasillo
  for (const p of openProposals(s)) for (const t of aiTeams(s)) if (t.politicalCapital > 40 && Math.abs(p.stances[t.id] ?? 0) > 50 && chance(s, 0.22)) {
    const sign = Math.sign(p.stances[t.id]!), to = pick(s, allTeams(s).filter(x => x.id !== t.id && !x.isPlayer));
    p.lobby[to.id] = clamp((p.lobby[to.id] ?? 0) + sign * (5 + (t.relTeams[to.id] ?? 0) / 20), -45, 45); t.politicalCapital -= 4;
  }
}

// ───────────── Apertura ─────────────
export function stancesFor(s: GameState, def: ProposalDef): Record<TeamId, number> {
  const o: Record<string, number> = {};
  for (const t of allTeams(s)) o[t.id] = Math.round(clamp(def.interest(s, t) + (t.isPlayer ? 0 : normal(s, 0, 13)), -100, 100)) + 0;
  o.fia = Math.round(clamp(def.fia + normal(s, 0, 14), -100, 100)) + 0; o.fom = Math.round(clamp(def.fom + normal(s, 0, 14), -100, 100)) + 0; // + 0 evita el -0, que no sobrevive al guardado
  return o;
}
const effYear = (s: GameState, def: ProposalDef): number => (def.key === 'pu.v8' ? 2030 : s.year + def.lead);
function blocked(s: GameState, def: ProposalDef, votesOn: ISODate): string | null {
  if (s.politics.proposals.some(p => proposalDef(p.key)?.topic === def.topic && (p.status === 'open' || (p.status === 'passed' && p.effectiveYear > s.year)))) return 'Ese tema ya está en la mesa o acaba de resolverse.';
  if (def.weight(s) <= 0) return 'Hoy no tiene sentido con el reglamento vigente.';
  if (daysSince(s, s.flags[`world:pt.${def.topic}`]) < 300) return 'Se votó hace poco: la Comisión no lo vuelve a tratar este año.';
  if (def.lead === 1 && (def.topic === 'venue' || def.topic === 'venueDrop') && votesOn.slice(5) >= LATE) return 'El calendario del año que viene se cierra el 15 de septiembre.';
  return null;
}
export function openProposal(s: GameState, def: ProposalDef, proposer: RuleProposal['proposer'], votesOn: ISODate): RuleProposal {
  const late = def.lead === 1 && votesOn.slice(5) >= LATE;
  const p: RuleProposal = {
    id: newId(s, 'v'), key: def.key, title: def.title, body: def.body, proposer, openedOn: s.date, votesOn, effectiveYear: effYear(s, def),
    stances: stancesFor(s, def), lobby: {}, status: 'open', impact: def.impact(s), threshold: def.sup || late ? SUPER_VOTES : NORMAL_VOTES,
  };
  if (proposer !== 'fia' && proposer !== 'fom') p.stances[proposer] = Math.max(60, p.stances[proposer] ?? 0);
  s.politics.proposals.unshift(p); if (s.politics.proposals.length > 60) s.politics.proposals = s.politics.proposals.filter((x, i) => i < 50 || x.status === 'open' || (x.status === 'passed' && x.effectiveYear > s.year));
  log(s, 'world', `propuesta ${p.key} (${label(s, proposer)}) se vota ${votesOn}`);
  return p;
}
function openAgenda(s: GameState, votesOn: ISODate): void {
  const queued = openProposals(s).filter(p => p.votesOn === votesOn), n = Math.max(0, (chance(s, 0.6) ? 2 : 1) - Math.floor(queued.length / 2)), fresh: RuleProposal[] = [];
  for (let i = 0; i < n; i++) {
    const pool = PROPOSALS.filter(d => !blocked(s, d, votesOn)); if (!pool.length) break;
    const def = weighted(s, pool, d => d.weight(s));
    const keen = aiTeams(s).map(t => ({ t, v: def.interest(s, t) })).sort((a, b) => b.v - a.v)[0];
    const by = def.fom >= 40 && def.fom >= def.fia ? 'fom' : def.fia >= 30 || !keen || keen.v < 25 ? 'fia' : keen.t.id;
    fresh.push(openProposal(s, def, by, votesOn));
  }
  const all = [...queued, ...fresh]; if (!all.length) return;
  addInbox(s, {
    kind: 'fia', from: 'Secretaría de la Comisión de F1', fromRole: 'FIA', subject: `Orden del día: reunión del ${fechaCorta(votesOn)}`, link: { screen: 'politics' },
    body: `Se vota el ${fechaLarga(votesOn)}.\n\n${all.map(p => `• ${p.title}. Propone ${label(s, p.proposer)}, para ${p.effectiveYear}. ${p.body} Hacen falta ${p.threshold} equipos, más la FIA y la Fórmula 1 (FOM).`).join('\n\n')}`,
  });
  for (const p of fresh) emitNews(s, 'pol.proposal', { propuesta: lower(p.title), equipo: label(s, p.proposer) }, [p.proposer]);
  offerFavor(s, all);
}
/** Otro jefe de equipo te pide el voto a cambio de deberte una. */
function offerFavor(s: GameState, list: RuleProposal[]): void {
  const opts = list.flatMap(p => aiTeams(s).filter(t => Math.abs(p.stances[t.id] ?? 0) >= 45 && (player(s).relTeams[t.id] ?? 0) > -30).map(t => ({ p, t })));
  if (!opts.length || !chance(s, 0.55)) return;
  const { p, t } = pick(s, opts), yes = p.stances[t.id]! > 0, v = yes ? 'yes' : 'no';
  addInbox(s, {
    kind: 'fia', from: bossName(s, t.id), fromRole: `Jefe de equipo, ${t.name}`, subject: `Un favor por la votación: ${lower(p.title)}`, link: { screen: 'politics', id: p.id },
    body: `${s.manager.name}, te lo digo sin vueltas: ${yes ? 'necesitamos que salga' : 'necesitamos que se caiga'} lo de «${p.title}». Si votás ${yes ? 'a favor' : 'en contra'}, te debo una y sabés que pago. Si me decís que sí y después levantás la mano al revés, también me voy a acordar.`,
    expires: addDays(p.votesOn, -MAIL_DAYS), defaultChoice: 'no',
    choices: [
      { id: 'yes', label: 'Contá con mi voto', hint: 'Te deben un favor. Romper la palabra sale caro.', action: `w:favor:${p.id}:${t.id}:${v}` },
      { id: 'no', label: 'Voto por lo que me conviene', hint: 'Sin compromiso; se enfría un poco la relación.', effects: [{ type: 'relTeam', target: t.id, value: -3 }] },
      { id: 'trade', label: 'Pedirle algo a cambio ahora', hint: 'Depende de cuánto pesás en el paddock.', action: `w:trade:${p.id}:${t.id}:${v}` },
    ],
  });
}
export function favorChoice(s: GameState, args: string[], trade: boolean): string {
  const [pid = '', tid = '', v = 'yes'] = args, p = s.politics.proposals.find(x => x.id === pid), t = s.teams[tid]; if (!p || !t) return '';
  if (trade && rnd(s) * 100 > 35 + managerSkill(s, 'politics') * 0.4 + (player(s).relTeams[tid] ?? 0) * 0.2) { relTeamsDelta(s, s.playerTeam, tid, -5); return `${bossName(s, tid)} se rio y cortó. Dice que ya te ofreció bastante.`; }
  promiseVote(s, pid, tid, v); relTeamsDelta(s, s.playerTeam, tid, 4);
  if (!trade) return `Quedó tu palabra con ${t.name}.`;
  player(s).politicalCapital = clamp(player(s).politicalCapital + 8, 0, 100); practice(s, 'politics', 0.6);
  return `${bossName(s, tid)} aceptó: va a hablar bien de vos en la Comisión. Ahora tenés que cumplir con el voto.`;
}

// ───────────── Votar ─────────────
function askVote(s: GameState, p: RuleProposal): void {
  const me = p.stances[s.playerTeam] ?? 0, seen = readings(s, p), prom = String(s.flags[`world:prom.${p.id}`] ?? '');
  addInbox(s, {
    kind: 'fia', from: 'Secretaría de la Comisión de F1', fromRole: 'FIA', subject: `Tu voto: ${lower(p.title)}`, link: { screen: 'politics', id: p.id }, expires: addDays(p.votesOn, -1), defaultChoice: 'abstain',
    body: `${p.body}\n\nSe vota el ${fechaLarga(p.votesOn)}, para ${p.effectiveYear}. Según tu gente hay ${seen.yes} equipos a favor, ${seen.no} en contra y ${seen.unsure} sin definir; hacen falta ${p.threshold}. La FIA ${mood(p.stances.fia)} y la FOM ${mood(p.stances.fom)}.\n\nPara nosotros ${me > 25 ? 'conviene que salga' : me < -25 ? 'conviene que no salga' : 'el efecto es parejo'}.${prom ? ` Ojo: le diste tu palabra a ${label(s, prom.split(':')[0]!)}.` : ''}`,
    choices: [{ id: 'yes', label: 'A favor', action: `w:vote:${p.id}:yes` }, { id: 'no', label: 'En contra', action: `w:vote:${p.id}:no` }, { id: 'abstain', label: 'Abstenerme', hint: 'No suma votos y nadie te agradece.', action: `w:vote:${p.id}:abstain` }],
  });
}
const mood = (v = 0): string => (v > 20 ? 'está a favor' : v < -20 ? 'está en contra' : 'no se definió');
/** Lo que se sabe de los demás: cuanto mejor te llevás, más preciso. */
export function readings(s: GameState, p: RuleProposal): { yes: number; no: number; unsure: number; teams: { team: TeamId; lean: 'yes' | 'no' | 'unsure' }[] } {
  const teams = aiTeams(s).map(t => {
    const v = (p.stances[t.id] ?? 0) + (p.lobby[t.id] ?? 0), blur = 34 - (player(s).relTeams[t.id] ?? 0) * 0.15 - managerSkill(s, 'politics') * 0.15;
    return { team: t.id, lean: (v > blur ? 'yes' : v < -blur ? 'no' : 'unsure') as 'yes' | 'no' | 'unsure' };
  });
  const c = (l: string): number => teams.filter(x => x.lean === l).length; return { yes: c('yes'), no: c('no'), unsure: c('unsure'), teams };
}
export function vote(s: GameState, id: Id, v: 'yes' | 'no' | 'abstain'): ActionResult {
  const p = s.politics.proposals.find(x => x.id === id); if (!p) return fail('Esa propuesta no existe.');
  if (p.status !== 'open') return fail('Esa votación ya cerró.');
  p.playerVote = v; for (const m of s.inbox) if (m.choices?.some(c => c.action === `w:vote:${id}:${v}`) && !m.chosen) { m.chosen = v; m.read = true; }
  return ok();
}
function resolveVote(s: GameState, p: RuleProposal): void {
  // la carta que nadie contestó queda como abstención: si siguiera abierta, trabaría el calendario
  for (const m of s.inbox) if (!m.chosen && m.choices?.some(c => c.action?.startsWith(`w:vote:${p.id}:`))) { m.chosen = p.playerVote ?? m.defaultChoice ?? 'abstain'; m.read = true; m.vars = { ...(m.vars ?? {}), _auto: 1 }; }
  const votes: Record<string, 'yes' | 'no' | 'abstain'> = {};
  for (const t of allTeams(s)) {
    if (t.isPlayer) { votes[t.id] = p.playerVote ?? 'abstain'; continue; }
    const v = (p.stances[t.id] ?? 0) + (p.lobby[t.id] ?? 0) + normal(s, 0, 11); votes[t.id] = v > 6 ? 'yes' : v < -6 ? 'no' : 'abstain';
  }
  const fia = p.stances.fia! + normal(s, 0, 8) > 0, fom = p.stances.fom! + normal(s, 0, 8) > 0, yes = Object.values(votes).filter(v => v === 'yes').length, no = Object.values(votes).filter(v => v === 'no').length;
  const passed = fia && fom && yes >= p.threshold, me = player(s), def = proposalDef(p.key); p.status = passed ? 'passed' : 'rejected';
  if (def) s.flags[`world:pt.${def.topic}`] = s.date;
  if (p.key === 'pu.v8' && passed) s.flags['world:v8'] = true;
  if (passed && s.nextRegs.year === p.effectiveYear) landImpact(s, s.nextRegs, p);
  // memoria: quién votó con quién
  if (p.playerVote && p.playerVote !== 'abstain') for (const t of aiTeams(s)) { const w = p.stances[t.id] ?? 0; if (Math.abs(w) > 45) relTeamsDelta(s, me.id, t.id, votes[t.id] === p.playerVote ? 1.5 : -1.5); }
  const prom = s.flags[`world:prom.${p.id}`];
  if (typeof prom === 'string') {
    const [tid = '', v] = prom.split(':'); unflag(s, `world:prom.${p.id}`);
    if (p.playerVote === v) { addFavor(s, tid, 1); remember(s, tid, 7, `Cumpliste con tu voto en «${p.title}»`); }
    else { addFavor(s, tid, -1); remember(s, tid, -20, `Le diste tu palabra y votaste al revés en «${p.title}»`); addInbox(s, { kind: 'fia', from: bossName(s, tid), fromRole: `Jefe de equipo, ${label(s, tid)}`, subject: 'Tu palabra', body: `Me habías dicho otra cosa sobre «${p.title}». Lo tengo anotado.` }); }
  }
  if (p.proposer === me.id) { practice(s, 'politics', passed ? 2 : 0.7); if (passed) { s.manager.reputation = clamp(s.manager.reputation + 1.5, 0, 100); boardEvent(s, me.id, 1.5, 'world.proposalPassed'); s.flags['world:n.lawsPassed'] = numFlag(s, 'world:n.lawsPassed') + 1; } }
  const names = (v: string): string => Object.entries(votes).filter(([, x]) => x === v).map(([t]) => label(s, t)).join(', ') || 'nadie';
  addInbox(s, {
    kind: 'fia', from: 'Secretaría de la Comisión de F1', fromRole: 'FIA', subject: `${passed ? 'Aprobado' : 'Rechazado'}: ${lower(p.title)}`, link: { screen: 'politics', id: p.id },
    body: `${yes} votos a favor, ${no} en contra; hacían falta ${p.threshold}. La FIA votó ${fia ? 'a favor' : 'en contra'} y la FOM ${fom ? 'a favor' : 'en contra'}.\n\nA favor: ${names('yes')}.\nEn contra: ${names('no')}.\nAbstenciones: ${names('abstain')}.\n\n${passed ? `Rige desde ${p.effectiveYear}.` : !fia || !fom ? 'Sin el voto de la FIA y de la FOM no alcanza con los equipos.' : 'No llegó al mínimo de equipos. Puede volver a tratarse el año que viene.'}`,
  });
  emitNews(s, passed ? 'pol.passed' : 'pol.rejected', { propuesta: lower(p.title), anio: p.effectiveYear }, [p.proposer], true);
  if (p.key === 'venue.buenos-aires' && passed) emitNews(s, 'season.buenosAires', { anio: p.effectiveYear }, [], true);
  log(s, 'world', `voto ${p.key}: ${passed ? 'APROBADA' : 'rechazada'} ${yes}-${no} fia=${fia} fom=${fom}`);
}
function landImpact(s: GameState, regs: Regulations, p: RuleProposal): void {
  applyImpact(regs, p.impact); if (p.key.startsWith('venue.') && p.key !== 'venue.drop') s.flags[`core:venue:${p.key.slice(6)}`] = true;
  if (p.key === 'venue.drop' && p.impact['extra.calendarDrop']) s.flags[`core:venue:${p.impact['extra.calendarDrop']}`] = false;
}
/** La llama núcleo una sola vez por cada nextRegs nuevo. */
export function applyPassedProposals(s: GameState, regs: Regulations): void {
  for (const p of s.politics?.proposals ?? []) if (p.status === 'passed' && p.effectiveYear === regs.year) landImpact(s, regs, p);
}

// ───────────── Acciones del jugador ─────────────
export const lobbyCost = (s: GameState, effort: number): number => Math.round(clamp(effort, 1, 3) * (hasPerk(s, 'pasillo') ? 3 : 4));
export function lobby(s: GameState, id: Id, team: TeamId, effort: number): ActionResult {
  const p = s.politics.proposals.find(x => x.id === id), t = s.teams[team], me = player(s); if (!p || p.status !== 'open') return fail('Esa votación ya cerró.');
  if (!t || t.isPlayer) return fail('Elegí otro equipo.');
  if (!p.playerVote || p.playerVote === 'abstain') return fail('Primero definí tu voto: no podés pedir apoyo para algo que no apoyás.');
  const e = clamp(Math.round(effort), 1, 3), cost = lobbyCost(s, e); if (me.politicalCapital < cost) return fail(`Te falta capital político: cuesta ${cost} y tenés ${Math.floor(me.politicalCapital)}.`);
  me.politicalCapital -= cost; const rel = me.relTeams[team] ?? 0, sign = p.playerVote === 'yes' ? 1 : -1, cur = p.lobby[team] ?? 0; practice(s, 'politics', 0.4 * e);
  if (rel < -45 && chance(s, 0.35)) { p.lobby[team] = clamp(cur - sign * 6, -60, 60); relTeamsDelta(s, me.id, team, -3); return ok(undefined, `En ${t.name} no te quieren ni escuchar. Se cerraron más.`); }
  let gain = 9 * e * (0.55 + managerSkill(s, 'politics') / 110) * (1 + rel / 160) / (1 + Math.max(0, cur * sign) / 28), extra = '';
  if (favor(s, team) > 0) { gain += hasPerk(s, 'memoria') ? 46 : 34; addFavor(s, team, -1); extra = ' Cobraste el favor que te debían.'; }
  p.lobby[team] = clamp(cur + sign * gain, -80, 80);
  const now = (p.stances[team] ?? 0) + p.lobby[team]!; return ok(undefined, `${t.name} ${now * sign > 25 ? 'te acompaña' : now * sign > -10 ? 'lo está pensando' : 'sigue en la suya'}.${extra}`);
}
export interface CatalogEntry { key: string; title: string; body: string; threshold: number; effectiveYear: number; available: boolean; reason?: string; costCapital: number }
export const PROPOSE_COST = 14;
export function proposalCatalog(s: GameState): CatalogEntry[] {
  const on = nextMeeting(s, 14); return PROPOSALS.map(d => { const r = blocked(s, d, on); return { key: d.key, title: d.title, body: d.body, threshold: d.sup ? SUPER_VOTES : NORMAL_VOTES, effectiveYear: effYear(s, d), available: !r, ...(r ? { reason: r } : {}), costCapital: PROPOSE_COST }; });
}
export function propose(s: GameState, key: string): ActionResult {
  const def = proposalDef(key), me = player(s); if (!def) return fail('Esa propuesta no existe.');
  const on = nextMeeting(s, 14), why = blocked(s, def, on); if (why) return fail(why);
  if (openProposals(s).some(p => p.proposer === me.id)) return fail('Ya tenés una propuesta en la mesa.');
  if (me.politicalCapital < PROPOSE_COST) return fail(`Te falta capital político: cuesta ${PROPOSE_COST} y tenés ${Math.floor(me.politicalCapital)}.`);
  me.politicalCapital -= PROPOSE_COST; const p = openProposal(s, def, me.id, on); p.playerVote = 'yes'; practice(s, 'politics', 1);
  if (hasPerk(s, 'reglamentista')) for (const t of aiTeams(s)) p.lobby[t.id] = 8;
  emitNews(s, 'pol.proposal', { propuesta: lower(p.title), equipo: me.name }, [me.id]);
  return ok(undefined, `Entra en la reunión del ${fechaCorta(on)}. Tenés hasta entonces para juntar votos.`);
}

// ───────────── Día a día ─────────────
export function dailyPolitics(s: GameState): void {
  for (const p of openProposals(s)) {
    if (p.votesOn <= s.date) resolveVote(s, p);
    else if (!p.playerVote && diffDays(s.date, p.votesOn) === MAIL_DAYS) askVote(s, p);
  }
  const m = nextMeeting(s, 1); if (diffDays(s.date, m) === OPEN_DAYS) openAgenda(s, m);
  concordeDay(s);
}

// ───────────── Pacto de la Concordia ─────────────
const CONCORDE_STEPS: Record<string, { subject: string; body: string }> = {
  '03-10': { subject: 'Pacto de la Concordia: empieza la negociación', body: 'El pacto vence a fin de año y la empresa de la Fórmula 1 (FOM) abrió la carpeta. Antes de hablar de números hay que decidir con quién te sentás.' },
  '06-16': { subject: 'Pacto de la Concordia: primer borrador', body: 'Llegó el primer reparto de premios. Los de arriba lo quieren más empinado, los del medio más parejo, y la FOM escucha al que grita mejor.' },
  '09-22': { subject: 'Pacto de la Concordia: última ronda', body: 'Queda una vuelta de negociación. Después de esto se firma o se empieza el año sin contrato, y nadie quiere eso.' },
};
function concordeDay(s: GameState): void {
  if (s.politics.concorde.until !== s.year) return; const md = s.date.slice(5), st = CONCORDE_STEPS[md];
  if (st) addInbox(s, {
    kind: 'fia', from: 'Dirección comercial de la F1', fromRole: 'FOM', subject: st.subject, body: st.body, urgent: true, expires: addDays(s.date, 10), defaultChoice: 'wait', link: { screen: 'politics' },
    choices: [
      { id: 'big', label: 'Ir con los grandes', hint: 'Más plata para el que termina arriba.', action: 'w:concorde:steep' }, { id: 'block', label: 'Armar bloque con el medio de la tabla', hint: 'Reparto más parejo para todos.', action: 'w:concorde:flat' },
      { id: 'solo', label: 'Negociar por tu cuenta', hint: 'Podés sacar un bono propio, si pesás lo suficiente.', action: 'w:concorde:solo' }, { id: 'wait', label: 'Esperar', hint: 'Que se desgasten los otros.' },
    ],
  });
  if (md === '11-20') {
    const tilt = clamp(numFlag(s, 'world:conc.tilt') + normal(s, 0, 0.35), -1, 1), sh = s.politics.concorde.shares, m = 1 / Math.max(1, sh.length), k = 1 + tilt * 0.22;
    s.politics.concorde = { until: s.year + 5, shares: sh.map(x => round(m + (x - m) * k, 4)) }; const bonus = numFlag(s, 'world:conc.bonus'); s.flags['world:concorde.bonusM'] = round(bonus, 1); if (bonus > 0) s.flags['world:concorde.bonusTeam'] = s.playerTeam; else unflag(s, 'world:concorde.bonusTeam');
    unflag(s, 'world:conc.tilt'); unflag(s, 'world:conc.bonus');
    addInbox(s, { kind: 'fia', from: 'Dirección comercial de la F1', fromRole: 'FOM', subject: `Pacto de la Concordia firmado hasta ${s.year + 5}`, link: { screen: 'politics' }, body: `Firmaron los ${sh.length} equipos. El reparto queda ${tilt > 0.15 ? 'más empinado: el que gana cobra más' : tilt < -0.15 ? 'más parejo entre el primero y el último' : 'casi como estaba'}.${bonus > 0 ? ` Además conseguiste un bono propio de US$ ${bonus.toFixed(1).replace('.', ',')} M por año.` : ''}` });
    emitNews(s, 'pol.concorde', { anio: s.year + 5 }, [], true);
  }
}
export function concordeChoice(s: GameState, side: string): string {
  const me = player(s), w = (managerSkill(s, 'politics') + managerSkill(s, 'negotiation')) / 200 + me.politicalCapital / 250; practice(s, 'politics', 1);
  if (side === 'solo') { if (rnd(s) < w * 0.7) { s.flags['world:conc.bonus'] = clamp(numFlag(s, 'world:conc.bonus') + 1 + 2.5 * w, 0, 8); return 'La FOM anotó un bono a tu nombre. Falta que sobreviva a la firma.'; } for (const t of aiTeams(s)) relTeamsDelta(s, me.id, t.id, -3); return 'Se enteraron los demás y no sacaste nada. Cayó mal.'; }
  const d = side === 'steep' ? 1 : -1; s.flags['world:conc.tilt'] = clamp(numFlag(s, 'world:conc.tilt') + d * 0.35 * (0.6 + w), -1, 1);
  for (const t of aiTeams(s)) relTeamsDelta(s, me.id, t.id, (teamPos(s, t.id) <= 4 ? 1 : -1) * d * 3); return side === 'steep' ? 'Los de arriba te sumaron a su mesa.' : 'El bloque del medio ya tiene vocero: vos.';
}
export const isVoteMail = (m: InboxItem): boolean => !!m.choices?.some(c => c.action?.startsWith('w:vote:'));
export const inVotingSeason = (s: GameState): boolean => monthOf(s.date) !== 1 && monthOf(s.date) !== 12;
