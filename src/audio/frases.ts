/**
 * Del texto que sale en pantalla a lo que se oye. Los nombres propios no se graban: se dice una versión equivalente
 * («Norris a 0,8. Es ahora, dale.» → «El de adelante está a ocho décimas. ¡Es ahora, dale!»). Cada clave es una frase entera del guion
 * (tools/audio/guion.py), así las uniones caen siempre en un punto. Lo que no tiene equivalente queda sólo escrito.
 */
export type Papel = 'ing' | 'pil' | 'dir' | 'rel' | 'muro';
export interface Dicho { papel: Papel; claves: string[] }

const num = (t: string | undefined): number => Number((t ?? '').replace(',', '.'));
const ESCALA = [10, 15, 20, 25, 30, 40, 50, 70, 100, 150, 200];
/** 0,83 s → «8» (ocho décimas); 1,6 → «15» (un segundo y medio) */
const dif = (t: string | undefined): string | null => { const d = Math.round(num(t) * 10); if (!(d > 0) || d > 260) return null; return String(d < 10 ? d : ESCALA.reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a))); };
const ad = (t?: string): string[] => { const k = dif(t); return k ? [`ad.${k}`] : []; }, at = (t?: string): string[] => { const k = dif(t); return k ? [`at.${k}`] : []; };
const hasta = (p: string, t: string | undefined, m = 6): string[] => { const n = num(t); return n >= 1 && n <= m ? [`${p}.${n}`] : []; };
const GOMA: Record<string, string> = { blandos: 'S', medios: 'M', duros: 'H', intermedios: 'I', 'de lluvia': 'W' };
const goma = (t: string): string[] => { for (const k in GOMA) if (new RegExp(`Ponemos ${k}`).test(t)) return [`pone.${GOMA[k]!}`]; return []; };
const MOTIVO: [RegExp, string][] = [[/Safety Car/, 'porSC'], [/por la lluvia/, 'porLluvia'], [/se seca/, 'porSeca'], [/no da más/, 'porGoma'], [/cubrir/, 'porCubrir'], [/ganarle/, 'porGanar'], [/pinchado/, 'porPinchado'], [/daños/, 'porDanos']];

/** variante grabada que dice lo mismo que la pantalla («defende#2»); si ninguna coincide, cualquiera */
const VAR: Record<string, RegExp[]> = {
  ahora: [/Es ahora/, /tirate/, /Vamos por/], ataca: [/Elegí/, /Presionalo/], ritmo: [/así|Buen ritmo/, /por vuelta|aflojes/], defende: [/interior/, /Aguantalo/, /lentas/, /última curva/], vieneRapido: [/más rápido|alcanza/, /dos décimas/], noLlega: [/no llega/, /regales/], solo: [/casa/, /Sin riesgos/, /pianos/], presente: [/equivoca/, /Dame todo/],
  boxAd: [/Pista libre/, /Empujá/, /Necesito/], boxGana: [/le ganás/, /nuestro/], boxAt: [/goma nueva/, /pasarnos/], gomaFin: [/límite/, /No me queda/, /terminaron/], gomaCae: [/las de atrás/, /agarre/, /delantera/], sucio: [/calientan/, /por dónde/, /aire/], dejoPasar: [/Entendido/, /Bueno/], noDejo: [/en la pista/, /No lo voy/],
};
const afina = (t: string, c: string[]): string[] => c.map((k) => { const i = VAR[k]?.findIndex((r) => r.test(t)) ?? -1; return i < 0 ? k : `${k}#${i + 1}`; });

