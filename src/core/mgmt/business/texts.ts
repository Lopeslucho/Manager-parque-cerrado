/** Correos y noticias del negocio, ya redactados. Sintaxis de plantillas en src/content/text.ts. */
import type { Choice, GameState, InboxItem, InboxKind, ISODate, TeamId } from '../../types';
import { fill } from '../../../content/text';
import { hashSeed, rnd } from '../../util/rng';
import { mondayOf } from '../../util/dates';
import { addInbox, addNews, schedule } from '../common';
import { content } from '../world/content';
import { biz } from './state';

type Vars = Record<string, string | number>;
export interface MailOpts { kind: InboxKind; from?: string; fromRole?: string; urgent?: boolean; expires?: ISODate; defaultChoice?: string; choices?: Choice[]; link?: { screen: string; id?: string }; vars?: Vars }

const MAIL: Record<string, [string, string]> = {
  // ── Patrocinio
  sponsorOffer: ['{patrocinador} quiere estar en el auto', '{patrocinador} ofrece {monto} por año hasta {hasta} por el lugar «{lugar}». Piden {eventos} {n:eventos|acto|actos} por temporada con los pilotos.\n\nLa oferta vence en {dias} días. Podés pedir más, pero cada ronda les enfría el entusiasmo.'],
  sponsorRenew: ['{patrocinador} quiere seguir', 'El contrato vence a fin de año y ya pusieron un número: {monto} por año hasta {hasta}. Hoy pagan {antes}.\n\nTenés dos meses para cerrarlo. Si no hay firma, el lugar queda libre en enero.'],
  sponsorNoRenew: ['{patrocinador} no renueva', 'Avisaron que se van al terminar el contrato. El lugar «{lugar}» queda libre desde enero: conviene salir a venderlo ahora.'],
  sponsorWarn: ['{patrocinador} está molesto', 'Llamaron para quejarse. Lo que más les pesa: {causa}.\n\nSi no mejora pronto, el contrato les permite irse antes de tiempo. Una visita tuya o un buen resultado ayudan.'],
  sponsorLeft: ['{patrocinador} rompió el contrato', 'Usaron la cláusula de salida por bajo rendimiento. Perdemos {monto} por año y hay un lugar vacío en el auto.'],
  sponsorBroke: ['{patrocinador} dejó de pagar', 'La empresa entró en concurso de acreedores. Los {monto} anuales que faltaban no van a llegar y sacamos el logo del auto.'],
  sponsorSettle: ['Balance con los patrocinadores', 'Cumplimos {n} {n:n|objetivo|objetivos} y fallamos {malos}. Cobramos {prima} en primas y pagamos {multa} en penalidades.'],
  commitWarn: ['Vence un compromiso en {dias} {n:dias|día|días}', '{texto}'],
  sponsorEvent: ['{patrocinador} pide un acto extra', 'Queremos a uno de tus pilotos {cuando} para una presentación con clientes. No estaba en el plan y cae cerca del {gp}.\n\nEl contrato no los obliga, pero lo vamos a recordar.'],
  // ── Directorio
  welcome: ['Desde hoy, {equipo} es tu equipo', 'Esto es lo que esperamos de vos:\n\n• Este año: {objetivo}.\n• Más adelante: {largo}.\n\n{aporte}. Te vamos a juzgar por el puesto logrado contra el que corresponde al auto, no por promesas.'],
  goals: ['Metas para {anio}', 'El directorio cerró las metas:\n\n• Este año: {objetivo}.\n• Más adelante: {largo}.\n\n{aporte}. Si querés discutir algo, es ahora.'],
  goalsNew: ['Metas del primer año', 'Un equipo nuevo se mide distinto. Para {anio} te pedimos dos cosas:\n\n• Llegar a la meta en al menos {fin} de cada 10 largadas.\n• Terminar adelante de {rival} en la tabla.\n\nSi preferís otro rival de referencia, elegilo ahora: después no se cambia.'],
  goalsReview: ['Ajuste de la meta tras los ensayos', 'Los ensayos mostraron dónde está el auto: {puesto}.º de la parrilla, según nuestra estimación. La meta pasa a ser {objetivo}.'],
  goalsLowerOk: ['De acuerdo con la meta', 'Escuchamos tus argumentos. La meta queda en {objetivo}. No hay más margen este año.'],
  goalsLowerNo: ['La meta no se mueve', 'Entendemos la dificultad, pero para eso te contratamos. La meta queda como estaba.'],
  goalsHigherOk: ['Más plata y más exigencia', 'Aprobamos {monto} extra. A cambio, la meta pasa a ser {objetivo}. La vara la pusiste vos.'],
  seasonReview: ['Balance de la temporada', 'Terminamos {pos}.º. La meta era {objetivo}: {veredicto}.\n\nLa confianza del directorio quedó en {confianza} sobre 100 (antes del balance, {antes}).'],
  warning: ['Tenemos que hablar', 'El directorio está preocupado. El motivo principal: {motivo}.\n\nHoy no hay ninguna decisión tomada, pero si esto sigue igual el próximo paso es ponerte un plazo.'],
  ultimatum: ['Un plazo concreto', 'Te lo avisamos el {aviso}. El motivo es el mismo: {motivo}.\n\nNecesitamos {n} {n:n|punto|puntos} en las próximas {carreras} {n:carreras|carrera|carreras}, hasta el {gp}. Si llegan, damos vuelta la página. Si no, vamos a buscar otro jefe de equipo.'],
  ultimatumOk: ['Cumpliste', 'Los puntos llegaron dentro del plazo. El tema queda cerrado.'],
  ultimatumMiss: ['No alcanzó, pero seguís', 'No se llegó a la meta del plazo. Aun así vimos una mejora y decidimos no hacer cambios. No habrá una tercera conversación.'],
  fired: ['Fin de tu etapa en {equipo}', 'El directorio decidió terminar tu contrato: {motivo}.\n\nVas a cobrar la indemnización que corresponde. En las próximas semanas otros equipos van a llamar.'],
  budget: ['Presupuesto {anio} aprobado', 'Ingresos previstos: {ingresos}. Gastos fijos: {fijos}. Para desarrollo y piezas quedan {tecnica}.\n\n{aporte}. Podés mover plata entre áreas desde Finanzas.'],
  dividend: ['Retiro de utilidades', 'La caja quedó por encima de la reserva acordada. Los accionistas retiran {monto}. Queda en el equipo lo necesario para arrancar el año.'],
  dividendInterim: ['Adelanto de utilidades', 'El primer semestre cerró con más caja de la prevista. Los accionistas retiran {monto} a cuenta de lo que se reparte en diciembre.'],
  spareMoney: ['Hay {monto} sin usar en el presupuesto', 'Hice cuentas hasta diciembre. Entre lo que falta cobrar y lo que falta pagar sobran {monto}, y entran en el tope de gastos.\n\nMi consejo es pasar {prudente} a desarrollo y piezas y dejar el resto como margen. Si preferís guardarlos para una obra, también sirve.'],
  ownerCut: ['Los dueños recortan el aporte', 'El negocio principal de los dueños pasa por un mal momento. El aporte anual baja de {antes} a {ahora}, desde este mes: son {mensual} menos por mes.\n\nRevisá el pronóstico antes de comprometer gastos nuevos.'],
  // ── Tope de gastos
  capWarn: ['El cierre se pasa del tope', 'Al ritmo actual cerramos el año en {proyeccion} contra un tope de {limite}.\n\nPasarse menos de 2 % ya cuesta multa y horas de túnel. De 2 % para arriba hay quita obligatoria de puntos. Queda tiempo para frenar.'],
  capRumor: ['Preguntas sobre las cuentas de {anio}', 'La Administración del Tope de Gastos pidió documentación extra sobre {anio}. En el paddock ya se habla del tema.'],
  capClean: ['Cuentas de {anio} aprobadas', 'La FIA emitió el certificado de cumplimiento de {anio}. Declaramos {gasto} contra un tope de {limite}.'],
  capDeal: ['Propuesta de acuerdo por las cuentas de {anio}', 'La FIA determinó {tipo}: {detalle}.\n\nPropone un acuerdo de infracción aceptada: multa de {multa}{tunel}. Firmarlo implica reconocer la falta y no se puede apelar. Si vas al Panel de Adjudicación puede salir mejor o bastante peor.'],
  capPanel: ['Fallo del Panel de Adjudicación', 'El Panel resolvió el caso de {anio}: {sancion}.'],
  // ── Caja
  tight: ['La caja está ajustada', 'Con {caja} en el banco y {gasto} de gasto mensual, hay riesgo de no llegar a los sueldos de {mes}.\n\nEstas son las salidas que tenemos hoy.'],
  crisis: ['No alcanza para pagar los sueldos', 'Debemos {deuda}. La fábrica ya lo sabe y los proveedores empezaron a pedir pago adelantado.\n\nHay que elegir una salida. Si pasan tres meses así, un acreedor puede pedir la administración judicial.'],
  crisisDone: ['Plan de emergencia en marcha', '{detalle}'],
  admin: ['{equipo} entra en administración', 'Un administrador judicial toma el control de la caja. Vamos a seguir corriendo, pero sin proyectos nuevos, obras ni contrataciones.\n\nLa tarea es una sola: llegar a la venta con el equipo entero. Hay {n} {n:n|interesado|interesados} mirando los números.'],
  adminOver: ['El equipo tiene dueño nuevo', '{dueno} compró {equipo} y saldó las deudas. Termina la administración.\n\nVas a tener una evaluación propia: el pasado no cuenta, las próximas fechas sí.'],
  loanOk: ['Préstamo acreditado', 'Entraron {monto} al {tasa} % anual. La cuota es de {cuota} por mes hasta {hasta}.'],
  // ── Venta
  saleRumor: ['Movimientos en la propiedad', 'Nos confirman que hay conversaciones para vender {equipo}. Todavía no hay oferta firme. Mientras tanto, las decisiones grandes de plata van a tardar más.'],
  saleTalks: ['{comprador} negocia la compra', 'Estamos revisando las cuentas y queremos hablar con vos antes de firmar. Es una oportunidad para decir qué necesita este equipo.'],
  saleClosed: ['{comprador} es el nuevo dueño', 'La operación se cerró en {precio}. {rumbo}\n\nMetas nuevas: {objetivo}.'],
  stake: ['{socio} entra como socio', '{socio} compró el {parte} % de {equipo} por {monto}. {dueno} sigue al mando.\n\nUna parte entra ahora a la caja y el resto llega como un aporte anual más grande. A cambio, van a esperar resultados antes.'],
  saleOff: ['La venta se cayó', '{comprador} se retiró de la negociación. Seguimos con los mismos dueños.'],
  // ── Trabajo
  jobOffer: ['{equipo} quiere contratarte', 'Nos gustaría que dirijas {equipo} desde el año que viene. Ofrecemos {sueldo} por año hasta {hasta}. La meta sería terminar {pos}.º o mejor.\n\n{caja}'],
  jobOfferIdle: ['{equipo} te ofrece el puesto', 'Buscamos jefe de equipo y pensamos en vos. Son {sueldo} por año hasta {hasta}. La meta es terminar {pos}.º o mejor.\n\n{caja} {proyecto}'],
  jobPending: ['Todo firmado con {equipo}', 'Asumís cuando termine la temporada {anio}. Hasta entonces seguís al frente de tu equipo actual, que ya lo sabe.'],
  jobStart: ['Tu contrato con {equipo}', 'Sueldo: {sueldo} por año, hasta {hasta}. Meta: terminar {pos}.º o mejor en constructores.\n\nLos primeros meses no te vamos a medir por lo que hizo el anterior.'],
  jobRaise: ['Mejoramos tu contrato', 'No queremos perderte. Pasás a {sueldo} por año hasta {hasta}.'],
  jobRaiseNo: ['No nos gustó el planteo', 'Si querés irte, la puerta está abierta. No vamos a competir contra una oferta usada como presión.'],
  contractYes: ['Renovación de tu contrato', 'Queremos que sigas. La propuesta es de {sueldo} por año hasta {hasta}.'],
  contractNo: ['Tu contrato no se renueva', 'El directorio decidió no continuar después de {anio}. Te lo decimos con tiempo para que puedas buscar equipo.'],
  contractMoreOk: ['Trato hecho', 'Aceptamos: {sueldo} por año.'],
  contractMoreNo: ['La oferta era la oferta', 'No hay más. Firmamos por {sueldo}, como habíamos hablado.'],
  // ── Pedidos del dueño
  dSeat: ['Un pedido sobre {piloto}', 'Queremos ver a {piloto} en una butaca el año que viene. Le hace bien a la marca y trae gente. Sabemos que la decisión deportiva es tuya, por eso te lo pedimos y no te lo ordenamos.'],
  dCut: ['Hay que recortar', 'Necesitamos bajar el gasto {monto} de acá a fin de año. Vos elegís de dónde, pero el número tiene que aparecer.'],
  dSellParts: ['Venderle piezas a {rival}', '{rival} pagaría {monto} por año por nuestra caja y suspensión trasera hasta {hasta}. El reglamento lo permite. También los ayuda a acercarse.'],
  dOwnSponsor: ['Una marca amiga', '{patrocinador} es de gente cercana al directorio. Ofrecen {monto} por año por «{lugar}», menos de lo que vale. Nos gustaría que entre igual.'],
  dFireStaff: ['Sobre {staff}', 'El directorio perdió la confianza en {staff} ({rol}). Preferimos un cambio, aunque sea tu gente.'],
  dShowRun: ['Exhibición en {ciudad}', 'Queremos el auto y a los pilotos en la calle, con público. Cuesta {monto} y una semana de trabajo del equipo. Para la afición vale mucho.'],
  dDividend: ['Adelanto de utilidades', 'Los accionistas quieren retirar {monto} antes de fin de año. La caja lo soporta, aunque te deja con menos margen.'],
  demandKept: ['Tomamos nota', 'Cumpliste con lo que pedimos. Se agradece.'],
  demandBroken: ['Quedó sin cumplir', 'Nos habías dicho que sí y no pasó: {tema}. Esto pesa.'],
};
const FROM: Partial<Record<InboxKind, [string, string]>> = {
  sponsor: ['Área comercial', 'Patrocinios'], board: ['Directorio', 'Directorio'], report: ['Administración y finanzas', 'Finanzas'], fia: ['Administración del Tope de Gastos', 'FIA'],
  offer: ['Directorio', 'Propuesta laboral'], decision: ['Administración y finanzas', 'Finanzas'], info: ['Administración y finanzas', 'Finanzas'],
};
export const mailKeys = (): string[] => Object.keys(MAIL);
/** Otros asuntos para el correo que más se repite, cuando toca el texto propio. */
const SUBJECTS: Record<string, string[]> = {
  sponsorOffer: ['{patrocinador} quiere estar en el auto', 'Oferta de {patrocinador}: {monto} por año', '{patrocinador} pregunta por el lugar «{lugar}»', 'Llegó una propuesta de {patrocinador}', '{patrocinador} se quiere sumar hasta {hasta}'],
};
/** Texto n de un correo: 0 es el propio y los demás salen del banco. El asunto y el cuerpo van siempre juntos. */
export const mailText = (key: string, vars: Vars, n = 0, missing?: Set<string>): { subject: string; body: string } => {
  const m = MAIL[key] ?? [key, key], v = n > 0 ? content().mails[key] : undefined, l = SUBJECTS[key], own = l ? l[(hashSeed(key, ...Object.values(vars)) >>> 0) % l.length]! : m[0], subject = v?.subject[n - 1] ?? own, body = v?.body[n - 1] ?? m[1];
  return { subject: fill(subject, vars, missing), body: body.split('\n').map(x => (x ? fill(x, vars, missing) : x)).join('\n') };
};
/** Elige la variante por la carta y la fecha, así no gasta azar de la partida, y nunca repite la última. */
function variant(s: GameState, key: string, vars: Vars): number {
  const len = 1 + (content().mails[key]?.body.length ?? 0); if (len === 1) return 0;
  const mem = `mv.${key}`, last = s.flags[mem]; let n = (hashSeed(key, s.date, ...Object.values(vars)) >>> 0) % len; if (n === last) n = (n + 1) % len; s.flags[mem] = n; return n;
}

