/** Directivas técnicas, protestas con depósito, investigaciones, defensas y apelaciones. */
import type { ActionResult, GameState, Id, Investigation, PartDesign, PartType, Team, TeamId } from '../../types';
import { clamp, round } from '../../util/math';
import { addDays, diffDays, fechaLarga } from '../../util/dates';
import { dinero } from '../../util/format';
import { chance, rnd, rndInt, weighted } from '../../util/rng';
import { addInbox, addLedger, addMoment, aiTeams, allTeams, boardEvent, fail, lastDoneRound, log, newId, numFlag, ok, player, relTeamsDelta, schedule, unflag } from '../common';
import { disqualify } from '../penalties';
import { hasPerk, managerSkill } from './ctx';
import { fittedDesigns } from './effects';
import { emitNews, teamVars } from './news';
import { practice } from './manager';
import { tec } from './neighbors';
import { factContradicts } from './press';
import { remember } from './rivals';
import { PART } from './vars';

/** Depósito de 20.000 € y 5.000 € administrativos (2026), en M USD. Si se pierde, cuenta en el tope de gastos. */
export const DEPOSIT = 0.0235, ADMIN = 0.006;
/** Por debajo de esto una pieza es discutible (la mediana de la grilla ronda 84). */
export const DOUBT = 74;
const PARTS: readonly PartType[] = ['frontWing', 'rearWing', 'floor', 'sidepods', 'suspension', 'brakes', 'gearbox', 'chassis'];
export const isPart = (x: string): x is PartType => (PARTS as readonly string[]).includes(x);

export const riskiest = (t: Team, type?: PartType): PartDesign | null => fittedDesigns(t).find(d => !type || d.type === type) ?? null;
/** Vuelve legal un diseño: pierde unas centésimas. `stats` es el aporte total de la pieza, así que el recorte lo calcula tecnica (también corrige lo esperado y lo medido). */
export function makeLegal(d: PartDesign, loss = 0.25): void {
  const f = tec('legalise'); if (f) f(d, loss); d.legality = Math.max(d.legality, 90);
}
export const evidenceOn = (s: GameState, team: TeamId, part: PartType): number => numFlag(s, `world:evid.${team}.${part}`);

// ───────────── Investigaciones ─────────────
const SUBJECT: Record<string, string> = { cap: 'el informe del tope de gastos', espionage: 'el origen de cierta información técnica', pu: 'el uso de la unidad de potencia', procedure: 'un procedimiento del fin de semana' };
export const subjectText = (x: Investigation['subject']): string => (isPart(x) ? PART[x] : SUBJECT[x] ?? x);