/** ataque o defensa según las palabras; en los mensajes del relato el dato siempre es del auto de al lado */
const pelea = (t: string): string[] => {
  const g = /(\d+,\d)\b/.exec(t)?.[1], detras = /atrás|Defend|Tapá|Aguant|nuca|encima|Tiene el modo|viene más|te alcanza|te respira|Ojo atrás|Necesitamos|perfectas|no llega|regales/.test(t), c: string[] = detras ? at(g) : ad(g);
  const q = /^(Última vuelta|Quedan (dos|tres|cuatro|cinco))/.exec(t); if (q) c.unshift(q[2] ? { dos: 'q2', tres: 'q3', cuatro: 'q4', cinco: 'q5' }[q[2]]! : 'q1');
  if (/^(Última vuelta|Quedan \w+)\.$/.test(t)) return c;
  if (/compañero/.test(t)) return [...c.slice(0, q ? 1 : 0), 'companero'];
  const v = /en (\d+) vueltas?/.exec(t)?.[1];
  if (detras) { if (v) c.push(...hasta('viene', v)); c.push(/modo adelantamiento/.test(t) ? 'modoAt' : /no llega|No le regales/.test(t) ? 'noLlega' : /perfectas/.test(t) ? 'perfectas' : /viene más|dos décimas|alcanza/.test(t) ? 'vieneRapido' : 'defende'); }
  else if (/Estás solo|Sin riesgos|evitá los pianos/.test(t)) c.push('solo');
  else { if (v) c.push(...hasta('llega', v)); c.push(/modo adelantamiento/.test(t) ? 'modoAd' : /goma tiene/.test(t) ? 'gomaRival' : /Es ahora|tirate|Vamos por/.test(t) ? 'ahora' : /Si se equivoca|Dame todo/.test(t) ? 'presente' : /ritmo|bajando|Seguí así|No aflojes|por vuelta/.test(t) ? 'ritmo' : 'ataca'); }
  return c;
};
const FIJAS: [RegExp, Papel, (t: string, m: RegExpExecArray) => string[]][] = [
  // dirección de carrera
  [/^Doble amarilla en el sector (\d)/, 'dir', (_t, m) => [`doble.${m[1]!}`]], [/^Bandera amarilla en el sector (\d)/, 'dir', (_t, m) => [`amarilla.${m[1]!}`]], [/^Pista libre en el sector (\d)/, 'dir', (_t, m) => [`libre.${m[1]!}`]], [/^Pista libre: ¡relargada/, 'dir', () => ['relargada']], [/^Pista libre\.$/, 'dir', () => ['libre']],
  [/^Termina el Safety Car virtual/, 'dir', () => ['vscFin']], [/^Safety Car virtual\.$/, 'dir', () => ['vsc']], [/^Safety Car en pista/, 'dir', () => ['sc']], [/^El Safety Car entra/, 'dir', () => ['scEntra']], [/^Bandera roja\. La sesión/, 'dir', () => ['roja']], [/^Relargada detenida/, 'dir', () => ['relargadaGrilla']], [/^Se reanuda detrás/, 'dir', () => ['reanudaSC']],
  [/^Empieza a llover/, 'dir', () => ['llueve']], [/^Llueve fuerte/, 'dir', () => ['llueveFuerte']], [/^Dejó de llover/, 'dir', () => ['noLlueve']], [/se movió antes de la largada/, 'dir', () => ['antes']], [/anulan la vuelta/, 'dir', () => ['anulada']], [/falta por límites de pista/, 'dir', () => ['limites']], [/^Bandera blanca y negra/, 'dir', () => ['blancaNegra']],
  [/^Investigan a .*después de la carrera/, 'dir', () => ['investigan2']], [/^Investigan a/, 'dir', () => ['investigan']], [/: sin sanción\.$/, 'dir', () => ['sinSancion']], [/^Multa de/, 'dir', () => ['multa']], [/puestos en la próxima grilla/, 'dir', () => ['sanGrilla']], [/^Paso por boxes para/, 'dir', () => ['sanPaso']], [/^Detención de 10/, 'dir', () => ['sanStop']], [/^(\d+) segundos de sanción/, 'dir', (_t, m) => [m[1] === '5' ? 'san5' : m[1] === '10' ? 'san10' : 'sancion']],
  [/^Los rezagados pueden/, 'dir', () => ['rezagados']], [/^Suspendida/, 'dir', () => ['suspendida']], [/^Se demora la reanudación/, 'dir', () => ['demora']], [/^La carrera no se reanuda/, 'dir', () => ['noSigue']], [/poco agarre/, 'dir', () => ['pocoAgarre']], [/^Agarre normal/, 'dir', () => ['agarre']], [/^Modo adelantamiento habilitado/, 'dir', () => ['modo']], [/límite de tiempo/, 'dir', () => ['limiteTiempo']], [/^Terminó [SQ]/, 'dir', () => ['finSegmento']], [/^Arranca /, 'dir', () => ['arranca']], [/107 %/, 'dir', () => ['fuera107']],
  // muro
  [/conviene goma intermedia/, 'muro', () => ['inter']], [/conviene goma de lluvia/, 'muro', () => ['lluvia']], [/conviene goma lisa/, 'muro', () => ['lisa']], [/^Plan nuevo/, 'muro', () => ['planNuevo']], [/^Al filo del corte/, 'muro', () => ['filo']], [/se levantó la bandera/, 'muro', () => ['bandera']], [/No contestaste a tiempo/, 'muro', () => ['decidimos']], [/contra el consejo/, 'muro', () => ['contra']], [/sube al podio/, 'muro', () => ['podio']],
  // piloto
  [/al límite|No me queda goma|se terminaron/, 'pil', () => ['gomaFin']], [/ir las de atrás|Pierdo agarre|ya no responde/, 'pil', () => ['gomaCae']], [/puedo apurar/, 'pil', () => ['gomaBien']], [/virutas/, 'pil', () => ['virutas']], [/No puedo seguir a|por dónde pasar|comiendo todo el aire/, 'pil', () => ['sucio']], [/^Bloqueé/, 'pil', () => ['bloqueo']], [/^¡Tengo una goma pinchada/, 'pil', () => ['pinchazo']], [/^Algo anda mal/, 'pil', () => ['falla']], [/[Ll]o dejo pasar/, 'pil', () => ['dejoPasar']], [/Que me pase en la pista|No lo voy a dejar/, 'pil', () => ['noDejo']], [/ahogó en la largada/, 'pil', () => ['ahogado']],
  // ingeniero
  [/a boxes, a boxes/, 'ing', (t) => ['box', ...goma(t), ...MOTIVO.filter(([r]) => r.test(t)).slice(0, 1).map((x) => x[1])]], [/^Entrás en esta vuelta/, 'ing', (t) => ['boxEsta', ...goma(t)]], [/^Escuchamos que/, 'ing', () => ['rivalBox']], [/seguí en pista\. No nos conviene/, 'ing', () => ['seguiPista']], [/^Mantengan posiciones/, 'ing', () => ['mantengan']], [/^Pueden pelear/, 'ing', () => ['peleen']], [/^Hacemos lo contrario|sigue\. Entramos nosotros/, 'ing', () => ['contrario']], [/^Todos a la calle/, 'ing', () => ['amague']],
  [/^Saliste (\d+)/, 'ing', (_t, m) => [`pos.${m[1]!}`, 'dale']], [/ para en (\d+,\d+) s y pone/, 'ing', (_t, m) => (num(m[1]) < 2.7 ? ['paradaBien'] : num(m[1]) > 4 ? ['paradaMal'] : [])], [/^Problema en la parada/, 'ing', () => ['paradaMal']], [/^Batería baja/, 'ing', () => ['bateria']], [/daño en el alerón/, 'ing', () => ['danoAla']], [/daños en el piso/, 'ing', () => ['danoPiso']], [/^¡Gana /, 'ing', () => ['gana']], [/ termina ([23])\.º/, 'ing', () => ['podio']], [/ termina (\d+)\.º/, 'ing', (_t, m) => [num(m[1]) <= 10 ? 'puntos' : 'sinPuntos']],
  [/tiene que salir ya|hay que salir ya|Última salida/, 'ing', (t) => [/corte|pasan/.test(t) ? 'afueraCorte' : 'salirYa']], [/, alcanza\. Guardamos/, 'ing', () => ['alcanza']],
  [/(entró a boxes: le ganás|^Paró .*Ese puesto es nuestro)/, 'ing', () => ['boxGana']], [/^Paró .*goma nueva|para pasarnos ahí/, 'ing', () => ['boxAt']], [/entró a boxes\. Pista libre|^Para .*Empujá ahora|a boxes\. Necesito dos vueltas/, 'ing', () => ['boxAd']], [/ paró\. Seguimos en pista/, 'ing', () => ['seguiPista']],
  // parte de carrera: puesto, diferencias y plan
  [/^(\d+)\.º\./, 'ing', (t, m) => { const a = /a (\d+,\d+)(?:[,.])/.exec(t)?.[1], b = /a (\d+,\d+) atrás/.exec(t)?.[1], p = /parar en (\d+) vuelta/.exec(t)?.[1]; return [`pos.${m[1]!}`, ...(/no hay nadie/.test(t) ? ['punta'] : a && a !== b ? ad(a) : []), ...(b ? at(b) : []), ...(p ? hasta('parar', p) : /hasta el final/.test(t) ? ['hastaFinal'] : ['plan']), ...goma(t)]; }],
];
const PISTA: [RegExp, string][] = [[/apagan las luces/, 'luces'], [/ pasa a .* queda 1\.º/, 'puntaNueva'], [/ pasa a /, 'pasa'], [/^Vuelta rápida/, 'rapida'], [/^Mejor tiempo/, 'mejorTiempo'], [/^¡Trompo/, 'trompo'], [/^¡Choque/, 'choque'], [/^Se tocan/, 'toque'], [/se va afuera/, 'afuera'], [/^Abandona/, 'abandona'], [/pierde potencia/, 'potencia'], [/^¡Gana/, 'gana'], [/eliminado/, 'eliminado'], [/goma pinchada/, 'pinchazo']];

/** `clave` directa para las devoluciones del piloto en las prácticas: el texto de pantalla es el mismo del guion */
export function dicho(voz: 'direccion' | 'ingeniero' | 'piloto' | 'muro' | 'pista', texto: string, exactas?: ReadonlyMap<string, string>): Dicho | null {
  if (voz === 'pista') { const x = PISTA.find(([r]) => r.test(texto)); return x ? { papel: 'rel', claves: [x[1]] } : null; }
  const e = exactas?.get(texto); if (e && voz === 'piloto') return { papel: 'pil', claves: [e] };
  const papel = ({ direccion: 'dir', ingeniero: 'ing', piloto: 'pil', muro: 'muro' } as const)[voz];
  for (const [r, p, f] of FIJAS) { if (p !== papel) continue; const m = r.exec(texto); if (m) { const c = f(texto, m); return c.length ? { papel, claves: afina(texto, c) } : null; } }
  if (papel === 'muro') return { papel, claves: ['decidido'] };
  if (papel === 'ing' && (/\d+,\d|^Última|^Quedan|vueltas?\b|segundo/.test(texto))) { const c = pelea(texto); return c.length ? { papel, claves: afina(texto, c) } : null; }
  return null;
}
