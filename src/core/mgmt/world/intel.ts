/** Inteligencia sobre rivales: fotos, GPS, fichar gente, filtraciones. Lo legal rinde poco; lo rápido puede terminar en escándalo. */
import type { ActionResult, GameState, IntelOp, TeamId } from '../../types';
import { clamp } from '../../util/math';
import { addDays } from '../../util/dates';
import { dinero } from '../../util/format';
import { chance, pick, rnd } from '../../util/rng';
import { addInbox, addLedger, addMoment, aiTeams, boardEvent, fail, newId, numFlag, ok, player, staffOf } from '../common';
import { hasPerk, managerSkill } from './ctx';
import { applyEffects } from './effects';
import { emitNews, teamVars } from './news';
import { DOUBT, openInvestigation, riskiest } from './legal';
import { practice } from './manager';
import { remember } from './rivals';
import { PART } from './vars';

export interface IntelInfo { type: IntelOp['type']; title: string; desc: string; costM: number; days: number; /** 0-1 */ risk: number; base: number }
export const INTEL: Record<IntelOp['type'], IntelInfo> = {
  photos: { type: 'photos', title: 'Fotos en boxes', desc: 'Dos fotógrafos con teleobjetivo y un dibujante en la fábrica. Lo hacen todos.', costM: 0.04, days: 10, risk: 0.015, base: 0.72 },
  gps: { type: 'gps', title: 'Análisis de GPS y audio', desc: 'Comparar velocidad y motor del rival curva por curva. Legal y lento.', costM: 0.07, days: 14, risk: 0, base: 0.8 },
  poach: { type: 'poach', title: 'Fichar gente', desc: 'Tentar a un grupo de ingenieros del rival. Vienen con preaviso obligatorio y con lo que saben.', costM: 0.6, days: 35, risk: 0.07, base: 0.55 },
  leak: { type: 'leak', title: 'Escuchar a un informante', desc: 'Alguien de adentro quiere hablar. Si se sabe, hay investigación.', costM: 0.25, days: 18, risk: 0.24, base: 0.62 },
};
/** Cuánto sabés de un rival, 0-100. Lo puede usar técnica para afinar estimaciones. */
export const intelOn = (s: GameState, team: TeamId): number => numFlag(s, `world:intel.${team}`);
export function startIntel(s: GameState, o: { type: IntelOp['type']; target: TeamId }): ActionResult {
  const t = s.teams[o.target], i = INTEL[o.type], me = player(s); if (!t || t.isPlayer) return fail('Elegí un equipo rival.'); if (!i) return fail('Esa operación no existe.');
  const run = s.politics.intel.filter(x => x.status === 'running'); if (run.length >= 2) return fail('Ya tenés dos operaciones en marcha.'); if (run.some(x => x.target === o.target)) return fail(`Ya estás mirando a ${t.name}.`);
  if (me.finance.cashM < i.costM) return fail('No hay caja para eso.');
  addLedger(s, me.id, 'scouting', -i.costM, { noteKey: 'led.intel' });
  s.politics.intel.unshift({ id: newId(s, 'q'), target: o.target, type: o.type, startedOn: s.date, endsOn: addDays(s.date, i.days), risk: i.risk, status: 'running' }); if (s.politics.intel.length > 30) s.politics.intel.length = 30;
  return ok(undefined, `${i.title} sobre ${t.name}: ${i.days} días, ${dinero(i.costM)}.`);
}
function finish(s: GameState, op: IntelOp): void {
  const i = INTEL[op.type], t = s.teams[op.target], me = player(s); if (!t || t.isPlayer) { op.status = 'failed'; return; }
  const ana = staffOf(s, me.id, 'headPerformance')?.attrs.aero ?? 60, d = riskiest(t);
  const mail = (subject: string, body: string, fia = false): void => { op.result = subject; addInbox(s, { kind: fia ? 'fia' : 'report', ...(fia ? { urgent: true } : {}), from: fia ? 'Comisarios deportivos' : 'Análisis de rivales', fromRole: fia ? 'FIA' : me.name, subject, body, link: { screen: 'politics', id: op.id } }); };
  if (rnd(s) < i.risk) {
    op.status = 'caught'; s.flags['world:n.caught'] = numFlag(s, 'world:n.caught') + 1;
    if (op.type === 'photos') { remember(s, t.id, -8, 'Encontró a tus fotógrafos frente a su garaje'); mail(`${t.name} echó a tus fotógrafos`, `Pusieron biombos y se quejaron en público. Nada más que un papelón.`); return; }
    if (op.type === 'poach') { remember(s, t.id, -22, 'Quisiste llevarte a un grupo de sus ingenieros'); boardEvent(s, me.id, -2, 'board.scandal'); mail(`${t.name} se enteró de tus llamados`, `Los ingenieros se quedaron con aumento y ${t.name} mandó una carta de sus abogados.`); return; }
    remember(s, t.id, -30, 'Hablaste con alguien de su fábrica'); boardEvent(s, me.id, -5, 'board.scandal'); s.manager.reputation = clamp(s.manager.reputation - 4, 0, 100); s.climate.pressure = clamp(s.climate.pressure + 8, 0, 100); addMoment(s, 8, 'mom.spyCaught', { rival: t.name });
    mail(`La FIA pregunta por documentos de ${t.name}`, `Un integrante de ${t.name} fue apartado y la FIA encontró mensajes con gente de tu fábrica.`, true); emitNews(s, 'pol.espionage', { ...teamVars(s, me.id), rival: t.name }, [me.id, t.id], true);
    openInvestigation(s, { accused: me.id, by: 'fia', subject: 'espionage', evidence: 45 + rnd(s) * 40, days: 12 }); return;
  }
  const p = clamp(i.base + (ana - 60) / 200 + (managerSkill(s, 'strategy') - 50) / 300 + (hasPerk(s, 'rivalesLeidos') ? 0.08 : 0), 0.2, 0.95);
  if (rnd(s) > p) { op.status = 'failed'; mail(`${i.title}: sin novedades de ${t.name}`, op.type === 'leak' ? 'El contacto se arrepintió antes de decir nada útil.' : op.type === 'poach' ? `Nadie de ${t.name} quiso moverse. Los cuidaron a tiempo.` : `Los datos de ${t.name} no alcanzan para sacar una conclusión.`); return; }
  op.status = 'success'; practice(s, 'strategy', 0.8); s.flags[`world:intel.${t.id}`] = clamp(intelOn(s, t.id) + { photos: 22, gps: 28, poach: 40, leak: 45 }[op.type], 0, 100); let text = '';
  if (op.type === 'gps') text = `Ya sabés dónde gana y dónde pierde ${t.name}. El análisis rival de tu gente ahora es más preciso.`;
  else {
    applyEffects(s, [{ type: 'devBoost', value: { photos: 1.5, poach: 4, leak: 3.5 }[op.type] }], { reasonKey: 'dev.copied' });
    text = op.type === 'photos' ? `Las fotos de ${d ? PART[d.type] : 'el auto'} de ${t.name} le ahorraron semanas a tu oficina técnica.` : op.type === 'poach' ? `Seis ingenieros de ${t.name} firman con vos. Empiezan después del preaviso obligatorio, pero ya se nota qué preguntas hacer.` : `El contacto de ${t.name} habló. Tus ingenieros saben por dónde ir y nadie dejó nada por escrito.`;
  }
  if (op.type === 'poach') { me.engineers += 6; remember(s, t.id, -12, 'Le sacaste seis ingenieros'); }
  if (d && d.legality < DOUBT) { const k = `world:evid.${t.id}.${d.type}`; s.flags[k] = clamp(Math.round(numFlag(s, k) + { photos: 26, gps: 14, poach: 38, leak: 45 }[op.type] * (1 + (DOUBT - d.legality) / 60)), 0, 90); text += ` Además, hay algo raro en ${PART[d.type]}: con esto podrías sostener una protesta.`; }
  mail(`${i.title}: lo que sabemos de ${t.name}`, text);
}
export function dailyIntel(s: GameState): void { for (const op of s.politics.intel) if (op.status === 'running' && op.endsOn <= s.date) finish(s, op); }
export function weeklyIntel(s: GameState): void { for (const k of Object.keys(s.flags)) if (k.startsWith('world:intel.')) { const v = numFlag(s, k) - 1.5; if (v > 0) s.flags[k] = v; else delete s.flags[k]; } }
/** Los rivales también miran: con muchas filtraciones, alguno te copia. */
export function monthlyRivalIntel(s: GameState): void {
  const me = player(s); if (s.season.phase !== 'season' || !chance(s, 0.04 + s.climate.leaks / 280)) return;
  const by = pick(s, aiTeams(s)), live = by.projects.filter(x => x.stage !== 'done'), d = me.designs.filter(x => x.year === s.year).at(-1); if (!live.length || !d) return;
  for (const x of live) { x.workDone = Math.min(x.workTotal * 0.995, x.workDone + x.workTotal * 0.03); x.progress = x.workTotal ? x.workDone / x.workTotal : x.progress; }
  emitNews(s, 'tech.copy', { ...teamVars(s, by.id), rival: me.name, pieza: PART[d.type] }, [by.id, me.id]); s.flags['world:n.copied'] = numFlag(s, 'world:n.copied') + 1;
  if (s.climate.leaks > 40) addInbox(s, { kind: 'staff', from: 'Seguridad de fábrica', fromRole: me.name, subject: `${by.name} sabe demasiado`, body: `Apareció con una solución muy parecida a la nuestra en ${PART[d.type]}, y no se ve desde afuera. Con el clima que hay adentro, no me extraña que alguien hable.` });
}
