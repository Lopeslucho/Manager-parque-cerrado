/**
 * Todo lo que se lee en el muro. El relato y la radio salen de src/content/race: acá se arman los hechos de cada suceso y se elige la frase.
 * Regla: el que habla se nombra, y cada mensaje dice qué pasó y qué cambia.
 */
import type { CarFrame, ErsMode, Explanation, FightMode, Flag, PaceMode, RunProgram, SessionCarResult, SessionFrame, SessionKey, SetupKey, SimEvent, TyreSet } from '@core/types';
import type { Decision, WhyKey } from '@app/raceLoop';
import { useApp } from '@app/store';
import { DEVOLUCION, DIRECCION, hechos, Memoria, MURO, PISTA, RADIO, tabla, type BancoCarrera, type Tabla } from '../../../content/race';
import type { Vivo } from './sesion';

type Datos = Record<string, unknown>;
export const n1 = (v: number, d = 1): string => v.toFixed(d).replace('.', ',');
export const seg = (v: number, d = 1): string => `${n1(Math.abs(v), d)} s`;
const CON: Record<TyreSet, string> = { S: 'blandos', M: 'medios', H: 'duros', I: 'intermedios', W: 'de lluvia' };
export const gomas = (k: unknown): string => CON[k as TyreSet] ?? 'otro juego';
export const reloj = (s: number): string => { const t = Math.max(0, Math.round(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const vueltas = (n: number): string => `${n} ${n === 1 ? 'vuelta' : 'vueltas'}`;
/** M4: chance en palabras que se pueden comprobar */
export const chance = (p: number): string => (p >= 0.95 ? 'casi seguro' : p >= 0.85 ? '9 de cada 10' : p >= 0.77 ? '4 de cada 5' : p >= 0.7 ? '3 de cada 4' : p >= 0.6 ? '2 de cada 3' : p >= 0.45 ? 'mitad y mitad' : p >= 0.3 ? '1 de cada 3' : '1 de cada 5');
export const riesgo = (r: number): string => (r < 0.18 ? 'poco riesgo' : r < 0.4 ? 'algo de riesgo' : r < 0.65 ? 'arriesgado' : 'muy arriesgado');
export const rango = ([a, b]: [number, number]): string => (a === b ? `${a}.º` : `${a}.º a ${b}.º`);

export const SESION: Record<SessionKey | 'simulacro', string> = { FP1: 'Práctica 1', FP2: 'Práctica 2', FP3: 'Práctica 3', Q: 'Clasificación', SQ: 'Clasificación sprint', SPRINT: 'Carrera sprint', RACE: 'Carrera', simulacro: 'Simulacro de muro' } as Record<SessionKey | 'simulacro', string>;
export const BANDERA: Record<Flag, string> = { green: 'Bandera verde', yellow: 'Bandera amarilla', doubleYellow: 'Doble amarilla', vsc: 'Safety Car virtual', sc: 'Safety Car', red: 'Bandera roja', chequered: 'Bandera a cuadros', formation: 'Vuelta de formación' };

export interface Orden<V> { v: V; nombre: string; que: string }
export const RITMOS: Orden<PaceMode>[] = [
  { v: 1, nombre: 'Conservar', que: 'Lo más lento que tiene sentido. La goma y la nafta duran más.' }, { v: 2, nombre: 'Cuidar', que: 'Un par de décimas por vuelta a cambio de estirar la goma.' }, { v: 3, nombre: 'Normal', que: 'El ritmo del plan.' },
  { v: 4, nombre: 'Apurar', que: 'Más rápido, con más desgaste y algún error más.' }, { v: 5, nombre: 'A fondo', que: 'Todo ahora. La goma se cae antes y sube el riesgo de error.' },
];
export const BATERIAS: Orden<ErsMode>[] = [
  { v: 'recharge', nombre: 'Recargar', que: 'Junta carga. Perdés velocidad en las rectas.' }, { v: 'balanced', nombre: 'Normal', que: 'Gasta lo que recupera en cada vuelta.' }, { v: 'push', nombre: 'Empujar', que: 'Gasta un poco más de lo que recupera.' },
  { v: 'attack', nombre: 'Atacar', que: 'Guarda en las curvas y suelta donde se puede pasar.' }, { v: 'defend', nombre: 'Defender', que: 'Suelta donde te pueden atacar.' },
];
export const PELEAS: Orden<FightMode>[] = [{ v: 'safe', nombre: 'Sin riesgos', que: 'No se tira si no está clarísimo. Menos toques.' }, { v: 'normal', nombre: 'Normal', que: 'Pelea como sabe.' }, { v: 'aggressive', nombre: 'Al límite', que: 'Se tira a todo hueco. Más pasadas y más toques.' }];
export const LEVANTES: Orden<0 | 1 | 2 | 3>[] = [{ v: 0, nombre: 'No', que: 'Frena donde corresponde.' }, { v: 1, nombre: 'Poco', que: 'Levanta unos metros antes de frenar: ahorra nafta y enfría frenos.' }, { v: 2, nombre: 'Medio', que: 'Unas 3 décimas por vuelta. Baja la temperatura del motor.' }, { v: 3, nombre: 'Mucho', que: 'Medio segundo o más por vuelta. Para llegar con lo justo.' }];
export const PROGRAMAS: { v: RunProgram; nombre: string; que: string; laps: number; nafta: number }[] = [
  { v: 'setup', nombre: 'Puesta a punto', que: 'El piloto prueba el auto y te dice qué le falta. Achica la zona donde está lo mejor.', laps: 5, nafta: 5 },
  { v: 'longRun', nombre: 'Tanda larga', que: 'Con nafta de carrera. Aprendés cuánto dura cada goma: mejora la estrategia del domingo.', laps: 10, nafta: 14 },
  { v: 'qualiSim', nombre: 'Vuelta de clasificación', que: 'Poca nafta y a fondo. Te dice dónde estás parado a una vuelta.', laps: 1, nafta: 2 },
  { v: 'tyreTest', nombre: 'Comparar gomas', que: 'Tanda media para saber cuánto cae un compuesto contra otro.', laps: 7, nafta: 10 },
  { v: 'aeroTest', nombre: 'Medir la aerodinámica', que: 'Con sensores. Le da datos a la fábrica para saber si las piezas nuevas andan como en el túnel.', laps: 3, nafta: 5 },
  { v: 'startPractice', nombre: 'Ensayar largadas', que: 'Una vuelta y dos largadas al final de la calle de boxes.', laps: 1, nafta: 3 },
  { v: 'installation', nombre: 'Vuelta de control', que: 'Sale, vuelve y se revisa que no pierda nada.', laps: 1, nafta: 3 },
];
export const MANDOS: Record<SetupKey, { nombre: string; menos: string; mas: string; que: string }> = {
  frontWing: { nombre: 'Alerón delantero', menos: 'Menos carga', mas: 'Más carga', que: 'Más carga adelante hace que el auto doble mejor, pero puede soltarse la cola.' }, rearWing: { nombre: 'Alerón trasero', menos: 'Más punta', mas: 'Más agarre', que: 'Más agarre en curva rápida a cambio de velocidad en recta.' },
  rideHeight: { nombre: 'Altura al piso', menos: 'Más bajo', mas: 'Más alto', que: 'Bajo da más carga, pero rebota en la recta y gasta la plancha: si se pasa, descalifican el auto.' }, suspension: { nombre: 'Suspensión', menos: 'Blanda', mas: 'Rígida', que: 'Blanda copia los pianos y tracciona; rígida sostiene el piso en las curvas rápidas.' },
  antiRoll: { nombre: 'Barras', menos: 'Más cola', mas: 'Más trompa', que: 'Reparte el balance entre adelante y atrás en curva lenta.' }, diff: { nombre: 'Diferencial', menos: 'Abierto', mas: 'Cerrado', que: 'Cerrado tracciona mejor al salir; abierto deja que el auto gire.' },
  brakeBias: { nombre: 'Reparto de frenos', menos: 'Hacia atrás', mas: 'Hacia adelante', que: 'Adelante es más estable; atrás ayuda a entrar girando, con riesgo de bloquear.' }, cooling: { nombre: 'Refrigeración', menos: 'Cerrada', mas: 'Abierta', que: 'Cerrada gana punta; abierta cuida el motor y los frenos cuando hace calor o hay tráfico.' },
};
const MOTIVO: Record<string, string> = {
  notRace: 'Eso sólo se puede en carrera.', noSet: 'Ese juego ya no está.', setInUse: 'Ese juego ya lo tiene puesto.', inPit: 'El auto está en boxes.', notInGarage: 'El auto no está en el garaje.', parcFerme: 'Está en parque cerrado: no se toca la puesta a punto.', unsupported: 'Eso no se puede en esta sesión.',
  noCar: 'Ese auto ya no corre.', out: 'Ese auto ya no corre.', notYours: 'Ese auto no es tuyo.', badPlan: 'Ese plan no cierra con los juegos que quedan.', oneCar: 'Te queda un solo auto en pista.', tooFar: 'Están demasiado lejos para cambiar puestos.', badRival: 'Elegí un rival que esté en pista.', dummyUsed: 'El amague ya lo usaste.',
  notNow: 'Ahora no se puede.', expired: 'Se pasó el momento: ya decidió el muro.', badOption: 'Esa opción ya no está.', none: 'No hay nada que cancelar.', noTime: 'No queda tiempo para salir.', eliminated: 'Ya quedó eliminado.', redFlag: 'Hay bandera roja: nadie sale.', noWing: 'No quedan alerones de repuesto.',
  wrongCompound: 'En este segmento el reglamento obliga a usar otro compuesto.', oneNewSet: 'Ya usaste el juego nuevo de este segmento: tiene que salir con uno usado.', segmentBreak: 'Se está ordenando la pista: se sale cuando arranque el próximo segmento.', needTwoCars: 'Hacen falta los dos autos en pista.',
};
export const motivo = (r?: string): string => (r ? MOTIVO[r] ?? (/\s/.test(r) ? r : 'El muro no pudo hacerlo.') : 'El muro no pudo hacerlo.');

export const PORQUE: Record<WhyKey, (q: string) => string> = {
  base: () => 'Todo tranquilo', start: () => 'Largada', firstLaps: () => 'Primeras vueltas', lastLap: () => 'Última vuelta', pit: (q) => `Parada de ${q}`, battle: (q) => `Pelea de ${q}`, neutral: () => 'Carrera neutralizada', rain: () => 'Cambia el clima', restart: () => 'Relargada', decision: () => 'Tenés que decidir', order: () => 'Esperando tu orden', action: (q) => (q ? `Atención a ${q}` : 'Pasa algo'), manual: () => 'Velocidad a mano', flying: (q) => `Vuelta lanzada de ${q}`, break: () => 'Entre segmentos',
};

// ───────────── Actos: la pregunta de cada momento ─────────────
export interface Acto { nombre: string; pregunta: string }
export function acto(v: Vivo, f: SessionFrame): Acto {
  if (v.esPractica) return { nombre: SESION[v.clave], pregunta: '¿Qué necesitás aprender antes del domingo?' };
  if (v.esClasi) return { nombre: segmento(v, f), pregunta: f.phase === 'segmentBreak' ? '¿Con qué juegos vas al segmento que viene?' : f.timeLeft > 420 ? '¿Salís ahora o esperás que mejore la pista?' : '¿Alcanza con lo que tenés?' };
  if (f.phase === 'finished') return { nombre: 'Terminó', pregunta: '¿Qué la definió?' };
  if (f.phase !== 'running' && f.phase !== 'suspended') return { nombre: 'Largada', pregunta: '¿Con qué goma largás?' };
  if (f.flag === 'red') return { nombre: 'Bandera roja', pregunta: '¿Con qué goma relargás?' }; if (f.flag === 'sc' || f.flag === 'vsc') return { nombre: BANDERA[f.flag], pregunta: '¿Parás ahora, que cuesta menos?' };
  const p = f.lap / Math.max(1, f.totalLaps), c = v.mios.map((i) => f.cars[i]!).filter((x) => x.status !== 'retired'), paro = c.some((x) => x.stops > 0);
  if (f.lap <= 2) return { nombre: 'Largada', pregunta: '¿Quién ganó puestos?' }; if (p > 0.82) return { nombre: 'Final', pregunta: '¿Arriesgás el auto por un puesto más?' };
  if (paro && c.every((x) => x.stops > 0)) return { nombre: 'Segundo tramo', pregunta: '¿La goma llega hasta el final?' }; if (v.clave === 'SPRINT') return { nombre: 'Sprint', pregunta: '¿Cuánta goma te queda para atacar?' };
  const ins = c[0] && v.sim.insight(c[0].idx).pitWindow; return ins && f.lap >= ins[0] - 2 ? { nombre: 'Ventana de paradas', pregunta: '¿Atacás, cubrís o esperás?' } : { nombre: 'Primer tramo', pregunta: '¿La goma da para el plan?' };
}
export const segmento = (v: Vivo, f: SessionFrame): string => { const s = v.clave === 'SQ' ? v.cfg.rules.sprintQualiSegments : v.cfg.rules.qualiSegments; return s[f.segment]?.name ?? SESION[v.clave]; };

// ───────────── Decisiones ─────────────
export interface TextoOpcion { id: string; texto: string; detalle: string }
export interface TextoDecision { titulo: string; detalle: string; opciones: TextoOpcion[]; vence: string }
const num = (x: unknown, d = 0): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
export function decision(v: Vivo, d: Decision): TextoDecision {
  const e = d.event, a = (e.data ?? {}) as Datos, k = String(a.kind ?? d.textKey.replace('dec.', '')), yo = e.car === undefined ? '' : v.apellido(e.car), rival = e.other === undefined ? 'el rival' : v.apellido(e.other), age = num(a.age), loss = num(a.loss);
  const T: Record<string, [string, string]> = {
    sc: [`Safety Car. ¿${yo} entra a boxes?`, `Parar ahora cuesta ${n1(loss)} s. ${age ? `Su goma tiene ${vueltas(age)}.` : ''}${a.mate ? ' El otro auto también entra: habría que esperar detrás.' : ''}`],
    vsc: [`Safety Car virtual. ¿${yo} entra a boxes?`, `Parar ahora cuesta ${n1(loss)} s y se puede terminar en cualquier momento. ${age ? `Su goma tiene ${vueltas(age)}.` : ''}`],
    rain: [`${v.cuadro.weather.rain > 0.05 || v.cuadro.wetness > 0.03 ? 'Llueve' : 'Viene agua'}. ¿Cambiás la goma de ${yo}?`, `${num(a.toCross) > 0 && num(a.toCross) < 30 ? `El muro calcula que en ${vueltas(Math.round(num(a.toCross)))} conviene goma de agua.` : 'La goma lisa ya pierde contra la de agua.'} La parada cuesta ${n1(loss)} s.`],
    dry: [`Se está secando. ¿${yo} pasa a lisas?`, `${num(a.toCross) > 0 && num(a.toCross) < 30 ? `La pista queda para lisas en ${vueltas(Math.round(num(a.toCross)))}, según el muro.` : 'La línea seca ya da para lisas.'} La parada cuesta ${n1(loss)} s.`],
    cover: [`${rival} te quiere ganar el puesto en boxes`, `Está a ${n1(num(a.gap))} s de ${yo}. Si para antes que vos, con goma nueva te pasa.`],
    undercut: [`Le podés ganar el puesto a ${rival} en boxes`, `${yo} está a ${n1(num(a.gap))} s. Con goma nueva recupera unos ${n1(num(a.gain))} s antes de que ${rival} pueda contestar.`],
    extend: [`Le toca parar a ${yo}, pero sale en tráfico`, `Si entra ahora, vuelve detrás de ${rival}. Esperar unas vueltas puede dejarlo con pista libre.`],
    tyres: [`La goma de ${yo} no llega`, `El plan la llevaba hasta la vuelta ${num(a.end)}, pero el muro la ve caer en la ${num(a.cliff)}.`],
    wing: [`${yo} tiene roto el alerón delantero`, `Pierde ${n1(num(a.perLap))} s por vuelta. Cambiarlo agrega unos 7 s a la parada.`],
    heat: [`El motor de ${yo} está a ${Math.round(num(a.temp))} grados`, 'Si sigue así, se puede romper antes de la bandera.'],
    swap: [`${yo} viene más rápido que ${rival}`, `Está a ${n1(num(a.gap))} s y gira ${n1(num(a.perLap))} s por vuelta mejor. ¿Le pedís a ${rival} que lo deje pasar?`],
    swapBack: [`${yo} perdió el puesto con ${rival} por la parada`, `Fue culpa de los boxes, no del piloto. ¿Le devolvés el lugar?`],
    penalty: [`${yo} tiene que cumplir la sanción`, 'Hay dos vueltas de plazo. Conviene elegir la que lo deje con menos tráfico.'],
    red: [`Bandera roja. ¿Con qué goma relarga ${yo}?`, `Quedan ${vueltas(num(a.lapsLeft))}. El cambio es gratis para todos.`],
    grid: [`Hay agua en el pronóstico. ¿Con qué larga ${yo}?`, 'Última oportunidad de cambiar la goma en la grilla.'],
  };
  const [titulo, detalle] = T[k] ?? [`El muro te consulta por ${yo}`, '']; const N = (o: Decision['options'][number]): Datos => (o.vars ?? {}) as Datos;
  const juego = (o: Decision['options'][number]): string => { const x = N(o); return `${gomas(x.kind)}${num(x.age) ? ` con ${vueltas(num(x.age))}` : ' nuevos'}`; };
  const O: Record<string, (o: Decision['options'][number]) => [string, string]> = {
    box: (o) => ['Entrar a boxes', `Pone ${juego(o)}.`], boxAlt: (o) => [`Entrar por ${gomas(N(o).kind)}`, `Pone ${juego(o)}.`], stay: (o) => (k === 'penalty' ? ['Cumplir en la próxima', `Volvería ${num(N(o).pos)}.º.`] : k === 'wing' ? ['Seguir así', 'Se cambia en la próxima parada.'] : ['Seguir en pista', k === 'sc' || k === 'vsc' ? 'Gana los puestos de los que paren.' : 'Se revisa en una vuelta.']), stay2: () => ['Esperar dos vueltas', 'Se decide con más información.'],
    extend: (o) => [`Estirar ${vueltas(num(N(o).laps, 4))}`, 'Busca aire limpio y goma más fresca para el final.'], inters: (o) => ['Poner intermedios', `Juego ${num(N(o).age) ? `con ${vueltas(num(N(o).age))}` : 'nuevo'}.`], wets: () => ['Poner goma de lluvia', 'Para agua de verdad. Lenta si para.'], slicks: (o) => [`Poner ${gomas(N(o).kind)}`, `Pone ${juego(o)}.`],
    replan: (o) => [`Cambiar el plan: parar en la ${num(N(o).lap)}`, `Quedan ${num(N(o).stops)} ${num(N(o).stops) === 1 ? 'parada' : 'paradas'}.`], boxRepair: (o) => ['Entrar y cambiar el alerón', `Pone ${juego(o)}.`], lift: (o) => ['Levantar antes de frenar', `Cuesta ${n1(num(N(o).perLap, 0.4))} s por vuelta y enfría enseguida.`], cool: (o) => ['Bajar el ritmo', `Cuesta ${n1(num(N(o).perLap, 0.55))} s por vuelta.`], go: () => ['Seguir a fondo', 'No pierde tiempo. Si el motor falla, abandona.'],
    swap: () => ['Pedir el cambio', `${rival} puede negarse, y lo va a recordar.`], holdPos: () => ['Que nadie ataque', 'Terminan como están.'], free: () => ['Que lo resuelvan en pista', 'Sin órdenes. Puede haber un toque.'], serve: (o) => ['Cumplir ahora', `Volvería ${num(N(o).pos)}.º.`],
  };
  const opciones = d.options.map((o) => { const key = o.labelKey.replace('opt.', ''), r = key === 'serveNext' ? (['Cumplir en la próxima', `Volvería ${num(N(o).pos)}.º.`] as [string, string]) : key === 'fit' ? ([`${k === 'grid' ? 'Largar' : 'Relargar'} con ${gomas(N(o).kind)}`, num(N(o).age) ? `Juego con ${vueltas(num(N(o).age))}.` : 'Juego nuevo.'] as [string, string]) : (O[key]?.(o) ?? ['Hacer lo que dice el muro', '']); return { id: o.id, texto: r[0], detalle: r[1] }; });
  return { titulo, detalle: detalle.trim(), opciones, vence: k === 'grid' ? 'hasta que se vaya la gente de la grilla' : k === 'red' ? 'para elegir' : k === 'heat' || k === 'swap' || k === 'swapBack' ? 'para contestar' : 'hasta la entrada de boxes' };
}
/** qué se decidió, en pasado, para la radio y el informe */
const HIZO: Record<string, string> = { box: 'entra a boxes', boxAlt: 'entra a boxes con la otra goma', stay: 'sigue en pista', stay2: 'espera dos vueltas', extend: 'estira la tanda', inters: 'entra por intermedios', wets: 'entra por goma de lluvia', slicks: 'entra por lisas', replan: 'sigue con el plan nuevo', boxRepair: 'entra a cambiar el alerón', lift: 'levanta antes de frenar', cool: 'baja el ritmo', go: 'sigue a fondo', swap: 'pide el cambio de puestos', holdPos: 'mantiene posiciones', free: 'queda libre para pelear', serve: 'cumple la sanción', boxS: 'relarga con blandos', boxM: 'relarga con medios', boxH: 'relarga con duros', boxI: 'relarga con intermedios', boxW: 'relarga con goma de lluvia', fitS: 'larga con blandos', fitM: 'larga con medios', fitH: 'larga con duros', fitI: 'larga con intermedios', fitW: 'larga con goma de lluvia' };
export const hizo = (option: unknown): string => HIZO[String(option)] ?? 'sigue como dijo el muro';

// ───────────── Radio y dirección de carrera ─────────────
export type Voz = 'direccion' | 'ingeniero' | 'piloto' | 'muro' | 'pista';
export interface Linea { id: number; t: number; lap: number; voz: Voz; texto: string; tono?: 'ojo' | 'mal' | 'bien'; car?: number; peso: number; momento?: boolean; /** grupo y variante de content/race: evita repetir, también al retomar la carrera */ k?: string; /** frase grabada equivalente (tools/audio/guion.json), para cuando el texto no la nombra igual */ dice?: string }
export const VOZ: Record<Voz, string> = { direccion: 'Dirección de carrera', ingeniero: 'Ingeniero', piloto: '', muro: 'Muro', pista: 'En pista' };
export const FALTA: Record<string, string> = { pitSpeeding: 'pasarse de velocidad en boxes', unsafeRelease: 'salir del cajón cuando venía otro', jumpStart: 'adelantarse en la largada', collision: 'provocar un choque', yellowOvertake: 'pasar con bandera amarilla', scOvertake: 'pasar con Safety Car', vscOvertake: 'ir demasiado rápido con Safety Car virtual', offTrackAdvantage: 'sacar ventaja por afuera de la pista', trackLimits: 'exceder los límites de pista', blueFlags: 'ignorar las banderas azules', forcing: 'empujar a otro afuera', impeding: 'estorbar a otro auto' };
const CAUSA: Record<string, string> = { engine: 'el motor', battery: 'la batería', turbo: 'el turbo', mguk: 'el motor eléctrico', electrical: 'una falla eléctrica', waterLeak: 'una pérdida de agua', gearbox: 'la caja de cambios', hydraulics: 'la hidráulica', brakes: 'los frenos', suspension: 'la suspensión', overheating: 'exceso de temperatura', fuel: 'falta de combustible', puncture: 'un pinchazo', crash: 'un choque', collision: 'un choque con otro auto', accident: 'un choque', retired: 'decisión del equipo', spin: 'un trompo', debris: 'restos en la pista', damage: 'daños en el auto' };
export const falta = (k: unknown): string => FALTA[String(k)] ?? 'una infracción';
export const causa = (k: unknown): string => CAUSA[String(k)] ?? 'una falla';
/** lo que dijo el piloto, en su versión corta y grabada: la usa el panel de puesta a punto */
export const devolucion: Record<string, string> = Object.fromEntries(Object.entries(DEVOLUCION).map(([k, g]) => [k, g.frases[0]!.t]));
export const NOTA: Record<string, string> = { 'whatif.notNow': 'Ahora no se puede calcular.', 'whatif.tyresDie': 'La goma no llega con ese plan.', 'whatif.letPass': 'Perdés el puesto, pero dejás de gastar goma defendiendo.', 'whatif.badSet': 'Ese juego está muy gastado.', 'whatif.traffic': 'Volvería en medio del tráfico.', 'whatif.rain': 'Puede llover y cambiar la cuenta.' };
const PORQUE_BOX: Record<string, string> = { plan: 'como estaba previsto', tyres: 'la goma no da más', undercut: 'para ganarle el puesto al de adelante', cover: 'para cubrir al de atrás', sc: 'aprovechando el Safety Car', vsc: 'aprovechando el Safety Car virtual', rain: 'por la lluvia', dry: 'porque se seca', damage: 'por los daños', puncture: 'está pinchado', rules: 'para cumplir con el segundo compuesto', bluff: 'respondiendo al de al lado', oppose: 'al revés que el rival', red: 'con bandera roja' };

// ───────────── Elegir la frase ─────────────
/** Lo que la radio recuerda de esta sesión. Va aparte de `Vivo` y se rehace solo al retomar. */
interface Recuerdo { mem: Memoria; lineas: Map<number, Linea | null>; tabla: Tabla | null; /** último pase de cada par, en vuelta */ pases: Map<string, number>; /** mejor vuelta vigente */ mejor: { car: number; time: number } | null; bloqueos: Map<number, number>; paradas: Map<string, number>; goma: string }
const RECUERDOS = new WeakMap<object, Recuerdo>();
export const recuerdo = (v: Vivo): Recuerdo => {
  let r = RECUERDOS.get(v); if (!r) RECUERDOS.set(v, (r = { mem: new Memoria(`${v.cfg.seed}|${v.clave}`, v.lineas.map((x) => x.k)), lineas: new Map(), tabla: tabla(useApp.getState().game, v.clave), pases: new Map(), mejor: null, bloqueos: new Map(), paradas: new Map(), goma: '' })); return r;
};
const si = (x: unknown): 1 | undefined => (x ? 1 : undefined);
type Hechos = Record<string, string | number | undefined>;
/** los `undefined` no cuentan: una frase que los nombre queda afuera */
const limpio = (h: Hechos): Record<string, string | number> => Object.fromEntries(Object.entries(h).filter((x): x is [string, string | number] => x[1] !== undefined));

/** Traduce un suceso del motor a una línea de la radio; null = no merece texto. El mismo suceso da siempre la misma línea (la repetición la vuelve a pedir). */
export function linea(v: Vivo, e: SimEvent): Linea | null {
  const L = recuerdo(v).lineas; if (!L.has(e.id)) L.set(e.id, traducir(v, e)); return L.get(e.id)!;
}
function traducir(v: Vivo, e: SimEvent): Linea | null {
  const a = (e.data ?? {}) as Datos, q = e.car === undefined ? '' : v.apellido(e.car), o = e.other === undefined ? '' : v.apellido(e.other), mio = e.car !== undefined && v.esMio.has(e.car), mioO = e.other !== undefined && v.esMio.has(e.other), propio = mio || mioO, R = recuerdo(v);
  const f = v.sim.frame(), c = e.car === undefined ? undefined : f.cars[e.car], H = (x: Hechos = {}, pos?: number): Record<string, string | number> => ({ ...hechos(v, f, e.car, e.other, { fresco: Math.abs(f.t - e.t) < 1, tabla: R.tabla, ...(pos ? { pos } : {}) }), ...limpio(x) });
  /** frase del banco. Si ninguna variante es cierta, no se dice nada */
  const B = (b: BancoCarrera, clave: string, h: Hechos = {}, x: Partial<Linea> = {}, pos?: number): Linea | null => {
    const g = b[clave], r = R.mem.elegir(clave, g, H(h, pos)); return g && r ? { id: e.id, t: e.t, lap: e.lap, voz: g.voz, texto: r.t, peso: e.weight, k: r.k, ...(g.dice.length === 1 ? { dice: g.dice[0]! } : {}), ...(e.car !== undefined ? { car: e.car } : {}), ...x } : null;
  };
  const L = (voz: Voz, texto: string, x: Partial<Linea> = {}): Linea => ({ id: e.id, t: e.t, lap: e.lap, voz, texto, peso: e.weight, ...(e.car !== undefined ? { car: e.car } : {}), ...x });
  const pos = num(a.pos), sev = num(a.severity), at = c && f.order[c.pos], ad = c && f.order[c.pos - 2], vecino = (k: number | undefined, max = 2.5): string | undefined => { if (k === undefined || !c) return undefined; const d = f.cars[k]; const g = !d ? 99 : d.pos > c.pos ? d.gapAhead : c.gapAhead; return d && d.status !== 'retired' && g >= 0 && g <= max ? v.apellido(k) : undefined; };
  switch (e.type) {
    case 'lightsOut': { const m = [...v.mios].sort((x, y) => f.cars[x]!.pos - f.cars[y]!.pos); return B(PISTA, 'lightsOut', { pole: v.apellido(f.order[0]!), segundo: v.apellido(f.order[1]!), ...(m[0] !== undefined ? { mia: v.apellido(m[0]), miaPos: f.cars[m[0]]!.pos } : {}), ...(m[1] !== undefined ? { mia2: v.apellido(m[1]), mia2Pos: f.cars[m[1]]!.pos } : {}) }); }
    case 'lastLap': { const [l, s] = v.orden, d = s === undefined ? -1 : f.cars[s]!.gapAhead; return l === undefined ? null : B(PISTA, 'lastLap', { lider: v.apellido(l), ...(s !== undefined && d >= 0.1 ? { segundo: v.apellido(s), dif: Number(d.toFixed(1)) } : {}) }); }
    case 'jumpStart': return L('direccion', `${q} se movió antes de la largada.`, { tono: propio ? 'mal' : undefined });
    case 'overtake': {
      const ida = `${e.car}>${e.other}`, vuelta = `${e.other}>${e.car}`, antes = R.pases.get(vuelta), veces = R.pases.get(`n${ida}`) ?? 0, ult = antes !== undefined && e.lap - antes <= 3; R.pases.set(ida, e.lap); R.pases.set(`n${ida}`, veces + 1);
      return (propio || e.weight >= 4) && f.flag !== 'sc' && f.flag !== 'red' ? B(PISTA, pos === 1 ? 'overtake.punta' : 'overtake', { vuelve: ult ? (veces >= 1 ? 2 : 1) : undefined }, { tono: mio ? 'bien' : mioO ? 'mal' : undefined }, pos) : null;
    }
    case 'fastestLap': case 'bestTime': {
      const t = num(a.time), m = R.mejor; R.mejor = { car: e.car ?? -1, time: t }; const mejora = m && m.time > t ? m.time - t : 0, seg3 = v.esClasi && f.segment === 2;
      return B(PISTA, e.type, { tiempo: cron(t), ...(m && mejora >= 0.001 ? (m.car === e.car ? { suya: 1 } : { ant: v.apellido(m.car), mejora: `${n1(mejora, 3)} s` }) : {}), seg3: si(seg3), fin3: si(v.esClasi && f.timeLeft < 60) }, { tono: mio ? 'bien' : undefined });
    }
    case 'pitStop': {
      if (!propio && e.weight < 2) return null; const t = num(a.time), k = String(a.kind), eq = e.car === undefined ? '' : v.equipo(e.car).id, m = R.paradas.get(eq); if (t > 1.5) R.paradas.set(eq, Math.min(m ?? 99, t));
      return B(mio ? RADIO : PISTA, 'pitStop', { t: n1(t, 2), goma: gomas(a.kind), rapida: si(t < 2.35), normal: si(t >= 2.35 && t < 3), lenta: si(t > 4), mejorEq: si(m !== undefined && t < m && t < 2.8), seca: si(f.wetness > 0.1 && 'SMH'.includes(k)), agua: si('IW'.includes(k)), neutral: si(f.flag === 'sc' || f.flag === 'vsc') });
    }
    case 'pitError': return propio || e.weight >= 3 ? B(mio ? RADIO : PISTA, 'pitError', { lost: num(a.lost) >= 1 ? num(Number(num(a.lost).toFixed(1))) : undefined }, { tono: mio ? 'mal' : undefined }) : null;
    case 'pitOut': {
      if (!mio || !v.esCarrera || e.car === undefined) return null; const dA = ad === undefined ? undefined : f.cars[ad], cA = ad !== undefined && v.esMio.has(ad), nA = vecino(ad, 3), seco = f.wetness < 0.05;
      return B(RADIO, 'pitOut', { ad: cA ? undefined : nA, adComp: si(cA && nA), at: vecino(at, 1.5), libreAd: si(pos === 1 || (c?.gapAhead ?? 0) > 6), adPara: si(nA && !cA && seco && dA?.stops === 0 && 'SMH'.includes(dA.tyre.kind)), fria: si(c?.tyre.kind === 'H'), sinPara: si(!v.proxima(e.car)), ...(cA && nA ? { ad: nA } : {}) }, {}, pos);
    }
    case 'lockup': { if (!mio || e.car === undefined) return null; const ya = R.bloqueos.get(e.car); R.bloqueos.set(e.car, e.lap); return B(RADIO, 'lockup', { atacando: si(vecino(ad, 1)), ad: vecino(ad, 1), defiende: si(vecino(at, 0.8)), at: vecino(at, 0.8), repite: si(ya !== undefined && e.lap - ya <= 6) }, { tono: 'ojo' }); }
    case 'offTrack': return propio || e.weight >= 3 ? B(PISTA, 'offTrack', {}, { tono: mio ? 'ojo' : undefined }) : null; case 'spin': return B(PISTA, 'spin', {}, { tono: mio ? 'mal' : 'ojo' });
    case 'crash': return B(PISTA, 'crash', { fuerte: si(sev > 0.6), leve: si(sev < 0.25) }, { tono: 'mal' }); case 'contact': return B(PISTA, 'contact', { fuerte: si(sev > 0.6), leve: si(sev < 0.15) }, { tono: propio ? 'mal' : 'ojo' }); case 'puncture': return B(mio ? RADIO : PISTA, 'puncture', {}, { tono: propio ? 'mal' : 'ojo' });
    case 'mechanical': return B(mio ? RADIO : PISTA, 'mechanical', { causa: causa(a.cause), [`c_${String(a.cause)}`]: 1, ren: si(a.limping), pot: si(/engine|turbo|battery|mguk|electrical/.test(String(a.cause))) }, { tono: mio ? 'mal' : 'ojo' });
    case 'damage': return mio && Math.max(num(a.wing), num(a.floor)) > 0.04 ? B(RADIO, 'damage', { ala: si(num(a.wing) > 0.1), ala2: si(num(a.wing) > 0.35), piso2: si(num(a.wing) <= 0.1 && num(a.floor) > 0.15) }, { tono: 'mal' }) : null;
    // el choque lo cuenta su propio suceso, que llega pegado a éste
    case 'retire': { if (a.kind === 'crash' || a.kind === 'collision') return null; const comp = v.entries.find((x) => e.car !== undefined && x.teamId === v.entries[e.car]!.teamId && x.idx !== e.car); return B(PISTA, 'retire', { causa: causa(a.cause), quedanAutos: f.cars.filter((x) => x.status !== 'retired' && x.status !== 'stopped').length, segundoQ: si(comp && f.cars[comp.idx]!.status === 'retired') }, { tono: mio ? 'mal' : undefined }); }
    case 'yellow': return B(DIRECCION, 'yellow', { sector: num(a.sector, 1), doble: si(a.double), trompo: si(a.cause === 'spin'), toque: si(a.cause === 'contact'), lento: si(a.cause === 'mechanical'), quieto: si(a.cause === 'stopped'), choque: si(a.cause === 'crash') }, { tono: 'ojo' }); case 'green': return e.weight >= 2 ? L('direccion', a.sector ? `Pista libre en el sector ${num(a.sector)}.` : 'Pista libre.') : null;
    case 'vscStart': return B(DIRECCION, 'vscStart', {}, { tono: 'ojo' }); case 'vscEnd': return L('direccion', 'Termina el Safety Car virtual.'); case 'scStart': return B(DIRECCION, 'scStart', { n: num(a.n, 1), choque: si(q && a.cause === 'crash'), quieto: si(q && a.cause === 'stopped') }, { tono: 'ojo' }); case 'scIn': return L('direccion', 'El Safety Car entra al final de esta vuelta.');
    case 'redFlag': return B(DIRECCION, 'redFlag', { min: num(a.minutes) || undefined, choque: si(q && a.cause === 'crash') }, { tono: 'mal' }); case 'restart': return L('direccion', a.from === 'red' ? (a.standing ? 'Relargada detenida, desde la grilla.' : 'Se reanuda detrás del Safety Car.') : 'Pista libre: ¡relargada!');
    case 'rainStart': return B(DIRECCION, 'rainStart', { leve: si(num(a.mm) < 0.5), fuerte: si(num(a.mm) > 2.5) }, { tono: 'ojo' }); case 'rainHeavy': return B(DIRECCION, 'rainHeavy', {}, { tono: 'ojo' }); case 'rainStop': return B(DIRECCION, 'rainStop');
    case 'crossover': { const antes = R.goma; R.goma = String(a.to); return B(MURO, `crossover.${a.to === 'I' || a.to === 'W' ? a.to : 'S'}`, antes ? { [`venia_${antes}`]: 1 } : {}, { tono: 'ojo' }); }
    case 'trackLimits': return mio ? L('direccion', a.deleted ? `Le anulan la vuelta a ${q} por límites de pista.` : `${q}: ${num(a.n)}.ª falta por límites de pista.`, { tono: 'ojo' }) : null; case 'blackWhite': return L('direccion', `Bandera blanca y negra para ${q}: a la próxima, sanción.`, { tono: mio ? 'ojo' : undefined });
    case 'investigation': return L('direccion', `Investigan a ${q}${o ? ` y ${o}` : ''} por ${falta(a.offence)}${a.afterRace ? '. Resuelven después de la carrera' : ''}.`, { tono: propio ? 'ojo' : undefined }); case 'noAction': return propio || e.weight >= 3 ? B(DIRECCION, 'noAction', { [`w_${String(a.why)}`]: 1 }) : null;
    case 'penalty': return L('direccion', a.kind === 'fine' ? `Multa de ${num(a.euros)} € para el equipo de ${q} por ${falta(a.offence)}.` : a.kind === 'grid' ? `${q} pierde ${num(a.places)} puestos en la próxima grilla por ${falta(a.offence)}.` : `${a.kind === 'driveThrough' ? 'Paso por boxes' : a.kind === 'stopGo' ? 'Detención de 10 segundos' : `${num(a.seconds)} segundos de sanción`} para ${q} por ${falta(a.offence)}.`, { tono: mio ? 'mal' : undefined });
    case 'tyresCritical': return mio ? B(RADIO, 'tyresCritical', { at: vecino(at, 2) }, { tono: 'mal' }) : null; case 'tyresGood': return mio ? B(RADIO, 'tyresGood', { ad: ad !== undefined && !v.esMio.has(ad) ? vecino(ad, 4) : undefined }) : null; case 'graining': return mio ? B(RADIO, 'graining', {}, { tono: 'ojo' }) : null; case 'batteryLow': return mio ? B(RADIO, 'batteryLow', { at: vecino(at, 1.5), ad: vecino(ad, 1.5) }, { tono: 'ojo' }) : null;
    case 'teamOrderObeyed': return B(PISTA, 'orden.cumplida'); case 'teamOrderRefused': return mio ? B(RADIO, 'radio.order.refused', {}, { tono: 'mal' }) : B(PISTA, 'orden.negada', { debe: si(a.owed) });
    case 'finish': return pos === 1 ? B(PISTA, 'finish', {}, { tono: mio ? 'bien' : undefined, ...(mio ? { voz: 'ingeniero' as const } : {}) }, 1) : null;
    case 'eliminated': { const by = num(a.by); return propio || e.weight >= 3 ? B(PISTA, 'eliminated', { seg: String(a.seg), by: by > 0 ? n1(by, 3) : undefined, porPoco: si(by > 0 && by < 0.08), lejos: si(by > 0.7), sorpresa: si(a.surprise) }, { tono: mio ? 'mal' : undefined }, pos) : null; } case 'segmentEnd': return a.seg && !a.last ? L('direccion', `Terminó ${String(a.seg)}.`) : null;
    case 'runDone': return null; case 'setupFeedback': return mio ? B(DEVOLUCION, String(a.textKey)) ?? B(DEVOLUCION, 'fb.ok') : null; case 'planChange': return mio ? B(MURO, 'planChange', { fin: num(a.endLap) && num(a.endLap) < f.totalLaps ? num(a.endLap) : undefined, sinFin: si(num(a.endLap) >= f.totalLaps && f.totalLaps) }) : null;
    case 'message': return mensaje(v, a, q, o, mio, mio ? e.car : mioO ? e.other : e.car, L, B, f); default: return null;
  }
}
function mensaje(v: Vivo, a: Datos, q: string, o: string, mio: boolean, yo: number | undefined, L: (v: Voz, t: string, x?: Partial<Linea>) => Linea, B: (b: BancoCarrera, clave: string, h?: Hechos, x?: Partial<Linea>) => Linea | null, f: SessionFrame): Linea | null {
  const k = String(a.textKey ?? '');
  if (k.startsWith('dec.') && a.option) return k === 'dec.outcome' ? null : B(MURO, a.expired ? 'dec.expiro' : a.overruled ? 'dec.contra' : 'dec.hecho', { hizo: hizo(a.option), igual: si(a.by === 'player' && a.option === a.recommended) });
  switch (k) {
    case 'dec.gone': return B(MURO, 'dec.gone');
    case 'radio.box': { if (!mio) return null; const i = v.entries.find((x) => v.apellido(x.idx) === q && v.esMio.has(x.idx))!.idx, c = f.cars[i]!, ult = v.proxima(i) !== null && (v.plan(i)?.stints.length ?? 0) - 2 <= v.tramo(i); return B(RADIO, 'radio.box', { goma: gomas(a.kind), porque: PORQUE_BOX[String(a.why)], plan: si(a.why === 'plan'), pierna: si(ult && 'SMH'.includes(String(a.kind)) && f.wetness < 0.05), san: c.penaltyS || undefined }); }
    case 'radio.box.thisLap': return B(RADIO, 'radio.box.thisLap', { goma: gomas(a.kind) });
    case 'radio.heard.box': return B(RADIO, 'radio.heard.box', { el: mio ? o : q }, { car: yo }); case 'radio.sc.stay': return B(RADIO, 'radio.sc.stay'); case 'radio.order.refused': return mio ? B(RADIO, k, {}, { tono: 'mal' }) : null; case 'radio.order.obeyed': return mio ? B(RADIO, k) : null;
    case 'radio.order.hold': case 'radio.order.free': case 'radio.oppose': case 'radio.oppose.stay': case 'radio.oppose.box': case 'radio.dummy': return B(RADIO, k);
    case 'podium.guest.ask': return B(MURO, k, {}, { tono: 'bien' }); case 'podium.guest': return null; case 'grid.tyres': return L('muro', `En la grilla: ${(['S', 'M', 'H', 'I', 'W'] as const).filter((x) => num(a[x])).map((x) => `${num(a[x])} con ${gomas(x)}`).join(', ')}.`);
    case 'start.turboLag': return mio ? B(RADIO, k, {}, { tono: 'mal' }) : null; case 'quali.start': return L('direccion', `Arranca ${String(a.seg)}: ${num(a.minutes)} minutos, ${num(a.cars)} autos${num(a.cut) ? `, pasan ${num(a.cut)}` : ''}.`); case 'quali.danger': return mio || o ? B(MURO, k, { left: num(a.left) || undefined }, { tono: 'ojo' }) : null;
    case 'quali.stayIn': return mio ? B(RADIO, k, { margen: n1(num(a.margin), 1), holgado: si(num(a.margin) >= 0.5) }) : null; case 'quali.107': return mio ? L('direccion', `${q} quedó por afuera del 107 %.`, { tono: 'mal' }) : null; case 'radio.quali.goNow': return B(RADIO, k, { noTime: si(a.noTime), left: num(a.left) }, { tono: 'ojo' });
    case 'rc.vscEnding': return L('direccion', 'Termina el Safety Car virtual en segundos.'); case 'rc.lappedMayOvertake': return L('direccion', 'Los rezagados pueden pasar al Safety Car.'); case 'rc.suspended': return L('direccion', `Suspendida. Se reanuda en unos ${num(a.minutes)} minutos.`); case 'rc.resumeDelayed': return L('direccion', 'Se demora la reanudación.'); case 'rc.notResumed': return L('direccion', 'La carrera no se reanuda.', { tono: 'mal' });
    case 'rc.lowGrip': return L('direccion', 'Pista declarada con poco agarre.', { tono: 'ojo' }); case 'rc.normalGrip': return L('direccion', 'Agarre normal.'); case 'rc.overtakeEnabled': return L('direccion', 'Modo adelantamiento habilitado.'); case 'rc.timeLimit': return L('direccion', 'Se llegó al límite de tiempo: queda una vuelta.', { tono: 'ojo' });
    default: return null;
  }
}
export const cron = (t: number, d = 3): string => { if (!(t > 0)) return 'sin tiempo'; const m = Math.floor(t / 60), s = t - m * 60; return m ? `${m}:${s.toFixed(d).padStart(d ? 3 + d : 2, '0')}` : s.toFixed(d); };

/** «Esperábamos 16.º, terminó 6.º»: el puesto que daban ese día el auto, el motor y el piloto, contra el que fue */
export const contraEsperado = (l: Explanation[], c: SessionCarResult): { esperado: number; dif: number } | null => { const e = Number(l.find((x) => x.vs === 'expected')?.vars?.esperado); return Number.isFinite(e) && e > 0 ? { esperado: e, dif: e - c.pos } : null; };

// ───────────── La alerta única de cada auto ─────────────
export interface Alerta { texto: string; tono: 'mal' | 'ojo' | 'bien'; peso: number }
export function alerta(v: Vivo, c: CarFrame, f: SessionFrame, cae: number | null): Alerta | null {
  const L: Alerta[] = [], p = (texto: string, tono: Alerta['tono'], peso: number): void => { L.push({ texto, tono, peso }); };
  if (c.status === 'retired') return { texto: 'Abandonó', tono: 'mal', peso: 99 }; if (c.tyre.puncture) p('Goma pinchada', 'mal', 95); if ((c.status === 'slowing' || c.status === 'stopped') && f.phase === 'running' && f.flag !== 'red' && f.flag !== 'chequered') p('Problema mecánico', 'mal', 96);
  if (c.damage.frontWing > 0.1) p('Alerón delantero roto', 'mal', 80); if (c.engineTemp > 124) p(`Motor a ${Math.round(c.engineTemp)} grados`, 'mal', 78); const nafta = v.esCarrera && c.lap > 6 ? v.nafta(c.idx) : 0; if (nafta < -0.4) p(`Así le falta nafta para ${n1(-nafta)} v`, nafta < -1.5 ? 'mal' : 'ojo', nafta < -1.5 ? 75 : 47); if (c.penaltyS > 0) p(`${c.penaltyS} s de sanción por cumplir`, 'mal', 70);
  if (v.esCarrera && cae !== null && cae - c.lap <= 1 && f.lap < f.totalLaps - 1) p('La goma se cae', 'mal', 66); if (c.damage.floor > 0.12) p('Piso dañado', 'ojo', 55); if (Math.max(...c.brakeTemp) > 1050) p('Frenos calientes', 'ojo', 50); if (c.tyre.graining > 0.45) p('Virutas en la goma', 'ojo', 48); if (c.tyre.blister > 0.35) p('Ampollas en la goma', 'ojo', 49);
  if (v.esCarrera && c.soc < 0.12) p('Batería vacía', 'ojo', 45); if (c.warnings >= 2) p(`${c.warnings} faltas por límites de pista`, 'ojo', c.warnings >= 3 ? 60 : 40); if (c.blueFlag) p('Bandera azul', 'ojo', 35); if (c.overtakeMode) p('Modo adelantamiento', 'bien', 20);
  return L.sort((a, b) => b.peso - a.peso)[0] ?? null;
}