export function openInvestigation(s: GameState, o: { accused: TeamId; by: TeamId | 'fia'; subject: Investigation['subject']; evidence: number; days: number }): Investigation {
  const v: Investigation = { id: newId(s, 'i'), date: s.date, accused: o.accused, by: o.by, subject: o.subject, evidence: clamp(Math.round(o.evidence), 0, 100), resolvesOn: addDays(s.date, o.days), status: 'open' };
  s.politics.investigations.unshift(v); if (s.politics.investigations.length > 40) s.politics.investigations.length = 40;
  const r = lastDoneRound(s); if (r) s.flags[`world:invRound.${v.id}`] = r.round;
  if (o.accused === s.playerTeam) askDefense(s, v);
  log(s, 'world', `investigación ${o.subject} contra ${o.accused} por ${o.by}`); return v;
}
function askDefense(s: GameState, v: Investigation): void {
  const part = isPart(v.subject), d = part ? riskiest(player(s), v.subject as PartType) : null, risky = d ? d.legality < DOUBT - 8 : v.evidence > 50, by = v.by === 'fia' ? null : s.teams[v.by];
  addInbox(s, {
    kind: 'fia', urgent: true, from: 'Comisarios deportivos', fromRole: 'FIA', subject: `Audiencia por ${subjectText(v.subject)}`, link: { screen: 'politics', id: v.id }, expires: addDays(v.resolvesOn, -1), defaultChoice: 'argue',
    body: `${by ? `${by.name} presentó una protesta` : 'La FIA abrió una investigación'} sobre ${subjectText(v.subject)} de ${player(s).name}. La audiencia es el ${fechaLarga(v.resolvesOn)}.\n\n${part ? `Tu gente dice que ${d ? d.name : 'la pieza'} ${risky ? 'está muy al límite y que los planos pueden jugar en contra' : 'es defendible con los planos en la mano'}.` : 'Tu gente está juntando los papeles.'}\n\nSi no contestás, va tu abogado a discutir la letra del reglamento.`,
    choices: [
      { id: 'open', label: 'Abrir los planos y mostrar todo', hint: risky ? 'Si la pieza está al límite, se nota más.' : 'Si estás en regla, es lo que más pesa.', action: `w:defend:${v.id}:open` },
      { id: 'argue', label: 'Discutir la letra del reglamento', hint: 'Depende de tu oficio político.', action: `w:defend:${v.id}:argue` },
      ...(part ? [{ id: 'settle', label: 'Retirar la pieza y cerrar el tema', hint: 'Sin sanción, pero perdés rendimiento y queda la sospecha.', action: `w:defend:${v.id}:settle` }] : []),
    ],
  });
}
export function defend(s: GameState, id: Id, how: string): string {
  const v = s.politics.investigations.find(x => x.id === id); if (!v || v.status !== 'open') return 'El caso ya estaba cerrado.';
  const t = player(s), d = isPart(v.subject) ? riskiest(t, v.subject) : null, L = d?.legality ?? 100 - v.evidence, key = `world:def.${id}`; practice(s, 'politics', 1);
  if (how === 'open') { s.flags[key] = (L - 64) * 0.8 + (hasPerk(s, 'aval') ? 10 : 0); return 'Los comisarios tienen los planos completos.'; }
  if (how === 'argue') { s.flags[key] = (managerSkill(s, 'politics') - 45) * 0.45 + t.relFIA * 0.12 + (hasPerk(s, 'aval') ? 12 : 0); return 'Tu abogado y vos van a discutir el texto.'; }
  v.status = 'settled'; v.penaltyKey = 'pen.settled'; if (d) makeLegal(d, 0.3); unflag(s, `world:invRound.${id}`); t.relFIA = clamp(t.relFIA + 2, -100, 100);
  return `Retiraste ${subjectText(v.subject)} tal como estaba. No hay sanción.`;
}
/** Sanción según el tema. Devuelve el texto. */
function punish(s: GameState, v: Investigation, t: Team, d: PartDesign | null, roundNo: number): string {
  const fine = (a: number, b: number, dec: number): string => { const f = round(a + rnd(s) * b, dec); addLedger(s, t.id, 'fines', -f, { inCap: false, noteKey: 'led.fine' }); return dinero(f); };
  if (isPart(v.subject)) {
    const L = d?.legality ?? 100, r = s.season.rounds.find(q => q.round === roundNo && q.status === 'done'); const ban = L < 50 && !!tec('banDesign')?.(s, t.id, v.subject); if (d && !ban) makeLegal(d);
    if (L < 42 && r) {
      const ids = (r.results.RACE?.classification ?? []).filter(c => c.teamId === t.id && c.status !== 'dsq').map(c => c.driverId);
      if (ids.length && disqualify(s, r.round, ids, 'world.protest').ok) { v.penaltyKey = 'pen.dsq'; if (t.isPlayer) addMoment(s, 8, 'mom.dsq', { gp: r.gpName, pieza: PART[v.subject] }, r.round); return `descalificación en el ${r.gpName} y pieza prohibida`; }
    }
    v.penaltyKey = 'pen.modify'; return `multa de ${fine(0.05, 0.2, 2)} y pieza que cambiar antes de la próxima carrera`;
  }
  if (v.subject === 'cap') { const m = fine(0.45, 4, 1); t.atr.pct = clamp(t.atr.pct - 7, 30, 130); v.penaltyKey = 'pen.cap'; return `multa de ${m} y menos horas de túnel`; }
  if (v.subject === 'espionage') {
    const m = fine(2, 6, 1); v.penaltyKey = 'pen.espionage';
    if (t.isPlayer) { boardEvent(s, t.id, -8, 'board.scandal'); s.manager.reputation = clamp(s.manager.reputation - 5, 0, 100); s.climate.pressure = clamp(s.climate.pressure + 10, 0, 100); addMoment(s, 7, 'mom.scandal', { monto: m }); }
    return `multa de ${m}`;
  }
  v.penaltyKey = 'pen.fine'; return `multa de ${fine(0.03, 0.2, 2)}`;
}
function resolve(s: GameState, v: Investigation): void {
  const t = s.teams[v.accused]; if (!t) { v.status = 'cleared'; return; }
  const part = isPart(v.subject), d = part ? riskiest(t, v.subject as PartType) : null, L = d?.legality ?? 100 - v.evidence, def = numFlag(s, `world:def.${v.id}`), at = numFlag(s, `world:invRound.${v.id}`); unflag(s, `world:def.${v.id}`); unflag(s, `world:invRound.${v.id}`);
  const x = (64 - L) * 1.1 + (v.evidence - 30) * 0.5 - def - t.relFIA * 0.06, guilty = rnd(s) < 1 / (1 + Math.exp(-x / 14)); v.status = guilty ? 'guilty' : 'cleared';
  const by = v.by !== 'fia' ? s.teams[v.by] ?? null : null, what = subjectText(v.subject), sanction = guilty ? punish(s, v, t, d, at) : '';
  if (guilty) { t.relFIA = clamp(t.relFIA - 4, -100, 100); if (by) addLedger(s, by.id, 'other_in', DEPOSIT - ADMIN, { noteKey: 'led.deposit' }); }
  else if (by) { by.finance.capSpentM += DEPOSIT; by.politicalCapital = clamp(by.politicalCapital - 4, 0, 100); }
  if (by?.isPlayer) remember(s, t.id, guilty ? -8 : -12, guilty ? `Tu protesta le costó caro por ${what}` : `Lo protestaste por ${what} y no había nada`);
  else if (by && t.isPlayer) remember(s, by.id, guilty ? -4 : -8, `Te protestó por ${what}${guilty ? ' y ganó' : ' y perdió'}`);
  else if (by) relTeamsDelta(s, by.id, t.id, guilty ? -8 : -12);
  if (t.isPlayer) {
    addInbox(s, {
      kind: 'fia', urgent: true, from: 'Comisarios deportivos', fromRole: 'FIA', subject: guilty ? `Decisión: ${what}, en infracción` : `Decisión: ${what}, sin infracción`, link: { screen: 'politics', id: v.id },
      body: guilty ? `Los comisarios encontraron una infracción. Sanción: ${sanction}.${part ? ' Podés apelar: tarda unas cinco semanas y la sanción queda firme mientras tanto. Si no contestás en cuatro días, se da por aceptada.' : ''}` : `Los comisarios no encontraron infracción. ${by ? `${by.name} pierde el depósito, que además le cuenta en el tope de gastos.` : 'El expediente queda archivado.'}`,
      ...(guilty && part ? { expires: addDays(s.date, 4), defaultChoice: 'accept', choices: [{ id: 'appeal', label: 'Apelar ante el Tribunal Internacional', hint: 'Cuesta plata y capital político. Se gana pocas veces.', action: `w:appeal:${v.id}` }, { id: 'accept', label: 'Aceptar y seguir', hint: 'El tema se muere acá.' }] } : {}),
    });
    if (guilty && part) factContradicts(s, 'legal');
    if (!guilty) s.flags['world:n.cleared'] = numFlag(s, 'world:n.cleared') + 1;
  } else if (by?.isPlayer) {
    addInbox(s, { kind: 'fia', from: 'Comisarios deportivos', fromRole: 'FIA', subject: `Tu protesta contra ${t.name}: ${guilty ? 'aceptada' : 'rechazada'}`, link: { screen: 'politics', id: v.id }, body: guilty ? `Los comisarios te dieron la razón sobre ${what}. Sanción: ${sanction}. Te devuelven el depósito.` : `Los comisarios revisaron ${what} de ${t.name} y no vieron infracción. Perdés el depósito de ${dinero(DEPOSIT)}, que cuenta en el tope de gastos.` });
    if (guilty) { practice(s, 'politics', 2); s.flags['world:n.protestWon'] = numFlag(s, 'world:n.protestWon') + 1; addMoment(s, 6, 'mom.protestWon', { rival: t.name, pieza: what }); } else s.manager.reputation = clamp(s.manager.reputation - 1, 0, 100);
  }
  emitNews(s, guilty ? 'pol.guilty' : 'pol.cleared', { ...teamVars(s, t.id), pieza: what, causa: sanction }, [v.accused, v.by], guilty);
}
export function appeal(s: GameState, id: Id): string {
  const v = s.politics.investigations.find(x => x.id === id), t = player(s); if (!v || v.status !== 'guilty') return '';
  addLedger(s, t.id, 'fines', -(DEPOSIT + ADMIN), { inCap: false, noteKey: 'led.deposit' }); addLedger(s, t.id, 'politics', -0.25, { inCap: false, noteKey: 'led.lawyers' }); t.politicalCapital = clamp(t.politicalCapital - 6, 0, 100);
  schedule(s, rndInt(s, 28, 38), 'world:appeal', { id }); return 'Apelación presentada. El Tribunal responde en unas cinco semanas.';
}
export function resolveAppeal(s: GameState, id: Id): void {
  const v = s.politics.investigations.find(x => x.id === id), t = player(s); if (!v || v.accused !== t.id) return; practice(s, 'politics', 1.5);
  const won = rnd(s) < clamp(0.1 + managerSkill(s, 'politics') / 500 + (60 - v.evidence) / 400, 0.05, 0.38);
  if (won) { v.status = 'cleared'; delete v.penaltyKey; addLedger(s, t.id, 'other_in', DEPOSIT, { noteKey: 'led.deposit' }); s.manager.reputation = clamp(s.manager.reputation + 3, 0, 100); s.flags['world:n.appealWon'] = numFlag(s, 'world:n.appealWon') + 1; }
  addInbox(s, { kind: 'fia', urgent: true, from: 'Tribunal Internacional de Apelación', fromRole: 'FIA', subject: `Apelación ${won ? 'aceptada' : 'rechazada'}: ${subjectText(v.subject)}`, link: { screen: 'politics', id }, body: won ? `El Tribunal anuló la decisión sobre ${subjectText(v.subject)}, te devuelve el depósito y deja escrito que la interpretación de tu equipo era razonable. Los resultados deportivos no se tocan.` : `El Tribunal confirmó la decisión de los comisarios sobre ${subjectText(v.subject)}. No hay más instancias.` });
}

