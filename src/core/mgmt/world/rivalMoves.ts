/**
 * Los otros jefes también juegan: llaman por un choque, reclaman por un fichaje, cobran lo que les debés, te avisan de algo o te contestan en
 * público. Siempre por un hecho de la partida y con lo que recuerdan de vos. Una movida cada cinco o seis semanas, nunca dos seguidas del mismo.
 */
import type { GameState, ISODate, InboxItem, Team, TeamId } from '../../types';
import { clamp } from '../../util/math';
import { addDays, diffDays, fechaLarga } from '../../util/dates';
import { chance, weighted } from '../../util/rng';
import { addInbox, aiTeams, driverName, isPending, lastDoneRound, moraleEvent, numFlag, player, unflag } from '../common';
import { promiseVote } from './commitments';
import { daysSince, hasPerk, managerSkill, teamPos } from './ctx';
import { applyEffects, summarize } from './effects';
import { DOUBT, makeLegal, riskiest, selfReport } from './legal';
import { practice } from './manager';
import { emitNews, teamVars } from './news';
import { openProposals } from './politics';
import { addMedia } from './press';
import { addFavor, bossMemory, favor, remember } from './rivals';
import { bossName, PART } from './vars';

interface Move { w: number; team: TeamId; go: () => InboxItem }
const EVERY = 33;
/** Pacto de no llamarse la gente: fecha hasta la que rige, o null. personas puede leerlo para que ese rival no tiente a tu plantel. */
export const pactUntil = (s: GameState, team: TeamId): ISODate | null => { const v = s.flags[`world:pact.${team}`]; return typeof v === 'string' && v >= s.date ? v : null; };
const quote = (x: string): string => `${x.charAt(0).toLowerCase()}${x.slice(1)}`;

function mail(s: GameState, t: Team, m: { subject: string; body: string; choices?: InboxItem['choices']; def?: string; days?: number }): InboxItem {
  return addInbox(s, { kind: m.choices ? 'decision' : 'info', from: bossName(s, t.id), fromRole: `Jefe de equipo, ${t.name}`, subject: m.subject, body: m.body, link: { screen: 'politics', id: t.id }, ...(m.choices ? { choices: m.choices, defaultChoice: m.def ?? m.choices[m.choices.length - 1]!.id, expires: addDays(s.date, m.days ?? 5) } : {}) });
}
const act = (t: TeamId, what: string, how: string, extra = ''): string => `w:rival:${t}:${what}.${how}${extra ? `.${extra}` : ''}`;

