/**
 * M8. Los cuatro huecos del jefe entre el jueves y el domingo. Hay más cosas para hacer que huecos: caminar la pista, hablarle al equipo el viernes,
 * ir al garaje del juvenil en F2, cruzarse con otro jefe, cenar con los socios, media hora a solas con un piloto o sentarse en el muro a escuchar.
 */
import { SPONSOR_BY_ID } from '../../data';
import type { ActionResult, Driver, EffectSpec, GameState, RoundState } from '../../types';
import { clamp } from '../../util/math';
import { diffDays } from '../../util/dates';
import { rndRange } from '../../util/rng';
import { aiTeams, fail, newId, numFlag, ok, player } from '../common';
import { hasPerk, managerSkill, teamPos } from './ctx';
import { applyEffects, summarize } from './effects';
import { practice, type Skill } from './manager';
import { biz, ppl } from './neighbors';
import { openProposals, readings } from './politics';
import { remember } from './rivals';
import { bossName, placeOf } from './vars';
import { meetVoice, voiceEvent } from './voices';

export const WEEKEND_SLOTS = 4;
export const WEEKEND_ACTIVITY: Record<string, string> = { trackWalk: 'Caminar la pista', fridayTalk: 'Charla del viernes con todo el equipo', f2Garage: 'Garaje del juvenil en F2', rivalBoss: 'Café con otro jefe de equipo', partnersNight: 'Cena con los socios', driverTime: 'Media hora a solas con un piloto', wallHour: 'Una hora en el muro, sólo escuchando' };
type Opt = { activity: string; hint: string; targets?: { id: string; label: string }[] };
const boost = (s: GameState, k: 'strategy' | 'setup', v: number): void => { s.flags[`world:boost.${k}`] = clamp(numFlag(s, `world:boost.${k}`) + v, 0, 10); };
const current = (s: GameState): RoundState | null => (s.weekend ? s.season.rounds.find(r => r.round === s.weekend!.round) ?? null : null);
const mine = (s: GameState): Driver[] => player(s).drivers.map(d => (d ? s.drivers[d] : undefined)).filter((d): d is Driver => !!d);
/** Juveniles propios que corren F2 en este mismo circuito este fin de semana. */
function juniorsHere(s: GameState, r: RoundState): Driver[] {
  if (!s.juniors.f2.rounds.some(x => x.circuit === r.circuit && Math.abs(diffDays(x.date, r.dates[1])) <= 3)) return []; const run = new Set(s.juniors.f2.teams.flatMap(t => t.drivers));
  return player(s).academy.map(i => s.drivers[i]).filter((d): d is Driver => !!d && run.has(d.id));
}
export const slotsLeft = (s: GameState): number => (s.weekend ? WEEKEND_SLOTS - (s.weekend.slots ?? []).length : 0);
export function weekendSlots(s: GameState): Opt[] {
  const w = s.weekend, r = current(s); if (!w || !r || slotsLeft(s) <= 0 || w.done.includes('RACE')) return []; const used = (a: string): boolean => (w.slots ?? []).some(x => x.activity === a), out: Opt[] = [], c = s.climate, beforeQuali = !w.done.includes('Q');
  const met = new Set((w.slots ?? []).map(x => x.target));
  if (!used('trackWalk') && beforeQuali) out.push({ activity: 'trackWalk', hint: `${placeOf(r.circuit)} a pie, con los ingenieros. Ayuda a la puesta a punto antes de clasificar.` });
  if (!used('fridayTalk') && beforeQuali) out.push({ activity: 'fridayTalk', hint: `Cinco minutos con todos. Unidad del equipo: ${Math.round(c.unity)}. Presión: ${Math.round(c.pressure)}.` });
  if (!used('f2Garage')) { const j = juniorsHere(s, r); if (j.length) out.push({ activity: 'f2Garage', hint: 'Corre F2 acá mismo. Que te vea ahí vale más que un mensaje.', targets: j.map(d => ({ id: d.id, label: `${d.first} ${d.last}` })) }); }
  if (!used('rivalBoss')) out.push({ activity: 'rivalBoss', hint: openProposals(s)[0] ? `Buen lugar para saber cómo viene la votación de «${openProposals(s)[0]!.title}».` : 'La relación con los otros jefes se arma en el paddock, no en las reuniones.', targets: aiTeams(s).map(t => ({ id: t.id, label: `${t.name} · relación ${Math.round(player(s).relTeams[t.id] ?? 0)}` })) });
  if (!used('partnersNight') && player(s).finance.deals.length) { const d = [...player(s).finance.deals].sort((a, b) => a.satisfaction - b.satisfaction)[0]!; out.push({ activity: 'partnersNight', hint: `Cena larga. El menos contento es ${SPONSOR_BY_ID[d.sponsorId]?.name ?? d.sponsorId}, con ${Math.round(d.satisfaction)}.` }); }
  const ds = mine(s).filter(d => !met.has(d.id)); if (ds.length) out.push({ activity: 'driverTime', hint: 'Antes de la sesión que más le importa. Mueve la confianza, no la velocidad del auto.', targets: ds.map(d => ({ id: d.id, label: `${d.first} ${d.last} · confianza ${Math.round(d.confidence)}` })) });
  if (!used('wallHour')) out.push({ activity: 'wallHour', hint: `Auriculares puestos y micrófono apagado. Confianza del muro en vos: ${Math.round(player(s).wall.authority)}.` });
  return out;
}
export function useWeekendSlot(s: GameState, activity: string, target?: string): ActionResult {
  const w = s.weekend, r = current(s); if (!w || !r) return fail('No hay fin de semana en curso.'); if (slotsLeft(s) <= 0) return fail('Ya usaste los cuatro huecos del fin de semana.');
  const o = weekendSlots(s).find(x => x.activity === activity); if (!o) return fail('Eso no se puede hacer ahora.'); if (o.targets && !o.targets.some(t => t.id === target)) return fail('Elegí con quién.');
  const SK: Record<string, Skill> = { trackWalk: 'technical', fridayTalk: 'motivation', f2Garage: 'motivation', rivalBoss: 'politics', partnersNight: 'negotiation', driverTime: 'motivation', wallHour: 'strategy' }, sk = managerSkill(s, SK[activity]!), used = (w.slots ?? []).length;
  // el cuarto hueco ya es a las once de la noche: rinde un poco menos
  const q = 50 + (sk - 50) * 0.4 + (Math.min(s.agenda.energy, 75) - 55) * 0.25 - used * 2 + rndRange(s, -22, 22), tier = q < 30 ? 'bad' : q < 54 ? 'ok' : 'good', k = { bad: -0.3, ok: 0.6, good: 1.1 }[tier]; let text = '', fx: EffectSpec[] = []; const place = placeOf(r.circuit), d = target ? s.drivers[target] : undefined;
  switch (activity) {
    case 'trackWalk': boost(s, 'setup', Math.max(0, 3.2 * k)); { const v = meetVoice(s, ['telemetry'], 2 * Math.max(0.3, k), `la caminata por ${place}`); text = tier === 'bad' ? `Diste la vuelta a ${place} contestando el teléfono. De la pista viste poco.` : `Vuelta completa a ${place}. ${w.rainHazard ? 'Los ingenieros marcaron dónde se junta el agua.' : w.heatHazard ? 'El asfalto quemaba a través de la suela: van a cuidar más las gomas.' : 'Encontraron un piano distinto al del simulador.'}${v ? ` ${v.name} anotó todo.` : ''}`; } break;
    case 'fridayTalk': fx = [{ type: 'flag', target: 'climate.unity', value: 3 * k }, { type: 'flag', target: 'climate.pressure', value: -2.5 * k }, { type: 'flag', target: 'climate.factoryMorale', value: 1.5 * k }]; voiceEvent(s, `la charla del viernes en ${place}`, { chiefMechanic: tier === 'bad' ? -1 : 2, truckDriver: tier === 'bad' ? 0 : 1, cook: tier === 'bad' ? 0 : 1 });
      text = tier === 'bad' ? 'Hablaste doce minutos. Eran cinco.' : `Les dijiste que ${teamPos(s, s.playerTeam) <= 3 ? 'nadie llega acá de casualidad y nadie se queda sin trabajo' : `el objetivo de este fin de semana es uno solo, y lo dijiste con todas las letras`}. ${tier === 'good' ? 'Volvieron al garaje hablando de eso.' : 'Asintieron y volvieron a lo suyo.'}`; break;
    case 'f2Garage': if (d) { d.morale = clamp(d.morale + 6 * k, 0, 100); d.relTeam = clamp(d.relTeam + 7 * k, -100, 100); d.scouted = clamp(d.scouted + 0.06, 0, 1); const p = s.juniors.f2.standings.findIndex(x => x.id === d.id) + 1; text = tier === 'bad' ? `Llegaste al garaje de ${d.last} cuando ya se había bajado del auto.` : `Viste la sesión de F2 desde el garaje de ${d.last}${p ? `, que va ${p}.º en el campeonato` : ''}. Al final te mostró su vuelta en el teléfono.`; } break;
    case 'rivalBoss': if (target) { remember(s, target, Math.round(6 * k), tier === 'bad' ? `La charla áspera en ${place}` : `El café en ${place}`); const p = openProposals(s)[0], lean = p ? readings(s, p).teams.find(x => x.team === target)?.lean : undefined; fx = [{ type: 'politicalCapital', value: k }]; text = tier === 'bad' ? `${bossName(s, target)} te atendió de pie y con prisa.` : `Café con ${bossName(s, target)} detrás de los camiones.${p && lean ? ` Sobre «${p.title}», ${lean === 'yes' ? 'está a favor' : lean === 'no' ? 'está en contra' : 'no se decidió'}.` : ''}`; } break;
    case 'partnersNight': { const f = biz('sponsorSat'), l = [...player(s).finance.deals].sort((a, b) => a.satisfaction - b.satisfaction).slice(0, 3), amt = 4 * k * (hasPerk(s, 'cierre') ? 1.2 : 1); for (const x of l) if (f) f(s, s.playerTeam, amt, x.sponsorId); else x.satisfaction = clamp(x.satisfaction + amt, 0, 100); s.agenda.energy = clamp(s.agenda.energy - 3, 0, 100); text = tier === 'bad' ? 'Los socios querían hablar de la carrera y a vos se te cerraban los ojos.' : `Cena con ${l.length} socios. ${tier === 'good' ? 'Contaste una historia de boxes que no se puede publicar y pidieron otra botella.' : 'Correcta, larga y con brindis.'}`; } break;
    case 'driverTime': if (d) { const f = ppl('oneOnOne'); if (f && tier === 'good') f(s, d.id, 0.5); else fx = [{ type: 'relDriver', target: d.id, value: 3 * k }]; fx.push({ type: 'confidence', target: d.id, value: 5 * k }); text = tier === 'bad' ? `${d.last} estaba en otra cosa: querías ayudar y terminaste siendo un compromiso más.` : `Media hora con ${d.last}, sin ingenieros. ${d.confidence < 45 ? 'Dijo en voz alta lo que le daba miedo. Ya es algo.' : 'Habló de una curva, de su familia y de la misma curva.'}`; } break;
    default: { const t = player(s); t.wall.authority = clamp(t.wall.authority + 3 * k, 0, 100); boost(s, 'strategy', Math.max(0, 3 * k)); text = tier === 'bad' ? 'Preguntaste tres veces lo mismo en medio de una tanda. El muro lo sufrió.' : 'Escuchaste una hora entera de canal sin decir palabra. Ahora sabés quién duda y quién decide.'; }
  }
  const done = applyEffects(s, fx, { reasonKey: `agenda.${activity}`, text: WEEKEND_ACTIVITY[activity] ?? activity }); practice(s, SK[activity]!, 0.4); s.agenda.energy = clamp(s.agenda.energy - 2, 0, 100); text = [text, summarize(done)].filter(Boolean).join(' ');
  w.slots = [...(w.slots ?? []), { id: newId(s, 'g'), activity, ...(target ? { target } : {}), done: true, outcomeKey: text }]; s.flags['world:n.weekendSlots'] = numFlag(s, 'world:n.weekendSlots') + 1; return ok(undefined, text);
}
