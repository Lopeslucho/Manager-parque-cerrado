/** Correos y noticias de la parte técnica, ya redactados en español. Sólo para el equipo del jugador, salvo las noticias. */
import type { CarRatings, TeamId } from '../../types/data';
import type { DevProject, GameState, PartDesign, PartStats, PartType, StaffRole } from '../../types/game';
import type { ActionResult } from '../../types';
import { addInbox, schedule, staffOf } from '../common';
import { circuitTraits } from './circuits';
import { lapValue } from './lapgain';
import { CIRCUIT_BY_ID } from '../../data';
import * as world from '../world';

export const PART_NAME: Record<PartType, string> = {
  frontWing: 'el alerón delantero', rearWing: 'el alerón trasero', floor: 'el piso', sidepods: 'los pontones', suspension: 'la suspensión', brakes: 'los frenos', gearbox: 'la caja', chassis: 'el monocasco',
};
export const PART_SHORT: Record<PartType, string> = {
  frontWing: 'Alerón delantero', rearWing: 'Alerón trasero', floor: 'Piso', sidepods: 'Pontones', suspension: 'Suspensión', brakes: 'Frenos', gearbox: 'Caja', chassis: 'Monocasco',
};
const PLURAL = new Set<PartType>(['sidepods', 'brakes']);
const v = (t: PartType, uno: string, varios: string): string => (PLURAL.has(t) ? varios : uno);
const cap = (x: string): string => x[0]!.toUpperCase() + x.slice(1);
const AREA: Record<keyof CarRatings, string> = {
  aeroLow: 'carga en curva lenta', aeroMid: 'carga en curva media', aeroHigh: 'carga en curva rápida', dragEff: 'velocidad en recta', mech: 'agarre mecánico', brakes: 'frenada',
  tyreDeg: 'cuidado de gomas', tyreWarm: 'calentamiento de gomas', cooling: 'refrigeración', following: 'ritmo en aire sucio', reliability: 'confiabilidad', weightOver: 'peso',
};
/** Une preposición y artículo: con('de', 'el piso') → «del piso». */
export const con = (prep: 'de' | 'a', s: string): string => (s.startsWith('el ') ? `${prep}l ${s.slice(3)}` : `${prep} ${s}`);
export const segundos = (x: number): string => Math.abs(x).toFixed(Math.abs(x) < 0.1 ? 3 : 2).replace('.', ',');
export const lugar = (circuit: string | undefined): string => (circuit ? CIRCUIT_BY_ID[circuit]?.shortName ?? circuit : 'la próxima fecha');
/** Dos áreas que más cambian, en palabras. */
export function topAreas(d: PartStats, n = 2): string {
  const l = (Object.keys(d) as (keyof CarRatings)[]).filter(a => a !== 'weightOver' && Math.abs(d[a]!) > 0.05)
    .sort((a, b) => Math.abs(lapValue({ [b]: d[b] }, { race: true })) - Math.abs(lapValue({ [a]: d[a] }, { race: true }))).slice(0, n).map(a => AREA[a]);
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? 'detalles';
}
const from = (s: GameState, role: StaffRole, puesto: string): { from: string; fromRole: string } => ({ from: staffOf(s, s.playerTeam, role)?.name ?? puesto, fromRole: puesto });
const CAREFUL = 'Podés volver a la especificación anterior desde Autos y piezas mientras la gente de aerodinámica busca la causa.';

/** Noticia para el subsistema `world`: usa su publicador si existe; si no, le deja un evento 'world:news'. */
export function news(s: GameState, key: string, vars: Record<string, string | number>, about: TeamId[]): void {
  const f = (world as unknown as Record<string, unknown>).publishNews;
  if (typeof f === 'function') (f as (s: GameState, key: string, vars: Record<string, string | number>, about: string[]) => ActionResult | void)(s, key, vars, about);
  else if (typeof (world as { subsystem?: { onEvent?: unknown } }).subsystem?.onEvent === 'function') schedule(s, 0, 'world:news', { key, vars, about });
}