const WEEK_DECISIONS = 5;
/** Correo para el jugador. Las decisiones sin urgencia esperan si la semana ya viene cargada. */
export function mail(s: GameState, key: string, vars: Vars, o: MailOpts): InboxItem | null {
  if (o.choices?.length && !o.urgent) {
    const w = mondayOf(s.date), n = s.inbox.filter(m => m.date >= w && m.choices?.length && !m.urgent).length;
    if (n >= WEEK_DECISIONS && !(o.expires && o.expires <= s.date)) { schedule(s, 3, 'business:mail', { key, vars, o: o as unknown as Record<string, unknown> }); return null; }
  }
  const t = mailText(key, vars, variant(s, key, vars)), f = FROM[o.kind] ?? ['Administración y finanzas', 'Finanzas'];
  return addInbox(s, {
    kind: o.kind, from: o.from ?? f[0], fromRole: o.fromRole ?? f[1], subject: t.subject, body: t.body, vars: { ...vars, ...(o.vars ?? {}) },
    ...(o.urgent ? { urgent: true } : {}), ...(o.expires ? { expires: o.expires } : {}), ...(o.defaultChoice ? { defaultChoice: o.defaultChoice } : {}), ...(o.choices ? { choices: o.choices } : {}), ...(o.link ? { link: o.link } : {}),
  });
}