// ───────────── Protestas ─────────────
/** Se protesta después de la carrera: la ventana real es de 30 minutos, acá dura hasta el lunes. */
export function protestWindow(s: GameState): boolean { const r = lastDoneRound(s), d = r ? diffDays(r.dates[1], s.date) : 99; return s.weekend?.stage === 'debrief' || (d >= 0 && d <= 1); }
export function protest(s: GameState, team: TeamId, part: PartType): ActionResult {
  const t = s.teams[team], me = player(s); if (!t || t.isPlayer) return fail('Elegí un equipo rival.');
  if (!protestWindow(s)) return fail('Sólo se puede protestar apenas termina una carrera.');
  if (s.politics.investigations.some(v => v.status === 'open' && v.by === me.id)) return fail('Ya tenés una protesta en curso.');
  if (s.politics.investigations.some(v => v.status === 'open' && v.accused === team)) return fail(`${t.name} ya está bajo investigación.`);
  addLedger(s, me.id, 'fines', -DEPOSIT, { inCap: false, noteKey: 'led.deposit' });
  openInvestigation(s, { accused: team, by: me.id, subject: part, evidence: 14 + evidenceOn(s, team, part), days: rndInt(s, 2, 9) }); unflag(s, `world:evid.${team}.${part}`); practice(s, 'politics', 1);
  s.flags['world:n.protests'] = numFlag(s, 'world:n.protests') + 1; emitNews(s, 'pol.protest', { ...teamVars(s, me.id), rival: t.name, pieza: PART[part] }, [me.id, team], true);
  return ok(undefined, `Protesta presentada contra ${t.name}. Depósito: ${dinero(DEPOSIT)}; vuelve si te dan la razón.`);
}
/** Después de cada carrera, los rivales miran al de adelante. */
export function aiProtests(s: GameState): void {
  const r = lastDoneRound(s), res = r?.results.RACE?.classification; if (!r || !res || s.politics.investigations.some(v => v.status === 'open')) return;
  for (const t of allTeams(s)) {
    const d = riskiest(t), best = Math.min(99, ...res.filter(c => c.teamId === t.id).map(c => c.pos)); if (!d || d.legality >= DOUBT + 2 || best > 10) continue;
    const foes = aiTeams(s).filter(o => o.id !== t.id && res.some(c => c.teamId === o.id && c.pos > best && c.pos <= best + 6)); if (!foes.length) continue;
    const by = weighted(s, foes, o => Math.max(0.1, 1 - (o.relTeams[t.id] ?? 0) / 60) * (0.4 + (o.aiProfile?.risk ?? 0.5))), p = 0.05 * ((DOUBT + 6 - d.legality) / 14) * (1 - (by.relTeams[t.id] ?? 0) / 120);
    if (!chance(s, clamp(p, 0, 0.16))) continue;
    addLedger(s, by.id, 'fines', -DEPOSIT, { inCap: false, noteKey: 'led.deposit' }); openInvestigation(s, { accused: t.id, by: by.id, subject: d.type, evidence: 22 + rnd(s) * 30, days: rndInt(s, 3, 9) });
    emitNews(s, 'pol.protest', { ...teamVars(s, by.id), rival: t.name, pieza: PART[d.type] }, [by.id, t.id], true); return;
  }
}

