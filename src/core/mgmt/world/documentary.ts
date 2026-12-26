/** M12. El documental del año: de 6 a 8 escenas con los momentos de más peso, lo que costó y la gente que quedó en el camino. */
import { fill } from '../../../content/text';
import type { GameState, ISODate, Moment } from '../../types';
import { diffDays } from '../../util/dates';
import { dinero } from '../../util/format';
import { addInbox, numFlag, player, teamStanding } from '../common';
import { content } from './content';

export interface Scene { date: ISODate; title: string; text: string; weight: number }
export interface Documentary { year: number; title: string; reason: 'season' | 'fired'; scenes: Scene[]; costs: string[]; gone: string[]; closing: string }
/** [título, relato]. El guion puede pisar el relato con `content().moments[clave]`. */
const TEXT: Record<string, [string, string]> = {
  'title.constructors': ['Campeones', 'En el {gp}, {nombre} es campeón del mundo de constructores. En la fábrica no atendió el teléfono nadie.'], 'title.drivers': ['Campeón del mundo', '{nombre} gana el título en el {gp}. Por la radio se escucha respirar a todo el muro.'],
  'mom.firstWin': ['La primera', '{piloto} gana el {gp}. Es la primera victoria del equipo con vos al mando.'], 'mom.win': ['Domingo grande', '{piloto} gana el {gp}, largando desde el puesto {grilla}.'], 'mom.podium': ['Un podio que valió doble', '{piloto} termina {pos}.º en el {gp}. Nadie los había puesto en esa foto.'],
  'mom.zero': ['Los dos autos afuera', '{gp}: ninguno de los dos autos llega a la meta. El viaje de vuelta se hizo en silencio.'], 'mom.clash': ['Entre compañeros', '{piloto} y {companero} se tocan en el {gp}. La cámara volvió al muro, a tu cara.'],
  'mom.dsq': ['Descalificación', 'El {gp} se borró un martes, en una oficina: la revisión encontró un problema en {pieza}.'], 'race.dsq': ['Descalificación', '{piloto} había terminado {pos}.º en el {gp}. La balanza y la regla dijeron otra cosa.'],
  'moment.carHit': ['El auto nació bien', 'El {chasis} salió a pista y los números dieron más de lo prometido. Nadie quiso festejar antes de tiempo.'], 'moment.carFlop': ['El auto nació mal', 'El {chasis} salió a pista y los datos no cerraban. Se supo en la primera mañana.'],
  'moment.upgradeHit': ['La mejora que funcionó', 'En {lugar} debutamos con {pieza} y el cronómetro le dio la razón al túnel.'], 'moment.upgradeFail': ['La mejora que no fue', 'En {lugar} debutamos con {pieza}. Semanas de trabajo y el auto siguió igual.'], 'moment.ownPu': ['Motor propio', '{equipo} anuncia que va a construir su propio motor para {anio}. No hay vuelta atrás.'],
  'mom.driverSacked': ['El despido', '{piloto} dejó el equipo a mitad de camino. La decisión fue tuya.'], 'mom.driverSwap': ['Cambio de butaca', '{reemplazo} se subió al auto de {piloto}.'], 'mom.retirement': ['El último año', '{piloto} avisa que se retira.'],
  'mom.staffPoached': ['Se lo llevaron', '{staff} ({rol}) firma con {rival}. Vació el cajón un viernes a la tarde.'], 'mom.staffGone': ['Una silla vacía', '{staff} ({rol}) deja el equipo.'], 'mom.voiceGone': ['Alguien de siempre', '{nombre}, {area}, se va. Hay gente que no figura en ningún organigrama y sostiene todo.'],
  'mom.promiseKept': ['Palabra cumplida', 'Lo habías prometido y se cumplió: {texto}.'], 'mom.promiseBroken': ['Palabra rota', 'Lo habías prometido y no pasó{detalle}.'], 'mom.contradiction': ['En contra de vos mismo', 'Habías dicho: «{frase}». Los hechos dijeron otra cosa y la prensa guarda todo.'],
  'mom.scandal': ['El escándalo', 'La FIA encontró documentos ajenos en la fábrica. Multa de {monto}.'], 'mom.spyCaught': ['Los mensajes', 'Aparecieron mensajes entre tu gente y un integrante de {rival}.'], 'mom.protestWon': ['La protesta', 'Los comisarios te dieron la razón contra {rival} por {pieza}.'],
  'mom.ultimatum': ['El ultimátum', 'El directorio puso fecha y número. Desde ese día, cada punto se contó dos veces.'], 'mom.saleTalks': ['En venta', 'Se supo que había conversaciones para vender {equipo}.'], 'mom.fired': ['La puerta', '{equipo} te comunica que no sigue con vos. {motivo}'], 'mom.contractEnd': ['Fin de contrato', 'Tu contrato con {equipo} terminó y nadie llamó para renovarlo.'],
  'mom.voteWon': ['La votación', 'La Comisión aprobó «{tema}», y tu voto y tus pasillos pesaron.'], 'mom.choice': ['Una decisión', '«{asunto}». Elegiste: {opcion}.'], 'mom.story': ['{historia}', '{final}'], 'scenario.won': ['Objetivo cumplido', '{titulo}: completado.'],
};
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
export function sceneOf(m: Moment): Scene | null {
  const own = TEXT[m.key], alt = content().moments[m.key]?.[0]; if (!own && !alt) return null;
  const v = { ...m.vars, detalle: m.vars.texto ? `: ${m.vars.texto}` : m.vars.piloto ? `. ${m.vars.piloto} no se olvidó` : '' }, miss = new Set<string>(), title = fill(own?.[0] ?? 'Una escena', v, miss), text = fill(alt ?? own![1], v, miss); return miss.size || !text.trim() ? null : { date: m.date, title: cap(title), text: cap(text), weight: m.weight };
}
/** Escenas ordenadas por fecha: las de más peso, sin repetir más de dos del mismo tipo ni amontonar una semana. */
export function documentary(s: GameState, year = s.year, reason: 'season' | 'fired' = 'season'): Documentary {
  const t = player(s), pool = s.moments.filter(m => m.date.startsWith(String(year))).map(m => ({ m, sc: sceneOf(m) })).filter((x): x is { m: Moment; sc: Scene } => !!x.sc).sort((a, b) => b.m.weight - a.m.weight || (a.m.date < b.m.date ? -1 : 1)), out: { m: Moment; sc: Scene }[] = [];
  for (const strict of [true, false]) for (const x of pool) { if (out.length >= 8 || (out.length >= 6 && x.m.weight < 5) || out.includes(x)) continue; if (out.filter(y => y.m.key === x.m.key).length >= (strict ? 1 : 2)) continue; if (strict && out.some(y => Math.abs(diffDays(y.m.date, x.m.date)) < 5)) continue; out.push(x); }
  const row = teamStanding(s, t.id), hist = s.archive.find(a => a.year === year)?.teams.find(r => r.id === t.id) ?? row, of = (cat: string[]): number => -t.finance.ledger.filter(l => l.date.startsWith(String(year)) && cat.includes(l.cat) && l.amountM < 0).reduce((a, l) => a + l.amountM, 0);
  const crash = of(['crash']), fines = of(['fines']), dev = of(['development', 'manufacture']);
  const gone = [...s.market.transferLog.filter(x => x.date.startsWith(String(year)) && x.from === t.id && ['release', 'staffLeave', 'staffRelease', 'retire'].includes(x.kind)).map(x => (s.drivers[x.who] ? `${s.drivers[x.who]!.first} ${s.drivers[x.who]!.last}` : s.staff[x.who]?.name ?? '')).filter(Boolean), ...s.voices.filter(v => v.gone?.startsWith(String(year))).map(v => v.name)];
  const costs = [dev > 0 ? `${dinero(dev)} en desarrollo y piezas` : '', crash > 0.1 ? `${dinero(crash)} en choques` : '', fines > 0.01 ? `${dinero(fines)} en multas y depósitos` : ''].filter(Boolean);
  const kept = s.commitments.filter(c => c.madeOn.startsWith(String(year)) && c.status === 'kept').length, broken = s.commitments.filter(c => c.madeOn.startsWith(String(year)) && c.status === 'broken').length;
  const closing = [hist ? `${t.name} terminó ${hist.pos}.º con ${hist.points} puntos.` : '', kept + broken ? `De ${kept + broken} ${kept + broken === 1 ? 'promesa' : 'promesas'}, cumpliste ${kept}.` : '', reason === 'fired' ? 'El equipo va a seguir sin vos. La pregunta es qué te llevás.' : 'El primero de enero, el marcador vuelve a cero.'].filter(Boolean).join(' ');
  return { year, title: `${t.name} ${year}`, reason, scenes: out.map(x => x.sc).sort((a, b) => (a.date < b.date ? -1 : 1)), costs, gone: [...new Set(gone)], closing };
}
/** Correo de estreno, al cerrar la temporada o tras un despido. */
export function releaseDocumentary(s: GameState, reason: 'season' | 'fired'): void {
  if (numFlag(s, 'world:doc') === s.year && reason === 'season') return; const d = documentary(s, s.year, reason); if (d.scenes.length < 3) return; s.flags['world:doc'] = s.year;
  addInbox(s, { kind: 'report', from: 'Producción audiovisual', fromRole: player(s).name, subject: `El documental de ${d.year} está listo`, body: `${d.scenes.length} escenas, de «${d.scenes[0]!.title}» a «${d.scenes[d.scenes.length - 1]!.title}».${d.gone.length ? ` En los créditos aparecen los que ya no están: ${d.gone.slice(0, 5).join(', ')}.` : ''}\n\n${d.closing}`, link: { screen: 'documentary', id: `${d.year}:${reason}` } });
}