export const mail = {
  designDone(s: GameState, d: PartDesign, qty: number, readyOn: string, gainS: number, conf: number): void {
    addInbox(s, {
      kind: 'report', ...from(s, 'technicalDirector', 'Dirección técnica'), subject: `${d.name}: diseño terminado`,
      body: `Cerramos los planos ${con('de', PART_NAME[d.type])} y ya ${qty === 1 ? 'entró una unidad' : `entraron ${qty} unidades`} a fabricación. ${qty === 1 ? 'La primera está' : 'Las primeras están'} para el ${fecha(readyOn)}.\n\nSegún el túnel ${v(d.type, 'vale', 'valen')} ${segundos(gainS)} s por vuelta, sobre todo en ${topAreas(d.expected && diffOf(s, d))}. ${conf >= 0.8 ? 'Los números cierran entre túnel y CFD.' : conf >= 0.65 ? 'Hay alguna diferencia entre túnel y CFD: hasta no verlo en pista no lo daría por hecho.' : 'Te soy franco: túnel y CFD no dicen lo mismo. Conviene darle vueltas en prácticas antes de confiarse.'}`,
      link: { screen: 'development', id: d.id }, vars: { ganancia: Math.round(gainS * 1000) / 1000 },
    });
  },
  crashTestFailed(s: GameState, p: DevProject, days: number, costM: number): void {
    addInbox(s, {
      kind: 'report', ...from(s, 'chiefDesigner', 'Diseño'), subject: `${p.type === 'chassis' ? 'El monocasco' : 'La trompa'} no pasó el ensayo de choque`,
      body: `La FIA no homologó la pieza: absorbió menos energía que la exigida. Reforzamos el laminado y repetimos el ensayo. Son unos ${days} días más y ${costM.toFixed(2).replace('.', ',')} M.`, urgent: true, link: { screen: 'development', id: p.id },
    });
  },
  verdict(s: GameState, d: PartDesign, promisedS: number, realS: number, circuit: string): void {
    const n = PART_NAME[d.type], pl = PLURAL.has(d.type);
    if (d.verdict === 'ok') addInbox(s, {
      kind: 'report', ...from(s, 'headPerformance', 'Rendimiento en pista'), subject: `${PART_SHORT[d.type]}: los datos de pista cierran`,
      body: `Comparamos los registros de ${lugar(circuit)} con el túnel y ${n} ${pl ? 'dan' : 'da'} lo esperado: ${segundos(realS)} s por vuelta (prometía ${segundos(promisedS)}). Lo dejamos como especificación base.`, link: { screen: 'development', id: d.id },
    });
    else if (d.verdict === 'partial') addInbox(s, {
      kind: 'report', ...from(s, 'headPerformance', 'Rendimiento en pista'), subject: `${PART_SHORT[d.type]}: anda, pero menos de lo prometido`,
      body: `En ${lugar(circuit)} medimos ${segundos(realS)} s por vuelta, contra ${segundos(promisedS)} que daba el túnel. Falta sobre todo ${topAreas(lostOf(d))}. Suma igual, así que lo mantenemos; lo que no apareció queda anotado para la próxima evolución.`, link: { screen: 'development', id: d.id },
    });
    else addInbox(s, {
      kind: 'report', ...from(s, 'technicalDirector', 'Dirección técnica'), subject: `${PART_SHORT[d.type]}: no correlaciona`, urgent: true,
      body: `No hay forma de disfrazarlo: en ${lugar(circuit)} ${n} ${pl ? 'no hicieron' : 'no hizo'} lo que decía el túnel. ${realS >= 0 ? `La ganancia es de apenas ${segundos(realS)} s` : `El auto es ${segundos(realS)} s más lento`} por vuelta. ${CAREFUL}\n\nNo todo es pérdida: con estos datos corregimos el modelo y el próximo intento arranca mejor parado.`, link: { screen: 'development', id: d.id },
    });
  },
  noSpares(s: GameState, type: PartType, driver: string, old: string): void {
    addInbox(s, {
      kind: 'report', ...from(s, 'sportingDirector', 'Dirección deportiva'), subject: `Sin repuesto de ${PART_NAME[type].replace(/^el |^la |^los /, '')}`,
      body: `Con la rotura nos quedamos sin unidades de la última especificación. El auto de ${driver} vuelve a ${old} hasta que la fábrica mande otra.`, urgent: true, link: { screen: 'cars' },
    });
  },
  emergency(s: GameState, type: PartType, driver: string): void {
    addInbox(s, {
      kind: 'report', ...from(s, 'sportingDirector', 'Dirección deportiva'), subject: `Se armó una pieza de apuro para ${driver}`,
      body: `No quedaba ${v(type, 'ninguna unidad', 'ningún juego')} de ${PART_NAME[type].replace(/^el |^la |^los /, '')}. Los mecánicos armaron ${v(type, 'una', 'uno')} con partes reparadas durante la noche: sirve para correr, pero no le pidas mucho. Hay que fabricar repuestos ya.`, urgent: true, link: { screen: 'cars' },
    });
  },
  noMoney(s: GameState, what: string): void {
    addInbox(s, { kind: 'report', from: 'Administración', fromRole: 'Finanzas', subject: 'Desarrollo frenado por falta de fondos', body: `No pudimos pagar ${what}. Los proyectos quedan en pausa hasta que haya caja o los canceles.`, urgent: true, link: { screen: 'development' } });
  },
  launch(s: GameState, chassis: string, ups: string, downs: string, lapS: number): void {
    const bien = lapS > 0.08, mal = lapS < -0.08;
    addInbox(s, {
      kind: 'report', ...from(s, 'technicalDirector', 'Dirección técnica'), subject: `${chassis}: lo que mostraron los tests`,
      body: `${bien ? 'Salió mejor que en los papeles.' : mal ? 'El auto no hace en pista lo que hacía en el simulador.' : 'El auto hace, más o menos, lo que esperábamos.'} ${ups ? `Sorprende para bien en ${ups}. ` : ''}${downs ? `Queda corto en ${downs}. ` : ''}${Math.abs(lapS) > 0.03 ? `En total estamos ${segundos(lapS)} s por vuelta ${lapS > 0 ? 'mejor' : 'peor'} que lo previsto.` : 'La cuenta total da casi exacta.'}${mal ? '\n\nHay que decidir rápido si se corrige sobre este concepto o se apuesta a uno distinto.' : ''}`,
      link: { screen: 'development' },
    });
  },
  directive(s: GameState, d: PartDesign, lossS: number): void {
    addInbox(s, {
      kind: 'fia', from: 'Departamento técnico de la FIA', fromRole: 'FIA', subject: `Directiva técnica: hay que modificar ${PART_NAME[d.type]}`,
      body: `La nueva interpretación deja afuera una parte de nuestro diseño. Lo corregimos para la próxima carrera y perdemos unos ${segundos(lossS)} s por vuelta.`, urgent: true, link: { screen: 'development', id: d.id },
    });
  },
  atr(s: GameState, pct: number, runs: number, cfd: number, pos: number): void {
    addInbox(s, {
      kind: 'fia', from: 'FIA', fromRole: 'Administración de ensayos aerodinámicos', subject: `Cupo de túnel: ${pct} %`,
      body: `Por la posición ${pos} en constructores, tu cupo pasa a ser del ${pct} %: ${runs} corridas de túnel y ${cfd} cálculos de CFD por período de ocho semanas aproximadas. Lo que no se usa en un período se pierde.`, link: { screen: 'development' },
    });
  },
  pu(s: GameState, subject: string, body: string, urgent = false): void { addInbox(s, { kind: 'report', from: 'Motorista', fromRole: 'Unidad de potencia', subject, body, urgent, link: { screen: 'powerUnit' } }); },
};
const fecha = (d: string): string => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`;
const lostOf = (d: PartDesign): PartStats => { const o: PartStats = {}; for (const a in d.expected) { const k = a as keyof CarRatings; o[k] = d.expected[k]! - (d.measured?.[k] ?? d.stats[k] ?? 0); } return o; };
function diffOf(s: GameState, d: PartDesign): PartStats {
  const b = s.teams[s.playerTeam]!.designs.find(x => x.id === d.baseId); if (!b) return d.expected;
  const o: PartStats = {}; for (const a in d.expected) { const k = a as keyof CarRatings; o[k] = d.expected[k]! - ((b.measured ?? b.expected)[k] ?? 0); } return o;
}
export { cap, circuitTraits };