// ───────────── Directivas técnicas ─────────────
const DIRECTIVE: Record<PartType, [string, string]> = {
  frontWing: ['Flexión del alerón delantero', 'Se endurece la prueba de carga: el flap puede ceder menos que hasta ahora.'], rearWing: ['Ranura del alerón trasero', 'Se mide con cámara cuánto cede el alerón cuando tiene que estar cerrado. El que se abra antes de tiempo queda afuera.'],
  floor: ['Bordes del piso', 'Se limita cuánto puede flexionar el borde del piso y se agregan puntos de medición en la plancha.'], sidepods: ['Salidas de aire de los pontones', 'Las rejillas de refrigeración no pueden usarse para dirigir el aire al difusor.'],
  suspension: ['Altura variable por suspensión', 'Queda prohibido cualquier sistema que cambie la altura del auto al frenar o acelerar.'], brakes: ['Conductos de freno', 'El conducto sólo puede refrigerar el freno: nada de enfriar o calentar la llanta a propósito.'],
  gearbox: ['Carcasa de la caja', 'La carcasa no puede moverse para ayudar al difusor.'], chassis: ['Aletas del chasis', 'Se redefine la zona donde se permiten aletas cerca de los espejos.'],
};
const thisYear = (s: GameState): GameState['politics']['directives'] => s.politics.directives.filter(d => d.date.startsWith(String(s.year)));
/** Una directiva sale cuando alguien está de verdad al límite; casi nunca por prevención. */
export function monthlyDirective(s: GameState): void {
  if (s.season.phase !== 'season' || thisYear(s).length >= 3) return;
  const low = PARTS.filter(p => !thisYear(s).some(d => d.affects.includes(p))).map(p => ({ p, L: Math.min(100, ...allTeams(s).map(t => riskiest(t, p)?.legality ?? 100)) })).filter(x => x.L < DOUBT + 4); if (!low.length) return;
  const { p, L } = weighted(s, low, x => DOUBT + 6 - x.L); if (chance(s, clamp((DOUBT + 4 - L) / 45, 0.02, 0.5))) issueDirective(s, p);
}
export function issueDirective(s: GameState, p: PartType): void {
  const [title, body] = DIRECTIVE[p], on = addDays(s.date, 28), mine = riskiest(player(s), p), hit = !!mine && mine.legality < 72, n = thisYear(s).length + 18;
  s.politics.directives.unshift({ date: s.date, key: `td.${p}`, title: `DT${String(n).padStart(3, '0')}: ${title}`, body: `${body} Rige desde el ${fechaLarga(on)}.`, affects: [p] }); if (s.politics.directives.length > 20) s.politics.directives.length = 20;
  schedule(s, on, 'world:directive', { part: p });
  addInbox(s, {
    kind: 'fia', urgent: hit, from: 'Dirección de monoplazas', fromRole: 'FIA', subject: `Directiva técnica: ${title.toLowerCase()}`, link: { screen: 'politics' }, body: `${body}\n\nRige desde el ${fechaLarga(on)}. ${hit ? `${mine!.name} no pasa la nueva prueba como está. Si no hacés nada, el recorte llega solo ese día.` : 'Tu auto no debería tener problemas.'}`,
    ...(hit ? { expires: addDays(s.date, 6), defaultChoice: 'wait', choices: [
      { id: 'adapt', label: 'Adaptar la pieza ahora', hint: 'Cuesta plata, pero se pierde menos rendimiento.', action: `w:directive:${p}:adapt` }, { id: 'argue', label: 'Discutir la redacción', hint: 'Si convencés a la FIA, te afecta menos. Si no, perdiste tiempo.', action: `w:directive:${p}:argue` }, { id: 'wait', label: 'Exprimirla hasta la fecha', hint: 'Cuatro semanas más de ventaja y después el recorte entero.' }] } : {}),
  });
  const target = allTeams(s).map(t => ({ t, L: riskiest(t, p)?.legality ?? 100 })).sort((a, b) => a.L - b.L)[0]!; emitNews(s, 'tech.directive', { pieza: PART[p], equipo: target.t.name }, [target.L < 72 ? target.t.id : null], true);
}
export function directiveChoice(s: GameState, p: PartType, how: string): string {
  const t = player(s), d = riskiest(t, p); if (!d) return '';
  if (how === 'adapt') { addLedger(s, t.id, 'development', -0.4, { noteKey: 'led.directive' }); makeLegal(d, 0.12); practice(s, 'technical', 0.6); return `${d.name} ya cumple. Perdiste algo de rendimiento, menos que esperando.`; }
  practice(s, 'politics', 1); if (rnd(s) * 100 < 18 + managerSkill(s, 'politics') * 0.45 + t.relFIA * 0.25) { d.legality = Math.max(d.legality, 74); return 'La FIA aceptó cambiar una frase. Tu pieza queda del lado bueno, por ahora.'; } return 'La FIA escuchó y no movió una coma. El recorte llega igual.';
}
export function applyDirective(s: GameState, p: PartType): void { const f = tec('applyDirective'); if (f) { f(s, [p], 1); return; } for (const t of allTeams(s)) for (const d of t.designs) if (d.type === p && d.legality < 60) makeLegal(d, clamp((60 - d.legality) / 60 * 0.4 + 0.1, 0.1, 0.4)); }
/** Consulta voluntaria: preguntás a la FIA antes de que pregunte otro. */
export function selfReport(s: GameState): string {
  const t = player(s), d = riskiest(t); t.relFIA = clamp(t.relFIA + 4, -100, 100); if (!d) return 'La FIA no tenía nada que objetar.';
  if (d.legality >= 80) { d.legality = clamp(d.legality + 8, 0, 100); return `La FIA revisó ${PART[d.type]} y no pidió cambios.`; }
  if (rnd(s) * 100 < 30 + d.legality * 0.5 + t.relFIA * 0.2) { d.legality = Math.max(d.legality, 84); return `La FIA dio por buena la interpretación de ${PART[d.type]}. Ahora la tenés por escrito.`; }
  makeLegal(d, 0.2); return `La FIA pidió cambiar ${PART[d.type]}. Sin sanción, porque preguntaste vos.`;
}
export function dailyLegal(s: GameState): void { for (const v of s.politics.investigations) if (v.status === 'open' && v.resolvesOn <= s.date) resolve(s, v); }
