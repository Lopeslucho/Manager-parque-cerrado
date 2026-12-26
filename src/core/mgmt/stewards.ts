/** Lo que pasa entre sesiones y después de la bandera: toque de queda, verificación técnica y resultado provisorio (M6, M7). */
import type { GameState, RoundState, SessionResult, TeamId } from '../types';
import { clamp } from '../util/math';
import { hashSeed, Rng } from '../util/rng';
import { addInbox, addMoment, allTeams, driverName, flag, log, numFlag, reportDelegated } from './common';
import { disqualify } from './penalties';

type Docs = NonNullable<NonNullable<GameState['weekend']>['provisional']>['docs'];
const clock = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min) % 60).padStart(2, '0')}`;
const startMin = (rd: RoundState): number => { const [h = 15, m = 0] = rd.raceStartLocal.split(':').map(Number); return h * 60 + m; };

/** Trabajo de noche tras un choque fuerte: gasta una excepción al toque de queda; sin cupo, los dos autos largan de boxes (B9.5.3). */
export function nightWork(s: GameState, rd: RoundState, r: SessionResult): void {
  if (r.kind === 'RACE' || r.kind === 'SPRINT' || r.kind === 'FP1' || r.kind === 'FP3') return;
  const worst = new Map<TeamId, number>(); for (const c of r.classification) worst.set(c.teamId, Math.max(worst.get(c.teamId) ?? 0, c.partsBroken.length));
  for (const t of allTeams(s)) {
    const n = worst.get(t.id) ?? 0; if (n < 4) continue; t.curfew ??= { used: 0, allowed: 4 };
    if (t.curfew.used < t.curfew.allowed) { t.curfew.used++; if (t.isPlayer) reportDelegated(s, 'parts', `Rearmamos el auto de noche en el ${rd.gpName} y usamos la excepción ${t.curfew.used} de ${t.curfew.allowed} al toque de queda.`); continue; }
    for (const c of t.cars) c.pitLaneStart = true; log(s, 'fia', `${t.id} rompe el toque de queda sin cupo`);
    if (t.isPlayer) addInbox(s, { kind: 'fia', from: 'Comisarios Deportivos', fromRole: 'FIA', urgent: true, subject: 'Los dos autos largan desde boxes', body: `El equipo trabajó durante el toque de queda y ya no le quedaban excepciones este año. Por el artículo B9.5.3 los dos autos largan desde la calle de boxes en el ${rd.gpName}.`, link: { screen: 'finde' } });
  }
}

/** Documentos entre la bandera y el resultado definitivo. Un auto con la plancha gastada o sin la muestra de combustible queda en la mira. */
export function afterFlag(s: GameState, rd: RoundState, r: SessionResult): void {
  const w = s.weekend; if (!w) return; const g = new Rng(hashSeed(s.seed, s.year, rd.round, 'docs')), end = startMin(rd) + r.duration / 60, docs: Docs = []; let no = 40 + g.int(0, 14), at = end;
  const doc = (key: string, vars: Record<string, string | number>, wait: number): void => { at += wait; docs.push({ no: no++, time: clock(at), key, vars }); };
  doc('doc.provisional', { gp: rd.gpName }, g.range(4, 9));
  for (const e of r.events.filter(x => x.type === 'penalty' && x.car !== undefined).slice(0, 8)) {
    const c = r.classification.find(x => x.idx === e.car), d = e.data ?? {}, kind = String(d.kind ?? 'time'); if (!c) continue;
    doc(kind === 'grid' ? 'doc.gridPenalty' : kind === 'fine' ? 'doc.fine' : 'doc.penalty', { piloto: driverName(s, c.driverId), equipo: s.teams[c.teamId]!.name, n: Number(kind === 'grid' ? d.places : kind === 'fine' ? d.euros : d.seconds ?? d.s ?? 5), causa: String(d.offence ?? d.reason ?? '') }, g.range(3, 12));
  }
  // no revisan todos los autos: siempre el podio y algunos elegidos al azar. La muestra es de 0,70 litros (FIA C6.5.2), unos 0,53 kg
  const fin = r.classification.filter(c => c.status === 'finished'), rest = g.shuffle(fin.slice(3)).slice(0, g.int(2, 4)), seen = [...fin.slice(0, 3), ...rest], sus = seen.filter(c => (c.plank ?? 0) > 1 || (c.fuelLeft !== undefined && c.fuelLeft < 0.53));
  doc('doc.scrutineering', { n: seen.length, autos: seen.map(c => s.drivers[c.driverId]?.last ?? '').join(', ') }, g.range(35, 60));
  for (const c of sus) { const fuel = (c.plank ?? 0) <= 1; doc(fuel ? 'doc.summonsFuel' : 'doc.summonsPlank', { piloto: driverName(s, c.driverId), equipo: s.teams[c.teamId]!.name }, g.range(10, 25)); doc(fuel ? 'doc.dsqFuel' : 'doc.dsqPlank', { piloto: driverName(s, c.driverId), equipo: s.teams[c.teamId]!.name, mm: (8 - clamp(((c.plank ?? 1) - 1) * 2, 0.02, 0.6)).toFixed(2).replace('.', ',') }, g.range(45, 110)); flag(s, `core:dsq:${c.driverId}`, fuel ? 'fuel' : 'plank'); }
  doc('doc.final', { gp: rd.gpName }, g.range(12, 30)); w.provisional = { docs, final: false };
}
/** Publica el resultado definitivo: aplica las exclusiones técnicas y cierra los documentos. Se puede llamar antes de cerrar la fecha. */
export function finalizeResult(s: GameState): void {
  const w = s.weekend; if (!w?.provisional || w.provisional.final) return; w.provisional.final = true;
  const hit = Object.keys(s.flags).filter(k => k.startsWith('core:dsq:')).map(k => ({ id: k.slice(9), why: String(s.flags[k]) })); for (const h of hit) delete s.flags[`core:dsq:${h.id}`]; if (!hit.length) return;
  const rd = s.season.rounds.find(x => x.round === w.round)!, was = rd.results.RACE!.classification.filter(c => hit.some(h => h.id === c.driverId)).map(c => ({ id: c.driverId, pos: c.pos, team: c.teamId }));
  for (const h of hit) { const r = disqualify(s, w.round, [h.id], h.why); if (!r.ok) continue; const x = was.find(y => y.id === h.id); if (!x) continue; log(s, 'fia', `${h.id} excluido (${h.why}), había llegado ${x.pos}.º`);
    if (x.team === s.playerTeam) { addInbox(s, { kind: 'fia', from: 'Comisarios Deportivos', fromRole: 'FIA', urgent: true, subject: `Exclusión de ${driverName(s, h.id)} en el ${rd.gpName}`, body: h.why === 'plank' ? `La plancha del auto midió menos de los 8 mm reglamentarios. ${driverName(s, h.id)} había terminado ${x.pos}.º y queda fuera de la clasificación. Un auto muy bajo que rebota y pisa los pianos gasta la plancha: subí la altura la próxima vez que el circuito tenga baches.` : `Los comisarios técnicos no pudieron sacar del auto los 0,7 litros de combustible que exige el reglamento. ${driverName(s, h.id)} había terminado ${x.pos}.º y queda fuera de la clasificación.`, link: { screen: 'finde' } }); if (x.pos <= 6) addMoment(s, 8, 'race.dsq', { piloto: driverName(s, h.id), gp: rd.gpName, pos: x.pos }, rd.round); }
    flag(s, 'core:dsqCount', numFlag(s, 'core:dsqCount') + 1); }
}
