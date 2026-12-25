/** Las cuentas del trato con los dueños: umbrales, efecto de cada puesto final y frases de la carta. */
import { api } from '@core/mgmt/api';
import type { GameState } from '@core/types';
import { boardMercy } from '@core/mgmt/common';
import { KINDS } from '@core/mgmt/business/owners';
import { mio, outlook } from '../clasificacion/comun';

void api;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** Paciencia y escalones: mismos números que usa el directorio del motor. */
export const paciencia = (s: GameState): number => clamp((s.biz?.owners[s.playerTeam]?.patience ?? 50) + boardMercy(s), 0, 100);
export const escalones = (s: GameState): { aviso: number; plazo: number } => { const p = paciencia(s); return { aviso: 47 - 0.12 * p, plazo: 37 - 0.14 * p }; };
/** Cuánto se mueve la confianza si el año cierra en ese puesto. */
export function cierre(s: GameState, pos: number): number { const b = mio(s).board, gap = b.targetPos - pos, raw = gap >= 0 ? 6 + clamp(gap, 0, 4) * 2.5 : clamp(-6 + gap * 3, -18, -6); return raw < 0 ? raw * (1.35 - 0.7 * paciencia(s) / 100) : raw * clamp(1.65 - b.confidence / 70, 0.2, 1); }
export const chances = (s: GameState): number[] => outlook(s, 'teams')?.p[s.playerTeam] ?? [];
export const quien = (s: GameState): { name: string; from: string; label: string } => { const o = s.biz!.owners[s.playerTeam]!; return { name: o.name, from: KINDS[o.kind].from, label: KINDS[o.kind].label }; };
/** En primera persona, para la carta. */
export const DICHO: Record<string, string> = { 'board.resultAbove': 'los resultados de las últimas carreras', 'board.resultBelow': 'las últimas carreras', 'board.win': 'la victoria', 'board.podium': 'el podio', 'board.noPoints': 'las fechas sin puntos', 'board.dnf': 'los autos que quedan a pie', 'board.standingsAbove': 'el puesto en el campeonato', 'board.standingsBelow': 'el puesto en el campeonato', 'board.profit': 'que las cuentas cierren', 'board.loss': 'la caja', 'board.capRisk': 'el gasto, que va camino a pasarse del tope', 'board.capBreach': 'la sanción por el tope', 'board.sponsorSigned': 'el patrocinador nuevo', 'board.sponsorLost': 'la marca que se fue', 'board.scandal': 'el escándalo con nuestro nombre', 'board.pressGood': 'lo que se escribe del equipo', 'board.pressBad': 'lo que se escribe del equipo', 'board.promiseKept': 'que cumpliste lo que prometiste', 'board.promiseBroken': 'la promesa que no se cumplió', 'board.title': 'el título', 'board.starSigned': 'el fichaje', 'board.starLost': 'la figura que se fue', 'board.youth': 'cómo crecen los juveniles', 'board.infrastructure': 'cómo mejora la sede', 'board.crashCosts': 'las cuentas que dejan los choques', 'board.fine': 'la multa', 'board.demandMet': 'que hiciste lo que te pedimos', 'board.demandRefused': 'que nos dijeras que no', 'board.moneyAsked': 'el pedido de plata', 'board.longTermMet': 'la meta que se cumplió', 'board.longTermMissed': 'la meta que venció sin cumplirse', 'board.meeting': 'la última reunión' };
export const PEDIDO: Record<string, (v: Record<string, string | number>) => string> = { seat: (v) => `Que ${v.piloto} corra con ustedes en ${v.anio}`, cut: (v) => `Recortar ${v.monto} del presupuesto`, sellParts: (v) => `Venderle piezas a ${v.rival} por ${v.monto}`, ownSponsor: (v) => `Darle un lugar en el auto a ${v.patrocinador}`, fireStaff: (v) => `Cambiar a ${v.staff}, de ${v.rol}`, showRun: (v) => `Hacer una exhibición en ${v.ciudad}`, dividend: (v) => `Retirar ${v.monto} de la caja` };
export const ESTADO: Record<string, [string, string]> = { asked: ['Espera respuesta', 'es-justo'], promised: ['Prometido', 'es-justo'], kept: ['Cumplido', 'es-bien'], broken: ['No cumpliste', 'es-mal'], refused: ['Dijiste que no', 'es-nada'] };