function moves(s: GameState): Move[] {
  const me = player(s), out: Move[] = [], r = lastDoneRound(s), fresh = r && diffDays(r.dates[1], s.date) <= 6, res = fresh ? r.results.RACE : undefined;
  // choque del domingo entre un auto tuyo y uno de ellos
  if (res && r) for (const e of res.events) {
    if (e.type !== 'contact') continue; const a = res.classification.find(c => c.idx === e.car), b = res.classification.find(c => c.idx === e.other); if (!a || !b || a.teamId === b.teamId) continue;
    const mine = a.teamId === me.id ? a : b.teamId === me.id ? b : null, his = mine === a ? b : a; if (!mine || his.damageCost + (his.status === 'dnf' ? 1 : 0) < 0.3) continue; const t = s.teams[his.teamId]!, md = driverName(s, mine.driverId), hd = driverName(s, his.driverId);
    out.push({ w: 6, team: t.id, go: () => mail(s, t, { subject: `Lo de ${md} con ${hd}`, body: `Vi la repetición del ${r.gpName} nueve veces. Tu piloto le rompió la carrera al mío${his.status === 'dnf' ? ' y nos volvimos con medio auto en una caja' : ''}.\n\nNo te llamo por la plata del arreglo. Te llamo para saber qué vas a decir vos cuando te pregunten.`,
      choices: [{ id: 'own', label: 'Reconocer que fue de mi piloto', hint: 'El rival lo valora. Tu piloto, no.', action: act(t.id, 'crash', 'own', mine.driverId) }, { id: 'back', label: 'Respaldar a mi piloto', hint: 'Tu piloto lo agradece. El otro jefe se lo guarda.', action: act(t.id, 'crash', 'back', mine.driverId) }, { id: 'race', label: 'Fue un toque de carrera', hint: 'No conforma a nadie, no rompe nada.', action: act(t.id, 'crash', 'race', mine.driverId) }], def: 'race', days: 4 }) });
  }
  // le sacaste gente
  const took = s.market.transferLog.filter(x => x.kind === 'staffSign' && x.to === me.id && x.from && s.teams[x.from] && x.from !== me.id && diffDays(x.date, s.date) <= 20)[0], tt = took?.from ? s.teams[took.from] : undefined, name = took ? s.staff[took.who]?.name : undefined;
  if (tt && name && !pactUntil(s, tt.id) && s.flags['world:rvStaff'] !== took!.who) out.push({ w: 5, team: tt.id, go: () => { s.flags['world:rvStaff'] = took!.who; return mail(s, tt, { subject: `Te llevaste a ${name}`, body: `Me enteré por el abogado, que es la peor forma de enterarse. ${name} tenía escritorio, equipo y un cumpleaños la semana que viene acá.\n\n¿Vamos a pasar todo el año llamando a la gente del otro?`,
    choices: [{ id: 'market', label: 'Así funciona el mercado', hint: 'Verdad incómoda. Puede devolverte la visita.', action: act(tt.id, 'staff', 'market') }, { id: 'pact', label: 'Proponer un pacto: un año sin llamarnos la gente', hint: 'Si acepta, los dos quedan atados. Romperlo se recuerda.', action: act(tt.id, 'staff', 'pact') }, { id: 'sorry', label: 'Pedirle disculpas y deberle una', hint: 'Baja la tensión. Un favor debido se cobra.', action: act(tt.id, 'staff', 'sorry') }], def: 'market' }); } });
  for (const t of aiTeams(s)) {
    const rel = me.relTeams[t.id] ?? 0, mem = bossMemory(s, t.id), bad = mem.find(m => m.delta < -5 && diffDays(m.date, s.date) < 300), close = Math.abs(teamPos(s, t.id) - teamPos(s, me.id)) <= 2, p = openProposals(s).find(x => x.playerVote && x.playerVote !== 'abstain' && diffDays(s.date, x.votesOn) > 6);
    // pica en público
    if (bad && rel < -20 && close && daysSince(s, s.flags[`world:jab.${t.id}`]) > 150) out.push({ w: 2.2 - rel / 50, team: t.id, go: () => { s.flags[`world:jab.${t.id}`] = s.date; emitNews(s, 'press.war', { ...teamVars(s, t.id), rival: me.name }, [t.id, me.id], true);
      return mail(s, { ...t }, { subject: 'Antes de que lo leas en otro lado', body: `Hoy me preguntaron por ${me.name} y contesté lo que pienso. No me olvido de esto: ${quote(bad.text)}, el ${fechaLarga(bad.date)}. Mejor que lo sepas por mí.`, choices: [{ id: 'hit', label: 'Contestarle con todo', hint: 'La afición lo festeja. La relación se hunde y sube la presión.', action: act(t.id, 'jab', 'hit') }, { id: 'joke', label: 'Contestar con humor', hint: 'Depende de tu oficio con la prensa.', action: act(t.id, 'jab', 'joke') }, { id: 'call', label: 'Llamarlo y hablarlo', hint: 'Sin cámaras. Puede empezar a cerrar el tema.', action: act(t.id, 'jab', 'call') }, { id: 'silence', label: 'No contestar', hint: 'La nota dura un día. La fábrica esperaba algo más.', action: act(t.id, 'jab', 'silence') }], def: 'silence', days: 2 }); } });
    // te cobra un favor
    if (favor(s, t.id) < 0 && p) out.push({ w: 4, team: t.id, go: () => { const want = (p.stances[t.id] ?? 0) >= 0 ? 'yes' : 'no'; return mail(s, t, { subject: 'Vengo a cobrar', body: `Me debés una y los dos lo sabemos. Se vota «${p.title}» el ${fechaLarga(p.votesOn)}. Necesito tu voto ${want === 'yes' ? 'a favor' : 'en contra'}.\n\nCon eso quedamos a mano.`, choices: [{ id: 'pay', label: 'Pagar: darle mi voto', hint: 'Se salda la deuda. Queda como palabra dada.', action: act(t.id, 'debt', 'pay', `${p.id}.${want}`) }, { id: 'later', label: 'Esta vez no puedo', hint: 'La deuda crece y se la guarda.', action: act(t.id, 'debt', 'later') }], def: 'later', days: Math.max(2, diffDays(s.date, p.votesOn) - 4) }); } });
    // aviso de amigo: tu pieza está floja y lo comentan
    const d = riskiest(me); if (d && d.legality < DOUBT + 2 && (rel > 25 || favor(s, t.id) > 0) && daysSince(s, s.flags['world:rvTip']) > 100) out.push({ w: 1.4 + rel / 60, team: t.id, go: () => { s.flags['world:rvTip'] = s.date; const foe = aiTeams(s).filter(x => x.id !== t.id).sort((a, b) => (me.relTeams[a.id] ?? 0) - (me.relTeams[b.id] ?? 0))[0]!; return mail(s, t, { subject: 'Un aviso, entre nosotros', body: `En ${foe.name} están sacando fotos de ${PART[d.type]} de tu auto. Ya preguntaron en la FIA, sin poner nombre. No hace falta ser adivino.\n\nYo que vos llego antes que ellos.`, choices: [{ id: 'fia', label: 'Consultar a la FIA por las buenas', hint: 'Si la pieza es defendible, la dejan por escrito. Si no, hay que cambiarla, sin sanción.', action: act(t.id, 'tip', 'fia') }, { id: 'pull', label: 'Volver a una versión más segura', hint: 'Perdés rendimiento y dormís.', action: act(t.id, 'tip', 'pull') }, { id: 'keep', label: 'Agradecer y no tocar nada', hint: 'Seguís con la ventaja y con el riesgo.', action: act(t.id, 'tip', 'keep') }], def: 'keep' }); } });
    // junta votos contra el tuyo
    if (bad && rel < -40 && p && s.flags[`world:against.${p.id}`] === undefined) out.push({ w: 2, team: t.id, go: () => { s.flags[`world:against.${p.id}`] = t.id; const sg = p.playerVote === 'yes' ? 1 : -1, l = aiTeams(s).filter(x => x.id !== t.id).sort((a, b) => Math.abs(p.stances[a.id] ?? 0) - Math.abs(p.stances[b.id] ?? 0)).slice(0, 3); for (const x of l) p.lobby[x.id] = clamp((p.lobby[x.id] ?? 0) - sg * 11, -80, 80);
      return addInbox(s, { kind: 'fia', from: 'Asuntos reglamentarios', fromRole: me.name, subject: `${t.name} junta votos en tu contra`, body: `${bossName(s, t.id)} está llamando a ${l.map(x => x.name).join(', ')} para que voten al revés que vos en «${p.title}». Lo que se comenta es que no te perdona esto: ${quote(bad.text)}.\n\nTodavía hay tiempo para llamar primero.`, link: { screen: 'politics', id: p.id } }); } });
    // saludo después de ganar
    const win = res?.classification.find(c => c.pos === 1 && c.teamId === me.id); if (win && r && rel > 15 && daysSince(s, s.flags['world:rvHail']) > 120) out.push({ w: 1 + rel / 50, team: t.id, go: () => { s.flags['world:rvHail'] = s.date; remember(s, t.id, 2, `El saludo después del ${r.gpName}`); return mail(s, t, { subject: `Lo del ${r.gpName}`, body: `Bien ganado. ${driverName(s, win.driverId)} hizo lo que nosotros simulamos el viernes y descartamos por imposible. Ya cambié de simulación.\n\nDisfrutalo hasta el jueves.` }); } });
  }
  return out;
}
/** Martes: como mucho una movida. Los choques no esperan el turno. */
export function rivalMoves(s: GameState): void {
  if (s.inbox.some(m => isPending(m) && m.choices!.some(c => c.action?.startsWith('w:rival')))) return; const wait = daysSince(s, s.flags['world:rvLast']), last = String(s.flags['world:rvWho'] ?? '');
  const l = moves(s).filter(m => (wait >= EVERY ? true : wait >= 14 && m.w >= 6)).map(m => ({ ...m, w: m.team === last ? m.w * 0.25 : m.w })); if (!l.length || !chance(s, wait > 60 ? 0.9 : 0.55)) return;
  const m = weighted(s, l, x => x.w); m.go(); s.flags['world:rvLast'] = s.date; s.flags['world:rvWho'] = m.team; s.flags['world:n.rivalMoves'] = numFlag(s, 'world:n.rivalMoves') + 1;
}
export function rivalChoice(s: GameState, team: TeamId, arg: string): string {
  const [what = '', how = '', x = '', y = ''] = arg.split('.'), t = s.teams[team]; if (!t) return ''; const boss = bossName(s, team), d = s.drivers[x];
  switch (`${what}.${how}`) {
    case 'crash.own': remember(s, team, 9, 'Reconociste la culpa de tu piloto'); if (d) { moraleEvent(s, d.id, -5, 'mor.notBacked'); d.relTeam = clamp(d.relTeam - 6, -100, 100); } return `${boss} lo agradeció. ${d ? `${d.last} se enteró por la prensa.` : ''}`;
    case 'crash.back': remember(s, team, -9, 'Respaldaste a tu piloto después del choque'); if (d) { moraleEvent(s, d.id, 4, 'mor.backed'); d.relTeam = clamp(d.relTeam + 6, -100, 100); } return d ? `${d.last} supo que lo defendiste.` : '';
    case 'crash.race': remember(s, team, -2, 'El choque que llamaste «toque de carrera»'); return 'Lo dejaron ahí. Por ahora.';
    case 'staff.market': remember(s, team, -10, 'Le sacaste gente y le dijiste que así era el mercado'); return `${boss} cortó sin saludar.`;
    case 'staff.pact': practice(s, 'negotiation', 0.8); if (chance(s, clamp(0.35 + managerSkill(s, 'negotiation') / 200 + (player(s).relTeams[team] ?? 0) / 200, 0.15, 0.9))) { s.flags[`world:pact.${team}`] = addDays(s.date, 365); remember(s, team, 7, 'El pacto de no llamarse la gente'); return `Pacto cerrado con ${t.name} hasta el ${fechaLarga(addDays(s.date, 365))}.`; } remember(s, team, -4, 'Propusiste un pacto justo después de sacarle gente'); return `${boss} dijo que los pactos se proponen antes, no después.`;
    case 'staff.sorry': addFavor(s, team, -1); remember(s, team, 6, 'Le pediste disculpas por el fichaje'); return `Ahora le debés una a ${t.name}.`;
    case 'jab.hit': remember(s, team, -10, 'Le contestaste en público'); addMedia(s, 1); return summarize(applyEffects(s, [{ type: 'fanbase', value: 1.2 }, { type: 'flag', target: 'climate.pressure', value: 4 }, { type: 'flag', target: 'climate.unity', value: 2 }], { reasonKey: 'press.attack' }));
    case 'jab.joke': { practice(s, 'media', 0.6); const good = chance(s, clamp(0.25 + managerSkill(s, 'media') / 130 + (hasPerk(s, 'titular') ? 0.12 : 0), 0.2, 0.92)); return good ? `Se rieron hasta en ${t.name}. ${summarize(applyEffects(s, [{ type: 'fanbase', value: 1 }, { type: 'reputation', value: 1 }], {}))}` : `El chiste no cayó bien. ${summarize(applyEffects(s, [{ type: 'reputation', value: -1 }], {}))}`; }
    case 'jab.call': practice(s, 'politics', 0.6); if (chance(s, clamp(0.3 + managerSkill(s, 'politics') / 160, 0.3, 0.85))) { remember(s, team, 10, 'Llamaste en vez de contestar por la prensa'); return `${boss} no se lo esperaba. Quedaron en almorzar.`; } return `${boss} no atendió.`;
    case 'jab.silence': return summarize(applyEffects(s, [{ type: 'flag', target: 'climate.factoryMorale', value: -1 }, { type: 'flag', target: 'climate.pressure', value: -1 }], {}));
    case 'debt.pay': addFavor(s, team, 1); promiseVote(s, x, team, y); remember(s, team, 6, 'Pagaste lo que debías'); return `Quedaste a mano con ${t.name}. Ahora hay que votar como dijiste.`;
    case 'debt.later': remember(s, team, -9, 'Te fue a cobrar un favor y no pagaste'); return `${boss} dijo que la próxima no va a llamar por teléfono.`;
    case 'tip.fia': return selfReport(s);
    case 'tip.pull': { const p = riskiest(player(s)); if (!p) return ''; makeLegal(p, 0.3); return `${p.name}: volvés a una versión sin discusión posible.`; }
    case 'tip.keep': remember(s, team, 1, 'Le agradeciste el aviso'); return 'Seguís con la pieza tal como está.';
    default: return '';
  }
}
/** Romper el pacto: fichar gente de alguien con quien habías acordado no hacerlo. */
export function checkPacts(s: GameState): void {
  for (const x of s.market.transferLog.filter(q => q.date >= addDays(s.date, -1))) if (x.kind === 'staffSign' && x.to === s.playerTeam && x.from && x.date === addDays(s.date, -1) && pactUntil(s, x.from)) { unflag(s, `world:pact.${x.from}`); remember(s, x.from, -26, `Rompiste el pacto y te llevaste a ${s.staff[x.who]?.name ?? 'uno de los suyos'}`); }
}