/** Clave propia → clave del banco de noticias y texto de respaldo. */
const NEWS: Record<string, { key: string; h: string; b: string; big?: boolean }> = {
  sponsorTitle: { key: 'fin.sponsor.title', h: '{equipo} presenta a {patrocinador} como patrocinador principal', b: 'El acuerdo corre hasta {n} y cambia el nombre oficial del equipo.' },
  sponsorRenewed: { key: 'fin.sponsor.renewed', h: '{patrocinador} renueva con {equipo}', b: 'La marca sigue en el auto hasta {n}.' },
  sponsorLeft: { key: 'fin.sponsor.left', h: '{patrocinador} deja {equipo}', b: 'El contrato terminó y el equipo busca reemplazo.' },
  sponsorBroke: { key: 'fin.sponsor.left', h: '{patrocinador} entra en concurso y sale del auto de {equipo}', b: 'El equipo pierde un ingreso que ya tenía presupuestado.' },
  bossSacked: { key: 'boss.sacked', h: '{equipo} cambia de jefe', b: 'El directorio decidió terminar el contrato de {jefe}.', big: true },
  bossPressure: { key: 'boss.pressure', h: 'Presión sobre la conducción de {equipo}', b: 'El directorio espera resultados en las próximas fechas.' },
  trouble: { key: 'fin.trouble', h: '{equipo} atraviesa problemas de caja', b: 'Hay pagos atrasados y los proveedores piden garantías.', big: true },
  admin: { key: 'fin.trouble', h: '{equipo} entra en administración', b: 'El equipo va a seguir corriendo mientras se busca un comprador.', big: true },
  layoffs: { key: 'fin.layoffs', h: '{equipo} reduce su plantel en {n} personas', b: 'La medida busca ordenar las cuentas.' },
  loan: { key: 'fin.loan', h: '{equipo} toma un préstamo de {monto}', b: 'El dinero cubre el funcionamiento hasta los próximos cobros.' },
  ownerCut: { key: 'fin.ownerCut', h: 'Los dueños de {equipo} recortan su aporte', b: 'El equipo recibirá {monto} menos por año.' },
  bossLeft: { key: 'boss.left', h: '{jefe} deja {equipo}', b: 'La salida fue de común acuerdo. El equipo ya busca reemplazo.', big: true },
  saleRumor: { key: 'rumor.sale', h: 'Hay interesados en comprar {equipo}', b: 'Por ahora son conversaciones preliminares.' },
  stake: { key: 'fin.stake', h: '{equipo} suma un socio', b: '{socio} compra el {parte} % del equipo por {monto}. {dueno} conserva el control.', big: true },
  sale: { key: 'fin.sale', h: '{equipo} tiene nuevos dueños', b: '{comprador} se queda con el equipo. El precio informado es de {monto}.', big: true },
  capMinor: { key: 'pol.cap.minor', h: '{equipo} acepta una sanción por exceder el tope de gastos', b: 'Multa de {monto} y menos horas de túnel.', big: true },
  capMaterial: { key: 'pol.cap.material', h: '{equipo} pierde puntos por exceder el tope de gastos', b: 'La FIA consideró material la infracción. La multa es de {monto}.', big: true },
  capRumor: { key: 'pol.cap.minor', h: 'La FIA revisa las cuentas de {equipo}', b: 'Todavía no hay una conclusión oficial.' },
  capClean: { key: 'pol.cap.clean', h: 'Todos los equipos cumplieron el tope de gastos de {anio}', b: 'La FIA entregó los certificados sin observaciones.' },
};
/** Noticia económica: usa el banco de prensa si está conectado y, si no, el texto propio. */
export function bizNews(s: GameState, key: string, team: TeamId | null, vars: Vars, tone: number): void {
  const d = NEWS[key]; if (!d) return; const t = team ? s.teams[team] : undefined, boss = t ? bossName(s, t.id) : '', v: Vars = { equipo: t?.name ?? '', jefe: boss, ...vars }, mem = `nv.${d.key}`, last = s.flags[mem];
  const w = key.endsWith('Rumor') && d.key !== 'rumor.sale' ? null : content().writeNews?.(d.key, v, () => rnd(s), typeof last === 'number' ? last : undefined);
  if (w) { s.flags[mem] = w.variant; addNews(s, { outlet: w.outlet, headline: w.headline, body: w.body, tone: w.tone, about: team ? [team] : [], ...(w.big ? { big: true } : {}), reactions: w.reactions }); return; }
  addNews(s, { outlet: 'Paddock Económico', headline: fill(d.h, v), body: fill(d.b, v), tone, about: team ? [team] : [], ...(d.big ? { big: true } : {}) });
}
export function bossName(s: GameState, team: TeamId): string {
  const t = s.teams[team]; if (!t) return ''; if (t.isPlayer && !s.manager.unemployed) return s.manager.name;
  const id = t.staff.find(x => s.staff[x]?.role === 'teamPrincipal'); return id ? s.staff[id]!.name : 'su jefe de equipo';
}
/** Resumen del motivo de confianza en baja, en palabras. */
export const REASON: Record<string, string> = {
  'board.resultBelow': 'los resultados quedaron por debajo de lo que permite el auto', 'board.standingsBelow': 'el puesto en la tabla está lejos de la meta', 'board.dnf': 'los abandonos', 'board.loss': 'la situación de la caja',
  'board.capRisk': 'el gasto se está yendo por encima del tope', 'board.capBreach': 'la infracción al tope de gastos', 'board.sponsorLost': 'los patrocinadores que se fueron', 'board.promiseBroken': 'los compromisos incumplidos', 'board.meeting': 'la relación con el directorio',
  'board.pressBad': 'la mala prensa', 'board.scandal': 'el ruido alrededor del equipo', 'board.crashCosts': 'el costo de los choques',
};
